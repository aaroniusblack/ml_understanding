export type Kernel = (a: number[], b: number[]) => number
export const linear: Kernel = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0)
export const rbf = (gamma: number): Kernel => (a, b) => Math.exp(-gamma * a.reduce((s, x, i) => s + (x - b[i]) ** 2, 0))

export interface SVMModel {
  alpha: number[]
  b: number
  sv: number[]
  /** decision function f(x) = Σ αᵢ yᵢ K(xᵢ, x) + b */
  f: (x: number[]) => number
  /** primal weights (only meaningful for the linear kernel) */
  w: number[]
}

/**
 * Soft-margin SVM dual solved with Sequential Minimal Optimization.
 * Each step picks the pair that violates the KKT conditions most (second-order rule, as in LIBSVM)
 * and stops once no pair violates them by more than tol.
 */
export function trainSVM(X: number[][], y: number[], C: number, K: Kernel = linear, tol = 1e-3, maxIter = 100_000): SVMModel {
  const n = X.length
  const G = X.map((a) => X.map((b) => K(a, b)))
  const alpha = new Array<number>(n).fill(0)
  // Bias each point asks for: yᵢ − Σⱼ αⱼyⱼK(xⱼ, xᵢ)
  const r = y.slice()
  let b = 0
  for (let iter = 0; iter < maxIter; iter++) {
    // i: largest r among points whose αᵢyᵢ can grow. lo: smallest r among points whose αᵢyᵢ can shrink.
    let i = -1, hi = -Infinity, lo = Infinity
    for (let k = 0; k < n; k++) {
      if ((y[k] > 0 ? alpha[k] < C : alpha[k] > 0) && r[k] > hi) (i = k), (hi = r[k])
      if (y[k] > 0 ? alpha[k] > 0 : alpha[k] < C) lo = Math.min(lo, r[k])
    }
    // With a single class one side is empty; the other alone fixes b.
    b = hi === -Infinity ? (lo === Infinity ? 0 : lo) : lo === Infinity ? hi : (hi + lo) / 2
    if (hi - lo <= tol || i < 0 || lo === Infinity) break
    // j: the partner with the largest expected gain
    let j = -1, best = -Infinity
    for (let k = 0; k < n; k++) {
      if (!(y[k] > 0 ? alpha[k] > 0 : alpha[k] < C) || r[k] >= hi) continue
      const gain = (hi - r[k]) ** 2 / Math.max(G[i][i] + G[k][k] - 2 * G[i][k], 1e-12)
      if (gain > best) (j = k), (best = gain)
    }
    // Move αᵢyᵢ up and αⱼyⱼ down by the same step, so Σ αᵢyᵢ stays 0
    const roomI = y[i] > 0 ? C - alpha[i] : alpha[i]
    const roomJ = y[j] > 0 ? alpha[j] : C - alpha[j]
    const step = Math.min((hi - r[j]) / Math.max(G[i][i] + G[j][j] - 2 * G[i][j], 1e-12), roomI, roomJ)
    // Land exactly on 0 or C when a bound is hit
    alpha[i] = step === roomI ? (y[i] > 0 ? C : 0) : alpha[i] + y[i] * step
    alpha[j] = step === roomJ ? (y[j] > 0 ? 0 : C) : alpha[j] - y[j] * step
    for (let k = 0; k < n; k++) r[k] -= step * (G[i][k] - G[j][k])
  }
  const sv = alpha.map((a, i) => (a > 1e-5 ? i : -1)).filter((i) => i >= 0)
  const w = (X[0] ?? []).map((_, d) => sv.reduce((s, i) => s + alpha[i] * y[i] * X[i][d], 0))
  const f = (x: number[]) => sv.reduce((s, i) => s + alpha[i] * y[i] * K(X[i], x), b)
  return { alpha, b, sv, f, w }
}
