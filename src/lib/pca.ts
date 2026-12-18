import { dot, eig, mulMM, mulMV, transpose, type Mat } from './math'

export const practiceRows = [[1, 1, 1], [1, 3, 3], [3, 2, 3], [3, 4, 1]]

/** Rows are observations. Scale feature three before estimating its mean and spread. */
export function fitPCA(rows: Mat, divisor: 'n' | 'sample', standardize: boolean, unit = 1) {
  const n = rows.length
  if (n < 2) throw new RangeError('PCA requires at least two observations')
  const d = divisor === 'n' ? n : n - 1
  const raw = rows.map(row => row.map((x, j) => j === 2 ? x * unit : x))
  const columns = transpose(raw)
  const mean = columns.map(col => col.every(x => x === col[0]) ? col[0] : col.reduce((s, x) => s + x, 0) / n)
  const centered = columns.map((col, j) => col.map(x => x - mean[j]))
  const sd = centered.map(col => Math.sqrt(dot(col, col) / d))
  const constant = sd.findIndex(s => s === 0)
  if (standardize && constant !== -1) return { constant } as const
  const features = standardize ? centered.map((col, j) => col.map(x => x / sd[j])) : centered
  const X = transpose(features)
  const S = mulMM(features, X).map(row => row.map(x => x / d))
  const { values, vectors } = eig(S, true)
  return { raw, mean, sd, X, S, d, values: values.map(x => Math.max(0, x)), vectors }
}

export function covarianceEntry(X: Mat, j: number, k: number) {
  const products = X.map(row => row[j] * row[k])
  return { products, sum: products.reduce((s, x) => s + x, 0) }
}

// Both columns have mean zero and variance 2 before standardization.
// Permuting the second column changes their correlation from 0.8 to 0.
export function directionPreset(tied: boolean) {
  const y = tied ? [-1, 2, 0, -2, 1] : [-2, 0, -1, 2, 1]
  const fit = fitPCA(y.map((value, i) => [i - 2, value]), 'n', true)
  if (fit.constant !== undefined) throw new Error('Invalid direction preset')
  return fit
}

export function projectDirection({ X, S }: { X: Mat; S: Mat }, degrees: number) {
  const angle = degrees * Math.PI / 180
  const v = [Math.cos(angle), Math.sin(angle)]
  const scores = X.map(x => dot(x, v))
  const projected = scores.map(z => v.map(component => component * z))
  return { v, scores, projected, variance: dot(v, mulMV(S, v)) }
}
