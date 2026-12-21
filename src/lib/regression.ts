import { inverse, Matrix, QrDecomposition } from 'ml-matrix'
import { gram } from './forms'
import { add, dot, mulMV, rank, scale, sub, transpose, type Mat, type Vec } from './math'

/** Orthogonal projector for a design with full column rank. */
export function hatMatrix(X: Mat) {
  if (X.length < X[0].length || rank(X) < X[0].length) throw new RangeError('rank(X) < p + 1')
  const Q = new QrDecomposition(new Matrix(X)).orthogonalMatrix
  return Q.mmul(Q.transpose()).to2DArray()
}

export const projectionDesign = [[1, -1], [1, 0.5], [1, 2]]
export const targets = [0.4, 2.2, 1.6]
const H = hatMatrix(projectionDesign)
const baseline = mulMV(H, targets)

export function hatLesson(column: number, delta: number) {
  const changes = scale(transpose(H)[column], delta)
  const y = targets.map((v, i) => i === column ? v + delta : v)
  return { H, changes, y, fitted: add(baseline, changes), baseline }
}

function fit(X: Mat, y: Vec) {
  const G = gram(X)
  const unitCov = inverse(new Matrix(G)).to2DArray()
  const beta = mulMV(unitCov, mulMV(transpose(X), y))
  const residual = sub(y, mulMV(X, beta))
  const rss = dot(residual, residual)
  const df = y.length - beta.length
  const variance = rss / df
  const covariance = unitCov.map(row => scale(row, variance))
  return { G, beta, residual, rss, df, variance, covariance }
}

// Paired errors keep the reference slope at 0.5 and the intercept at zero.
const xs = [-2, -1.5, -1, -0.5, 0.5, 1, 1.5, 2]
const core = xs.map(x => [1, x])
const ys = xs.map((x, i) => 0.5 * x + [0.3, -0.4, -0.2, 0.3, 0.3, -0.2, -0.4, 0.3][i])
const reference = fit(core, ys).beta

export function leverageLesson(x: number, y: number) {
  const X = [...core, [1, x]]
  const model = fit(X, [...ys, y])
  const leverage = hatMatrix(X).map((row, i) => row[i])
  const h = leverage[xs.length]
  const e = model.residual[xs.length]
  const student = e / Math.sqrt(model.variance * (1 - h))
  return { ...model, xs, ys, reference, leverage, h, e, student }
}

/** Fixed y, equal column norms and orthogonal noise isolate the effect of correlation. */
export function collinearityLesson(rho: number) {
  if (Math.abs(rho) >= 1) throw new RangeError('|ρ| ≥ 1')
  const angles = Array.from({ length: 11 }, (_, i) => 2 * Math.PI * i / 11)
  const X = angles.map(t => [1, Math.SQRT2 * Math.cos(t),
    Math.SQRT2 * (rho * Math.cos(t) + Math.sqrt(1 - rho ** 2) * Math.sin(t))])
  const y = angles.map((t, i) => 1 + X[i][1] + 0.4 * Math.sqrt(16 / 11) * Math.cos(2 * t))
  const model = fit(X, y)
  const { df, variance, covariance, beta } = model
  const se = [1, 2].map(j => Math.sqrt(covariance[j][j]))
  const vif = 1 / (1 - rho ** 2)
  // F(2,df) has survival function (1 + 2f/df)^(-df/2).
  const excess = variance * df * (0.05 ** (-2 / df) - 1)
  // Eigenvectors of the centered Gram block are (1, ±1)/√2.
  const contour = (fraction: number) => anglesForCurve.map(t => {
    const u = Math.sqrt(fraction * excess / (2 * X.length * (1 + rho))) * Math.cos(t)
    const v = Math.sqrt(fraction * excess / (2 * X.length * (1 - rho))) * Math.sin(t)
    return [beta[1] + u + v, beta[2] + u - v]
  })
  return { ...model, X, y, se, vif, excess, contour }
}
const anglesForCurve = Array.from({ length: 128 }, (_, i) => i * Math.PI / 64)
