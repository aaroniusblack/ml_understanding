import { type ReactNode, useMemo, useState } from 'react'
import * as THREE from 'three'
import { ellipse, gaussianDisk } from '@/lib/spectral'
import { Edges, Line } from '@react-three/drei'
import { Stage } from '@/components/Stage'
import { Arrow, Axes, Grid } from '@/components/three'
import { Bar, Explainer, M, MatrixInput, Panel, PlayBar, Presets, Section, Segmented, SliderRow, Stat, Stats } from '@/components/controls'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { det, fmt, identity, lerpMat, mulMV, num, rank, texMat, to3, toMatrix4, type Mat } from '@/lib/math'
import { sarrus, swapRows, type SarrusTerm } from '@/lib/products'
import { C, tint } from '@/lib/palette'
import { useT } from '@/i18n'
import type { Dict } from '@/i18n/en'

type PresetKey = keyof Dict['determinant']['presets']
const PRESETS: Record<2 | 3, { key: PresetKey; value: Mat }[]> = {
  2: [
    { key: 'stretch', value: [[2, 0], [0, 1.5]] },
    { key: 'shear', value: [[1, 1.2], [0, 1]] },
    { key: 'flip', value: [[0, 1], [1, 0]] },
    { key: 'singular', value: [[1, 2], [0.5, 1]] },
  ],
  3: [
    { key: 'stretch', value: [[1.5, 0, 0], [0, 1.2, 0], [0, 0, 1.4]] },
    { key: 'shear', value: [[1, 0.6, 0.4], [0, 1, 0.5], [0, 0, 1]] },
    { key: 'mirror', value: [[1, 0, 0], [0, 1, 0], [0, 0, -1]] },
    { key: 'plane', value: [[1, 0, 1], [0, 1, 1], [0, 0, 0]] },
    { key: 'line', value: [[1, 1, 1], [0.5, 0.5, 0.5], [0, 0, 0]] },
  ],
}

/** Deck 01, s. 14, and an original practice matrix (det = −3). */
const SLIDE: Mat = [[2, 1, 1], [1, 2, 1], [1, 1, 2]]
const PRACTICE: Mat = [[3, 1, 2], [0, 2, 1], [1, 4, 2]]
const SWAPS: [number, number][] = [[0, 1], [0, 2], [1, 2]]
const par = (x: number) => (x < 0 ? `(${num(x)})` : num(x))
const termTex = (A: Mat, t: SarrusTerm) =>
  `${t.sign > 0 ? '+' : '-'}\\;${t.cells.map(([i, j]) => `a_{${i + 1}${j + 1}}`).join('')} = ${t.sign > 0 ? '' : '-'}${t.cells.map(([i, j]) => par(A[i][j])).join('\\cdot ')} = ${num(t.value)}`

/** A with its first two columns repeated; the cells of the current diagonal are tinted by the sign of their product. */
function SarrusScheme({ A, term }: { A: Mat; term?: SarrusTerm }) {
  return (
    <div aria-hidden className="grid grid-cols-5 gap-2xs font-medium tabular-nums">
      {[0, 1, 2].flatMap((i) =>
        [0, 1, 2, 3, 4].map((c) => {
          const on = term?.scheme.some(([r, k]) => r === i && k === c)
          return (
            <div
              key={`${i}${c}`}
              className={cn('flex h-7 items-center justify-center rounded-xs border', c > 2 ? 'border-dashed border-border text-muted-foreground' : 'border-input', on && 'font-semibold text-foreground')}
              style={on ? { background: tint(term!.sign > 0 ? C.pos : C.neg, 0.35) } : undefined}
            >
              {num(A[i][c % 3])}
            </div>
          )
        }),
      )}
    </div>
  )
}

// Unit square / cube occupying [0,1]^d so the linear map sends it to the parallelogram / parallelepiped.
const square = new THREE.PlaneGeometry(1, 1).translate(0.5, 0.5, 0)
const cube = new THREE.BoxGeometry(1, 1, 1).translate(0.5, 0.5, 0.5)

export default function Determinant() {
  const t = useT()
  const T = t.determinant
  const [dimSel, setDim] = useState<2 | 3>(2)
  const [mats, setMats] = useState<Record<2 | 3, Mat>>({ 2: [[1.5, 0.6], [0.4, 1.2]], 3: [[1.2, 0.4, 0.2], [0.1, 1, 0.5], [0.2, 0.1, 1.3]] })
  const [tt, setT] = useState(1)
  const [mode, setMode] = useState<'volume' | 'sarrus' | 'gaussian'>('volume')
  const [S, setS] = useState<Mat>(SLIDE)
  const [steps, setSteps] = useState(0)
  const [swapped, setSwapped] = useState('')
  const isSarrus = mode === 'sarrus'
  const dim = isSarrus ? 3 : dimSel
  const A = isSarrus ? S : mats[dim]
  const At = useMemo(() => (isSarrus ? S : lerpMat(A, tt)), [isSarrus, S, A, tt])
  const M4 = useMemo(() => toMatrix4(At), [At])
  const d = det(At)
  const r = rank(At)
  const color = Math.abs(d) < 1e-3 ? C.amber : d > 0 ? C.pos : C.neg
  const unit = T.unit[dim]
  const presets = PRESETS[dim].map((p) => ({ name: T.presets[p.key], value: p.value }))
  const load2 = (k: PresetKey) => (setDim(2), setMats({ ...mats, 2: PRESETS[2].find((p) => p.key === k)!.value }), setT(1))
  const loadS = (m: Mat, n = 0) => (setS(m), setSteps(n), setSwapped(''))
  const swap = (i: number, j: number) => (setS(swapRows(S, i, j)), setSwapped(T.sarrus.swapped(i + 1, j + 1)))
  const terms = sarrus(S)
  const shown = terms.slice(0, steps)
  const sum = shown.reduce((a, x) => a + x.value, 0)
  const current = steps > 0 ? terms[steps - 1] : undefined
  const modeSwitch = <Segmented label={t.common.mode} value={mode} onChange={setMode} options={[{ value: 'volume', label: T.modes.volume }, { value: 'sarrus', label: T.modes.sarrus }, { value: 'gaussian', label: T.gaussian }]} />
  if (mode === 'gaussian') return <Gaussian modes={modeSwitch} />

  return (
    <>
      <Stage key={mode} dim={dim} label={isSarrus ? T.sarrus.stage : T.stage(dim)} extent={3.2} camPos={isSarrus ? [9, -10, 8] : [4, -5, 4]} target={isSarrus ? [1.5, 1.5, 1.5] : [0.5, 0.5, 0.5]}>
        <Grid extent={dim === 2 ? 8 : 2} lattice={dim === 3} opacity={0.08} />
        <Grid extent={dim === 2 ? 8 : 2} lattice={dim === 3} matrix={M4} color={C.warp} opacity={dim === 2 ? 0.3 : 0.14} />
        <Axes dim={dim} extent={dim === 2 ? 8 : 3} opacity={0.3} />
        <group matrixAutoUpdate={false} matrix={M4}>
          <mesh geometry={dim === 2 ? square : cube}>
            <meshBasicMaterial color={color} transparent opacity={dim === 2 ? 0.35 : 0.28} side={THREE.DoubleSide} depthWrite={false} />
            <Edges color={color} />
          </mesh>
        </group>
        {identity(dim).map((e, i) => (
          <Arrow key={i} to={to3(mulMV(At, e))} color={[C.i, C.j, C.k][i]} width={4} label={<M>{`${isSarrus ? 'A' : 'A_t'}\\mathbf{e}_${i + 1}`}</M>} />
        ))}
      </Stage>
      {isSarrus ? (
      <Panel title={T.title} formula="\det A = a_{11}a_{22}a_{33} + a_{12}a_{23}a_{31} + a_{13}a_{21}a_{32} - a_{13}a_{22}a_{31} - a_{11}a_{23}a_{32} - a_{12}a_{21}a_{33}" hint={T.sarrus.hint}>
        <div className="shrink-0 text-label [&_button]:flex-auto">{modeSwitch}</div>
        <Explainer key="sarrus" id="determinant-sarrus" content={T.sarrus.plain} actions={[() => loadS(SLIDE), () => loadS(swapRows(SLIDE, 0, 1), 6), () => loadS(PRACTICE)]} />
        <Section title={t.common.matrix}>
          <MatrixInput label="A =" value={S} onChange={setS} />
          <Presets items={[{ name: T.sarrus.presets.slide, value: SLIDE }, { name: T.sarrus.presets.practice, value: PRACTICE }]} onPick={(m) => loadS(m)} />
          <div className="flex items-center justify-between gap-sm">
            <span className="text-muted-foreground">{T.sarrus.swap}</span>
            <div className="flex gap-2xs">
              {SWAPS.map(([i, j]) => (
                <Button key={`${i}${j}`} size="sm" variant="secondary" aria-label={T.sarrus.swapName(i + 1, j + 1)} onClick={() => swap(i, j)}>
                  {i + 1} ↔ {j + 1}
                </Button>
              ))}
            </div>
          </div>
          <span role="status" className="sr-only">
            {swapped}
          </span>
        </Section>
        <Section title={T.sarrus.scheme}>
          <SarrusScheme A={S} term={current} />
          <SliderRow label={T.sarrus.steps} name={T.sarrus.stepsName} value={steps} min={0} max={6} step={1} keyStep={1} onChange={setSteps} format={(v) => `${v} / 6`} />
          {shown.length > 0 && (
            <ol className="flex flex-col gap-2xs">
              {shown.map((x, k) => (
                <li key={k} className={cn('math-scroll', k < steps - 1 && 'text-muted-foreground')}>
                  <M>{termTex(S, x)}</M>
                </li>
              ))}
            </ol>
          )}
          <span role="status" className="sr-only">
            {current ? T.sarrus.stepStatus(steps, current.sign > 0 ? '+' : '−', current.cells.map(([i, j]) => `a${i + 1}${j + 1}`).join(' · '), num(current.value)) : ''}
          </span>
          <Stats>
            <Stat label={T.sarrus.sum}>{steps ? num(sum) : '—'}</Stat>
            <Stat label="det A">{steps === 6 ? num(sum) : '?'}</Stat>
          </Stats>
          <p className="text-muted-foreground">{steps === 6 ? T.sarrus.check(num(sum)) : T.sarrus.hidden}</p>
        </Section>
      </Panel>
      ) : (
      <Panel title={T.title} formula={T.formula(dim)} hint={T.hint}>
        <div className="shrink-0 text-label [&_button]:flex-auto">{modeSwitch}</div>
        <Explainer id="determinant" content={T.plain} actions={[() => load2('stretch'), () => load2('flip'), () => load2('singular')]} />
        <Segmented label={t.common.dimension} value={dim} onChange={setDim} options={[{ value: 2, label: T.dims[2] }, { value: 3, label: T.dims[3] }]} />
        <Section title={t.common.matrix}>
          <MatrixInput label="A =" value={A} onChange={(m) => setMats({ ...mats, [dim]: m })} />
          <Presets items={presets} onPick={(m) => setMats({ ...mats, [dim]: m })} />
        </Section>
        <Section title={T.animate}>
          <PlayBar t={tt} onChange={setT} name={T.warp} duration={2.5} />
        </Section>
        <Section title={T.scaling}>
          <Stats cols={3}>
            <Stat label="det(A_t)">{fmt(d, 3)}</Stat>
            <Stat label={`|${unit}| ×`}>{fmt(Math.abs(d), 2)}</Stat>
            <Stat label={T.rank}>{r}</Stat>
          </Stats>
          <Bar value={Math.min(1, Math.abs(d) / Math.max(1, Math.abs(det(A)), 2))} color={color} label={unit} />
          <div className="math-scroll">
            <M>
              {dim === 2
                ? `\\det ${texMat(At)} = ${fmt(At[0][0])}\\cdot${fmt(At[1][1])} - ${fmt(At[0][1])}\\cdot${fmt(At[1][0])} = ${fmt(d, 3)}`
                : `\\det(A_t) = \\mathbf{a}_1\\cdot(\\mathbf{a}_2\\times\\mathbf{a}_3) = ${fmt(d, 3)}`}
            </M>
          </div>
          <p className="text-muted-foreground">{r < dim ? T.collapse(dim, r) : d < 0 ? T.negative(dim, fmt(Math.abs(d))) : T.positive(dim, fmt(d))}</p>
        </Section>
      </Panel>
      )}
    </>
  )
}

function Gaussian({ modes }: { modes: ReactNode }) {
  const t = useT()
  const T = t.determinant
  const [a, setA] = useState(2)
  const [b, setB] = useState(1)
  const A = [[a, 0], [0, b]]
  const { area, factor, peak, logDet, covariance } = gaussianDisk(A)
  const setup = (width: number) => {
    setA(width)
    setB(1)
  }
  const color = a < 0 ? C.neg : a > 0 ? C.pos : C.amber
  return <>
    <Stage dim={2} extent={2.85} label={T.diskStage} frameloop="demand">
      <Grid extent={7} opacity={0.3} />
      <Axes extent={6} opacity={0.4} />
      <mesh scale={[a, b, 1]}>
        <circleGeometry args={[1, 128]} />
        <meshBasicMaterial color={color} transparent opacity={0.18} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <Line points={ellipse(A).map(to3)} color={color} lineWidth={3} />
      <Line points={ellipse(identity(2)).map(to3)} color={C.white} dashed dashSize={0.09} gapSize={0.06} lineWidth={2} />
      <Arrow to={[a, 0, 0]} color={color} width={4} />
    </Stage>
    <Panel title={T.title} formula="\pi|\det A|=\pi(\det\Sigma)^{1/2},\quad \Sigma=AA^\top" hint={T.diskHint}>
      <div className="shrink-0 text-label [&_button]:flex-auto">{modes}</div>
      <Explainer id="determinant-gauss" content={T.diskPlain} actions={[() => setup(2), () => setup(-2)]} />
      <Section title={t.common.matrix}>
        <SliderRow label="a₁₁" value={a} min={-2} max={2} step={0.1} keyStep={0.1} onChange={setA} />
        <SliderRow label="a₂₂" value={b} min={0.1} max={2} step={0.1} keyStep={0.1} onChange={setB} />
        <div role="status">
          <Stats>
            <Stat label={T.area}>{fmt(area, 3)}</Stat>
            <Stat label={T.peak}>{peak === null ? '—' : fmt(peak, 4)}</Stat>
            <Stat label="√det Σ">{fmt(factor)}</Stat>
            <Stat label="log det Σ">{logDet === null ? '—' : fmt(logDet, 3)}</Stat>
          </Stats>
          {!factor && <p>{T.singularDisk}</p>}
        </div>
        <M>{`A=${texMat(A, 1)},\\quad\\Sigma=${texMat(covariance)}`}</M>
        {factor > 0 && <>
          <M>{'p(\\mu)=1/(2\\pi(\\det\\Sigma)^{1/2})'}</M>
          <p>{T.qda} <M>{'-\\tfrac12\\log\\det\\Sigma_k'}</M>.</p>
        </>}
      </Section>
    </Panel>
  </>
}
