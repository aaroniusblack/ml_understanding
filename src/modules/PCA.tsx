import { useMemo, useState } from 'react'
import { Matrix, covariance } from 'ml-matrix'
import { Line } from '@react-three/drei'
import { Shuffle } from 'lucide-react'
import { Stage } from '@/components/Stage'
import { Arrow, Axes, Dots, PlaneQuad, Segs } from '@/components/three'
import { Bar, M, Panel, PlayBar, Section, Segmented, SliderRow, Swatch } from '@/components/controls'
import { Button } from '@/components/ui/button'
import { add, dot, eig, fmt, lerpV, mulMV, rng, rot3, scale, sub, texMat, toMatrix4, to3, type Vec } from '@/lib/math'
import { C } from '@/lib/palette'

const N = 500
const PC_C = [C.amber, C.pos, C.neg]

export default function PCA() {
  const [sig, setSig] = useState([1.8, 0.8, 0.3])
  const [yaw, setYaw] = useState(0.6)
  const [pitch, setPitch] = useState(0.5)
  const [seed, setSeed] = useState(1)
  const [k, setK] = useState<1 | 2>(2)
  const [t, setT] = useState(0)

  const X = useMemo(() => {
    const r = rng(seed)
    const R = rot3(yaw, pitch)
    return Array.from({ length: N }, () => add(mulMV(R, sig.map((s) => s * r.n())), [0.3, -0.2, 0.4]))
  }, [sig, yaw, pitch, seed])

  const pca = useMemo(() => {
    const mean = new Matrix(X).mean('column')
    const S = covariance(X).to2DArray() // unbiased sample covariance
    const e = eig(S, true) // sorted λ₁ ≥ λ₂ ≥ λ₃
    return { mean, S, ...e }
  }, [X])

  const V = pca.vectors.slice(0, k)
  const project = (x: Vec) => V.reduce((acc, v) => add(acc, scale(v, dot(sub(x, pca.mean), v))), pca.mean)
  const pts = X.map((x) => to3(lerpV(x, project(x), t)))
  const colors = X.map((x) => {
    const s = dot(sub(x, pca.mean), pca.vectors[0]) / (2 * Math.sqrt(pca.values[0]))
    return s > 0 ? C.pos : C.violet
  })
  const guide = X.slice(0, 120).flatMap((x) => [...x, ...project(x)])
  const total = pca.values.reduce((a, b) => a + b, 0)
  // 2σ ellipsoid: unit sphere scaled by 2√λᵢ along eigenvectors
  const ell = toMatrix4(
    [0, 1, 2].map((i) => [0, 1, 2].map((j) => pca.vectors[j][i] * 2 * Math.sqrt(Math.max(pca.values[j], 1e-6)))),
    pca.mean,
  )
  const m3 = to3(pca.mean)

  return (
    <>
      <Stage dim={3} camPos={[7.5, -9, 6.5]} label="3D point cloud with its principal component arrows and 2σ covariance ellipsoid">
        <Axes dim={3} extent={4} opacity={0.25} />
        <Dots pts={pts} colors={colors} r={0.045} />
        <group matrixAutoUpdate={false} matrix={ell}>
          <mesh>
            <sphereGeometry args={[1, 32, 20]} />
            <meshBasicMaterial color={C.violet} wireframe transparent opacity={0.08 * (1 - t) + 0.02} />
          </mesh>
        </group>
        {t > 0.02 && t < 0.98 && <Segs data={guide} color={C.guide} opacity={0.25 * Math.sin(Math.PI * t)} width={1} />}
        {k === 2 && <PlaneQuad center={m3} u={to3(pca.vectors[0])} v={to3(pca.vectors[1])} size={3.4} color={C.amber} opacity={0.05 + 0.1 * t} />}
        {k === 1 && <Line points={[to3(add(pca.mean, scale(pca.vectors[0], -6))), to3(add(pca.mean, scale(pca.vectors[0], 6)))]} color={C.amber} lineWidth={1.5} transparent opacity={0.5} />}
        {pca.vectors.map((v, i) => (
          <Arrow key={i} from={m3} to={to3(add(pca.mean, scale(v, 2 * Math.sqrt(pca.values[i]))))} color={PC_C[i]} width={i < k ? 5 : 2.5} opacity={i < k ? 1 : 0.6} label={<M>{`\\text{PC}_${i + 1}`}</M>} />
        ))}
      </Stage>
      <Panel title="Principal Component Analysis" formula="\Sigma = V\Lambda V^\top,\quad \mathbf{z} = V_k^\top(\mathbf{x}-\bar{\mathbf{x}})" hint="Arrows: eigenvectors of Σ scaled by 2√λ. Wireframe: the 2σ covariance ellipsoid">
        <Section title="Generate data" aside={<Button size="sm" variant="ghost" onClick={() => setSeed(seed + 1)}><Shuffle />Resample</Button>}>
          {sig.map((s, i) => (
            <SliderRow key={i} label={<M>{`\\sigma_${i + 1}`}</M>} name={`Standard deviation σ${i + 1}`} value={s} min={0.05} max={2.5} onChange={(v) => setSig(sig.map((a, j) => (j === i ? v : a)))} />
          ))}
          <SliderRow label="yaw" value={yaw} min={-Math.PI} max={Math.PI} onChange={setYaw} />
          <SliderRow label="pitch" value={pitch} min={-Math.PI / 2} max={Math.PI / 2} onChange={setPitch} />
        </Section>
        <Section title="Project onto top components">
          <Segmented label="Components kept" value={k} onChange={setK} options={[{ value: 1, label: 'k\u00a0=\u00a01 (line)' }, { value: 2, label: 'k\u00a0=\u00a02 (plane)' }]} />
          <PlayBar t={t} onChange={setT} label="\mathbf{x}\to V_kV_k^\top\mathbf{x}" name="Projection progress" duration={2.2} />
        </Section>
        <Section title={<>Explained variance <M>{'\\lambda_i / \\textstyle\\sum\\lambda'}</M></>}>
          {pca.values.map((l, i) => <Bar key={i} label={<><Swatch color={PC_C[i]} />PC{i + 1}</>} value={l / total} color={PC_C[i]} />)}
          <div className="text-muted-foreground">
            Kept: <span className="font-semibold text-foreground">{((pca.values.slice(0, k).reduce((a, b) => a + b, 0) / total) * 100).toFixed(1)}%</span> of the variance with {k} of 3 dimensions.
          </div>
        </Section>
        <Section title="Covariance">
          <div className="math-scroll">
            <M>{`\\Sigma = ${texMat(pca.S)}`}</M>
          </div>
          <div className="math-scroll">
            <M>{`\\lambda = (${pca.values.map((v) => fmt(v)).join(',\\ ')})`}</M>
          </div>
        </Section>
      </Panel>
    </>
  )
}
