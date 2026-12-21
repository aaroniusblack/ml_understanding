import { useMemo, useState } from 'react'
import { Line } from '@react-three/drei'
import { Stage } from '@/components/Stage'
import { TriangleAlert } from 'lucide-react'
import { Arrow, Axes, Grid, Label, PointerPlane } from '@/components/three'
import { Explainer, M, MatrixInput, Panel, PlayBar, Presets, Section, SliderRow, Stat, Stats, Swatch, Toggle, Tx } from '@/components/controls'
import { det, dot, eig, fmt, lerpMat, mulMV, norm, scale, texVec, to3, toMatrix4, type Mat, type Vec } from '@/lib/math'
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
