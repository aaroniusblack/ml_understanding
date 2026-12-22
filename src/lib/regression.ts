import { inverse, Matrix, QrDecomposition } from 'ml-matrix'
import { gram } from './forms'
import { add, dot, lerpV, norm, normalize, rng, mulMV, rank, scale, sub, transpose, type Mat, type Vec } from './math'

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

function coefficients(X: Mat, y: Vec) {
  const G = gram(X)
  const unitCov = inverse(new Matrix(G)).to2DArray()
  const beta = mulMV(unitCov, mulMV(transpose(X), y))
  const residual = sub(y, mulMV(X, beta))
  const rss = dot(residual, residual)
  const df = y.length - beta.length
  return { G, beta, residual, rss, df, unitCov }
}

function fit(X: Mat, y: Vec) {
  const { G, beta, residual, rss, df, unitCov } = coefficients(X, y)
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

export type Feature = 'square' | 'product' | 'dummy'

export function featureLesson(kind: Feature, enabled: boolean, both = false) {
  const groups = kind === 'square' ? [0] : [0, 1]
  const row = (x: number, b: number) => {
    if (kind === 'product') return enabled ? [1, x, b, x*b] : [1, x, b]
    if (!enabled) return [1, x]
    if (kind === 'square') return [1, x, x*x]
    return both ? [1, x, b, 1-b] : [1, x, b]
  }
  const points = groups.flatMap(b => [-2, -1, 0, 1, 2].map(x => ({
    x, b, y: 1 + x + (kind === 'square' ? x*x : 2*b + (kind === 'product' ? x*b : 0)),
  })))
  const X = points.map(({ x, b }) => row(x, b))
  const model = rank(X) === X[0].length ? fit(X, points.map(p => p.y)) : null
  return { X, points, model, groups, predict: (x: number, b: number) => model && dot(row(x, b), model.beta) }
}

// Each step removes one projection. Keep unnormalized z for the slope identity.
export function orthogonalize(X: Mat, y: Vec) {
  const columns = transpose(X)
  const z: Mat = []
  const steps: { j: number; k: number; before: Vec; after: Vec }[] = []
  columns.forEach((column, j) => {
    let v = column
    z.forEach((basis, k) => {
      const after = sub(v, scale(basis, dot(v, basis) / dot(basis, basis)))
      steps.push({ j, k, before: v, after })
      v = after
    })
    if (norm(v) <= 1e-10 * norm(column)) throw new RangeError('rank(X) < p + 1')
    z.push(v)
  })
  const q = z.map(normalize)
  const R = q.map(u => columns.map(x => dot(u, x)))
  const last = z[z.length - 1]
  return { z, steps, Q: transpose(q), R, slope: dot(last, y) / dot(last, last) }
}

export function orthogonalLesson(adjust: boolean, t: number) {
  const X = [0, 1, 2].map(x => adjust ? [1, x, x === 2 ? 3 : 0] : [1, x === 2 ? 3 : 0])
  const y = [1, 2, 6]
  const result = orthogonalize(X, y)
  const progress = t * result.steps.length
  const i = Math.min(Math.floor(progress), result.steps.length - 1)
  const current = transpose(X)
  result.steps.slice(0, i).forEach(s => { current[s.j] = s.after })
  const step = result.steps[i]
  current[step.j] = lerpV(step.before, step.after, progress - i)
  return { ...result, X, y, current, step, i, beta: new QrDecomposition(new Matrix(X)).solve(Matrix.columnVector(y)).getColumn(0) }
}

// Two-sided 95% Student critical values for the two available sample sizes.
const critical = { 16: 2.144786688, 32: 2.042272456 }

export function diagnostics(n: 2 | 16 | 32, fan: boolean, seed = 297) {
  const random = rng(seed)
  // Interleave the second sample between the original design points.
  const xs = Array.from({ length: n }, (_, i) => n === 2 ? 4*i-2 : ((i*2 % 32) + Math.floor(i/16) - 15.5) / 8)
  const y = xs.map(x => 0.8*x + random.n() * (fan ? 0.65 + 0.29*x : 0.65))
  const model = coefficients(xs.map(x => [1, x]), y)
  const { beta, rss, residual, df } = model
  const predict = (x: number) => beta[0] + beta[1]*x
  const mean = (v: Vec) => v.reduce((sum, a) => sum + a, 0) / n
  const xBar = mean(xs), yBar = mean(y)
  const sxx = xs.reduce((sum, x) => sum + (x-xBar)**2, 0)
  const total = y.reduce((sum, v) => sum + (v-yBar)**2, 0)
  const base = { xs, y, predict, beta, residual, df, r2: 1 - rss/total }
  if (n === 2) return { ...base, inference: null }
  const variance = rss / df
  const interval = (x: number) => {
    const meanVar = variance * (1/n + (x-xBar)**2 / sxx)
    const predVar = meanVar + variance
    return { meanVar, predVar, mean: critical[n]*Math.sqrt(meanVar), prediction: critical[n]*Math.sqrt(predVar) }
  }
  return { ...base, inference: { interval, rse: Math.sqrt(variance), t: beta[1]/Math.sqrt(variance/sxx), F: (total-rss)/variance } }
}
