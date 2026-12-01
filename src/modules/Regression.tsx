import { useMemo, useState } from 'react'
import { Line } from '@react-three/drei'
import { Matrix, QrDecomposition, inverse } from 'ml-matrix'
import { CircleAlert } from 'lucide-react'
import { Stage } from '@/components/Stage'
import { Arrow, Axes, Label, PlaneQuad } from '@/components/three'
import { M, MatrixInput, Panel, PlayBar, Section, Stat, Stats, Toggle } from '@/components/controls'
import { Button } from '@/components/ui/button'
import { add, det, fmt, lerpV, norm, normalize, rng, scale, sub, texMat, texVec, to3, type Mat, type V3 } from '@/lib/math'
import { C } from '@/lib/palette'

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
  const xs = X.map((r) => r[1])
  const intercept = X.every((r) => Math.abs(r[0] - 1) < 1e-9)
  const lo = Math.min(...xs, 0) - 0.5, hi = Math.max(...xs, 0) + 0.5
  const ylo = Math.min(...y, 0) - 0.5, yhi = Math.max(...y, 0) + 0.5
  const W = 300, Hh = 140
  const px = (x: number) => ((x - lo) / (hi - lo)) * W
  const py = (v: number) => Hh - ((v - ylo) / (yhi - ylo)) * Hh
  const fit = (x: number) => (intercept ? beta[0] + beta[1] * x : beta[1] * x)
  return (
    <svg viewBox={`0 0 ${W} ${Hh}`} role="img" aria-label={`Data space: ${xs.length} observations, fitted line and vertical residuals`} className="w-full border-y border-border">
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
  const [X, setX] = useState<Mat>([[1, -1], [1, 0.5], [1, 2]])
  const [Y, setY] = useState<Mat>([[0.4], [2.2], [1.6]])
  const [t, setT] = useState(1)
  const [combo, setCombo] = useState(true)
  const y = Y.map((r) => r[0])
  const sol = useMemo(() => solveOLS(X, Y.map((r) => r[0])), [X, Y])
  const x1 = X.map((r) => r[0]), x2 = X.map((r) => r[1])

  const randomize = () => {
    const r = rng(Math.floor(Math.random() * 1e6))
    const xs = [r.n(), r.n(), r.n()].map((v) => +(v * 1.2).toFixed(2))
    setX(xs.map((v) => [1, v]))
    setY(xs.map((v) => [+(0.8 + 0.6 * v + r.n() * 0.8).toFixed(2)]))
  }

  let scene = null
  if (sol) {
    const p = lerpV(y, sol.yhat, t)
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
        <Arrow to={to3(x1)} color={C.pos} width={3} label={<M>{'\\mathbf{x}_1'}</M>} />
        <Arrow to={to3(x2)} color={C.k} width={3} label={<M>{'\\mathbf{x}_2'}</M>} />
        <Arrow to={to3(y)} color={C.amber} width={4} label={<M>{'\\mathbf{y}'}</M>} />
        <Arrow to={to3(sol.yhat)} color={C.green} width={4} label={<M>{'\\hat{\\mathbf{y}}'}</M>} />
        <Arrow from={to3(sol.yhat)} to={to3(y)} color={C.neg} width={2.5} dashed head={0.15} label={<M>{'\\mathbf{e}'}</M>} />
        {norm(sol.e) > 0.05 && <Line points={corner} color={C.white} lineWidth={1.5} />}
        {t > 0 && t < 1 && <Arrow to={to3(p)} color={C.white} width={2} opacity={0.8} />}
        {combo && (
          <>
            <Arrow to={to3(b1x1)} color={C.pos} width={2} dashed opacity={0.8} head={0.15} label={<M>{`${fmt(sol.beta[0])}\\,\\mathbf{x}_1`}</M>} />
            <Arrow from={to3(b1x1)} to={to3(sol.yhat)} color={C.k} width={2} dashed opacity={0.8} head={0.15} label={<M>{`${fmt(sol.beta[1])}\\,\\mathbf{x}_2`}</M>} />
          </>
        )}
      </>
    )
  }

  return (
    <>
      <Stage dim={3} camPos={[-5.2, -5, 6.6]} target={[0.5, 0.5, 0.8]} label="3D observation space: y, its projection ŷ onto the column space of X, and the residual e">
        <Axes dim={3} extent={3.5} opacity={0.35} />
        {(['obs 1', 'obs 2', 'obs 3'] as const).map((l, i) => (
          <Label key={l} position={[i === 0 ? 3.8 : 0, i === 1 ? 3.8 : 0, i === 2 ? 3.8 : 0] as V3} color={C.guide}>{l}</Label>
        ))}
        {scene}
      </Stage>
      <Panel title="Least Squares as Projection" formula="\hat{\mathbf{y}} = X(X^\top X)^{-1}X^\top\mathbf{y},\quad X^\top\mathbf{e} = \mathbf{0}" hint="Each axis is one observation, so y ∈ ℝ³. X spans a plane, and ŷ is the closest point on that plane to y.">
        <Section title="Design matrix & targets" aside={<Button size="sm" variant="ghost" onClick={randomize}>Randomize</Button>}>
          <div className="flex gap-sm">
            <div className="flex-[2]"><MatrixInput label="X =" value={X} onChange={setX} cellLabel={(i, j) => `X observation ${i + 1} column ${j + 1}`} /></div>
            <div className="flex-1"><MatrixInput label="\mathbf{y} =" value={Y} onChange={setY} cellLabel={(i) => `y observation ${i + 1}`} /></div>
          </div>
        </Section>
        {sol ? (
          <>
            <Section title={<>Project <M>{'\\mathbf{y}'}</M> onto the column space</>}>
              <PlayBar t={t} onChange={setT} label="\mathbf{y}\to\hat{\mathbf{y}}" name="Projection progress, y to ŷ" />
              <Toggle label={<>Show <M>{'\\hat{\\mathbf{y}} = \\beta_1\\mathbf{x}_1 + \\beta_2\\mathbf{x}_2'}</M></>} checked={combo} onChange={setCombo} />
            </Section>
            <Section title="Solution">
              <div className="math-scroll flex flex-wrap gap-sm">
                <M>{`\\boldsymbol\\beta = ${texVec(sol.beta)}`}</M>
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
            <Section title="Same fit in data space">
              <DataPlot X={X} y={y} beta={sol.beta} />
              <p className="text-muted-foreground">The vertical residuals on the left are the components of the single vector e on the right, which is orthogonal to the plane.</p>
            </Section>
          </>
        ) : (
          <p role="alert" className="flex gap-xs text-destructive">
            <CircleAlert className="mt-[3px] size-4 shrink-0" />
            The columns of X are linearly dependent, so XᵀX is singular and β is not unique.
          </p>
        )}
      </Panel>
    </>
  )
}
