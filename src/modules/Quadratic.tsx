import { useCallback, useMemo, useState } from 'react'
import { Line } from '@react-three/drei'
import { Stage } from '@/components/Stage'
import { Arrow, Dots, Label, Segs, Surface } from '@/components/three'
import { Explainer, M, MatrixInput, Segmented, Panel, Presets, Section, SliderRow, Stat, Stats, Toggle, Tx } from '@/components/controls'
import { det, eig, identity, mulMV, rank, texVec, fmt, mulMM, rot2, texMat, transpose, type V3 } from '@/lib/math'
import { isoLines, sampleGrid } from '@/lib/contour'
import { form, gram, splitForm } from '@/lib/forms'
import { C } from '@/lib/palette'
import { useT } from '@/i18n'
import type { Dict } from '@/i18n/en'

const asymmetric = [[1, 1], [-1, 0.5]]
const R = 2.2
const Z = 0.18 // vertical exaggeration for display
const PRESETS: { key: keyof Dict['quadratic']['presets']; value: [number, number] }[] = [
  { key: 'bowl', value: [1.5, 0.6] },
  { key: 'saddle', value: [1.2, -1] },
  { key: 'valley', value: [1.5, 0] },
  { key: 'cap', value: [-1, -0.5] },
]

function classify(l1: number, l2: number): keyof Dict['quadratic']['classes'] {
  const e = 1e-14
  if (l1 > e && l2 > e) return 'bowl'
  if (l1 < -e && l2 < -e) return 'cap'
  if ((l1 > e && l2 < -e) || (l1 < -e && l2 > e)) return 'saddle'
  return 'valley'
}

export default function Quadratic() {
  const t = useT()
  const T = t.quadratic
  const [l1, setL1] = useState(1.5)
  const [l2, setL2] = useState(-0.8)
  const [th, setTh] = useState(0.5)
  const [contours, setContours] = useState(true)
  const [mode, setMode] = useState<'spectrum' | 'gram' | 'split'>('spectrum')
  const [B, setB] = useState(identity(2))
  const [input, setInput] = useState(asymmetric)
  const [x, setX] = useState([1, -1])
  const setup = (matrix: number[][]) => {
    if (mode === 'gram') setB(matrix)
    else setInput(matrix)
    setX([1, -1])
    setContours(true)
  }
  const { symmetric, skew } = useMemo(() => splitForm(input), [input])
  const A = useMemo(() => {
    if (mode === 'gram') return gram(B)
    if (mode === 'split') return symmetric
    const Q = rot2(th)
    return mulMM(mulMM(Q, [[l1, 0], [0, l2]]), transpose(Q))
  }, [l1, l2, th, B, mode, symmetric])
  const e = useMemo(() => eig(A, true), [A])
  const peak = Math.max(...e.values.map(Math.abs))
  const height = mode === 'spectrum' ? Z : Z / Math.max(1, peak)
  const f = useCallback((x: number, y: number) => height * (A[0][0] * x * x + 2 * A[0][1] * x * y + A[1][1] * y * y), [A, height])
  const iso = useMemo(() => {
    const g = sampleGrid(f, -R, R, -R, R, 80)
    return [-3, -2, -1.2, -0.6, -0.2, 0.2, 0.6, 1.2, 2, 3].map((c) => ({ c, data: isoLines(g, c, c + 0.015) }))
  }, [f])
  const fullRank = mode === 'gram' && rank(B) === 2
  const cls = mode === 'gram' ? (fullRank ? T.classes.bowl : T.classes.valley)
    : T.classes[classify(e.values[0] / (peak || 1), e.values[1] / (peak || 1))]

  return (
    <>
      <Stage dim={3} camPos={mode === 'spectrum' ? [6.5, -8, 6] : [5, -6.5, 8]} label={T.stage}>
        <Surface f={f} range={R} />
        {contours && iso.map(({ c, data }) => <Segs key={c} data={data} color={c > 0 ? C.pos : C.neg} opacity={0.7} width={1.2} />)}
        {e.vectors.map((v, i) => {
          const curve: V3[] = Array.from({ length: 61 }, (_, k) => {
            const s = -R + (2 * R * k) / 60
            return [v[0] * s, v[1] * s, f(v[0] * s, v[1] * s) + 0.02]
          })
          const c = i ? C.violet : C.amber
          return (
            <group key={i}>
              <Line points={curve} color={c} lineWidth={4} />
              <Label position={curve[60].map((x, j) => (j === 2 ? x + 0.3 : x * 1.08)) as V3} color={c}>
                <M>{`\\mathbf{q}_${i + 1}:\\ \\lambda_${i + 1}=${fmt(e.values[i])}`}</M>
              </Label>
            </group>
          )
        })}
        {mode !== 'spectrum' && <Dots pts={[[x[0], x[1], f(x[0], x[1]) + 0.03]]} colors={C.white} r={0.085} />}
        <Arrow to={[0, 0, 1.2]} color={C.guide} width={1.5} head={0.15} label={<M>{'f'}</M>} />
      </Stage>
      <Panel title={t.app.titles.quadratic} formula={mode === 'gram' ? 'x^\\top B^\\top Bx=\\|Bx\\|^2' : mode === 'split' ? 'A=S+K,\\quad x^\\top Ax=x^\\top Sx' : 'f(x)=x^\\top Ax=\\sum_{j=1}^2\\lambda_j(q_j^\\top x)^2'} hint={T.hint}>
        <div className="shrink-0"><Segmented label={t.common.mode} value={mode} onChange={setMode} options={[
          { value: 'spectrum', label: T.spectrum }, { value: 'gram', label: 'BᵀB' }, { value: 'split', label: T.split },
        ]} /></div>
        {mode === 'spectrum' ? <>
          <Explainer
            id="quadratic"
            content={T.plain}
            actions={[undefined, () => {
              const [a, b] = PRESETS.find((p) => p.key === 'valley')!.value
              setL1(a)
              setL2(b)
            }]}
          />
          <Section title={<>{T.spectrum} <M>{'A = Q\\Lambda Q^\\top'}</M></>}>
            <SliderRow label={<M>{'\\lambda_1'}</M>} name={T.eigenvalue(1)} value={l1} min={-2} max={2} onChange={setL1} />
            <SliderRow label={<M>{'\\lambda_2'}</M>} name={T.eigenvalue(2)} value={l2} min={-2} max={2} onChange={setL2} />
            <SliderRow label={<Tx>{T.rotation}</Tx>} name={T.rotationName} value={th} min={0} max={Math.PI} onChange={setTh} format={(v) => `${((v * 180) / Math.PI).toFixed(0)}°`} />
            <Presets items={PRESETS.map((p) => ({ name: T.presets[p.key], value: p.value }))} onPick={([a, b]) => (setL1(a), setL2(b))} />
          </Section>
        </> : <>
          <Explainer key={mode} id={`quadratic-${mode}`} content={mode === 'gram' ? T.gramPlain : T.splitPlain}
            actions={mode === 'gram' ? [() => setup([[1, 1], [1, 1]]), () => setup(identity(2))]
              : [() => setup(asymmetric), () => setup(splitForm(asymmetric).symmetric)]} />
          <Section title={mode === 'gram' ? 'BᵀB' : T.split}>
            {mode === 'gram' ? <>
              <MatrixInput label="B =" value={B} onChange={setB} />
              <M>{`Bx=${texVec(mulMV(B, x))}`}</M>
            </> : <>
              <MatrixInput label="A =" value={input} onChange={setInput} />
              <div className="math-scroll"><M>{`S=\\tfrac{A+A^\\top}{2}=${texMat(symmetric)}`}</M></div>
              <div className="math-scroll"><M>{`K=\\tfrac{A-A^\\top}{2}=${texMat(skew)}`}</M></div>
              <M>{'x^\\top Kx=0'}</M>
            </>}
          </Section>
          <Section title={T.probe}>
            {x.map((v, i) => <SliderRow key={i} label={i ? 'x₂' : 'x₁'} value={v} min={-2} max={2} step={0.1}
              onChange={n => setX(x.map((a, j) => i === j ? n : a))} />)}
            <div role="status">{mode === 'gram' && (fullRank ? T.full : T.dependent)} f(x) = {fmt(form(A, x), 4)} · {peak ? cls.name : T.flat}</div>
            {mode === 'gram' && <div className="math-scroll"><M>{`B^\\top B=${texMat(A)}`}</M></div>}
          </Section>
        </>}
        {mode === 'spectrum' && <Section title={T.result}>
          <div className="math-scroll">
            <M>{`A = ${texMat(A)}`}</M>
          </div>
          <Stats>
            <Stat label="det A = λ₁λ₂">{fmt(det(A), 3)}</Stat>
            <Stat label={T.trace}>{fmt(A[0][0] + A[1][1], 3)}</Stat>
            <Stat label={T.classification} className="col-span-2">
              {cls.name}
              <span className="block font-normal text-muted-foreground">{cls.note}</span>
            </Stat>
          </Stats>
        </Section>}
        <Section title={t.common.display}>
          <Toggle label={T.levelSets} checked={contours} onChange={setContours} />
          {mode === 'spectrum' && <p className="text-muted-foreground">
            <Tx>{T.explain}</Tx>
          </p>}
        </Section>
      </Panel>
    </>
  )
}
