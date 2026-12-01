import { Matrix, determinant, inverse } from 'ml-matrix'
import { identity, mulMV, rng, type Mat, type Vec } from './math'

export interface GMM {
  mu: Vec[]
  S: Mat[]
  pi: number[]
  resp: number[][]
  ll: number
  iter: number
}

/** Sample n points from k random Gaussian clusters in d dimensions. */
export function sampleClusters(n: number, k: number, d: number, seed: number): Vec[] {
  const r = rng(seed)
  const comps = Array.from({ length: k }, () => ({
    mu: Array.from({ length: d }, () => (r.u() * 2 - 1) * 2.4),
    A: Array.from({ length: d }, () => Array.from({ length: d }, () => r.n() * 0.55)),
  }))
  return Array.from({ length: n }, (_, i) => {
    const c = comps[i % k]
    return mulMV(c.A, Array.from({ length: d }, () => r.n())).map((v, j) => v + c.mu[j])
  })
}

function eStep(X: Vec[], mu: Vec[], S: Mat[], pi: number[]) {
  const d = X[0].length
  const inv = S.map((s) => inverse(new Matrix(s)).to2DArray())
  const logdet = S.map((s) => Math.log(Math.max(1e-300, determinant(new Matrix(s)))))
  let ll = 0
  const resp = X.map((x) => {
    const lp = mu.map((m, k) => {
      const z = x.map((v, j) => v - m[j])
      const mahal = z.reduce((s, zi, i) => s + zi * inv[k][i].reduce((t, a, j) => t + a * z[j], 0), 0)
      return Math.log(pi[k]) - 0.5 * (d * Math.log(2 * Math.PI) + logdet[k] + mahal)
    })
    const m = Math.max(...lp)
    const e = lp.map((v) => Math.exp(v - m))
    const sum = e.reduce((a, b) => a + b, 0)
    ll += m + Math.log(sum)
    return e.map((v) => v / sum)
  })
  return { resp, ll: ll / X.length }
}

export function initGMM(X: Vec[], K: number, seed: number): GMM {
  const r = rng(seed)
  const d = X[0].length
  const mu = Array.from({ length: K }, () => X[Math.floor(r.u() * X.length)].slice())
  const S = mu.map(() => identity(d).map((row) => row.map((v) => v * 0.5)))
  const pi = mu.map(() => 1 / K)
  return { mu, S, pi, ...eStep(X, mu, S, pi), iter: 0 }
}

/** One EM iteration: M-step from current responsibilities, then a fresh E-step. */
export function emStep(X: Vec[], g: GMM): GMM {
  const d = X[0].length
  const K = g.mu.length
  const Nk = Array.from({ length: K }, (_, k) => g.resp.reduce((s, r) => s + r[k], 0) + 1e-9)
  const mu = Nk.map((N, k) => Array.from({ length: d }, (_, j) => X.reduce((s, x, i) => s + g.resp[i][k] * x[j], 0) / N))
  const S = Nk.map((N, k) =>
    Array.from({ length: d }, (_, a) =>
      Array.from({ length: d }, (_, b) => X.reduce((s, x, i) => s + g.resp[i][k] * (x[a] - mu[k][a]) * (x[b] - mu[k][b]), 0) / N + (a === b ? 1e-3 : 0)),
    ),
  )
  const pi = Nk.map((N) => N / X.length)
  return { mu, S, pi, ...eStep(X, mu, S, pi), iter: g.iter + 1 }
}
