import { type ReactNode, useMemo, useState } from 'react'
import { Line } from '@react-three/drei'
import { Matrix, QrDecomposition, inverse } from 'ml-matrix'
import { CircleAlert } from 'lucide-react'
import { Stage } from '@/components/Stage'
import { Arrow, Axes, Dots, Label, PlaneQuad } from '@/components/three'
import { Explainer, M, MatrixInput, Panel, PlayBar, Section, Segmented, SliderRow, Stat, Stats, Toggle, Tx } from '@/components/controls'
import { Button } from '@/components/ui/button'
import { add, det, fmt, lerpV, norm, normalize, rng, scale, sub, texMat, texVec, to3, type Mat, type V3 } from '@/lib/math'
import { useIsDesktop } from '@/lib/a11y'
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

const X0: Mat = [[1, -1], [1, 0.5], [1, 2]]

export default function Regression() {
  const t = useT()
  const T = t.regression
  const desktop = useIsDesktop()
  const [mode, setMode] = useState<'projection' | 'normal'>('projection')
  const modes = <div className="shrink-0"><Segmented label={t.common.mode} value={mode} onChange={setMode} options={[
    { value: 'projection', label: T.projection }, { value: 'normal', label: T.normal },
  ]} /></div>
  const [X, setX] = useState<Mat>(X0)
  const [Y, setY] = useState<Mat>([[0.4], [2.2], [1.6]])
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
            () => (setX(X0), setY([[0.4], [2.2], [1.6]]), setCombo(true), setT(1)),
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
