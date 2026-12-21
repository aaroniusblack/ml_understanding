import { useMemo, useState } from 'react'
import { Stage } from '@/components/Stage'
import { Arrow, Axes, Dots, Grid, Label, Segs } from '@/components/three'
import { Explainer, M, MatrixInput, Panel, PlayBar, Presets, Section, Segmented, SliderRow } from '@/components/controls'
import { basisFrame, diagonalize, mulMV, normalize, num, orbit, scale, texMat, to3, toMatrix4, type Mat, type Vec } from '@/lib/math'
import { quarterTurn, shear, slide, symmetricSlide } from '@/lib/eigenExamples'
import { C } from '@/lib/palette'
import { useT } from '@/i18n'

const stops = ['x', 'P⁻¹', 'D', 'P']
const pair = (v: Vec) => `(${v.map(n => num(n)).join(', ')})`

export default function Diagonalization() {
  const t = useT()
  const T = t.diagonalization
  const [mode, setMode] = useState<'steps' | 'powers'>('steps')
  const [A, setA] = useState(slide)
  const [x, setX] = useState([3, 3])
  const [progress, setProgress] = useState(0)
  const [reset, setReset] = useState(0)
  const [k, setK] = useState(2)
  const powers = mode === 'powers'
  const result = useMemo(() => diagonalize(A), [A])
  const basis = result.kind === 'real' ? result : null
  const stop = Math.ceil(progress * 3)
  function jump(i: number) {
    setReset(n => n + 1)
    setProgress(i / 3)
  }
  function setup(matrix: Mat, start = [3, 3], exponent = 2) {
    setA(matrix)
    setX(start)
    setK(exponent)
    jump(0)
  }

  const frame = basis && !powers ? basisFrame(A, basis.inverse, basis.D, progress) : null
  const points = frame ? [mulMV(frame, x)] : orbit(A, x, basis ? k : 1)
  const tip = points[points.length - 1]
  const factor = 3 / Math.max(3, ...points.flat().map(Math.abs))
  const display = (v: Vec) => to3(scale(v, factor))
  const lines = result.kind === 'defective' ? [result.direction] : powers && basis ? basis.columns : []
  const caption = !basis ? `Ax = ${pair(tip)}` : powers ? `k = ${k} · Aᵏx = ${pair(tip)}` : `${T.stages[stop]} · ${pair(tip)}`
  const presets = [
    { name: t.eigen.presets.slide, value: slide },
    { name: t.eigen.presets.symmetricSlide, value: symmetricSlide },
    { name: T.shear, value: shear },
    { name: T.turn, value: quarterTurn },
  ]

  return <>
    <Stage frameloop="demand" dim={2} extent={4} label={basis ? powers ? T.powerScene : T.stepScene : caption}>
      <group scale={frame ? Math.max(factor, 0.1) : 1}>
        <Grid extent={50} opacity={0.28} />
      </group>
      <Axes extent={10} />
      {frame && <group scale={factor}><Grid extent={20} matrix={toMatrix4(frame)} color={C.warp} opacity={0.35} /></group>}
      {lines.map((v, i) => {
        const color = i ? C.violet : C.amber
        const axis = normalize(v)
        const side = axis[1] > 0 ? -1 : 1
        return <group key={i}>
          <Segs data={[-12, 12].flatMap(n => to3(scale(axis, n)))} color={color} opacity={0.8} width={2} />
          {basis && <Label position={to3(scale(axis, side * 2.7))} color={color}>
            <span className="bg-background px-2xs"><M>{`\\lambda_${i + 1}=${num(basis.D[i][i])}`}</M></span>
          </Label>}
        </group>
      })}
      {!frame && <>
        <Segs data={points.slice(1).flatMap((p, i) => [...display(points[i]), ...display(p)])} color={C.guide} width={2} dashed />
        <Dots pts={points.slice(0, -1).map(display)} colors={C.white} r={0.075} />
      </>}
      <group renderOrder={1}><Arrow to={display(tip)} color={C.green} width={4} /></group>
      {!frame && <Dots pts={[display(tip)]} colors={C.green} r={0.08} />}
    </Stage>
    <Panel title={t.app.titles.diagonalization} hint={caption}
      formula={!basis ? '\\det(A-\\lambda I)=0' : powers ? 'A^k=PD^kP^{-1}' : 'A=PDP^{-1}'}>
      {powers
        ? <Explainer key="powers" id="diagonalization-powers" content={T.powerPlain}
            actions={[() => setup(slide), () => setup(slide, [-1, 1], 0)]} />
        : <Explainer key="steps" id="diagonalization" content={T.stepPlain}
            actions={[() => setup(slide), () => setup(shear), () => setup(symmetricSlide)]} />}
      <div className="shrink-0">
        <Segmented label={t.common.mode} value={mode} onChange={setMode}
          options={[{ value: 'steps', label: T.steps }, { value: 'powers', label: T.powers }]} />
      </div>
      {basis ? <Section title={powers ? T.powers : t.common.step}>
        {powers
          ? <SliderRow label={T.exponent} min={0} max={8} step={1} value={k} format={String} onChange={setK} />
          : <>
            <Segmented label={t.common.step} value={stop} options={stops.map((label, value) => ({ label, value }))} onChange={jump} />
            <PlayBar key={reset} t={progress} onChange={setProgress} duration={6} valueText={v => T.stages[Math.ceil(3 * v)]} />
          </>}
        <div role="status" className="font-mono">{caption}</div>
      </Section> : <div role="status">{result.kind === 'complex' ? T.complex : T.defective}</div>}
      <Section title={t.common.matrix}>
        <MatrixInput label="A =" value={A} onChange={setA} />
        <Presets items={presets} onPick={setup} />
        <MatrixInput label="x^T =" name={T.start} value={[x]} onChange={([v]) => setX(v)} />
      </Section>
      {basis && <>
        {powers && <Section title={T.path}>
          <M>{'A^2=PD(P^{-1}P)DP^{-1}'}</M>
          <div className="math-scroll"><M>{`D^{${k}}=${texMat(basis.diagonal(k))}`}</M></div>
          <div className="math-scroll"><M>{`A^{${k}}=${texMat(basis.power(k))}`}</M></div>
          {points.map((v, i) => <div key={i} className="flex items-center justify-between gap-xs font-mono">
            <M>{i ? `A^{${i}}x` : 'x'}</M>{pair(v)}
          </div>)}
        </Section>}
        <Section title={T.factors}>
          <p>{T.derivation}</p>
          <M>{'AP=PD\\implies A=PDP^{-1}'}</M>
          <div className="math-scroll"><M>{`${basis.layers.length ? 'Q=' : ''}P=${texMat(basis.P)}`}</M></div>
          <div className="math-scroll"><M>{`D=${texMat(basis.D)}`}</M></div>
          <div className="math-scroll"><M>{`P^{-1}=${texMat(basis.inverse)}`}</M></div>
        </Section>
        {!!basis.layers.length && <Section title={T.sum}>
          <p>{T.spectral}</p>
          <M>{'Q^TQ=I,\\quad A=Q\\Lambda Q^T'}</M>
          <M>{'A=\\sum_{m=1}^2\\lambda_m q_m q_m^T'}</M>
          {basis.layers.map((layer, i) => <div key={i} className="math-scroll">
            <M>{`\\lambda_${i+1}q_${i+1}q_${i+1}^T=${texMat(layer)}`}</M>
          </div>)}
        </Section>}
      </>}
    </Panel>
  </>
}
