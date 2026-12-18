import { memo, useMemo, useState } from 'react'
import { covarianceEntry, fitPCA, practiceRows } from '@/lib/pca'
import { Line } from '@react-three/drei'
import { Shuffle } from 'lucide-react'
import { Stage } from '@/components/Stage'
import { Arrow, Axes, Dots, PlaneQuad, Segs } from '@/components/three'
import { Bar, Explainer, M, Panel, PlayBar, Section, Segmented, SliderRow, Swatch, Toggle, Tx } from '@/components/controls'
import { Button } from '@/components/ui/button'
import { add, dot, fmt, lerpV, mulMV, rng, rot3, scale, texMat, toMatrix4, to3, type Mat, type Vec } from '@/lib/math'
import { C } from '@/lib/palette'
import { useT } from '@/i18n'

const N = 500
const PC_C = [C.amber, C.pos, C.neg]

export default function PCA() {
  const t = useT()
  const T = t.pca
  const [sig, setSig] = useState([1.8, 0.8, 0.3])
  const [yaw, setYaw] = useState(0.6)
  const [pitch, setPitch] = useState(0.5)
  const [seed, setSeed] = useState(1)
  const [k, setK] = useState<1 | 2>(2)
  const [tt, setT] = useState(0)

  const [data, setData] = useState<'cloud' | 'practice'>('cloud')
  const [divisor, setDivisor] = useState<'n' | 'sample'>('n')
  const [standardize, setStandardize] = useState(false)
  const [unit, setUnit] = useState(1)
  const [cell, setCell] = useState(1)
  const [revealed, setRevealed] = useState(false)
  const [run, setRun] = useState(0)
  const practice = data === 'practice'
  const setup = (source: typeof data, flat = false) => {
    setData(source)
    setSig([1.8, 0.8, flat ? 0.05 : 0.3])
    setYaw(0.6)
    setPitch(flat ? 0.5 : 1)
    setSeed(1)
    setK(2)
    setT(0)
    setRun(r => r + 1)
    setDivisor('n')
    setUnit(1)
    setStandardize(false)
    setCell(1)
    setRevealed(false)
  }

  const cloud = useMemo(() => {
    const r = rng(seed)
    const R = rot3(yaw, pitch)
    return Array.from({ length: N }, () => add(mulMV(R, sig.map((s) => s * r.n())), [0.3, -0.2, 0.4]))
  }, [sig, yaw, pitch, seed])

  const pca = useMemo(() => fitPCA(practice ? practiceRows : cloud, divisor, standardize, unit),
    [practice, cloud, divisor, standardize, unit])
  if (pca.constant !== undefined) return (
    <Panel title={t.app.titles.pca}>
      <p role="alert">{T.constant(pca.constant + 1)}</p>
      <Toggle label={T.standardize} checked={standardize} onChange={setStandardize} />
    </Panel>
  )

  const { X, d } = pca
  const j = Math.floor(cell / 3)
  const h = cell % 3
  const V = pca.vectors.slice(0, k)
  const m3 = to3([0, 0, 0])
  const project = (x: Vec) => V.reduce<Vec>((acc, v) => add(acc, scale(v, dot(x, v))), m3)
  const zoom = Math.min(1, 1.9 / Math.sqrt(pca.values[0]))
  const pts = X.map((x) => to3(lerpV(x, project(x), tt)))
  const colors = X.map((x) => {
    const s = dot(x, pca.vectors[0])
    return s > 0 ? C.pos : C.violet
  })
  const guide = X.slice(0, 120).flatMap((x) => [...x, ...project(x)])
  const total = pca.values.reduce((a, b) => a + b, 0)
  // 2σ ellipsoid: unit sphere scaled by 2√λᵢ along eigenvectors
  const ell = toMatrix4(
    [0, 1, 2].map((i) => [0, 1, 2].map((j) => pca.vectors[j][i] * 2 * Math.sqrt(Math.max(pca.values[j], 1e-6)))),
    m3,
  )

  return (
    <>
      <Stage dim={3} camPos={[7.5, -9, 6.5]} label={T.stage}>
        <Axes dim={3} extent={4} opacity={0.25} />
        <group scale={zoom}>
          <Dots pts={pts} colors={colors} r={(practice ? 0.105 : 0.045) / zoom} />
          <group matrixAutoUpdate={false} matrix={ell}>
            <mesh>
              <sphereGeometry args={[1, 32, 20]} />
              <meshBasicMaterial color={C.violet} wireframe transparent opacity={0.08 * (1 - tt) + 0.02} />
            </mesh>
          </group>
          {tt > 0.02 && tt < 0.98 && <Segs data={guide} color={C.guide} opacity={0.25 * Math.sin(Math.PI * tt)} width={1} />}
          {k === 2 && <PlaneQuad center={m3} u={to3(pca.vectors[0])} v={to3(pca.vectors[1])} size={3.4} color={C.amber} opacity={0.05 + 0.1 * tt} />}
          {k === 1 && <Line points={[to3(add(m3, scale(pca.vectors[0], -6))), to3(add(m3, scale(pca.vectors[0], 6)))]} color={C.amber} lineWidth={1.5} transparent opacity={0.5} />}
          {pca.vectors.map((v, i) => (
            <Arrow key={i} from={m3} to={to3(add(m3, scale(v, 2 * Math.sqrt(pca.values[i]))))} color={PC_C[i]} width={i < k ? 5 : 2.5} opacity={i < k ? 1 : 0.6} label={<M>{`\\text{PC}_${i + 1}`}</M>} />
          ))}
        </group>
      </Stage>
      <Panel title={t.app.titles.pca} formula="\widehat\Sigma = \frac{1}{d} X^\top X = V\Lambda V^\top" hint={T.hint}>
        <Explainer id="pca" content={T.plain} actions={[() => setup('practice'), () => setup('cloud'), () => setup('cloud', true)]} />
        <Section title={T.data}>
          <Segmented label={T.data} value={data} onChange={setup} options={[{ value: 'cloud', label: T.cloud }, { value: 'practice', label: T.practice }]} />
          <SliderRow label={T.unit} value={unit} min={1} max={4} step={0.25} onChange={setUnit} />
          <Toggle label={T.standardize} checked={standardize} onChange={setStandardize} />
          <Segmented label={T.divisor} value={divisor} onChange={setDivisor} options={[{ value: 'n', label: T.slides }, { value: 'sample', label: 'n − 1' }]} />
          <M>{`n = ${X.length},\\quad d = ${d}`}</M>
          {practice && <>
            <span>{T.input}</span>
            <M>{texMat(pca.raw)}</M>
            <Tx>{standardize ? T.scaledPrompt : T.prompt}</Tx>
            <Button aria-expanded={revealed} onClick={() => setRevealed(!revealed)}>{revealed ? T.hide : T.reveal}</Button>
          </>}
        </Section>
        {(!practice || revealed) && <Section title={T.covariance}>
          <p>{standardize ? T.scaled : T.centered}</p>
          {practice && <>
            <M>{`\\bar x = (${pca.mean.map(x => fmt(x)).join(', ')})`}</M>
            {standardize && <M>{`s = (${pca.sd.map(x => fmt(x)).join(', ')})`}</M>}
            <M>{`X = ${texMat(X, 3)}`}</M>
          </>}
          <span className="text-muted-foreground">{T.select}</span>
          <div className="grid grid-cols-3 gap-xs border-x border-border px-xs tabular-nums">
            {pca.S.flat().map((v, i) => (
              <Button key={i} size="sm" variant={cell === i ? 'default' : 'ghost'} aria-pressed={cell === i}
                aria-label={T.entry(Math.floor(i / 3) + 1, i % 3 + 1, fmt(v, 4))}
                onClick={() => setCell(i)}>{fmt(v, 4)}</Button>
            ))}
          </div>
          <div role="status" className="math-scroll">
            <M>{`\\hat\\Sigma_{${j+1}${h+1}} = \\frac{1}{${d}}\\sum_{i=1}^{${X.length}} x_{i${j+1}} x_{i${h+1}} \\approx ${fmt(pca.S[j][h], 4)}`}</M>
          </div>
          <ProductList X={X} j={j} h={h} d={d} value={pca.S[j][h]} practice={practice} />
          <M>{`\\lambda = (${pca.values.map(v => fmt(v, 4)).join(', ')})`}</M>
        </Section>}
        {!practice && <Section title={T.generate} aside={<Button size="sm" variant="ghost" onClick={() => setSeed(seed + 1)}><Shuffle />{t.common.resample}</Button>}>
          {sig.map((s, i) => (
            <SliderRow key={i} label={<M>{`\\sigma_${i + 1}`}</M>} name={T.sigma(i + 1)} value={s} min={0.05} max={2.5} onChange={(v) => setSig(sig.map((a, j) => (j === i ? v : a)))} />
          ))}
          <SliderRow label={T.yaw} value={yaw} min={-Math.PI} max={Math.PI} onChange={setYaw} />
          <SliderRow label={T.pitch} value={pitch} min={-Math.PI / 2} max={Math.PI / 2} onChange={setPitch} />
        </Section>}
        <Section title={T.project}>
          <Segmented label={T.kept} value={k} onChange={setK} options={[{ value: 1, label: T.k1 }, { value: 2, label: T.k2 }]} />
          <PlayBar key={run} t={tt} onChange={setT} label="\mathbf{x}\to V_kV_k^\top\mathbf{x}" name={T.progress} duration={2.2} />
        </Section>
        <Section title={<Tx>{T.explained}</Tx>}>
          {pca.values.map((l, i) => <Bar key={i} label={<><Swatch color={PC_C[i]} />PC{i + 1}</>} value={l / total} color={PC_C[i]} />)}
          <div className="text-muted-foreground">
            {T.keptPre} <span className="font-semibold text-foreground">{((pca.values.slice(0, k).reduce((a, b) => a + b, 0) / total) * 100).toFixed(1)}%</span> {T.keptPost(k)}
          </div>
        </Section>
      </Panel>
    </>
  )
}

// Keep up to 500 product rows out of the projection animation's render loop.
const ProductList = memo(function ProductList({ X, j, h, d, value, practice }: {
  X: Mat; j: number; h: number; d: number; value: number; practice: boolean
}) {
  const T = useT().pca
  const { products, sum } = covarianceEntry(X, j, h)
  return (
    <details open={practice}>
      <summary className="cursor-pointer">{T.products}</summary>
      <div className="max-h-44 overflow-y-auto py-xs text-right font-mono text-label">
        {products.map((v, i) => <div key={i} className="flex justify-between">
          <span className="text-muted-foreground">{i + 1}</span>
          <span>{fmt(X[i][j], 3)} × {fmt(X[i][h], 3)} ≈ {fmt(v, 4)}</span>
        </div>)}
      </div>
      <M>{`\\frac{${fmt(sum, 4)}}{${d}} \\approx ${fmt(value, 4)}`}</M>
      <p className="text-label text-muted-foreground">{T.rounded}</p>
    </details>
  )
})
