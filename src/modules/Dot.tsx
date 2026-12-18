import { useState, type ReactNode } from 'react'
import { Line } from '@react-three/drei'
import { Stage } from '@/components/Stage'
import { Arrow, Axes, Dots, Grid, Label, PlaneQuad, PointerPlane, Segs } from '@/components/three'
import { Explainer, M, MatrixInput, Panel, Presets, Section, Segmented, SliderRow, Stat, Stats, Tx } from '@/components/controls'
import { Button } from '@/components/ui/button'
import { add, dot, fmt, norm, normalize, num, scale, sub, to3, type V3, type Vec } from '@/lib/math'
import { angle, cosine, foot, project, shadow, signedDistance } from '@/lib/projection'
import { C } from '@/lib/palette'
import { useT } from '@/i18n'

type Dim = 2 | 3
type Mode = 'angle' | 'plane'

const DEG = 180 / Math.PI
const heading = (v: Vec) => ((Math.atan2(v[1], v[0]) * DEG) % 360 + 360) % 360
const polar = (deg: number, r: number): Vec => [r * Math.cos(deg / DEG), r * Math.sin(deg / DEG)]
const par = (x: number) => (x < 0 ? `(${num(x)})` : num(x))
const sumTex = (a: Vec, b: Vec) => a.map((x, i) => `${par(x)}\\cdot ${par(b[i])}`).join(' + ')
const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
/** Two unit vectors spanning the plane perpendicular to the unit vector u (3D). */
function perpBasis(u: Vec): [Vec, Vec] {
  const e = Math.abs(u[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0]
  const a = normalize(cross(u, e))
  return [a, cross(u, a)]
}
const pts = (...p: Vec[]) => p.flatMap((v) => to3(v))

function AngleScene({ x, y, dim }: { x: Vec; y: Vec; dim: Dim }) {
  const p = project(x, y)
  const r = sub(x, p)
  const yh = normalize(y)
  const th = angle(x, y)
  const xh = normalize(x)
  const e2 = normalize(sub(yh, scale(xh, dot(xh, yh))))
  const arc: V3[] = th === null || norm(e2) < 1e-9 ? [] : Array.from({ length: 33 }, (_, k) => to3(add(scale(xh, 0.6 * Math.cos((th * k) / 32)), scale(e2, 0.6 * Math.sin((th * k) / 32)))))
  // right-angle marker between the foot p and the origin
  const ys = scale(yh, Math.sign(dot(x, y)) || 1)
  const rh = normalize(r)
  const s = 0.2
  const marker = norm(r) > 0.3 && norm(p) > 0.3 ? pts(add(p, scale(rh, s)), add(add(p, scale(rh, s)), scale(ys, -s)), add(add(p, scale(rh, s)), scale(ys, -s)), add(p, scale(ys, -s))) : []
  return (
    <>
      {norm(y) > 1e-9 && <Segs data={pts(scale(yh, -12), scale(yh, 12))} color={C.dim} width={1} dashed />}
      <Arrow to={to3(y)} color={C.violet} width={3.5} label={<M>{'\\mathbf y'}</M>} />
      <Arrow to={to3(x)} color={C.pos} width={3.5} label={<M>{'\\mathbf x'}</M>} />
      <Arrow to={to3(p)} color={C.green} width={5} head={0.18} />
      {norm(p) > 0.3 && (
        <Label position={to3(add(scale(p, 0.5), scale(rh, -0.3)))} color={C.green}>
          <M>{'\\mathbf p'}</M>
        </Label>
      )}
      {norm(r) > 1e-6 && <Segs data={pts(x, p)} color={C.neg} width={2} dashed />}
      {marker.length > 0 && <Segs data={marker} color={C.guide} width={1.2} />}
      {arc.length > 1 && (
        <>
          <Line points={arc} color={C.guide} lineWidth={1.5} />
          <Label position={arc[16].map((v) => v * 1.45) as V3} color={C.guide}>
            <M>{'\\theta'}</M>
          </Label>
        </>
      )}
      {dim === 3 && <Dots pts={[[0, 0, 0]]} colors={C.white} r={0.05} />}
    </>
  )
}

function PlaneScene({ u, d, x0, dim }: { u: Vec; d: number; x0: Vec; dim: Dim }) {
  const c0 = scale(u, d)
  const f = foot(u, d, x0)!
  const dist = signedDistance(u, d, x0)!
  const color = Math.abs(dist) < 1e-9 ? C.white : dist > 0 ? C.pos : C.neg
  const along: Vec = dim === 2 ? [-u[1], u[0]] : perpBasis(u)[0]
  return (
    <>
      {dim === 2 ? (
        <Segs data={pts(sub(c0, scale(along, 12)), add(c0, scale(along, 12)))} color={C.white} width={2.5} />
      ) : (
        <PlaneQuad u={to3(perpBasis(u)[0])} v={to3(perpBasis(u)[1])} center={to3(c0)} size={2.2} color={C.violet} opacity={0.22} />
      )}
      <Label position={to3(add(c0, scale(along, dim === 2 ? 2.6 : 2))) } color={C.white}>
        <M>{'H'}</M>
      </Label>
      {Math.abs(d) > 1e-6 && <Segs data={pts([0, 0, 0], c0)} color={C.guide} width={1.5} dashed />}
      {Math.abs(d) > 0.3 && (
        <Label position={to3(add(scale(c0, 0.5), scale(along, 0.3)))} color={C.guide}>
          <M>{'d'}</M>
        </Label>
      )}
      <Arrow from={to3(c0)} to={to3(add(c0, u))} color={C.amber} width={3.5} label={<M>{'\\mathbf u'}</M>} />
      {Math.abs(dist) > 1e-6 && <Segs data={pts(x0, f)} color={color} width={2.5} />}
      <Dots pts={[to3(x0)]} colors={color} r={0.09} />
      <Label position={to3(add(x0, scale(along, 0.45)))} color={color}>
        <M>{'\\mathbf x_0'}</M>
      </Label>
    </>
  )
}

export default function Dot() {
  const t = useT()
  const T = t.dot
  const [mode, setMode] = useState<Mode>('angle')
  const [dim, setDim] = useState<Dim>(2)
  const [xs, setXs] = useState<Record<Dim, Vec>>({ 2: [1, 2], 3: [1, 2, 3] })
  const [ys, setYs] = useState<Record<Dim, Vec>>({ 2: [2, 0], 3: [4, 0, -1] })
  const [us, setUs] = useState<Record<Dim, Vec>>({ 2: [0.6, 0.8], 3: [0, 0, 1] })
  const [ds, setDs] = useState<Record<Dim, number>>({ 2: 2, 3: 1 })
  const [x0s, setX0s] = useState<Record<Dim, Vec>>({ 2: [3, 1], 3: [1, 1, 2] })
  const [drag, setDrag] = useState(false)

  const x = xs[dim]
  const y = ys[dim]
  const setX = (v: Vec) => setXs({ ...xs, [dim]: v })
  const setY = (v: Vec) => setYs({ ...ys, [dim]: v })
  const plane = mode === 'plane'
  const uRaw = us[dim]
  const u = norm(uRaw) > 1e-9 ? normalize(uRaw) : null
  const d = ds[dim]
  const x0 = x0s[dim]
  const setX0 = (v: Vec) => setX0s({ ...x0s, [dim]: v })

  const angle2 = (nx: Vec, ny: Vec) => (setMode('angle'), setDim(2), setXs({ ...xs, 2: nx }), setYs({ ...ys, 2: ny }))
  const plane2 = (p: Vec) => (setMode('plane'), setDim(2), setUs({ ...us, 2: [0.6, 0.8] }), setDs({ ...ds, 2: 2 }), setX0s({ ...x0s, 2: p }))
  const slide6 = () => (setMode('angle'), setDim(3), setXs({ ...xs, 3: [1, 2, 3] }), setYs({ ...ys, 3: [4, 0, -1] }))
  const move = (p: { x: number; y: number }) => (plane ? setX0([p.x, p.y]) : setX([p.x, p.y]))

  const c = cosine(x, y)
  const th = angle(x, y)
  const sh = shadow(x, y)
  const xy = dot(x, y)
  const dist = u && signedDistance(u, d, x0)
  const side = dist === null ? 'on' : Math.abs(dist) < 1e-9 ? 'on' : dist > 0 ? 'pos' : 'neg'
  const vecInput = (label: string, name: string, v: Vec, set: (v: Vec) => void, aside?: ReactNode) => (
    <div className="flex items-center gap-xs">
      <div className="min-w-0 flex-1">
        <MatrixInput label={label} name={name} value={[v]} onChange={([r]) => set(r)} cellLabel={(_, j) => `${name}${j + 1}`} />
      </div>
      {aside}
    </div>
  )
  const modeSwitch = (
    <Section title={t.common.mode}>
      <Segmented label={t.common.mode} value={mode} onChange={setMode} options={[{ value: 'angle', label: T.modes.angle }, { value: 'plane', label: T.modes.plane }]} />
      <Segmented label={t.common.dimension} value={dim} onChange={setDim} options={[{ value: 2, label: '2D' }, { value: 3, label: '3D' }]} />
    </Section>
  )

  return (
    <>
      <Stage dim={dim} extent={4.5} pan={false} camPos={[7, -10, 7]} target={[0.8, 0.5, 0.8]} label={T.stage(dim, plane)}>
        {dim === 2 ? <Grid extent={10} opacity={0.1} /> : <Grid extent={3} opacity={0.12} />}
        <Axes dim={dim} extent={dim === 2 ? 10 : 3} opacity={0.35} />
        {plane ? u && <PlaneScene u={u} d={d} x0={x0} dim={dim} /> : <AngleScene x={x} y={y} dim={dim} />}
        {dim === 2 && <PointerPlane onDown={(p) => (setDrag(true), move(p))} onMove={(p) => drag && move(p)} onUp={() => setDrag(false)} />}
      </Stage>
      {plane ? (
        <Panel title={t.app.titles.dot} formula="H = \{\mathbf x : \mathbf u^\top\mathbf x = d\},\quad \delta(\mathbf x_0) = \mathbf u^\top\mathbf x_0 - d" hint={dim === 2 ? T.hint.plane : T.hint.orbit}>
          <Explainer key="plane" id="dot-plane" content={T.planePlain} actions={[() => plane2([3, 1]), () => plane2([1, 1])]} />
          {modeSwitch}
          <Section title={T.plane}>
            {dim === 2 ? (
              <SliderRow label={<Tx>{T.normal}</Tx>} name={T.normalName} value={heading(uRaw)} min={0} max={359} step={1} keyStep={1} onChange={(v) => setUs({ ...us, 2: polar(v, 1) })} format={(v) => `${v.toFixed(0)}°`} />
            ) : (
              vecInput('\\mathbf u =', 'u', uRaw, (v) => setUs({ ...us, 3: v }))
            )}
            <SliderRow label={<Tx>{T.offset}</Tx>} name={T.offsetName} value={d} min={-3} max={3} step={0.1} onChange={(v) => setDs({ ...ds, [dim]: v })} />
            {u && (
              <div className="math-scroll">
                <M>{`\\mathbf u = (${u.map((v) => fmt(v)).join(', ')})^\\top,\\quad \\|\\mathbf u\\| = 1`}</M>
              </div>
            )}
            <p className="text-muted-foreground">{T.unit}</p>
          </Section>
          <Section title={T.point}>
            {vecInput('\\mathbf x_0 =', 'x0', x0, setX0)}
            <Presets items={[{ name: T.presets.example, value: 0 }]} onPick={() => plane2([3, 1])} />
          </Section>
          <Section title={T.readouts}>
            {u && dist !== null && (
              <>
                <div className="math-scroll">
                  <M>{`\\delta(\\mathbf x_0) = \\mathbf u^\\top\\mathbf x_0 - d = ${sumTex(u, x0)} - ${par(d)} = ${fmt(dist)}`}</M>
                </div>
                <Stats cols={3}>
                  <Stat label="uᵀx₀">{fmt(dot(u, x0))}</Stat>
                  <Stat label={T.distance}>{fmt(dist)}</Stat>
                  <Stat label={T.side}>{T.sides[side]}</Stat>
                </Stats>
              </>
            )}
            <p role="status" className="sr-only">
              {dist === null ? '' : T.sideStatus(side, fmt(Math.abs(dist)))}
            </p>
          </Section>
        </Panel>
      ) : (
        <Panel title={t.app.titles.dot} formula="\mathbf x^\top\mathbf y = \sum_{j=1}^{p} x_j y_j = \|\mathbf x\|\,\|\mathbf y\|\cos\theta" hint={dim === 2 ? T.hint.angle : T.hint.orbit}>
          <Explainer key="angle" id="dot" content={T.plain} actions={[() => angle2([1, 2], [2, 0]), () => angle2([1, 2], [4, 0]), slide6]} />
          {modeSwitch}
          <Section title={T.vectors}>
            {vecInput('\\mathbf x =', 'x', x, setX)}
            {vecInput('\\mathbf y =', 'y', y, setY, <Button size="sm" disabled={norm(y) < 1e-9} onClick={() => setY(normalize(y))}>{T.normalize}</Button>)}
            {dim === 2 && <SliderRow label={<Tx>{T.direction}</Tx>} name={T.directionName} value={heading(x)} min={0} max={359} step={1} keyStep={1} onChange={(v) => setX(polar(v, norm(x) || 1))} format={(v) => `${v.toFixed(0)}°`} />}
            <Presets
              items={[{ name: T.presets.start, value: 0 }, { name: T.presets.right, value: 1 }, { name: T.presets.slide, value: 2 }]}
              onPick={(k) => (k === 0 ? angle2([1, 2], [2, 0]) : k === 1 ? angle2([0, 2], [2, 0]) : slide6())}
            />
          </Section>
          <Section title={T.readouts}>
            <div className="math-scroll">
              <M>{`\\mathbf x^\\top\\mathbf y = ${sumTex(x, y)} = ${num(xy)}`}</M>
            </div>
            <Stats cols={3}>
              <Stat label="xᵀy">{fmt(xy)}</Stat>
              <Stat label="‖x‖">{fmt(norm(x))}</Stat>
              <Stat label="‖y‖">{fmt(norm(y))}</Stat>
              <Stat label={T.angle}>{th === null ? '—' : `${fmt(th * DEG, 1)}°`}</Stat>
              <Stat label="cos θ">{c === null ? '—' : fmt(c)}</Stat>
              <Stat label={T.shadow}>{sh === null ? '—' : fmt(sh)}</Stat>
            </Stats>
            <p role="status" className="text-muted-foreground">
              {c === null ? T.zero : Math.abs(xy) < 1e-9 ? T.perpendicular : ''}
            </p>
          </Section>
        </Panel>
      )}
    </>
  )
}
