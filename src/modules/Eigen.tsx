import { useMemo, useState } from 'react'
import { Line } from '@react-three/drei'
import { Stage } from '@/components/Stage'
import { TriangleAlert } from 'lucide-react'
import { Arrow, Axes, Grid, Label, PointerPlane } from '@/components/three'
import { M, MatrixInput, Panel, PlayBar, Presets, Section, SliderRow, Stat, Stats, Swatch, Toggle } from '@/components/controls'
import { det, dot, eig, fmt, lerpMat, mulMV, norm, scale, texVec, to3, toMatrix4, type Mat, type Vec } from '@/lib/math'
import { C } from '@/lib/palette'

const PRESETS: { name: string; value: Mat }[] = [
  { name: 'Distinct', value: [[3, 1], [0, 2]] },
  { name: 'Symmetric', value: [[2, 1], [1, 2]] },
  { name: 'Shear', value: [[1, 1], [0, 1]] },
  { name: 'Rotation', value: [[0.8, -0.6], [0.6, 0.8]] },
  { name: 'Reflection', value: [[0, 1], [1, 0]] },
  { name: 'Negative λ', value: [[-1, 0.5], [0.5, 1.5]] },
]
const RING = 28
const EIG_C = [C.amber, C.violet]
const angle = (a: Vec, b: Vec) => {
  const c = dot(a, b) / (norm(a) * norm(b) || 1)
  return Math.acos(Math.min(1, Math.abs(c))) // 0 ⇔ parallel (either direction)
}

export default function Eigen() {
  const [A, setA] = useState<Mat>([[3, 1], [0, 2]])
  const [t, setT] = useState(1)
  const [probe, setProbe] = useState<Vec>([1.2, 1.6])
  const [drag, setDrag] = useState(false)
  const [ring, setRing] = useState(true)
  const At = useMemo(() => lerpMat(A, t), [A, t])
  const M4 = useMemo(() => toMatrix4(At), [At])
  const e = useMemo(() => eig(A), [A])
  const Av = mulMV(At, probe)
  const aligned = angle(probe, Av) < 0.035 && norm(Av) > 1e-6
  const lam = dot(Av, probe) / dot(probe, probe)
  const tr = A[0][0] + A[1][1]
  // Polar view of the probe: the keyboard alternative to dragging v on the canvas.
  const probeDeg = ((Math.atan2(probe[1], probe[0]) * 180) / Math.PI + 360) % 360
  const probeLen = norm(probe)
  const setPolar = (deg: number, r: number) => setProbe([r * Math.cos((deg * Math.PI) / 180), r * Math.sin((deg * Math.PI) / 180)])

  return (
    <>
      <Stage dim={2} extent={4} pan={false} label="2D view: eigenlines of A, a ring of test vectors and the probe vector v with its image A_t v">
        <Grid extent={10} opacity={0.08} />
        <Grid extent={10} matrix={M4} color={C.warp} opacity={0.18} />
        <Axes extent={10} opacity={0.3} />
        {!e.complex &&
          e.vectors.map((v, i) => (
            <group key={i}>
              <Line points={[to3(scale(v, -12)), to3(scale(v, 12))]} color={EIG_C[i]} lineWidth={2.5} transparent opacity={0.55} />
              <Arrow to={to3(scale(mulMV(At, v), 1.5))} color={EIG_C[i]} width={5} label={<M>{`\\lambda_${i + 1}=${fmt(e.values[i])}`}</M>} />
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
        {aligned && <Label position={[probe[0] * 0.5, probe[1] * 0.5 - 0.35, 0]} color={C.green}>on an eigenline ✓</Label>}
        <PointerPlane onDown={(p) => (setDrag(true), setProbe([p.x, p.y]))} onMove={(p) => drag && setProbe([p.x, p.y])} onUp={() => setDrag(false)} />
      </Stage>
      <Panel title="Eigenvalues & Eigenvectors" formula="A\mathbf{v} = \lambda\mathbf{v}\quad\Longleftrightarrow\quad \det(A-\lambda I)=0" hint="Click and drag anywhere to move v. Find the directions A only stretches.">
        <Section title="Matrix">
          <MatrixInput label="A =" value={A} onChange={setA} />
          <Presets items={PRESETS} onPick={setA} />
        </Section>
        <Section title="Animate">
          <PlayBar t={t} onChange={setT} />
          <Toggle label="Ring of test vectors" checked={ring} onChange={setRing} />
        </Section>
        <Section title="Characteristic polynomial">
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
            <p className="text-muted-foreground">
              Complex eigenvalues: A rotates every direction, so no real vector stays on its span. Watch the ring. Every arrow turns.
            </p>
          ) : (
            <div className="math-scroll flex gap-sm">
              {e.vectors.map((v, i) => (
                <M key={i}>{`\\mathbf{v}_${i + 1} = ${texVec(v)}`}</M>
              ))}
            </div>
          )}
          {!e.complex && Math.abs(Math.abs(dot(e.vectors[0], e.vectors[1])) - 1) < 1e-6 && (
            <p className="flex gap-xs"><TriangleAlert className="mt-[3px] size-4 shrink-0 text-muted-foreground" />Repeated eigenvalue with one eigen-direction: the matrix is defective (e.g. a shear).</p>
          )}
        </Section>
        <Section title="Probe vector">
          <SliderRow label={<>direction of <M>{'\\mathbf{v}'}</M></>} name="Probe direction" value={probeDeg} min={0} max={360} step={1} keyStep={1} onChange={(d) => setPolar(d, probeLen)} format={(d) => `${d.toFixed(0)}°`} />
          <SliderRow label={<>length <M>{'\\|\\mathbf{v}\\|'}</M></>} name="Probe length" value={probeLen} min={0.2} max={4} step={0.05} onChange={(r) => setPolar(probeDeg, r)} />
          <Stats>
            <Stat label="angle(v, A_t v)">{fmt((angle(probe, Av) * 180) / Math.PI, 1)}°</Stat>
            <Stat label="Rayleigh vᵀAv / vᵀv">{fmt(lam)}</Stat>
          </Stats>
          <span role="status" className="sr-only">
            {aligned ? `v is on an eigenline: A v = ${fmt(lam)} v` : ''}
          </span>
        </Section>
      </Panel>
    </>
  )
}
