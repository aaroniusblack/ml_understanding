import { Fragment, memo, type ReactNode, useMemo, useState } from 'react'
import {
  covarianceEntry, directionBreakdown, directionPreset, explainedVariance, fitPCA,
  orthogonalAngle, practiceRows, projectDirection, reconstruct, slideSpectrum, spectralSum,
} from '@/lib/pca'
import { Line } from '@react-three/drei'
import { Shuffle } from 'lucide-react'
import { Stage } from '@/components/Stage'
import { Arrow, Axes, Dots, Label, PlaneQuad, Segs } from '@/components/three'
import { Bar, Explainer, M, Panel, PlayBar, Section, Segmented, SliderRow, Stat, Stats, Swatch, Toggle, Tx } from '@/components/controls'
import { Button } from '@/components/ui/button'
import { add, dot, fmt, lerpV, mulMV, rng, rot3, scale, texMat, toMatrix4, to3, transpose, type Mat } from '@/lib/math'
import { IDS } from '@/lib/a11y'
import { C } from '@/lib/palette'
import { useT } from '@/i18n'

const N = 500
const PC_C = [C.amber, C.pos, C.neg]

export default function PCA() {
  const t = useT()
  const T = t.pca
  const [mode, setMode] = useState<'components' | 'layers' | 'direction' | 'fit'>('components')
  const modeSwitch = (
    <div className="shrink-0 whitespace-nowrap text-label [&_button]:flex-auto">
      <Segmented label={t.common.mode} value={mode} onChange={setMode} options={[
        { value: 'components', label: T.components },
        { value: 'layers', label: T.layers },
        { value: 'direction', label: T.direction },
        { value: 'fit', label: T.fit },
      ]} />
    </div>
  )
  const [sig, setSig] = useState([1.8, 0.8, 0.3])
  const [yaw, setYaw] = useState(0.6)
  const [pitch, setPitch] = useState(0.5)
  const [seed, setSeed] = useState(1)
  const [k, setK] = useState<1 | 2>(2)
  const [tilt, setTilt] = useState(0)
  const comparing = mode === 'fit'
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
    setTilt(0)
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
  const projection = useMemo(() => pca.constant === undefined ? reconstruct(pca, k, comparing ? tilt : 0) : null,
    [pca, k, comparing, tilt])
  if (mode === 'layers') return <Layers modeSwitch={modeSwitch} />
  if (mode === 'direction') return <Direction modeSwitch={modeSwitch} />
  if (pca.constant !== undefined) return (
    <Panel title={t.app.titles.pca}>
      <p role="alert">{T.constant(pca.constant + 1)}</p>
      <Toggle label={T.standardize} checked={standardize} onChange={setStandardize} />
    </Panel>
  )

  if (!projection) return null
  const { X, d } = pca
  const j = Math.floor(cell / 3)
  const h = cell % 3
  const { basis, projected, error, minimum } = projection
  const progress = comparing ? 0 : tt
  const surface = comparing ? C.violet : C.amber
  const m3 = to3([0, 0, 0])
  const zoom = Math.min(1, 1.9 / Math.sqrt(pca.values[0]))
  const pts = X.map((x, i) => to3(lerpV(x, projected[i], progress)))
  const colors = X.map((x) => {
    const s = dot(x, pca.vectors[0])
    return s > 0 ? C.pos : C.violet
  })
  const guide = X.slice(0, 120).flatMap((x, i) => [...x, ...projected[i]])
  const kept = <Segmented label={T.kept} value={k} onChange={setK} options={[{ value: 1, label: T.k1 }, { value: 2, label: T.k2 }]} />
  const compare = (count: 1 | 2) => {
    setup('practice')
    setK(count)
  }
  // 2σ ellipsoid: unit sphere scaled by 2√λᵢ along eigenvectors
  const ell = toMatrix4(
    [0, 1, 2].map((i) => [0, 1, 2].map((j) => pca.vectors[j][i] * 2 * Math.sqrt(Math.max(pca.values[j], 1e-6)))),
    m3,
  )

  return (
    <>
      <Stage dim={3} camPos={[7.5, -9, 6.5]} label={comparing ? T.fitStage : T.stage}>
        <Axes dim={3} extent={4} opacity={0.25} />
        <group scale={zoom}>
          <Dots pts={pts} colors={colors} r={(practice ? 0.105 : 0.045) / zoom} />
          <group matrixAutoUpdate={false} matrix={ell}>
            <mesh>
              <sphereGeometry args={[1, 32, 20]} />
              <meshBasicMaterial color={C.violet} wireframe transparent opacity={0.08 * (1 - progress) + 0.02} />
            </mesh>
          </group>
          {comparing && <Dots pts={projected.slice(0, 120).map(to3)} colors={C.white} r={(practice ? 0.07 : 0.025) / zoom} />}
          {(comparing || (tt > 0.02 && tt < 0.98)) && <Segs data={guide} color={C.guide} opacity={comparing ? (practice ? 1 : 0.45) : 0.25 * Math.sin(Math.PI * tt)} width={1} />}
          {k === 2 && <PlaneQuad center={m3} u={to3(basis[0])} v={to3(basis[1])} size={3.4} color={surface} opacity={comparing ? 0.18 : 0.05 + 0.1 * tt} />}
          {k === 1 && <Line points={[to3(add(m3, scale(basis[0], -6))), to3(add(m3, scale(basis[0], 6)))]} color={surface} lineWidth={2} transparent opacity={0.5} />}
          {pca.vectors.map((v, i) => (
            <Arrow key={i} from={m3} to={to3(add(m3, scale(v, 2 * Math.sqrt(pca.values[i]))))} color={PC_C[i]} width={i < k ? 5 : 2.5} opacity={i < k ? 1 : 0.6} label={<M>{`\\text{PC}_${i + 1}`}</M>} />
          ))}
        </group>
      </Stage>
      <Panel title={t.app.titles.pca} formula="\widehat\Sigma = \frac{1}{d} X^\top X = V\Lambda V^\top" hint={comparing ? T.fitHint : T.hint}>
        {modeSwitch}
        {comparing ? <>
          <Explainer key="fit" id="pca-fit" content={T.fitPlain} actions={[() => compare(1), () => compare(2)]} />
          <Section title={T.error}>
            {kept}
            <SliderRow label={T.tilt} value={tilt} min={0} max={90} step={1} keyStep={1} format={x => `${x}°`} onChange={setTilt} />
            <div role="status">
              <Stats>
                <Stat label={T.current}>{fmt(error, 4)}</Stat>
                <Stat label={T.minimum}>{fmt(minimum, 4)}</Stat>
              </Stats>
            </div>
            <M>{`E = \\sum_{i=1}^{${X.length}}\\|x_i - \\hat x_i\\|^2`}</M>
            <M>{`E_{\\min} = ${d} (${pca.values.slice(k).map(x => fmt(x, 4)).join(' + ')}) \\approx ${fmt(minimum, 4)}`}</M>
            <p>{T.discarded}</p>
          </Section>
          <Scree values={pca.values} k={k} />
        </> : <>
          <Explainer key="components" id="pca" content={T.plain} actions={[() => setup('practice'), () => setup('cloud'), () => setup('cloud', true)]} />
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
              <SliderRow key={i} label={<M>{`\\sigma_${i + 1}`}</M>} name={T.sigma(i + 1)} value={s} min={0} max={2.5} onChange={(v) => setSig(sig.map((a, j) => (j === i ? v : a)))} />
            ))}
            <SliderRow label={T.yaw} value={yaw} min={-Math.PI} max={Math.PI} onChange={setYaw} />
            <SliderRow label={T.pitch} value={pitch} min={-Math.PI / 2} max={Math.PI / 2} onChange={setPitch} />
          </Section>}
          <Section title={T.project}>
            {kept}
            <PlayBar key={run} t={tt} onChange={setT} label="\mathbf{x}\to V_kV_k^\top\mathbf{x}" name={T.progress} duration={2.2} />
          </Section>
          <Scree values={pca.values} k={k} />
        </>}
      </Panel>
    </>
  )
}

function Direction({ modeSwitch }: { modeSwitch: ReactNode }) {
  const t = useT()
  const T = t.pca
  const [freeAngle, setAngle] = useState(20)
  const [tied, setTied] = useState(false)
  const fit = useMemo(() => directionPreset(tied), [tied])
  const [locked, setLocked] = useState(false)
  const [reverse, setReverse] = useState(false)
  const angle = locked ? orthogonalAngle(fit, reverse) : freeAngle
  const { v, scores, projected, variance } = projectDirection(fit, angle)
  const { coordinates, weights, average } = directionBreakdown(fit, v)
  const setup = (degrees: number, equal = false) => {
    setLocked(false)
    setReverse(false)
    setAngle(degrees)
    setTied(equal)
  }
  const along = (z: number) => to3(scale(v, z))
  const guides = fit.X.flatMap(([x, y], i) => [x, y, 0, ...to3(projected[i])])

  return (
    <>
      <Stage dim={2} extent={3.8} pan={false} label={T.directionStage}>
        <group position={[0, 0.75, 0]}>
          <Axes extent={2.25} opacity={0.45} />
          <Label position={[2.12, -0.23, 0]} color={C.i}><M>X_1</M></Label>
          <Label position={[-0.23, 2.12, 0]} color={C.j}><M>X_2</M></Label>
          {fit.vectors.map((q, i) => (
            <Arrow key={i} to={to3(scale(q, 1.65))} width={2} color={i ? C.green : C.pos}
              label={<span className="inline-block bg-background" style={{
                transform: tied && !i ? 'translateY(-16px)' : `translateX(${i ? -18 : 18}px)`,
              }}><M>{`q_${i + 1}`}</M></span>} />
          ))}
          <Segs data={guides} color={C.guide} opacity={0.7} width={1} />
          <Line points={[along(-2.2), along(2.2)]} color={C.amber} lineWidth={2} />
          <Arrow from={along(2)} to={along(2.35)} color={C.amber} label={<M>v</M>} />
          <Dots pts={fit.X.map(to3)} colors={C.violet} r={0.095} />
          <Dots pts={projected.map(([x, y]) => [x, y, 0.1])} colors={C.amber} r={0.063} />
        </group>
      </Stage>
      <div className="pointer-events-none absolute left-4 right-4 bottom-[58%] z-[2] pb-xs md:right-[382px] md:bottom-0 md:pb-md">
        <div className="mx-auto max-w-[36rem] text-label tabular-nums">
          <div className="flex justify-between gap-xs">
            <span>{T.scores} zᵢ</span>
            <span role="status">{T.variance} <b style={{ color: C.amber }}>{fmt(variance, 4)}</b> · {T.maximum} {locked ? 'λ₂' : 'λ₁'} = {fmt(fit.values[locked ? 1 : 0])}</span>
          </div>
          <svg width="100%" height="44" aria-hidden>
            <line x1="5%" x2="95%" y1="14" y2="14" stroke={C.dim} />
            {[-2, -1, 0, 1, 2].map(z => (
              <g key={z}>
                <line x1={stripX(z)} x2={stripX(z)} y1="5" y2="24" stroke={C.dim} />
                <text x={stripX(z)} y="39" textAnchor="middle" fill={C.guide}>{z}</text>
              </g>
            ))}
            {scores.map((z, i) => <circle key={i} cx={stripX(z)} cy={6 + 4 * i} r="3.5" stroke="var(--background)" fill={C.amber} />)}
          </svg>
        </div>
      </div>
      <Panel title={t.app.titles.pca} formula={locked
        ? 'z_i=x_i^\\top v,\\quad \\max_{\\|v\\|=1,\\, v\\perp q_1} v^\\top\\widehat\\Sigma v=\\lambda_2'
        : 'z_i=x_i^\\top v,\\quad \\max_{\\|v\\|=1} v^\\top\\widehat\\Sigma v=\\lambda_1'}>
        {modeSwitch}
        <Explainer id="pca-direction" content={T.directionPlain} actions={[() => setup(75), () => setup(45), () => setup(20, true)]} />
        <Section title={T.direction}>
          <Segmented label={T.data} value={tied ? 'tie' : 'tilt'} onChange={value => setTied(value === 'tie')}
            options={[{ value: 'tilt', label: T.tilted }, { value: 'tie', label: T.tied }]} />
          <Toggle label={T.lock} checked={locked} onChange={setLocked} />
          {locked ? <p>{angle}° · {T.locked}</p> : <SliderRow label={T.angle} value={angle} min={0} max={360} step={1} keyStep={1} format={x => `${x}°`} onChange={setAngle} />}
          <Button variant="secondary" onClick={() => locked ? setReverse(!reverse) : setAngle((angle + 180) % 360)}>{T.reverse}</Button>
          <p id={IDS.hint}>{T.directionHint}</p>
          <M>{`v = (${v.map(x => fmt(x, 3)).join(', ')}),\\quad v^\\top v=1`}</M>
        </Section>
        <Section title={T.coordinates}>
          <M>{`Q = ${texMat(transpose(fit.vectors), 3)}`}</M>
          <M>{'a_m = q_m^\\top v,\\quad v = a_1q_1 + a_2q_2'}</M>
          {coordinates.map((a, i) => <div key={i} className="flex flex-col gap-xs">
            <div className="flex items-center gap-xs tabular-nums">
              <span className="w-14"><M>{`a_${i + 1}`}</M></span>
              <div aria-hidden className="relative h-1.5 flex-1 bg-muted">
                <div className="absolute inset-y-0 left-1/2 border-l border-foreground" />
                <div className="absolute h-full" style={{ background: i ? C.green : C.pos, left: `${50 + Math.min(a, 0) * 50}%`, width: `${Math.abs(a) * 50}%` }} />
              </div>
              <span className="w-11 text-right">{fmt(a)}</span>
            </div>
            <Bar label={<M>{`a_${i + 1}^2`}</M>} value={weights[i]} color={i ? C.green : C.pos} />
          </div>)}
          <div role="status" className="tabular-nums">
            {T.weightSum} ≈ {weights.map(x => fmt(x)).join(' + ')} = 1
            <div>{T.mean} ≈ {fmt(average, 4)}</div>
          </div>
          <div className="relative mx-xs h-1 bg-muted" aria-hidden>
            <span className="absolute top-1/2 size-3 -translate-1/2 rounded-full" style={{ left: `${tied ? 50 : weights[0] * 100}%`, background: C.amber }} />
          </div>
          <div className="flex justify-between"><span>λ₂ = {fmt(fit.values[1])}</span><span>λ₁ = {fmt(fit.values[0])}</span></div>
          <M>{'v^\\top\\widehat\\Sigma v = \\sum_m \\lambda_m(q_m^\\top v)^2'}</M>
          <M>{`\\approx ${weights.map((x, i) => `${fmt(fit.values[i])}\\cdot${fmt(x, 4)}`).join(' + ')}`}</M>
          {locked && <M>{'a_1=0,\\quad v=\\pm q_2,\\quad \\mathrm{Var}(Z_2)=\\lambda_2'}</M>}
        </Section>
        <Section title={T.derivation}>
          <Tx>{T.preparation}</Tx>
          <M>{`X = ${texMat(fit.X, 3)},\\quad z = ${texMat(scores.map(z => [z]), 3)}`}</M>
          <M>{`\\frac{1}{5}\\sum_{i=1}^5 z_i^2 \\approx ${fmt(variance, 4)}`}</M>
          <Tx>{T.factor}</Tx>
          <M>{'\\frac1n\\sum_i (v^\\top x_i)(x_i^\\top v) = v^\\top\\!\\left(\\frac1n\\sum_i x_ix_i^\\top\\right)v'}</M>
          <M>{`v^\\top\\widehat\\Sigma v = v^\\top ${texMat(fit.S, 1)} v \\approx ${fmt(variance, 4)}`}</M>
          <M>{`(\\lambda_1,\\lambda_2) = (${fit.values.map(x => fmt(x)).join(', ')})`}</M>
          <p className="text-label text-muted-foreground">{T.rounded}</p>
        </Section>
      </Panel>
    </>
  )
}

// Fixed scale for both presets. All standardized rows have length at most 2.
const stripX = (z: number) => `${50 + 22.5 * z}%`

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

const circle = Array.from({ length: 129 }, (_, i) => [Math.cos(i * Math.PI / 64), Math.sin(i * Math.PI / 64)])

function Layers({ modeSwitch }: { modeSwitch: ReactNode }) {
  const t = useT()
  const T = t.pca
  const [active, setActive] = useState([true, true])
  const { layers, sum } = spectralSum(slideSpectrum, active)
  const rank = active.filter(Boolean).length
  return <>
    <Stage dim={2} extent={8.2} pan={false} label={T.layerStage}>
      <Axes extent={7.5} opacity={0.35} />
      <Line points={circle.map(to3)} color={C.guide} lineWidth={1.5} />
      {rank ? <Line points={circle.map(x => to3(mulMV(sum, x)))} color={C.violet} lineWidth={4} /> :
        <Dots pts={[[0, 0, 0]]} colors={C.violet} r={0.15} />}
      {slideSpectrum.vectors.map((q, i) => active[i] && (
        <Fragment key={i}>
          <Arrow to={to3(scale(q, slideSpectrum.values[i]))} head={0.38} color={PC_C[i]} />
          <Label position={to3(scale(q, slideSpectrum.values[i] + 1.15))} color={PC_C[i]}>
            <M>{`\\lambda_${i+1}q_${i+1}`}</M>
          </Label>
        </Fragment>
      ))}
    </Stage>
    <Panel title={t.app.titles.pca} formula="\widehat\Sigma=Q\Lambda Q^\top=\sum_m\lambda_m q_m q_m^\top" hint={T.layerHint}>
      {modeSwitch}
      <Explainer id="pca-layers" content={T.layerPlain} actions={[() => setActive([true, true]), () => setActive([false, true])]} />
      <Section title={T.layerTitle}>
        {layers.map((layer, i) => <div key={i} className="flex flex-col gap-xs">
          <Toggle label={<><Swatch color={PC_C[i]} /> {T.layer(i + 1)} · λ{i ? '₂' : '₁'} = {slideSpectrum.values[i]}</>}
            checked={active[i]} onChange={on => setActive(active.map((x, j) => i === j ? on : x))} />
          <M>{`q_${i+1}=\\tfrac{1}{\\sqrt5}${texMat(i ? [[-1], [2]] : [[2], [1]], 0)},\\quad \\lambda_${i+1}q_${i+1}q_${i+1}^\\top=${texMat(layer, 1)}`}</M>
        </div>)}
        <div role="status" className="flex justify-between gap-xs">
          <div>{T.sum} · {T.rank} {rank}<div><M>{texMat(sum, 1)}</M></div></div>
          <div>{T.target}<div><M>{texMat([[6, 2], [2, 3]], 0)}</M></div></div>
        </div>
      </Section>
    </Panel>
  </>
}

function Scree({ values, k }: { values: number[]; k: number }) {
  const T = useT().pca
  const result = explainedVariance(values)
  if (!result) return <p role="status">{T.zero}</p>
  const { shares, cumulative } = result
  const x = (i: number) => 52 + 110 * i
  const y = (v: number) => 12 + 90 * (1 - v)
  return <Section title={<Tx>{T.explained}</Tx>}>
    <div className="flex justify-between text-label">
      <span><Swatch color={C.violet} /> {T.scree}</span>
      <span><Swatch color={C.green} /> {T.cumulative}</span>
    </div>
    <svg viewBox="0 0 300 128" className="w-full text-label" aria-hidden>
      {[0, 0.5, 1].map(v => <g key={v}>
        <line x1="42" x2="281" y1={y(v)} y2={y(v)} stroke={C.grid} />
        <text x="36" y={y(v) + 4} textAnchor="end" fill={C.guide}>{v * 100}%</text>
      </g>)}
      <line x1={x(k-1)} x2={x(k-1)} y1="8" y2="106" stroke={C.guide} strokeDasharray="3 3" />
      {[cumulative, shares].map((series, j) => <g key={j} fill={j ? C.violet : C.green}>
        <polyline points={series.map((v, i) => `${x(i)},${y(v)}`).join(' ')} stroke={j ? C.violet : C.green} strokeWidth="2" fill="none" />
        {series.map((v, i) => <circle key={i} cx={x(i)} cy={y(v)} r={j ? 3 : 5} />)}
      </g>)}
      {shares.map((_, i) => <text key={i} x={x(i)} y="122" textAnchor="middle" fill={C.guide}>PC{i + 1}</text>)}
    </svg>
    <span className="sr-only">{T.cumulative} {cumulative.map(x => fmt(x * 100, 1) + '%').join(', ')}</span>
    {shares.map((v, i) => <Bar key={i} label={<><Swatch color={PC_C[i]} />PC{i + 1}</>} value={v} color={PC_C[i]} />)}
    <div role="status" className="text-muted-foreground">
      {T.keptPre} <span className="font-semibold text-foreground">{fmt(cumulative[k - 1] * 100, 1)}%</span> {T.keptPost(k)}
    </div>
  </Section>
}
