import { det, dot, eig, mulMM, mulMV, norm, scale, transpose, type Mat, type Vec } from './math'
import { gram } from './forms'

/** One normalized step for a real symmetric 2×2 matrix. Compare lines, so sign flips cost no angle. */
export function powerStep(A: Mat, x: Vec) {
  const { values, vectors } = eig(A, true)
  const i = Math.abs(values[0]) >= Math.abs(values[1]) ? 0 : 1
  const axis = vectors[i]
  const y = mulMV(A, x)
  const ratio = values[i] ? Math.abs(values[1 - i] / values[i]) : null
  return {
    axis, ratio,
    angle: ratio === null || ratio === 1 || !norm(x) ? null :
      Math.atan2(Math.abs(dot(vectors[1 - i], x)), Math.abs(dot(axis, x))) * 180 / Math.PI,
    next: norm(y) ? scale(y, 1 / norm(y)) : null,
  }
}

/** Q diag(λ^p) Qᵀ for positive definite 2D matrices. */
export function spectralPower(A: Mat, p: number) {
  const { values, vectors } = eig(A, true)
  if (values[1] <= Number.EPSILON * Math.max(0, values[0])) throw new RangeError('Expected positive definite matrix')
  return mulMM(transpose(vectors), vectors.map((v, i) => scale(v, values[i] ** p)))
}

export function ellipse(transform: Mat, radius = 1) {
  return Array.from({ length: 129 }, (_, k) => {
    const t = k * Math.PI / 64
    return mulMV(transform, [radius * Math.cos(t), radius * Math.sin(t)])
  })
}

export const nearColumns = [[1, 1], [0.1, -0.1]]

export function conditioning(X: Mat, penalty: number) {
  const A = gram(X).map((row, i) => row.map((a, j) => i === j ? a + penalty : a))
  const { values: [max, min] } = eig(A, true)
  const kappa = min > Number.EPSILON * max ? max / min : Infinity
  return { A, max, min, kappa, aspect: Math.sqrt(kappa) }
}

export function gaussianDisk(A: Mat) {
  const factor = Math.abs(det(A))
  return {
    covariance: mulMM(A, transpose(A)), factor, area: Math.PI * factor,
    peak: factor ? 1 / (2 * Math.PI * factor) : null,
    logDet: factor ? 2 * Math.log(factor) : null,
  }
}
