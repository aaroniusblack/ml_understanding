import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { Line } from '@react-three/drei'
import { Pause, Play, RotateCcw, Shuffle, StepForward } from 'lucide-react'
import { Stage } from '@/components/Stage'
import { Axes, Dots } from '@/components/three'
import { Bar, Explainer, M, Panel, Section, Segmented, SliderRow, Stat, Stats, Swatch, Tx } from '@/components/controls'
import { Button } from '@/components/ui/button'
import { emStep, initGMM, sampleClusters } from '@/lib/gmm'
import { eig, fmt, lerp, type Mat, type V3, type Vec } from '@/lib/math'
import { C } from '@/lib/palette'
import { useT } from '@/i18n'

const pad3 = (S: Mat): Mat => [0, 1, 2].map((i) => [0, 1, 2].map((j) => S[i]?.[j] ?? (i === j ? 1e-4 : 0)))
const RING: V3[] = Array.from({ length: 65 }, (_, k) => [Math.cos((k / 64) * 2 * Math.PI), Math.sin((k / 64) * 2 * Math.PI), 0])

/** Covariance ellipse/ellipsoid that eases toward its target (μ, Σ) each frame. Σ interpolation stays SPD. */
function Gaussian({ mu, S, color, dim }: { mu: Vec; S: Mat; color: string; dim: 2 | 3 }) {
  const outer = useRef<THREE.Group>(null)
  const inner = useRef<THREE.Group>(null)
  const cur = useRef({ mu: [...mu, 0, 0].slice(0, 3), S: pad3(S) })
  useFrame((_, dt) => {
    const a = 1 - Math.exp(-dt * 7)
    const tm = [...mu, 0, 0].slice(0, 3), tS = pad3(S)
    const c = cur.current
    c.mu = c.mu.map((v, i) => lerp(v, tm[i], a))
    c.S = c.S.map((r, i) => r.map((v, j) => lerp(v, tS[i][j], a)))
    const e = eig(c.S, true)
    const B = [0, 1, 2].map((i) => [0, 1, 2].map((j) => e.vectors[j][i] * Math.sqrt(Math.max(1e-6, e.values[j]))))
    if (det3(B) < 0) B.forEach((r) => (r[2] *= -1)) // keep orientation so faces aren't inverted
    outer.current?.position.set(c.mu[0], c.mu[1], c.mu[2])
    inner.current?.matrix.set(B[0][0], B[0][1], B[0][2], 0, B[1][0], B[1][1], B[1][2], 0, B[2][0], B[2][1], B[2][2], 0, 0, 0, 0, 1)
  })
  return (
    <group ref={outer}>
      <mesh>
        <sphereGeometry args={[0.1, 16, 12]} />
        <meshBasicMaterial color={color} />
      </mesh>
      <group ref={inner} matrixAutoUpdate={false}>
        {dim === 2 ? (
          <>
            <mesh>
              <circleGeometry args={[2, 64]} />
              <meshBasicMaterial color={color} transparent opacity={0.1} depthWrite={false} />
            </mesh>
            <Line points={RING} color={color} lineWidth={2.5} />
            <Line points={RING.map(([x, y]) => [2 * x, 2 * y, 0] as V3)} color={color} lineWidth={1.5} transparent opacity={0.6} dashed dashSize={0.1} gapSize={0.08} />
          </>
        ) : (
          <>
            <mesh>
              <sphereGeometry args={[1, 32, 20]} />
              <meshStandardMaterial color={color} transparent opacity={0.28} depthWrite={false} roughness={0.4} />
            </mesh>
            <mesh>
              <sphereGeometry args={[2, 24, 14]} />
              <meshBasicMaterial color={color} wireframe transparent opacity={0.12} />
            </mesh>
          </>
        )}
      </group>
    </group>
  )
}
const det3 = (B: Mat) => B[0][0] * (B[1][1] * B[2][2] - B[1][2] * B[2][1]) - B[0][1] * (B[1][0] * B[2][2] - B[1][2] * B[2][0]) + B[0][2] * (B[1][0] * B[2][1] - B[1][1] * B[2][0])

export default function GMMModule() {
  const t = useT()
  const T = t.gmm
  const [dim, setDim] = useState<2 | 3>(2)
  const [K, setK] = useState(3)
  const [dataSeed, setDataSeed] = useState(4)
  const [initSeed, setInitSeed] = useState(1)
  const X = useMemo(() => sampleClusters(450, 3, dim, dataSeed), [dim, dataSeed])
  const [g, setG] = useState(() => initGMM(X, K, initSeed))
  const [hist, setHist] = useState<number[]>([g.ll])
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    const g0 = initGMM(X, K, initSeed)
    setG(g0)
    setHist([g0.ll])
    setPlaying(false)
  }, [X, K, initSeed])

  const gRef = useRef(g)
  gRef.current = g
  const step = useCallback(() => {
    const cur = gRef.current
    const nxt = emStep(X, cur)
    gRef.current = nxt
    setG(nxt)
    setHist((h) => [...h.slice(0, nxt.iter), nxt.ll])
    if (Math.abs(nxt.ll - cur.ll) < 1e-5 || nxt.iter > 300) setPlaying(false)
  }, [X])
  useEffect(() => {
    if (!playing) return
    const id = setInterval(step, 420)
    return () => clearInterval(id)
  }, [playing, step])

  const pal = useMemo(() => C.palette.map((c) => new THREE.Color(c)), [])
  const colors = g.resp.map((r) => r.reduce((acc, w, k) => acc.add(pal[k].clone().multiplyScalar(w)), new THREE.Color(0, 0, 0)))
  const pts = X.map((x) => [x[0], x[1], x[2] ?? 0] as V3)
  const lo = Math.min(...hist), hi = Math.max(...hist)
  // Data seed 4, K = 3, init seed 15 in 2D: EM converges to a local optimum (avg log-likelihood ≈ −2.005 vs. ≈ −1.329).
  const badStart = () => {
    const g0 = initGMM(sampleClusters(450, 3, 2, 4), 3, 15)
    setDim(2)
    setK(3)
    setDataSeed(4)
    setInitSeed(15)
    setG(g0)
    setHist([g0.ll])
    setPlaying(false)
  }

  return (
    <>
      <Stage dim={dim} extent={4.5} camPos={[8, -9.5, 7]} label={T.stage(dim, K)}>
        <Axes dim={dim} extent={5} opacity={0.2} />
        <Dots pts={pts} colors={colors} r={dim === 2 ? 0.05 : 0.055} />
        {g.mu.map((m, k) => <Gaussian key={`${k}-${dim}`} mu={m} S={g.S[k]} color={C.palette[k]} dim={dim} />)}
      </Stage>
      <Panel title={T.title} formula="p(\mathbf{x}) = \sum_{k=1}^{K}\pi_k\,\mathcal{N}(\mathbf{x}\mid\boldsymbol\mu_k,\Sigma_k)" hint={T.hint}>
        <Explainer id="gmm" content={T.plain} actions={[undefined, badStart]} />
        <Section title={t.common.data} aside={<Button size="sm" variant="ghost" onClick={() => setDataSeed(dataSeed + 1)}><Shuffle />{T.newData}</Button>}>
          <Segmented label={t.common.dimension} value={dim} onChange={setDim} options={[{ value: 2, label: T.dims[2] }, { value: 3, label: T.dims[3] }]} />
          <SliderRow label={T.components} value={K} min={1} max={6} step={1} onChange={setK} format={(v) => String(v)} />
        </Section>
        <Section title={T.em}>
          <div className="flex gap-xs">
            <Button variant="default" onClick={() => setPlaying(!playing)}>{playing ? <Pause /> : <Play />}{playing ? t.common.pause : t.common.run}</Button>
            <Button onClick={step}><StepForward />{t.common.step}</Button>
            <Button onClick={() => setInitSeed(initSeed + 1)}><RotateCcw />{T.reinit}</Button>
          </div>
          <Stats>
            <Stat label={t.common.iteration}>{g.iter}</Stat>
            <Stat label={T.ll}>{fmt(g.ll, 4)}</Stat>
          </Stats>
          <svg viewBox="0 0 300 60" role="img" aria-label={T.chart(hist.length, fmt(g.ll, 3))} className="w-full border-y border-border">
            <polyline fill="none" stroke={C.pos} strokeWidth={2} points={hist.map((v, i) => `${(i / Math.max(1, hist.length - 1)) * 296 + 2},${56 - ((v - lo) / (hi - lo || 1)) * 52}`).join(' ')} />
          </svg>
          <div className="text-label text-muted-foreground">{T.monotone}</div>
        </Section>
        <Section title={<Tx>{T.weights}</Tx>}>
          {g.pi.map((p, k) => <Bar key={k} label={<><Swatch color={C.palette[k]} />π{k + 1}</>} value={p} color={C.palette[k]} />)}
        </Section>
        <Section title={T.updates}>
          <div className="math-scroll flex flex-col gap-xs">
            <div><span className="text-muted-foreground">E: </span><M>{'\\gamma_{ik} = \\frac{\\pi_k\\mathcal{N}(\\mathbf{x}_i\\mid\\boldsymbol\\mu_k,\\Sigma_k)}{\\sum_j \\pi_j\\mathcal{N}(\\mathbf{x}_i\\mid\\boldsymbol\\mu_j,\\Sigma_j)}'}</M></div>
            <div><span className="text-muted-foreground">M: </span><M>{'\\boldsymbol\\mu_k = \\tfrac{1}{N_k}\\textstyle\\sum_i\\gamma_{ik}\\mathbf{x}_i,\\ \\Sigma_k = \\tfrac{1}{N_k}\\sum_i\\gamma_{ik}(\\mathbf{x}_i-\\boldsymbol\\mu_k)(\\cdot)^\\top'}</M></div>
          </div>
        </Section>
      </Panel>
    </>
  )
}
