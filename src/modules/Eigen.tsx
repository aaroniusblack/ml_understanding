import { type ReactNode, useMemo, useState } from 'react'
import { Line } from '@react-three/drei'
import { Stage } from '@/components/Stage'
import { TriangleAlert } from 'lucide-react'
import { Arrow, Dots, Axes, Grid, Label, PointerPlane } from '@/components/three'
import { Explainer, M, MatrixInput, Panel, Segmented, PlayBar, Presets, Section, SliderRow, Stat, Stats, Swatch, Toggle, Tx } from '@/components/controls'
import { Button } from '@/components/ui/button'
import { directionPreset, projectDirection } from '@/lib/pca'
import { ellipse, powerStep, spectralPower } from '@/lib/spectral'
import { texMat, identity, normalize, det, dot, eig, fmt, lerpMat, mulMV, norm, scale, texVec, to3, toMatrix4, type Mat, type Vec } from '@/lib/math'
import { slide, symmetricSlide } from '@/lib/eigenExamples'
import { C } from '@/lib/palette'
import { useT } from '@/i18n'
import type { Dict } from '@/i18n/en'

const PRESETS: { key: keyof Dict['eigen']['presets']; value: Mat }[] = [
  { key: 'slide', value: slide },
  { key: 'symmetricSlide', value: symmetricSlide },
  { key: 'distinct', value: [[3, 1], [0, 2]] },
  { key: 'symmetric', value: [[2, 1], [1, 2]] },
  { key: 'shear', value: [[1, 1], [0, 1]] },
  { key: 'rotation', value: [[0.8, -0.6], [0.6, 0.8]] },
  { key: 'reflection', value: [[0, 1], [1, 0]] },
  { key: 'negative', value: [[-1, 0.5], [0.5, 1.5]] },
]
const RING = 28
const EIG_C = [C.amber, C.violet]
const angle = (a: Vec, b: Vec) => {
  const c = dot(a, b) / (norm(a) * norm(b) || 1)
  return Math.acos(Math.min(1, Math.abs(c))) // 0 ⇔ parallel (either direction)
}

export default function Eigen() {
  const t = useT()
  const T = t.eigen
  const [mode, setMode] = useState<'lines' | 'power' | 'cov'>('lines')
  const modes = <div className="shrink-0 text-label [&_button]:flex-auto"><Segmented label={t.common.mode} value={mode} onChange={setMode} options={[
    { value: 'lines', label: T.lines }, { value: 'power', label: T.iteration }, { value: 'cov', label: T.cov },
  ]} /></div>
  const [A, setA] = useState<Mat>([[3, 1], [0, 2]])
  const [tt, setT] = useState(1)
  const [probe, setProbe] = useState<Vec>([1.2, 1.6])
  const [drag, setDrag] = useState(false)
  const [ring, setRing] = useState(true)
  const [reset, setReset] = useState(0)
  function setup(matrix: Mat, v: Vec = [1.2, 1.6]) {
    setReset(n => n + 1)
    setA(matrix)
    setT(1)
    setRing(true)
    setProbe(v)
  }
  const At = useMemo(() => lerpMat(A, tt), [A, tt])
  const M4 = useMemo(() => toMatrix4(At), [At])
  const e = useMemo(() => eig(A, A[0][1] === A[1][0]), [A])
  const Av = mulMV(At, probe)
  const aligned = angle(probe, Av) < 0.035 && norm(Av) > 1e-6
  const lam = dot(Av, probe) / dot(probe, probe)
  const tr = A[0][0] + A[1][1]
  // Polar view of the probe: the keyboard alternative to dragging v on the canvas.
  const probeDeg = ((Math.atan2(probe[1], probe[0]) * 180) / Math.PI + 360) % 360
  const probeLen = norm(probe)
  const setPolar = (deg: number, r: number) => setProbe([r * Math.cos((deg * Math.PI) / 180), r * Math.sin((deg * Math.PI) / 180)])

  // Reserve room for the lecture probe (2, 1) and the label at its image.
  const lecture = A === slide || A === symmetricSlide
  const zoom = lecture ? 2.6 / Math.max(...mulMV(A, [2, 1])) : 1
  if (mode === 'power') return <Iteration modes={modes} />
  if (mode === 'cov') return <Covariance modes={modes} />
  return (
    <>
      <Stage frameloop="demand" dim={2} extent={4} pan={false} label={T.stage}>
        <group scale={zoom}>
          <Grid extent={30} opacity={0.15} />
          <Grid extent={10} matrix={M4} color={C.warp} opacity={0.18} />
          <Axes extent={30} opacity={0.3} />
          {!e.complex &&
            e.vectors.map((v, i) => (
              <group key={i}>
                <Line points={[to3(scale(v, -12 / zoom)), to3(scale(v, 12 / zoom))]} color={EIG_C[i]} lineWidth={2.5} transparent opacity={0.55} />
                <Arrow to={to3(scale(mulMV(At, v), 1.5))} color={EIG_C[i]} width={5} label={!lecture && <M>{`\\lambda_${i + 1}=${fmt(e.values[i])}`}</M>} />
                {lecture && <Label position={to3(scale(v, (v[0] > 0 ? -2.3 : 2.3) / zoom))} color={EIG_C[i]}>
                  <span className="bg-background px-2xs"><M>{`\\lambda_${i + 1}=${fmt(e.values[i])}`}</M></span>
                </Label>}
              </group>
            ))}
          {ring &&
            Array.from({ length: RING }, (_, k) => {
              const u = [Math.cos((2 * Math.PI * k) / RING) * 1.5, Math.sin((2 * Math.PI * k) / RING) * 1.5]
              const w = mulMV(At, u)
              const on = angle(u, w) < 0.06
              return <Arrow key={k} to={to3(w)} color={on ? C.amber : C.dim} width={on ? 2.5 : 1.2} head={0.14} opacity={on ? 1 : 0.65} />
            })}
          <Arrow to={to3(probe)} color={C.white} width={2} dashed label={<M>{'\\mathbf{v}'}</M>} />
          <Arrow to={to3(Av)} color={aligned ? C.green : C.neg} width={4} label={<M>{aligned ? `A\\mathbf{v}=${fmt(lam)}\\,\\mathbf{v}` : 'A_t\\mathbf{v}'}</M>} />
          <mesh position={to3(probe)}>
            <circleGeometry args={[0.13, 24]} />
            <meshBasicMaterial color={drag ? C.amber : C.white} />
          </mesh>
          {aligned && !lecture && <Label position={[probe[0] * 0.5, probe[1] * 0.5 - 0.35, 0]} color={C.green}>{T.onLine}</Label>}
        </group>
        <PointerPlane onDown={(p) => (setDrag(true), setProbe([p.x / zoom, p.y / zoom]))} onMove={(p) => drag && setProbe([p.x / zoom, p.y / zoom])} onUp={() => setDrag(false)} />
      </Stage>
      <Panel title={t.app.titles.eigen} formula="A\mathbf{v} = \lambda\mathbf{v}\quad\Longleftrightarrow\quad \det(A-\lambda I)=0" hint={T.hint}>
        {modes}
        <Explainer
          id="eigen"
          content={T.plain}
          actions={[() => setup(slide, [2, 1]), () => setup(symmetricSlide, [2, 1]), () => setup(PRESETS.find(p => p.key === 'rotation')!.value)]}
        />
        <Section title={t.common.matrix}>
          <MatrixInput label="A =" value={A} onChange={setA} />
          <Presets items={PRESETS.map((p) => ({ name: T.presets[p.key], value: p.value }))} onPick={matrix => setup(matrix, matrix === slide || matrix === symmetricSlide ? [2, 1] : undefined)} />
        </Section>
        <Section title={t.common.animate}>
          <PlayBar key={reset} t={tt} onChange={setT} />
          <Toggle label={T.ring} checked={ring} onChange={setRing} />
        </Section>
        <Section title={T.charPoly}>
          <div className="math-scroll">
            <M>{`\\lambda^2 - ${fmt(tr)}\\,\\lambda + ${fmt(det(A))} = 0`}</M>
          </div>
          <Stats>
            {e.values.map((v, i) => (
              <Stat key={i} label={<><Swatch color={EIG_C[i]} />λ{i + 1}</>}>
                {fmt(v)}
                {Math.abs(e.imag[i]) > 1e-9 && ` ${e.imag[i] > 0 ? '+' : '−'} ${fmt(Math.abs(e.imag[i]))}i`}
              </Stat>
            ))}
          </Stats>
          {e.complex ? (
            <p className="text-muted-foreground">{T.complex}</p>
          ) : (
            <div className="math-scroll flex gap-sm">
              {e.vectors.map((v, i) => (
                <M key={i}>{`\\mathbf{v}_${i + 1} = ${texVec(v)}`}</M>
              ))}
            </div>
          )}
          {!e.complex && Math.abs(Math.abs(dot(e.vectors[0], e.vectors[1])) - 1) < 1e-6 && (
            <p className="flex gap-xs"><TriangleAlert className="mt-[3px] size-4 shrink-0 text-muted-foreground" />{T.defective}</p>
          )}
        </Section>
        <Section title={T.probe}>
          <SliderRow label={<Tx>{T.direction}</Tx>} name={T.directionName} value={probeDeg} min={0} max={360} step={1} keyStep={1} onChange={(d) => setPolar(d, probeLen)} format={(d) => `${d.toFixed(0)}°`} />
          <SliderRow label={<Tx>{T.length}</Tx>} name={T.lengthName} value={probeLen} min={0.2} max={4} step={0.05} onChange={(r) => setPolar(probeDeg, r)} />
          <Stats>
            <Stat label={T.angle}>{fmt((angle(probe, Av) * 180) / Math.PI, 1)}°</Stat>
            <Stat label={T.rayleigh}>{fmt(lam)}</Stat>
          </Stats>
          <span role="status" className="sr-only">
            {e.complex ? T.complex : e.values.map((v, i) => `λ${i + 1} = ${fmt(v)}`).join(', ')} {aligned && T.status(fmt(lam))}
          </span>
        </Section>
      </Panel>
    </>
  )
}

function Iteration({ modes }: { modes: ReactNode }) {
  const t = useT()
  const T = t.eigen
  const [A, setA] = useState(symmetricSlide)
  const [start, setStart] = useState([1, 0])
  const [x, setX] = useState(start)
  const [steps, setSteps] = useState(0)
  function setup(matrix: Mat, v: Vec) {
    setA(matrix)
    setStart(v)
    setX(v)
    setSteps(0)
  }
  const { axis, ratio, angle, next } = powerStep(A, x)
  return <>
    <Stage dim={2} extent={1.45} label={T.powerStage} frameloop="demand">
      <Axes extent={3} opacity={0.35} />
      <Line points={ellipse(identity(2)).map(to3)} color={C.guide} />
      <Line points={[-2, 2].map(k => to3(scale(axis, k)))} color={C.amber} lineWidth={2} />
      {next && <Arrow to={to3(next)} width={6} color={C.pos} />}
      <Arrow to={to3(x)} width={3} color={C.white} />
    </Stage>
    <Panel title={t.app.titles.eigen} formula="x_{k+1}=Ax_k/\|Ax_k\|" hint={T.powerHint}>
      {modes}
      <Explainer id="eigen-power" content={T.iterationPlain} actions={[
        () => setup(symmetricSlide, [1, 0]),
        () => setup(symmetricSlide, normalize([-1, 2])),
        () => setup([[-3, 0], [0, 1]], normalize([1, 1])),
      ]} />
      <Section title={T.iteration}>
        <Button disabled={!next} onClick={() => { if (next) { setX(next); setSteps(steps + 1) } }}>{T.apply}</Button>
        <div role="status">
          <Stats>
            <Stat label={T.steps}>{steps}</Stat>
            <Stat label={T.target}>{angle === null ? '—' : fmt(angle, 3) + '°'}</Stat>
            <Stat label="|λ₂ / λ₁|">{ratio === null ? '—' : fmt(ratio, 3)}</Stat>
            <Stat label="‖x‖">{fmt(norm(x))}</Stat>
          </Stats>
          <div className="math-scroll"><M>{`A=${texMat(A)},\\quad x_{${steps}}=${texVec(x, 3)}`}</M></div>
        </div>
        <SliderRow label={T.start} value={Math.atan2(start[1], start[0]) * 180 / Math.PI} min={0} max={180} step={1} keyStep={1}
          format={n => fmt(n, 1) + '°'} onChange={n => setup(A, [Math.cos(n * Math.PI / 180), Math.sin(n * Math.PI / 180)])} />
      </Section>
    </Panel>
  </>
}

function Covariance({ modes }: { modes: ReactNode }) {
  const t = useT()
  const T = t.eigen
  const [axis, setAxis] = useState(0)
  const { X, S, vectors, values } = directionPreset(false)
  const { projected, scores } = projectDirection({ X, S }, axis ? 135 : 45)
  return <>
    <Stage dim={2} extent={2.3} label={T.covStage} frameloop="demand">
      <Grid extent={6} opacity={0.25} />
      <Axes extent={5} opacity={0.35} />
      <Line points={ellipse(spectralPower(S, 0.5)).map(to3)} color={C.pos} lineWidth={2} />
      {vectors.map((q, i) => <group key={i}>
        <Line points={[-3, 3].map(k => to3(scale(q, k)))} color={EIG_C[i]} lineWidth={axis === i ? 2 : 1} />
        <Arrow to={to3(scale(q, Math.sqrt(values[i])))} color={EIG_C[i]} width={4} />
        <Label position={to3(scale(q, 1.9))} color={EIG_C[i]}><span className="bg-background px-2xs"><M>{`q_${i + 1}`}</M></span></Label>
      </group>)}
      {X.map((x, i) => <Line key={i} points={[to3(x), to3(projected[i])]} color={C.guide} dashed dashSize={0.06} gapSize={0.04} />)}
      <Dots pts={X.map(to3)} colors={C.white} r={0.065} />
      <Dots pts={projected.map(to3)} colors={EIG_C[axis]} r={0.045} />
    </Stage>
    <Panel title={t.app.titles.eigen} formula="\Sigma=X^\top X/n,\quad q_j^\top\Sigma q_j=\lambda_j" hint={T.covHint}>
      {modes}
      <Explainer id="eigen-cov" content={T.covPlain} actions={[() => setAxis(0), () => setAxis(1)]} />
      <Section title={T.axis}>
        <Segmented label={T.axis} value={axis} onChange={setAxis} options={values.map((v, i) => ({ value: i, label: <><Swatch color={EIG_C[i]} />q{i + 1} · λ = {fmt(v)}</> }))} />
        <div role="status"><Stats>
          <Stat label={T.variance}>{fmt(dot(scores, scores) / X.length)}</Stat>
          <Stat label={T.radius}>{fmt(Math.sqrt(values[axis]), 3)}</Stat>
        </Stats></div>
        <M>{`\\Sigma=${texMat(S)},\\quad q_${axis + 1}=${texVec(vectors[axis])}`}</M>
        <M>{`\\tfrac1n\\sum_i(x_i^\\top q_${axis + 1})^2=\\lambda_${axis + 1}`}</M>
      </Section>
    </Panel>
  </>
}
