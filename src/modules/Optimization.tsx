import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Line } from '@react-three/drei'
import { compile, slideExpression } from '@/lib/landscape'
import { CircleAlert, CircleCheck, Pause, Play, RotateCcw, StepForward } from 'lucide-react'
import { Stage } from '@/components/Stage'
import { Arrow, Dots, Label, PlaneQuad, Segs, Surface } from '@/components/three'
import { Explainer, M, MatrixInput, Panel, Section, SliderRow, Stat, Stats, Toggle, Tx } from '@/components/controls'
import { Button } from '@/components/ui/button'
import { fmt, type V3 } from '@/lib/math'
import { isoLines, sampleGrid } from '@/lib/contour'
import { C } from '@/lib/palette'
import { cn } from '@/lib/utils'
import { useT } from '@/i18n'
import type { Dict } from '@/i18n/en'

interface Preset { key: keyof Dict['optimization']['presets']; expr: string; c: [number, number]; r: number; start: [number, number]; log: boolean; lr: number }
const PRESETS: Preset[] = [
  { key: 'narrow', expr: '0.3*x^2 + 3*y^2', c: [0, 0], r: 3, start: [-2.7, 1.4], log: false, lr: -0.6 },
  { key: 'rosenbrock', expr: '(1 - x)^2 + 10*(y - x^2)^2', c: [0, 1], r: 2.2, start: [-1.6, 2.6], log: true, lr: -2.4 },
  { key: 'himmelblau', expr: '((x^2 + y - 11)^2 + (x + y^2 - 7)^2) / 20', c: [0, 0], r: 5, start: [-0.3, -0.6], log: true, lr: -1.3 },
  { key: 'bumpy', expr: 'sin(1.5*x)*cos(1.5*y) + 0.1*(x^2 + y^2)', c: [0, 0], r: 3, start: [2.3, 1.9], log: false, lr: -0.6 },
  { key: 'saddle', expr: 'x^2 - y^2 + 0.15*y^4', c: [0, 0], r: 2.6, start: [2.2, 0.02], log: false, lr: -1 },
  { key: 'slide', expr: slideExpression, c: [0, 0], r: 1.5, start: [0.5, 0], log: false, lr: -1 },
]
const H = 2.8 // display height of the landscape
type P2 = [number, number]
type Status = keyof Dict['optimization']['status']

export default function Optimization() {
  const t = useT()
  const T = t.optimization
  const [slices, setSlices] = useState(false)
  const [preset, setPreset] = useState(0)
  const [expr, setExpr] = useState(PRESETS[0].expr)
  const [logH, setLogH] = useState(PRESETS[0].log)
  const [lr, setLr] = useState(PRESETS[0].lr) // log10 η
  const [status, setStatus] = useState<Status | null>(null)
  const [beta, setBeta] = useState(0)
  const [path, setPath] = useState<P2[]>([PRESETS[0].start])
  const [playing, setPlaying] = useState(false)
  const [tangent, setTangent] = useState(true)
  const [contours, setContours] = useState(true)
  const vel = useRef<P2>([0, 0])
  const good = useRef(compile(PRESETS[0].expr))
  const { c, r } = PRESETS[preset]
  const s = 3 / r

  const parsed = useMemo(() => {
    try {
      good.current = compile(expr)
      return { fn: good.current, error: false }
    } catch {
      return { fn: good.current, error: true }
    }
  }, [expr])
  const fn = parsed.fn

  // Height normalisation (optionally logarithmic) so any landscape fits the stage.
  const disp = useMemo(() => {
    let lo = Infinity, hi = -Infinity
    for (let i = 0; i <= 60; i++)
      for (let j = 0; j <= 60; j++) {
        const v = fn.f(c[0] - r + (2 * r * i) / 60, c[1] - r + (2 * r * j) / 60)
        if (Number.isFinite(v)) (lo = Math.min(lo, v)), (hi = Math.max(hi, v))
      }
    const g = (v: number) => (logH ? Math.log1p(Math.max(0, v - lo)) : v - lo)
    const k = H / (g(hi) || 1)
    return { z: (v: number) => k * g(v), dz: (v: number) => (logH ? k / (1 + Math.max(0, v - lo)) : k) }
  }, [fn, c, r, logH])
  const fd = useCallback((X: number, Y: number) => disp.z(fn.f(X / s + c[0], Y / s + c[1])), [disp, fn, s, c])
  const toD = (p: P2, lift = 0.03): V3 => [(p[0] - c[0]) * s, (p[1] - c[1]) * s, fd((p[0] - c[0]) * s, (p[1] - c[1]) * s) + lift]
  const iso = useMemo(() => {
    const g = sampleGrid(fd, -3, 3, -3, 3, 80)
    return Array.from({ length: 14 }, (_, i) => isoLines(g, H * ((i + 0.5) / 14) ** 1.5, -0.04))
  }, [fd])

  const reset = (start: P2) => {
    vel.current = [0, 0]
    setStatus(null)
    setPath([start])
  }
  const pathRef = useRef(path)
  pathRef.current = path
  const step = useCallback(() => {
    const p = pathRef.current
    const [x, y] = p[p.length - 1]
    const g: P2 = [fn.fx(x, y), fn.fy(x, y)]
    const eta = 10 ** lr
    const v: P2 = [beta * vel.current[0] - eta * g[0], beta * vel.current[1] - eta * g[1]]
    const nx: P2 = [x + v[0], y + v[1]]
    const st: Status | null = Math.hypot(...g) < 1e-5 ? 'converged' : p.length > 600 ? 'stopped' : !nx.every(Number.isFinite) || Math.max(Math.abs(nx[0] - c[0]), Math.abs(nx[1] - c[1])) > 1.5 * r ? 'diverged' : null
    if (st) return setStatus(st), setPlaying(false)
    vel.current = v
    pathRef.current = [...p, nx]
    setPath(pathRef.current)
  }, [fn, lr, beta, c, r])
  useEffect(() => {
    if (!playing) return
    const id = setInterval(step, 60)
    return () => clearInterval(id)
  }, [playing, step])

  const pick = (i: number) => {
    const P = PRESETS[i]
    setPreset(i)
    setExpr(P.expr)
    setLogH(P.log)
    setLr(P.lr)
    setPlaying(false)
    reset(P.start)
  }

  const cur = slices ? path[0] : path[path.length - 1]
  const f0 = fn.f(...cur)
  const g: P2 = [fn.fx(...cur), fn.fy(...cur)]
  const gn = Math.hypot(...g)
  const Pd = toD(cur, 0)
  const dd = disp.dz(f0)
  const tangentVec = (u: P2, len: number): V3 => [Pd[0] + u[0] * len, Pd[1] + u[1] * len, Pd[2] + (dd * (g[0] * u[0] + g[1] * u[1]) * len) / s]
  const u: P2 = gn > 1e-12 ? [g[0] / gn, g[1] / gn] : [0, 0]
  const inView = Math.abs(Pd[0]) < 6 && Math.abs(Pd[1]) < 6

  return (
    <>
      <Stage dim={3} camPos={[7.5, -9.5, 8]} target={[0, 0, 0.6]} label={slices ? T.sliceStage : T.stage}>
        <Surface f={fd} range={3} opacity={0.88} onClick={(e) => e.delta < 4 && (e.stopPropagation(), setPlaying(false), reset([e.point.x / s + c[0], e.point.y / s + c[1]]))} />
        {contours && iso.map((d, i) => <Segs key={i} data={d} color={C.guide} opacity={0.35} width={1} />)}
        {!slices && path.length > 1 && <Line points={path.map((p) => toD(p))} color={C.amber} lineWidth={3} />}
        {!slices && <Dots pts={path.slice(0, -1).map((p) => toD(p))} colors={C.amber} r={0.035} />}
        {inView && (
          <>
            <Dots pts={[toD(cur, 0.02)]} colors={C.white} r={slices ? 0.13 : 0.09} />
            {slices && [C.amber, C.pos].map((color, i) => {
              const dir: P2 = i ? [0, 1] : [1, 0]
              const curve = Array.from({ length: 101 }, (_, k) => {
                const v = c[i] + r * (k / 50 - 1)
                return toD(i ? [cur[0], v] : [v, cur[1]], 0.045)
              })
              if (!curve.every(p => p.every(Number.isFinite)) || !Number.isFinite(g[i])) return null
              return <group key={i}>
                <Line points={curve} color={color} lineWidth={3} />
                <Line points={[tangentVec(dir, -2.1), tangentVec(dir, 2.1)]} color={color} lineWidth={2} dashed dashSize={0.16} gapSize={0.1} transparent depthWrite={false} depthTest={false} renderOrder={2} />
                <Label position={[curve[95][0], curve[95][1], curve[95][2] + (i ? 0.7 : -0.75)]} color={color}><M>{`f_${i ? 'y' : 'x'}=${fmt(g[i])}`}</M></Label>
              </group>
            })}
            {!slices && tangent && gn > 1e-9 && (
              <>
                <PlaneQuad center={Pd} u={[0.55, 0, (dd * g[0] * 0.55) / s]} v={[0, 0.55, (dd * g[1] * 0.55) / s]} size={1} color={C.violet} opacity={0.3} />
                <Arrow from={Pd} to={tangentVec(u, 0.9)} color={C.neg} width={3} head={0.16} label={<M>{'\\nabla f'}</M>} />
                <Arrow from={Pd} to={tangentVec([-u[0], -u[1]], 0.9)} color={C.green} width={3} head={0.16} label={<M>{'-\\nabla f'}</M>} />
              </>
            )}
            <Line points={[[Pd[0], Pd[1], -0.04], Pd]} color={C.dim} lineWidth={1} dashed dashSize={0.06} gapSize={0.05} />
          </>
        )}
      </Stage>
      <Panel title={T.title} formula={slices ? '\\nabla f=(\\partial_x f,\\partial_y f)^\\top' : '\\mathbf{v}_{k+1} = \\beta\\mathbf{v}_k - \\eta\\nabla f(\\mathbf{x}_k),\\quad \\mathbf{x}_{k+1} = \\mathbf{x}_k + \\mathbf{v}_{k+1}' } hint={T.hint}>
        <Toggle label={T.slices} checked={slices} onChange={v => { setPlaying(false); setSlices(v) }} />
        {slices ? <Explainer id="optimization-slices" key="slices" content={T.slicePlain} actions={[
          () => { pick(PRESETS.findIndex(p => p.key === 'slide')); setContours(true); setBeta(0) },
        ]} /> : <Explainer
          id="optimization"
          content={T.plain}
          actions={[
            undefined,
            // Narrow bowl with η = 0.4: the y-step factor 1 − 6η = −1.4 overshoots and diverges.
            () => (pick(0), setLr(Math.log10(0.4))),
            // Saddle x² − y² + 0.15y⁴ started at y = 0 exactly: ∂f/∂y stays 0, so the ball converges to the saddle at the origin.
            () => (pick(4), reset([2, 0])),
          ]}
        />}
        {slices && <div role="status">({fmt(cur[0])}, {fmt(cur[1])}) · ∇f = ({fmt(g[0])}, {fmt(g[1])})</div>}
        <Section title={T.landscape}>
          <div className="flex flex-wrap gap-2xs">
            {PRESETS.map((p, i) => (
              <Button key={p.key} size="sm" aria-pressed={i === preset} onClick={() => pick(i)}>
                {T.presets[p.key]}
              </Button>
            ))}
          </div>
          <input
            value={expr}
            onChange={(e) => setExpr(e.target.value)}
            name="loss-expression"
            aria-label={T.exprName}
            aria-invalid={parsed.error}
            aria-describedby={parsed.error ? 'expr-error' : undefined}
            placeholder={T.exprPlaceholder}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            enterKeyHint="done"
            translate="no"
            className={cn('h-8 w-full rounded-md border bg-background px-xs font-mono transition-colors duration-150', parsed.error ? 'border-destructive' : 'border-input hover:border-muted-foreground')}
          />
          {parsed.error && <div id="expr-error" className="text-destructive">{T.exprError}</div>}
          <div className="math-scroll flex flex-col gap-2xs">
            <div><M>{`\\tfrac{\\partial f}{\\partial x} = ${fn.tex.dx}`}</M></div>
            <div><M>{`\\tfrac{\\partial f}{\\partial y} = ${fn.tex.dy}`}</M></div>
          </div>
          <Toggle label={T.logHeight} checked={logH} onChange={setLogH} />
        </Section>
          <MatrixInput
            label="\mathbf{x}_0 ="
            name={T.start}
            value={[path[0]]}
            onChange={([[x, y]]) => (setPlaying(false), reset([x, y]))}
            cellLabel={(_, j) => T.startCell(j ? 'y' : 'x')}
          />
        {!slices && <Section title={T.descent}>
          <SliderRow label={<Tx>{t.common.learningRate}</Tx>} name={t.common.learningRateName} value={lr} min={-3} max={0} onChange={setLr} format={(v) => (10 ** v).toPrecision(2)} />
          <SliderRow label={<Tx>{T.momentum}</Tx>} name={T.momentumName} value={beta} min={0} max={0.95} onChange={setBeta} />
          <div className="flex gap-xs">
            <Button variant="default" onClick={() => setPlaying(!playing)}>{playing ? <Pause /> : <Play />}{playing ? t.common.pause : t.common.run}</Button>
            <Button onClick={step}><StepForward />{t.common.step}</Button>
            <Button onClick={() => (setPlaying(false), reset(path[0]))}><RotateCcw />{t.common.reset}</Button>
          </div>
          <span role="status" className="sr-only">
            {status ? T.status[status] : ''}
          </span>
          {status && (
            <p aria-hidden className={cn('flex items-center gap-xs', status === 'diverged' && 'text-destructive')}>
              {status === 'diverged' ? <CircleAlert className="size-4 shrink-0" /> : <CircleCheck className="size-4 shrink-0 text-muted-foreground" />}
              {T.status[status]}
            </p>
          )}
          <Stats>
            <Stat label={T.iteration}>{path.length - 1}</Stat>
            <Stat label="f(xₖ)">{fmt(f0, 4)}</Stat>
            <Stat label="xₖ">({fmt(cur[0])}, {fmt(cur[1])})</Stat>
            <Stat label="‖∇f‖">{gn.toExponential(2)}</Stat>
          </Stats>
        </Section>}
        <Section title={T.linearization}>
          {!slices && <Toggle label={T.tangent} checked={tangent} onChange={setTangent} />}
          <Toggle label={T.contours} checked={contours} onChange={setContours} />
          <div className="math-scroll">
            <M>{`f(\\mathbf{x}) \\approx f(\\mathbf{x}_k) + J_f(\\mathbf{x}_k)(\\mathbf{x}-\\mathbf{x}_k),\\; J_f = \\begin{bmatrix}${fmt(g[0])} & ${fmt(g[1])}\\end{bmatrix}`}</M>
          </div>
          {!slices && <p className="text-muted-foreground">{T.explain}</p>}
        </Section>
      </Panel>
    </>
  )
}
