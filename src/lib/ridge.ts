import { Matrix, SingularValueDecomposition } from 'ml-matrix'
import { dot, mulMV, norm, sub, transpose, type Mat } from './math'

// Each row holds x₁, x₂ and y.
export const nearColumns = [[-1, -1.05, -1], [0.2, 0.3, 0.6], [0.8, 0.75, 0.4]]
export const equalColumns = nearColumns.map(([x, , y]) => [x, x, y])

// Twenty steps per decade with a separate stop for OLS.
export const penalties = [0, ...Array.from({ length: 121 }, (_, i) => +(0.0002 * 10 ** (i / 20)).toPrecision(3))]

/** Center once and reuse the SVD along the entire path, including the λ → 0 limit. */
export function ridge(data: Mat) {
  const means = transpose(data).map(col => col.reduce((s, v) => s + v, 0) / col.length)
  const centered = data.map(row => sub(row, means))
  const X = centered.map(row => row.slice(0, 2))
  const y = centered.map(row => row[2])
  const svd = new SingularValueDecomposition(new Matrix(X))
  const d = svd.diagonal.map((v, j) => j < svd.rank ? v : 0)
  const eigen = d.map(v => v * v)
  const scores = mulMV(svd.leftSingularVectors.transpose().to2DArray(), y)
  const V = svd.rightSingularVectors.to2DArray()
  const rss = (a: number, b: number) => X.reduce((s, [u, v], i) => s + (y[i] - u * a - v * b) ** 2, 0)
  const loss = (a: number, b: number, lambda: number) => rss(a, b) + lambda * (a * a + b * b)
  function fit(lambda: number) {
    const shifted = eigen.map(v => v + lambda)
    const beta = mulMV(V, d.map((v, i) => v ? scores[i] * v / shifted[i] : 0))
    const df = eigen.reduce((sum, v, i) => sum + (v ? v / shifted[i] : 0), 0)
    return {
      beta, df, shifted, unique: lambda > 0 || svd.rank === 2,
      offset: means[2] - dot(beta, means), rss: rss(beta[0], beta[1]),
      penalty: lambda * dot(beta, beta),
    }
  }
  const path = penalties.map(lambda => fit(lambda).beta)
  const extent = Math.max(1, norm(path[0]) * 1.12)
  return { X, y, eigen, rss, loss, fit, path, extent }
}
