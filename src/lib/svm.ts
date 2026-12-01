import { rng } from './math'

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

/** Soft-margin SVM dual solved with (simplified) Sequential Minimal Optimization. */
export function trainSVM(X: number[][], y: number[], C: number, K: Kernel = linear, tol = 1e-3, maxPasses = 12): SVMModel {
  const n = X.length
  const r = rng(42)
  const G = X.map((a) => X.map((b) => K(a, b)))
  const alpha = new Array<number>(n).fill(0)
  let b = 0
  const E = (i: number) => alpha.reduce((s, a, j) => s + a * y[j] * G[j][i], b) - y[i]
  let passes = 0, iter = 0
  while (passes < maxPasses && iter++ < 400) {
    let changed = 0
    for (let i = 0; i < n; i++) {
      const Ei = E(i)
      if (!((y[i] * Ei < -tol && alpha[i] < C) || (y[i] * Ei > tol && alpha[i] > 0))) continue
      let j = Math.floor(r.u() * (n - 1))
      if (j >= i) j++
      const Ej = E(j)
      const [ai, aj] = [alpha[i], alpha[j]]
      const [L, H] = y[i] !== y[j] ? [Math.max(0, aj - ai), Math.min(C, C + aj - ai)] : [Math.max(0, ai + aj - C), Math.min(C, ai + aj)]
      if (L >= H) continue
      const eta = 2 * G[i][j] - G[i][i] - G[j][j]
      if (eta >= 0) continue
      alpha[j] = Math.min(H, Math.max(L, aj - (y[j] * (Ei - Ej)) / eta))
      if (Math.abs(alpha[j] - aj) < 1e-6) continue
      alpha[i] = ai + y[i] * y[j] * (aj - alpha[j])
      const b1 = b - Ei - y[i] * (alpha[i] - ai) * G[i][i] - y[j] * (alpha[j] - aj) * G[i][j]
      const b2 = b - Ej - y[i] * (alpha[i] - ai) * G[i][j] - y[j] * (alpha[j] - aj) * G[j][j]
      b = alpha[i] > 0 && alpha[i] < C ? b1 : alpha[j] > 0 && alpha[j] < C ? b2 : (b1 + b2) / 2
      changed++
    }
    passes = changed ? 0 : passes + 1
  }
  const sv = alpha.map((a, i) => (a > 1e-5 ? i : -1)).filter((i) => i >= 0)
  const w = X[0].map((_, d) => sv.reduce((s, i) => s + alpha[i] * y[i] * X[i][d], 0))
  const f = (x: number[]) => sv.reduce((s, i) => s + alpha[i] * y[i] * K(X[i], x), b)
  return { alpha, b, sv, f, w }
}
