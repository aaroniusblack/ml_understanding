import { type PointerEvent, type ReactNode, useMemo, useState } from 'react'
import { Line } from '@react-three/drei'
import { Matrix, QrDecomposition, inverse } from 'ml-matrix'
import { CircleAlert } from 'lucide-react'
import { PlotStage, Stage } from '@/components/Stage'
import { Arrow, Axes, Dots, Label, PlaneQuad } from '@/components/three'
import { Explainer, M, MatrixInput, Panel, PlayBar, Section, Segmented, SliderRow, Stat, Stats, Toggle, Tx } from '@/components/controls'
import { Button } from '@/components/ui/button'
import { add, clamp, det, dot, fmt, lerpV, norm, normalize, rng, scale, sub, texMat, texVec, to3, type Mat, type V3 } from '@/lib/math'
import { useIsDesktop } from '@/lib/a11y'
import { diagnostics, featureLesson, type Feature, orthogonalLesson, collinearityLesson, hatLesson, leverageLesson, projectionDesign as X0, targets } from '@/lib/regression'
import { normalLesson } from '@/lib/normal'
import { hasOffset } from '@/lib/forms'
import { C } from '@/lib/palette'
import { useT } from '@/i18n'

function solveOLS(X: Mat, y: number[]) {
  const Xm = new Matrix(X)
  const Xt = Xm.transpose()
  const XtX = Xt.mmul(Xm)
  if (Math.abs(det(XtX.to2DArray())) < 1e-9) return null
  const beta = inverse(XtX).mmul(Xt).mmul(Matrix.columnVector(y)).getColumn(0) // (XᵀX)⁻¹Xᵀy
  const yhat = Xm.mmul(Matrix.columnVector(beta)).getColumn(0)
  const e = sub(y, yhat)
  const Q = new QrDecomposition(Xm).orthogonalMatrix
  return { beta, yhat, e, q1: Q.getColumn(0), q2: Q.getColumn(1), Xte: Xt.mmul(Matrix.columnVector(e)).getColumn(0) }
}

/** Data-space view: the same fit as a line through (xᵢ, yᵢ). */
function DataPlot({ X, y, beta }: { X: Mat; y: number[]; beta: number[] }) {
  const t = useT()
  const xs = X.map((r) => r[1])
  const intercept = hasOffset(X)
  const lo = Math.min(...xs, 0) - 0.5, hi = Math.max(...xs, 0) + 0.5
  const ylo = Math.min(...y, 0) - 0.5, yhi = Math.max(...y, 0) + 0.5
  const W = 300, Hh = 140
  const px = (x: number) => ((x - lo) / (hi - lo)) * W
  const py = (v: number) => Hh - ((v - ylo) / (yhi - ylo)) * Hh
  const fit = (x: number) => (intercept ? beta[0] + beta[1] * x : beta[1] * x)
  return (
    <svg viewBox={`0 0 ${W} ${Hh}`} role="img" aria-label={t.regression.plot(xs.length, intercept)} className="w-full border-y border-border">
      <line x1={0} x2={W} y1={py(0)} y2={py(0)} className="stroke-input" />
      <line x1={px(0)} x2={px(0)} y1={0} y2={Hh} className="stroke-input" />
      {intercept && <line x1={px(lo)} x2={px(hi)} y1={py(fit(lo))} y2={py(fit(hi))} stroke={C.green} strokeWidth={2} />}
      {xs.map((x, i) => (
        <g key={i}>
          <line x1={px(x)} x2={px(x)} y1={py(y[i])} y2={py(beta[0] * X[i][0] + beta[1] * x)} stroke={C.neg} strokeDasharray="3 3" />
          <circle cx={px(x)} cy={py(y[i])} r={4} fill={C.amber} />
        </g>
      ))}
    </svg>
  )
}

export default function Regression() {
  const t = useT()
  const T = t.regression
  const desktop = useIsDesktop()
  const [mode, setMode] = useState<'projection' | 'normal' | 'hat' | 'leverage' | 'collinear' | 'features' | 'ortho' | 'diagnostics'>('projection')
  const modes = <div className="shrink-0 [&_[role=radiogroup]]:flex-wrap [&_button]:basis-1/4 [&_button]:whitespace-nowrap [&_button:nth-child(-n+2)]:basis-1/2"><Segmented label={t.common.mode} value={mode} onChange={setMode} options={[
    { value: 'projection', label: T.projection }, { value: 'normal', label: T.normal },
    { value: 'hat', label: T.hat }, { value: 'leverage', label: T.leverage }, { value: 'collinear', label: T.collinear },
    { value: 'features', label: T.features }, { value: 'ortho', label: T.ortho }, { value: 'diagnostics', label: T.diagnostics },
  ]} /></div>
  const [X, setX] = useState<Mat>(X0)
  const [Y, setY] = useState<Mat>(targets.map(v => [v]))
  const [tt, setT] = useState(1)
  const [combo, setCombo] = useState(true)
  const y = Y.map((r) => r[0])
  const sol = useMemo(() => solveOLS(X, Y.map((r) => r[0])), [X, Y])
  const first = hasOffset(X) ? 0 : 1
  const x1 = X.map((r) => r[0]), x2 = X.map((r) => r[1])

  const randomize = () => {
    const r = rng(Math.floor(Math.random() * 1e6))
    const xs = [r.n(), r.n(), r.n()].map((v) => +(v * 1.2).toFixed(2))
    setX(xs.map((v) => [1, v]))
    setY(xs.map((v) => [+(0.8 + 0.6 * v + r.n() * 0.8).toFixed(2)]))
  }

  if (mode === 'features') return <Features modes={modes} />
  if (mode === 'ortho') return <Orthogonal modes={modes} />
  if (mode === 'diagnostics') return <Diagnostics modes={modes} />
  if (mode === 'hat') return <Hat modes={modes} />
  if (mode === 'leverage') return <Leverage modes={modes} />
  if (mode === 'collinear') return <Collinearity modes={modes} />
  if (mode === 'normal') return <NormalEquations modes={modes} />

  let scene = null
  if (sol) {
    const p = lerpV(y, sol.yhat, tt)
    const b1x1 = scale(x1, sol.beta[0])
    const eDir = normalize(sol.e), inDir = normalize(scale(sol.yhat, -1))
    const k = Math.min(0.25, norm(sol.e) / 2)
    const corner = [add(sol.yhat, scale(eDir, k)), add(add(sol.yhat, scale(eDir, k)), scale(inDir, k)), add(sol.yhat, scale(inDir, k))].map(to3)
    scene = (
      <>
        <PlaneQuad u={to3(sol.q1)} v={to3(sol.q2)} size={3.6} color={C.violet} opacity={0.14} />
        {[-3, -1.5, 0, 1.5, 3].flatMap((a) => [
          <Line key={`a${a}`} points={[to3(add(scale(sol.q1, a), scale(sol.q2, -3.6))), to3(add(scale(sol.q1, a), scale(sol.q2, 3.6)))]} color={C.violet} lineWidth={0.8} transparent opacity={0.3} />,
          <Line key={`b${a}`} points={[to3(add(scale(sol.q2, a), scale(sol.q1, -3.6))), to3(add(scale(sol.q2, a), scale(sol.q1, 3.6)))]} color={C.violet} lineWidth={0.8} transparent opacity={0.3} />,
        ])}
        <Label position={to3(add(scale(sol.q1, 3.2), scale(sol.q2, 3.2)))} color={C.violet}><M>{'\\mathcal{C}(X)'}</M></Label>
        <Arrow to={to3(x1)} color={C.pos} width={3} label={<M>{`\\mathbf{x}_${first}`}</M>} />
        <Arrow to={to3(x2)} color={C.k} width={3} label={<M>{`\\mathbf{x}_${first + 1}`}</M>} />
        <Arrow to={to3(y)} color={C.amber} width={4} label={<M>{'\\mathbf{y}'}</M>} />
        <Arrow to={to3(sol.yhat)} color={C.green} width={4} label={<M>{'\\hat{\\mathbf{y}}'}</M>} />
        <Arrow from={to3(sol.yhat)} to={to3(y)} color={C.neg} width={2.5} dashed head={0.15} label={<M>{'\\mathbf{e}'}</M>} />
        {norm(sol.e) > 0.05 && <Line points={corner} color={C.white} lineWidth={1.5} />}
        {tt > 0 && tt < 1 && <Arrow to={to3(p)} color={C.white} width={2} opacity={0.8} />}
        {combo && (
          <>
            <Arrow to={to3(b1x1)} color={C.pos} width={2} dashed opacity={0.8} head={0.15} label={desktop && <M>{`${fmt(sol.beta[0])}\\,\\mathbf{x}_${first}`}</M>} />
            <Arrow from={to3(b1x1)} to={to3(sol.yhat)} color={C.k} width={2} dashed opacity={0.8} head={0.15} label={desktop && <M>{`${fmt(sol.beta[1])}\\,\\mathbf{x}_${first + 1}`}</M>} />
          </>
        )}
      </>
    )
  }

  return (
    <>
      <Stage dim={3} camPos={[-5.2, -5, 6.6]} target={[0.5, 0.5, 0.8]} label={T.stage}>
        <Axes dim={3} extent={3.5} opacity={0.35} />
        {[0, 1, 2].map((i) => (
          <Label key={i} position={[i === 0 ? 3.8 : 0, i === 1 ? 3.8 : 0, i === 2 ? 3.8 : 0] as V3} color={C.guide}>{T.obs(i + 1)}</Label>
        ))}
        {scene}
      </Stage>
      <Panel title={T.title} formula="\hat{\mathbf{y}} = X(X^\top X)^{-1}X^\top\mathbf{y},\quad X^\top\mathbf{e} = \mathbf{0}" hint={T.hint}>
        {modes}
        <Explainer
          id="regression"
          content={T.plain}
          actions={[
            () => (setX(X0), setY(targets.map(v => [v])), setCombo(true), setT(1)),
            // y = 0.5 + x for x = −1, 0.5, 2: y lies in the column space, so e = 0.
            () => (setX(X0), setY([[-0.5], [1], [2.5]]), setT(1)),
            // Equal x values make both columns (1, 1, 1): XᵀX is singular.
            () => setX([[1, 1], [1, 1], [1, 1]]),
          ]}
        />
        <Section title={T.design} aside={<Button size="sm" variant="ghost" onClick={randomize}>{T.randomize}</Button>}>
          <div className="flex gap-sm">
            <div className="flex-[2]"><MatrixInput label="X =" value={X} onChange={setX} cellLabel={(i, j) => T.xCell(i + 1, j + first)} /></div>
            <div className="flex-1"><MatrixInput label="\mathbf{y} =" value={Y} onChange={setY} cellLabel={(i) => T.yCell(i + 1)} /></div>
          </div>
          <p role="status">{first ? T.general : T.offset}</p>
          <M>{`\\hat y=\\beta_${first}x_${first}+\\beta_${first+1}x_${first+1}`}</M>
        </Section>
        {sol ? (
          <>
            <Section title={<Tx>{T.project}</Tx>}>
              <PlayBar t={tt} onChange={setT} label="\mathbf{y}\to\hat{\mathbf{y}}" name={T.progress} />
              <Toggle label={<Tx>{T.show}</Tx>} checked={combo} onChange={setCombo} />
            </Section>
            <Section title={T.solution}>
              <div className="math-scroll flex flex-wrap gap-sm">
                <M>{`\\begin{pmatrix}\\beta_${first}\\\\\\beta_${first+1}\\end{pmatrix} = ${texVec(sol.beta)}`}</M>
                <M>{`\\hat{\\mathbf{y}} = ${texVec(sol.yhat)}`}</M>
                <M>{`\\mathbf{e} = ${texVec(sol.e)}`}</M>
              </div>
              <Stats>
                <Stat label="‖e‖² (SSE)">{fmt(norm(sol.e) ** 2, 4)}</Stat>
                <Stat label="Xᵀe (≈ 0 ⇒ ⟂)">[{sol.Xte.map((v) => fmt(v, 3)).join(', ')}]</Stat>
              </Stats>
              <div className="math-scroll text-muted-foreground">
                <M>{`X^\\top X = ${texMat(new Matrix(X).transpose().mmul(new Matrix(X)).to2DArray())}`}</M>
              </div>
            </Section>
            <Section title={T.dataSpace}>
              <DataPlot X={X} y={y} beta={sol.beta} />
              <p className="text-muted-foreground">{T.explain}</p>
            </Section>
          </>
        ) : (
          <p role="alert" className="flex gap-xs text-destructive">
            <CircleAlert className="mt-[3px] size-4 shrink-0" />
            {T.singular}
          </p>
        )}
      </Panel>
    </>
  )
}

function NormalEquations({ modes }: { modes: ReactNode }) {
  const T = useT().regression
  const [duplicate, setDuplicate] = useState(false)
  const [shift, setShift] = useState(false)
  const [beta, setBeta] = useState([0, 0])
  const [lambda, setLambda] = useState(0)
  const [axis, setAxis] = useState(0)
  const [step, setStep] = useState(0)
  const [shown, setShown] = useState(false)
  const setup = (same: boolean, penalty: number) => {
    setDuplicate(same)
    setShift(false)
    setBeta(same ? [1, 0] : [0, 0])
    setLambda(penalty)
    setAxis(0)
    setStep(same ? 5 : 4)
    setShown(false)
  }
  const m = normalLesson(duplicate, shift, beta, lambda)
  const j = axis + 1
  const formulas = [
    ['\\nabla_\\beta(a^\\top\\beta)=a'],
    ['\\nabla_\\beta(\\beta^\\top\\beta)=2\\beta'],
    ['\\nabla_\\beta(\\beta^\\top A\\beta)=(A+A^\\top)\\beta', 'A=X^\\top X\\Rightarrow 2A\\beta'],
    ['RSS=(y-X\\beta)^\\top(y-X\\beta)', '=y^\\top y-2(X^\\top y)^\\top\\beta+\\beta^\\top X^\\top X\\beta',
      '\\nabla RSS=-2X^\\top y+2X^\\top X\\beta'],
    [`\\partial_{\\beta_${j}}RSS=-2\\sum_i x_{i${j}}e_i`, '\\nabla RSS=-2X^\\top e=0', 'X^\\top X\\hat\\beta=X^\\top y'],
    ['\\nabla L=\\nabla RSS+2\\lambda\\beta', '(X^\\top X+\\lambda I)\\hat\\beta=X^\\top y', '\\hat\\beta_0=\\bar y-\\bar x^\\top\\hat\\beta'],
  ]
  const pair = (v: number[]) => v.map(x => fmt(x, 3)).join(', ')
  return <>
    <Stage dim={2} pan={false} extent={5} label={T.normalStage}>
      <Label position={[-3.9, 2.85, 0]}>i</Label>
      <Label position={[-1.9, 2.85, 0]} color={C.amber}>yᵢ</Label>
      <Label position={[0, 2.85, 0]} color={C.green}>(Xβ)ᵢ</Label>
      <Label position={[3.2, 2.85, 0]}><M>{`-2x_{i${j}}e_i`}</M></Label>
      {m.y.map((y, i) => {
        const h = 1.45 - i * 1.85
        const start: V3 = [-0.95 + y, h, 0]
        const end: V3 = [-0.95 + m.prediction[i], h, 0.13]
        return <group key={i}>
          <Label position={[-3.9, h, 0]}>{i + 1}</Label>
          <Line points={[[-3, h, 0], [1.1, h, 0]]} color={C.grid} />
          <Line points={[[-0.95, h - 0.18, 0], [-0.95, h + 0.18, 0]]} color={C.guide} />
          {m.residual[i] !== 0 && <Line points={[start, end]} color={C.neg} lineWidth={4} />}
          <Dots pts={[start]} colors={C.amber} r={0.145} />
          <Dots pts={[end]} colors={C.green} r={0.09} />
          <Label position={[-0.95, h - 0.5, 0]} color={C.guide}>e = {fmt(m.residual[i])}</Label>
          <Label position={[3.2, h, 0]}>{fmt(m.partials[axis][i])}</Label>
        </group>
      })}
    </Stage>
    <Panel title={T.normal} formula="L=RSS+\lambda\|\beta\|^2,\quad e=y-X\beta" hint={T.normalHint}>
      {modes}
      <Explainer id="normal" content={T.normalPlain} actions={[() => setup(false, 0), () => setup(true, 0), () => setup(true, 2)]} />
      <Section title={T.weights}>
        {beta.map((v, i) => <SliderRow key={i} label={i ? 'β₂' : 'β₁'} value={v} min={-1} max={1} step={0.05}
          onChange={n => setBeta(beta.map((a, k) => i === k ? n : a))} />)}
        <SliderRow label="λ" min={0} max={4} step={0.1} value={lambda} onChange={setLambda} />
        <Toggle label={T.duplicate} checked={duplicate} onChange={setDuplicate} />
        <Toggle label={T.shift} checked={shift} onChange={setShift} />
        <div role="status">
          <Stats>
            <Stat label="RSS">{fmt(m.rss)}</Stat>
            <Stat label={T.penalty}>{fmt(m.penalty)}</Stat>
            <Stat className="col-span-2" label="∇L">({pair(m.gradient)})</Stat>
          </Stats>
        </div>
      </Section>
      <Section title={T.derive}>
        <div className="text-label [&_button]:px-2xs">
          <Segmented label={T.derive} value={step} onChange={setStep} options={T.steps.map((label, value) => ({ label, value }))} />
        </div>
        <p>{T.notes[step]}</p>
        {formulas[step].map(f => <div key={f} className="math-scroll"><M>{f}</M></div>)}
        <div className="flex items-center justify-between">{T.partial}
          <Segmented label={T.partial} value={axis} onChange={setAxis} options={[{ value: 0, label: 'β₁' }, { value: 1, label: 'β₂' }]} />
        </div>
        <div role="status">∂RSS / ∂β{axis ? '₂' : '₁'} = {fmt(m.rssGradient[axis])}</div>
        <div className="math-scroll"><M>{`e=${texVec(m.residual)},\\quad \\nabla RSS=${texVec(m.rssGradient)}`}</M></div>
        <M>{'X_{ij}=x_{ij}^{(0)}-\\bar x_j,\\quad y_i=y_i^{(0)}-\\bar y'}</M>
        <div className="math-scroll"><M>{`X=${texMat(m.X, 0)},\\quad y=${texVec(m.y, 0)}`}</M></div>
        <M>{`\\bar x=${texVec(m.means, 0)},\\quad\\bar y=${m.yBar}`}</M>
        <Button aria-expanded={shown} onClick={() => setShown(!shown)}>{shown ? T.hide : T.reveal}</Button>
        {shown && <div role="status" className="flex flex-col gap-xs">
          <div className="math-scroll"><M>{`X^\\top X+\\lambda I=${texMat(m.system, 1)}`}</M></div>
          <M>{`X^\\top y=${texVec(m.rhs, 0)}`}</M>
          {m.fit && m.offset !== null ? <>
            <p>{T.unique} · β̂ = ({pair(m.fit)})</p>
            <M>{`\\hat\\beta_0=\\bar y-\\bar x^\\top\\hat\\beta=${fmt(m.offset, 3)}`}</M>
          </> : T.family}
        </div>}
      </Section>
    </Panel>
  </>
}

const indices = [0, 1, 2]
const options = indices.map(value => ({ value, label: value + 1 }))
const list = (v: number[]) => v.map(x => fmt(x)).join(', ')

function Hat({ modes }: { modes: ReactNode }) {
  const T = useT().regression
  const [row, setRow] = useState(2)
  const [column, setColumn] = useState(0)
  const [delta, setDelta] = useState(3)
  const { H, changes, y, baseline, fitted } = hatLesson(column, delta)
  const setup = (j: number) => {
    setRow(2)
    setColumn(j)
    setDelta(0)
  }
  return <>
    <PlotStage label={T.hatStage}>
      <rect x={9} y={46 + row * 46} width={362} height={42} fill={C.amber} opacity={0.14} />
      <rect x={44 + column * 70} y={8} width={68} height={174} fill={C.pos} opacity={0.12} />
      <text x={24} y={31}>H</text>
      <text x={317} y={31} fill={C.green}>Δŷ</text>
      {indices.map(i => <g key={i}>
        <text x={78 + i * 70} y={31} fill={i === column ? C.pos : C.guide}>y{i + 1}</text>
        <g transform={`translate(0 ${71 + i * 46})`}>
          <text x={24} fill={i === row ? C.amber : C.guide}>{i + 1}</text>
          {H[i].map((h, j) => <text key={j} x={78 + j * 70} fill={j === column ? C.pos : i === row ? C.amber : C.white}>{fmt(h, 3)}</text>)}
          <text x={317} fill={C.green}>{fmt(changes[i])}</text>
        </g>
      </g>)}
      <path d="M48 45H40V182H48 M248 45H256V182H248" stroke={C.guide} fill="none" />
      {[T.before, T.after].map((label, k) => <g key={label} transform={`translate(0 ${239 + k * 43})`}>
        <text x={12} textAnchor="start" fill={C.guide}>{label}</text>
        {(k ? fitted : baseline).map((v, i) => <text key={i} x={134 + i * 94} fill={k ? C.green : C.white}>{fmt(v)}</text>)}
      </g>)}
      {indices.map(i => <text key={i} x={134 + i * 94} y={211} fill={C.guide}>ŷ{i + 1}</text>)}
    </PlotStage>
    <Panel title={T.hat} formula="\hat y=Hy,\quad H=X(X^\top X)^{-1}X^\top" hint={T.hatHint}>
      {modes}
      <Explainer id="hat" content={T.hatPlain} actions={[() => setup(0), () => setup(1)]} />
      <Section title={T.design}>
        <div className="flex items-center justify-between">{T.column}<Segmented label={T.column} options={options} value={column} onChange={setColumn} /></div>
        <SliderRow label="Δ" min={-3} max={3} step={0.1} value={delta} onChange={setDelta} />
        <div className="flex items-center justify-between">{T.row}<Segmented label={T.row} options={options} value={row} onChange={setRow} /></div>
        <div role="status" className="tabular-nums">
          <p>y = ({list(y)})</p>
          <p>Δŷ = ({list(changes)})</p>
          <p>ŷ = ({list(fitted)})</p>
          <M>{`\\Delta\\hat y_${row+1}=h_{${row+1}${column+1}}\\Delta=${fmt(changes[row])}`}</M>
        </div>
      </Section>
      <Section title={T.derive}>
        <M>{'\\hat y=X\\hat\\beta=X(X^\\top X)^{-1}X^\\top y'}</M>
        <M>{'\\hat y_i=\\sum_k h_{ik}y_k,\\quad \\Delta\\hat y_i=h_{ij}\\Delta'}</M>
        <div className="math-scroll"><M>{`X=${texMat(X0, 1)}`}</M></div>
        <div className="math-scroll"><M>{`H\\approx${texMat(H, 3)}`}</M></div>
      </Section>
    </Panel>
  </>
}

function Leverage({ modes }: { modes: ReactNode }) {
  const T = useT().regression
  const [[x, y], setPoint] = useState([0, 5])
  const m = leverageLesson(x, y)
  const px = (a: number) => 104 + 30 * a
  const py = (b: number) => 194 - 28 * b
  const prediction = (beta: number[], a: number) => beta[0] + beta[1] * a
  const drag = (event: PointerEvent<SVGCircleElement>) => {
    const node = event.currentTarget
    const matrix = node.getScreenCTM()
    if (!node.hasPointerCapture(event.pointerId) || !matrix) return
    const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse())
    setPoint([clamp(Math.round((p.x - 104) / 3) / 10, -2, 8), clamp(Math.round((194 - p.y) / 2.8) / 10, -3, 5)])
  }
  return <>
    <PlotStage label={T.leverageStage}>
      <text x={96} y={20} fill={C.guide}>┄ {T.without}</text>
      <text x={275} y={20} fill={C.green}>━ {T.with}</text>
      {[-2, 0, 2, 4, 6, 8].map(a => <g key={a}>
        <line x1={px(a)} x2={px(a)} y1={40} y2={290} stroke={a ? C.grid : C.dim} strokeWidth={0.6} />
        <text x={px(a)} y={308} fill={C.guide}>{a}</text>
      </g>)}
      {[-3, -2, -1, 0, 1, 2, 3, 4, 5].map(b => <g key={b}>
        <line x1={30} x2={358} y1={py(b)} y2={py(b)} stroke={b ? C.grid : C.dim} strokeWidth={0.6} />
        <text x={16} y={py(b)+4} fill={C.guide}>{b}</text>
      </g>)}
      <text x={368} y={198}>x</text><text x={16} y={37}>y</text>
      <clipPath id="fit-bounds"><rect x={30} y={40} width={328} height={250} /></clipPath>
      {[m.reference, m.beta].map((beta, i) => <line key={i} clipPath="url(#fit-bounds)" x1={px(-2)} x2={px(8)} y1={py(prediction(beta, -2))} y2={py(prediction(beta, 8))}
        stroke={i ? C.green : C.guide} strokeWidth={2} strokeDasharray={i ? undefined : '5 4'} />)}
      {m.xs.map((a, i) => <circle key={a} cx={px(a)} cy={py(m.ys[i])} r={16 * Math.sqrt(m.leverage[i])} fill={C.pos} fillOpacity={0.8} />)}
      <line x1={px(x)} x2={px(x)} y1={py(y)} y2={py(y - m.e)} stroke={C.neg} strokeWidth={2.5} />
      <circle cx={px(x)} cy={py(y)} r={16 * Math.sqrt(m.h)} fill={C.amber} />
      <circle cx={px(x)} cy={py(y)} r={18} fill="transparent" className="touch-none cursor-grab active:cursor-grabbing"
        onPointerDown={event => event.currentTarget.setPointerCapture(event.pointerId)} onPointerMove={drag} />
    </PlotStage>
    <Panel title={T.leverage} formula="h_{ii}=\frac1n+\frac{(x_i-\bar x)^2}{\sum_k(x_k-\bar x)^2}" hint={T.leverageHint}>
      {modes}
      <Explainer id="leverage" content={T.leveragePlain} actions={[() => setPoint([0, 0]), () => setPoint([0, -2])]} />
      <Section title={T.moving}>
        <SliderRow label="x" min={-2} max={8} step={0.1} value={x} onChange={v => setPoint([v, y])} />
        <SliderRow label="y" min={-3} max={5} step={0.1} value={y} onChange={v => setPoint([x, v])} />
        <div role="status">
          <Stats>
            <Stat label={T.leverage}>h₉₉ = {fmt(m.h, 3)}</Stat>
            <Stat label={T.student}>r₉ = {fmt(m.student, 3)}</Stat>
            <Stat label={T.slope + ' · ' + T.without}>{fmt(m.reference[1])}</Stat>
            <Stat label={T.slope + ' · ' + T.with}>{fmt(m.beta[1])}</Stat>
            <Stat label="β̂₀">{fmt(m.beta[0])}</Stat>
            <Stat label="e₉">{fmt(m.e, 3)}</Stat>
          </Stats>
        </div>
      </Section>
      <Section title={T.derive}>
        <M>{`s^2=\\frac{RSS}{n-p-1}=\\frac{${fmt(m.rss)}}{${m.df}}\\approx${fmt(m.variance, 3)}`}</M>
        <p>{T.independent}</p>
        <M>{'\\operatorname{Var}(e_i)=\\sigma^2(1-h_{ii})'}</M>
        <M>{'r_i=\\frac{y_i-\\hat y_i}{s\\sqrt{1-h_{ii}}}'}</M>
      </Section>
    </Panel>
  </>
}

function Collinearity({ modes }: { modes: ReactNode }) {
  const T = useT().regression
  const [rho, setRho] = useState(0.96)
  const m = collinearityLesson(rho)
  const px = (a: number) => 190 + (a - 1) * 36
  const py = (b: number) => 181 - b * 36
  return <>
    <PlotStage label={T.collinearStage}>
      {[1, 2].map(j => <g key={j} transform={`translate(0 ${j * 26 - 8})`}>
        <text x={31} y={4}>{j === 1 ? 'x₁' : 'x₂'}</text>
        <path d="M56 0H342" stroke={C.grid} />
        {m.X.map((r, i) => <circle key={i} cx={69 + i * 26} cy={-7 * r[j]} r={3.5} fill={j === 1 ? C.pos : C.violet} />)}
      </g>)}
      {[-3, -2, -1, 0, 1, 2, 3].map(v => <g key={v}>
        <line x1={px(v+1)} x2={px(v+1)} y1={73} y2={289} stroke={v === -1 ? C.dim : C.grid} strokeWidth={0.6} />
        <line x1={82} x2={298} y1={py(v)} y2={py(v)} stroke={v ? C.grid : C.dim} strokeWidth={0.6} />
        <text x={px(v+1)} y={306} fill={C.guide}>{v+1}</text>
        <text x={64} y={py(v)+4} fill={C.guide}>{v}</text>
      </g>)}
      <text x={322} y={185}>β₁</text><text x={154} y={68}>β₂</text>
      <svg x={82} y={73} width={216} height={216} viewBox="82 73 216 216" overflow="hidden">
        {[64, 32, 16, 8, 4, 2, 1, 0.25].map(k => <polygon key={k}
          points={m.contour(k).map(([a, b]) => `${px(a)},${py(b)}`).join(' ')}
          stroke={k === 1 ? C.amber : C.guide} strokeOpacity={k === 1 ? 1 : 0.55} strokeWidth={k === 1 ? 2 : 0.8}
          fill={k === 1 ? C.amber : 'none'} fillOpacity={0.12} />)}
      </svg>
      <circle cx={px(m.beta[1])} cy={py(m.beta[2])} r={3.5} fill={C.green} />
    </PlotStage>
    <Panel title={T.collinear} formula="\operatorname{Var}(\hat\beta)=\sigma^2(X^\top X)^{-1}" hint={T.collinearHint}>
      {modes}
      <Explainer id="collinear" content={T.collinearPlain} actions={[() => setRho(0), () => setRho(0.99)]} />
      <Section title={T.errors}>
        <SliderRow label={T.correlation} min={0} max={0.99} step={0.01} value={rho} onChange={setRho} />
        <div role="status">
          <Stats>
            <Stat label="VIF₁ = VIF₂">{fmt(m.vif)}</Stat>
            <Stat label={T.loss}>{fmt(m.rss + m.excess, 3)}</Stat>
            {m.se.map((s, i) => <Stat key={i} label={i ? 'SE(β̂₂)' : 'SE(β̂₁)'}>{fmt(s, 3)}</Stat>)}
          </Stats>
          <p>β̂ = ({list(m.beta)})</p>
        </div>
        <p>{T.paired}</p>
        <M>{'VIF_j=1/(1-R_j^2)'}</M>
        <M>{'SE(\\hat\\beta_j)=s\\sqrt{VIF_j/\\sum_i(x_{ij}-\\bar x_j)^2}'}</M>
      </Section>
      <Section title={T.confidence}>
        <M>{`X^\\top X=${texMat(m.G)}`}</M>
        <M>{`s^2=RSS_{\\min}/${m.df}=${fmt(m.variance)}`}</M>
        <p>{T.boundary}</p>
        <M>{'d=\\beta-\\hat\\beta,\\quad d_0=0'}</M>
        <M>{'RSS-RSS_{\\min}=d^\\top X^\\top Xd'}</M>
        <M>{`=2s^2F_{2,${m.df}}(0.95)\\approx${fmt(m.excess, 3)}`}</M>
      </Section>
    </Panel>
  </>
}

const domain = Array.from({ length: 81 }, (_, i) => i/20 - 2)
const plotX = (x: number) => 194 + 77*x
const curve = (y: (x: number) => number, xs = domain) => xs.map(x => `${plotX(x)},${y(x)}`).join(' ')

function Features({ modes }: { modes: ReactNode }) {
  const T = useT().regression
  const [kind, setKind] = useState<Feature>('square')
  const [enabled, setEnabled] = useState(true)
  const [both, setBoth] = useState(false)
  const setup = (k: Feature, on = false) => { setKind(k); setEnabled(on); setBoth(false) }
  const m = featureLesson(kind, enabled, both)
  const py = (y: number) => 226 - 25*y
  const extra = { square: 'x₁²', product: 'x₁x₂', dummy: 'B' }
  const columns = ['1', 'x₁', ...(kind === 'product' ? ['x₂'] : []), ...(enabled ? [extra[kind]] : []), ...(both ? ['A'] : [])]
  return <>
    <PlotStage label={T.featureStage}>
      {[-2, 0, 2, 4, 6].map(y => <g key={y}>
        <path d={`M35 ${py(y)}h320`} stroke={y ? C.grid : C.dim} />
        <text x={19} y={py(y)+5}>{y}</text>
      </g>)}
      <text x={19} y={43}>y</text><text x={373} y={303}>x₁</text>
      {[-2,-1,0,1,2].map(x => <g key={x}>
        <path d={`M${plotX(x)} 38V282`} stroke={x ? C.grid : C.dim} />
        <text x={plotX(x)} y={303}>{x}</text>
      </g>)}
      {m.groups.map(b => <g key={b} fill={b ? C.violet : C.pos}>
        {m.groups.length > 1 && <text x={146+94*b} y={21}>{b ? '◆ B' : '● A'}</text>}
        {m.model && <polyline points={curve(x => py(m.predict(x,b)!))} stroke={b ? C.violet : C.pos} strokeWidth={2} fill="none" />}
        {m.points.filter(p => p.b === b).map(({x,y}) => <g key={x} transform={`translate(${plotX(x)} ${py(y)})`}>
          {b ? <path d="M0 -7L7 0 0 7 -7 0Z" fill="none" stroke={C.violet} strokeWidth={2.5} /> : <circle r={4} />}
        </g>)}
      </g>)}
    </PlotStage>
    <Panel title={T.features} formula="X^\top X\hat\beta=X^\top y" hint={T.featureHint}>
      {modes}
      <Explainer id="features" content={T.featurePlain} actions={[() => setup('square'), () => setup('product'), () => setup('dummy', true)]} />
      <Section title={T.features}>
        <Segmented label={T.features} value={kind} onChange={k => setup(k, enabled)}
          options={[{ value: 'square', label: 'x₁²' }, { value: 'product', label: 'x₁x₂' }, { value: 'dummy', label: 'B ∈ {0, 1}' }]} />
        <Toggle label={T.extra} checked={enabled} onChange={on => setup(kind, on)} />
        {kind === 'dummy' && enabled && <Toggle label={T.both} checked={both} onChange={setBoth} />}
        <div role="status">
          <p>X = [{columns.join('  |  ')}]</p>
          {m.model ? <>
            <p>β̂ = ({list(m.model.beta)})</p>
            <p>RSS = {fmt(m.model.rss)}</p>
          </> : <p>{T.dummySingular}</p>}
        </div>
        <M>{`X=${texMat(m.X, 0)}`}</M>
      </Section>
    </Panel>
  </>
}

function Orthogonal({ modes }: { modes: ReactNode }) {
  const T = useT().regression
  const [adjust, setAdjust] = useState(true)
  const [t, setT] = useState(0)
  const [run, setRun] = useState(0)
  const setup = (on: boolean, start: number) => { setAdjust(on); setT(start); setRun(r => r+1) }
  const m = orthogonalLesson(adjust, t)
  const ids = adjust ? ['₀','₁','₂'] : ['₀','₂']
  const names = ids.map((id,j) => (t === 1 || j < m.step.j ? 'z' : 'x') + id)
  return <>
    <PlotStage label={T.orthoStage}>
      {m.current.map((v,j) => <g key={j} transform={`translate(0 ${41+j*76})`}>
        <text x={24} y={5} fill={C.palette[j]}>{names[j]}</text>
        <path d="M156 -31V31" stroke={C.dim} />
        {v.map((a,i) => <g key={i} transform={`translate(156 ${(i-1)*20})`}>
          <path d="M-91 0H147" stroke={C.grid} />
          <path d={`M0 0h${a*47}`} stroke={C.palette[j]} strokeWidth={10} />
          <path d={`M${47*m.X[i][j]} -7v14`} stroke={C.guide} strokeWidth={2} />
          <text x={188} y={5}>{fmt(a)}</text>
        </g>)}
      </g>)}
      <text x={190} y={250} fill={C.guide}>{T.products}</text>
      {m.steps.map(({j,k},i) => <g key={i} transform={`translate(${adjust ? 68+i*122 : 190} 275)`}>
        <text>{names[k]} · {names[j]}</text>
        <text y={23} fill={C.green}>{fmt(dot(m.current[j], m.current[k]))}</text>
      </g>)}
    </PlotStage>
    <Panel title={T.ortho} formula="X=QR,\quad Q^\top Q=I" hint={T.orthoHint}>
      {modes}
      <Explainer id="ortho" content={T.orthoPlain} actions={[() => setup(true, 0), () => setup(false, 1)]} />
      <Section title={T.progressGS}>
        <Toggle label={T.adjust} checked={adjust} onChange={on => setup(on, 1)} />
        <PlayBar key={run} t={t} onChange={setT} name={T.progressGS} label="X\to Z" duration={6} />
        <div role="status">
          <p>{m.i+1} / {m.steps.length} · v{ids[m.step.j]} ← v{ids[m.step.j]} − proj{ids[m.step.k]}(v{ids[m.step.j]})</p>
          <p>β̂ = ({list(m.beta)})</p>
        </div>
        <M>{'v\\gets v-z_k(z_k^\\top v)/(z_k^\\top z_k)'}</M>
        <M>{`X=${texMat(m.X,0)},\\ y=${texVec(m.y,0)}`}</M>
        <M>{`\\hat\\beta_2=\\frac{z_2^\\top y}{z_2^\\top z_2}=${fmt(m.slope)}`}</M>
        <M>{'q_j=z_j/\\|z_j\\|,\\quad R=Q^\\top X'}</M>
        <M>{`Q=${texMat(m.Q)}`}</M>
        <M>{`R=${texMat(m.R)}`}</M>
      </Section>
    </Panel>
  </>
}

function Diagnostics({ modes }: { modes: ReactNode }) {
  const T = useT().regression
  const [n, setN] = useState<2 | 16 | 32>(16)
  const [fan, setFan] = useState(false)
  const [index, select] = useState(8)
  const setup = (size: typeof n) => { setN(size); setFan(false); select(size/2) }
  const m = diagnostics(n, fan)
  const a = m.inference
  const py = (y: number) => 112 - 20*y
  const pe = (e: number) => 252 - 21*e
  const x = m.xs[index]
  return <>
    <PlotStage label={T.diagStage}>
      {a && <>
        <text x={102} y={17} fill={C.green}>{T.avg} 95%</text>
        <text x={276} y={17} fill={C.violet}>{T.future} 95%</text>
      </>}
      {[py, pe].map((scale,i) => <g key={i}>
        <text x={18} y={i ? 195 : 40}>{i ? 'e' : 'y'}</text>
        {[-2, 0, 2].map(v => <g key={v}>
          <path d={`M35 ${scale(v)}H354`} stroke={v ? C.grid : C.dim} />
          <text x={18} y={scale(v)+5}>{v}</text>
        </g>)}
      </g>)}
      {[-2,-1,0,1,2].map(v => <g key={v}>
        <path d={`M${plotX(v)} 30V194m0 14v88`} stroke={C.grid} />
        <text x={plotX(v)} y={314}>{v}</text>
      </g>)}
      <text x={368} y={314}>x</text>
      {a && (['prediction','mean'] as const).map(key => {
        const color = key === 'mean' ? C.green : C.violet
        const edge = (sign: number) => (v: number) => py(m.predict(v) + sign*a.interval(v)[key])
        return <polygon key={key} fill={color} fillOpacity={0.19} stroke={color} strokeWidth={0.9}
          points={curve(edge(1)) + ' ' + curve(edge(-1), [...domain].reverse())} />
      })}
      <polyline points={curve(v => py(m.predict(v)))} stroke={C.green} strokeWidth={2} fill="none" />
      <path d={`M${plotX(x)} ${py(m.y[index])}V${pe(m.residual[index])}`} stroke={C.amber} strokeDasharray="3 4" />
      <path d={`M${plotX(x)} ${py(m.y[index])}V${py(m.predict(x))} M${plotX(x)} 252V${pe(m.residual[index])}`} stroke={C.amber} strokeWidth={2.5} />
      {m.xs.map((v,i) => <g key={i} onClick={() => select(i)} className="cursor-pointer">
        {[py(m.y[i]), pe(m.residual[i])].map((cy,j) => <g key={j}>
          <circle cx={plotX(v)} cy={cy} r={i === index ? 5 : 3.4} fill={i === index ? C.amber : j ? C.neg : C.white} />
          <circle cx={plotX(v)} cy={cy} r={6} fill="transparent" />
        </g>)}
      </g>)}
    </PlotStage>
    <Panel title={T.diagnostics} formula="e_i=y_i-\hat y_i" hint={T.diagHint}>
      {modes}
      <Explainer id="diagnostics" content={T.diagPlain} actions={[() => setup(16), () => setup(32), () => setup(2)]} />
      <Section title={T.sample}>
        <Segmented label={T.sample} value={n} onChange={size => { setN(size); select(Math.min(index, size-1)) }}
          options={([2,16,32] as const).map(value => ({ value, label: value }))} />
        <Toggle label={T.fan} checked={fan} onChange={setFan} />
        <SliderRow label={T.pointIndex} min={1} max={n} step={1} value={index+1} onChange={i => select(i-1)} format={String} />
        <div role="status">
          <p>x = {fmt(x)} · y = {fmt(m.y[index])} · e = {fmt(m.residual[index])}</p>
          <Stats>
            <Stat label="R²">{fmt(m.r2,3)}</Stat><Stat label="df">{m.df}</Stat>
            {a && <>
              <Stat label="t (β₁)">{fmt(a.t)}</Stat><Stat label="F">{fmt(a.F)}</Stat>
              <Stat label="s (RSE)">{fmt(a.rse)}</Stat><Stat label="β̂₁">{fmt(m.beta[1])}</Stat>
            </>}
          </Stats>
          {a ? <>
            {fan && <p>{T.invalid}</p>}
            <p>{T.widths}</p>
            <Stats><Stat label={T.avg}>{fmt(a.interval(0).mean,3)}</Stat><Stat label={T.future}>{fmt(a.interval(0).prediction,3)}</Stat></Stats>
          </> : <p>{T.noDf}</p>}
        </div>
      </Section>
      {a && <Section title="95%">
        <M>{'s^2=RSS/(n-2),\\quad R^2=1-RSS/TSS'}</M>
        <M>{'S_{xx}=\\sum_i(x_i-\\bar x)^2'}</M>
        <M>{'t=\\hat\\beta_1\\sqrt{S_{xx}}/s,\\quad F=t^2'}</M>
        <M>{'h=1/n+(x-\\bar x)^2/S_{xx}'}</M>
        <M>{'\\hat y(x)\\pm t_{n-2,0.975}\\,s\\sqrt{h}'}</M>
        <M>{'\\hat y(x)\\pm t_{n-2,0.975}\\,s\\sqrt{1+h}'}</M>
      </Section>}
    </Panel>
  </>
}
