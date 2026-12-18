import { add, dot, normalize, scale, sub, type Vec, eig, mulMM, mulMV, transpose, type Mat } from './math'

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
  // Fix signs (and the basis in a tie) so coordinates agree with deck 06.
  return { ...fit, vectors: tied ? [[1, 0], [0, 1]] : [normalize([1, 1]), normalize([-1, 1])] }
}

export function projectDirection({ X, S }: { X: Mat; S: Mat }, degrees: number) {
  const angle = degrees * Math.PI / 180
  const v = [Math.cos(angle), Math.sin(angle)]
  const scores = X.map(x => dot(x, v))
  const projected = scores.map(z => v.map(component => component * z))
  return { v, scores, projected, variance: dot(v, mulMV(S, v)) }
}

type Spectrum = { values: Vec; vectors: Mat }

export const slideSpectrum = {
  values: [7, 2],
  vectors: [normalize([2, 1]), normalize([-1, 2])],
}

export function spectralSum({ values, vectors }: Spectrum, active: boolean[]) {
  const layers = vectors.map((q, i) => q.map(x => scale(q, values[i] * x)))
  const sum = layers.reduce((acc, layer, i) => active[i] ? acc.map((row, j) => add(row, layer[j])) : acc,
    vectors.map(q => q.map(() => 0)))
  return { layers, sum }
}

export function directionBreakdown(fit: Spectrum, v: Vec) {
  const coordinates = mulMV(fit.vectors, v)
  const weights = coordinates.map(a => a * a)
  return { coordinates, weights, average: dot(weights, fit.values) }
}

export function orthogonalAngle(fit: Spectrum, reverse: boolean) {
  const [x, y] = fit.vectors[1]
  return (Math.atan2(y, x) * 180 / Math.PI + (reverse ? 540 : 360)) % 360
}

export function explainedVariance(values: Vec) {
  const total = values.reduce((a, b) => a + b, 0)
  if (total === 0) return null
  const shares = values.map(x => x / total)
  let retained = 0
  return { shares, cumulative: shares.map(x => retained += x) }
}

/** Rotate only the last retained axis towards the first discarded axis.
 * The other k - 1 axes remain orthogonal to this plane of rotation. */
export function reconstruct(fit: Spectrum & { X: Mat; d: number }, k: number, degrees: number) {
  const { X, vectors, values, d } = fit
  const basis = vectors.slice(0, k)
  const angle = degrees * Math.PI / 180
  basis[k - 1] = add(scale(basis[k - 1], Math.cos(angle)), scale(vectors[k], Math.sin(angle)))
  const projected = mulMM(mulMM(X, transpose(basis)), basis)
  const error = X.reduce((sum, x, i) => {
    const residual = sub(x, projected[i])
    return sum + dot(residual, residual)
  }, 0)
  const minimum = d * values.slice(k).reduce((a, b) => a + b, 0)
  return { basis, projected, error, minimum }
}
