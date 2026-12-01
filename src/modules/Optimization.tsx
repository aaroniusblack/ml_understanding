import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Line } from '@react-three/drei'
import { derivative, parse } from 'mathjs'
import { CircleAlert, CircleCheck, Pause, Play, RotateCcw, StepForward } from 'lucide-react'
import { Stage } from '@/components/Stage'
import { Arrow, Dots, PlaneQuad, Segs, Surface } from '@/components/three'
import { M, MatrixInput, Panel, Section, SliderRow, Stat, Stats, Toggle } from '@/components/controls'
import { Button } from '@/components/ui/button'
import { fmt, type V3 } from '@/lib/math'
import { isoLines, sampleGrid } from '@/lib/contour'
import { C } from '@/lib/palette'
import { cn } from '@/lib/utils'

interface Preset { name: string; expr: string; c: [number, number]; r: number; start: [number, number]; log: boolean; lr: number }
const PRESETS: Preset[] = [
  { name: 'Narrow bowl', expr: '0.3*x^2 + 3*y^2', c: [0, 0], r: 3, start: [-2.7, 1.4], log: false, lr: -0.6 },
  { name: 'Rosenbrock', expr: '(1 - x)^2 + 10*(y - x^2)^2', c: [0, 1], r: 2.2, start: [-1.6, 2.6], log: true, lr: -2.4 },
  { name: 'Himmelblau', expr: '((x^2 + y - 11)^2 + (x + y^2 - 7)^2) / 20', c: [0, 0], r: 5, start: [-0.3, -0.6], log: true, lr: -1.3 },
  { name: 'Bumpy', expr: 'sin(1.5*x)*cos(1.5*y) + 0.1*(x^2 + y^2)', c: [0, 0], r: 3, start: [2.3, 1.9], log: false, lr: -0.6 },
  { name: 'Saddle', expr: 'x^2 - y^2 + 0.15*y^4', c: [0, 0], r: 2.6, start: [2.2, 0.02], log: false, lr: -1 },
]
const H = 2.8 // display height of the landscape
type P2 = [number, number]

function compile(expr: string) {
  const node = parse(expr)
  const dx = derivative(node, 'x')
  const dy = derivative(node, 'y')
  const [f, fx, fy] = [node, dx, dy].map((n) => {
    const c = n.compile()
    return (x: number, y: number) => Number(c.evaluate({ x, y }))
  })
  if (!Number.isFinite(f(0.31, 0.27))) throw new Error('f must be a real function of x and y')
  return { f, fx, fy, tex: { f: node.toTex(), dx: dx.toTex(), dy: dy.toTex() } }
}

export default function Optimization() {
  const [preset, setPreset] = useState(0)
  const [expr, setExpr] = useState(PRESETS[0].expr)
  const [logH, setLogH] = useState(PRESETS[0].log)
  const [lr, setLr] = useState(PRESETS[0].lr) // log10 η
  const [status, setStatus] = useState<string | null>(null)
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
      return { fn: good.current, error: null }
    } catch (e) {
      return { fn: good.current, error: (e as Error).message }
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
    const st = Math.hypot(...g) < 1e-5 ? 'Converged: ‖∇f‖ ≈ 0' : p.length > 600 ? 'Stopped after 600 steps' : !nx.every(Number.isFinite) || Math.max(Math.abs(nx[0] - c[0]), Math.abs(nx[1] - c[1])) > 1.5 * r ? 'Diverged: the step overshot, so lower η' : null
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

  const cur = path[path.length - 1]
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
      <Stage dim={3} camPos={[7.5, -9.5, 8]} target={[0, 0, 0.6]} label="3D loss landscape f(x, y) with the gradient descent path and tangent plane">
        <Surface f={fd} range={3} opacity={0.88} onClick={(e) => e.delta < 4 && (e.stopPropagation(), setPlaying(false), reset([e.point.x / s + c[0], e.point.y / s + c[1]]))} />
        {contours && iso.map((d, i) => <Segs key={i} data={d} color={C.guide} opacity={0.35} width={1} />)}
        {path.length > 1 && <Line points={path.map((p) => toD(p))} color={C.amber} lineWidth={3} />}
        <Dots pts={path.slice(0, -1).map((p) => toD(p))} colors={C.amber} r={0.035} />
        {inView && (
          <>
            <Dots pts={[toD(cur, 0.02)]} colors={C.white} r={0.09} />
            {tangent && gn > 1e-9 && (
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
      <Panel title="Gradients & Nonlinear Optimization" formula="\mathbf{v}_{k+1} = \beta\mathbf{v}_k - \eta\nabla f(\mathbf{x}_k),\quad \mathbf{x}_{k+1} = \mathbf{x}_k + \mathbf{v}_{k+1}" hint="Click on the landscape to place a starting point">
        <Section title="Loss landscape">
          <div className="flex flex-wrap gap-2xs">
            {PRESETS.map((p, i) => (
              <Button key={p.name} size="sm" aria-pressed={i === preset} onClick={() => pick(i)}>
                {p.name}
              </Button>
            ))}
          </div>
          <input
            value={expr}
            onChange={(e) => setExpr(e.target.value)}
            name="loss-expression"
            aria-label="Loss function f(x, y)"
            aria-invalid={!!parsed.error}
            aria-describedby={parsed.error ? 'expr-error' : undefined}
            placeholder="e.g. x^2 + 3*y^2…"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            enterKeyHint="done"
            translate="no"
            className={cn('h-8 w-full rounded-md border bg-background px-xs font-mono transition-colors duration-150', parsed.error ? 'border-destructive' : 'border-input hover:border-muted-foreground')}
          />
          {parsed.error && <div id="expr-error" className="text-destructive">{parsed.error}. Use x and y, e.g. x^2 + 3*y^2.</div>}
          <div className="math-scroll flex flex-col gap-2xs">
            <div><M>{`\\tfrac{\\partial f}{\\partial x} = ${fn.tex.dx}`}</M></div>
            <div><M>{`\\tfrac{\\partial f}{\\partial y} = ${fn.tex.dy}`}</M></div>
          </div>
          <Toggle label="Logarithmic height" checked={logH} onChange={setLogH} />
        </Section>
        <Section title="Gradient descent">
          <SliderRow label={<>learning rate <M>{'\\eta'}</M></>} name="Learning rate η" value={lr} min={-3} max={0} onChange={setLr} format={(v) => (10 ** v).toPrecision(2)} />
          <SliderRow label={<>momentum <M>{'\\beta'}</M></>} name="Momentum β" value={beta} min={0} max={0.95} onChange={setBeta} />
          <MatrixInput
            label="\mathbf{x}_0 ="
            name="Start point"
            value={[path[0]]}
            onChange={([[x, y]]) => (setPlaying(false), reset([x, y]))}
            cellLabel={(_, j) => `Start point ${j ? 'y' : 'x'}₀`}
          />
          <div className="flex gap-xs">
            <Button variant="default" onClick={() => setPlaying(!playing)}>{playing ? <Pause /> : <Play />}{playing ? 'Pause' : 'Run'}</Button>
            <Button onClick={step}><StepForward />Step</Button>
            <Button onClick={() => (setPlaying(false), reset(path[0]))}><RotateCcw />Reset</Button>
          </div>
          <span role="status" className="sr-only">
            {status ?? ''}
          </span>
          {status && (
            <p aria-hidden className={cn('flex items-center gap-xs', status.startsWith('Div') && 'text-destructive')}>
              {status.startsWith('Div') ? <CircleAlert className="size-4 shrink-0" /> : <CircleCheck className="size-4 shrink-0 text-muted-foreground" />}
              {status}
            </p>
          )}
          <Stats>
            <Stat label="iteration k">{path.length - 1}</Stat>
            <Stat label="f(xₖ)">{fmt(f0, 4)}</Stat>
            <Stat label="xₖ">({fmt(cur[0])}, {fmt(cur[1])})</Stat>
            <Stat label="‖∇f‖">{gn.toExponential(2)}</Stat>
          </Stats>
        </Section>
        <Section title="Local linearization">
          <Toggle label="Tangent plane & gradient" checked={tangent} onChange={setTangent} />
          <Toggle label="Contours" checked={contours} onChange={setContours} />
          <div className="math-scroll">
            <M>{`f(\\mathbf{x}) \\approx f(\\mathbf{x}_k) + J_f(\\mathbf{x}_k)(\\mathbf{x}-\\mathbf{x}_k),\\; J_f = \\begin{bmatrix}${fmt(g[0])} & ${fmt(g[1])}\\end{bmatrix}`}</M>
          </div>
          <p className="text-muted-foreground">
            The gradient is perpendicular to the contours and points uphill on the tangent plane. If η is too large, the steps zig-zag across narrow valleys or diverge. Momentum smooths the zig-zag.
          </p>
        </Section>
      </Panel>
    </>
  )
}
