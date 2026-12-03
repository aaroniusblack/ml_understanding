import { describe, expect, it } from 'vitest'
import { emStep, initGMM, sampleClusters, type GMM } from './gmm'
import { det, eig } from './math'

/** Gaussian density in 1D/2D, written independently of gmm.ts. */
const density = (x: number[], mu: number[], S: number[][]) => {
  const z = x.map((v, i) => v - mu[i])
  if (x.length === 1) return Math.exp((-0.5 * z[0] ** 2) / S[0][0]) / Math.sqrt(2 * Math.PI * S[0][0])
  const D = det(S)
  const mahal = (S[1][1] * z[0] ** 2 - (S[0][1] + S[1][0]) * z[0] * z[1] + S[0][0] * z[1] ** 2) / D
  return Math.exp(-0.5 * mahal) / (2 * Math.PI * Math.sqrt(D))
}

const run = (X: number[][], K: number, seed: number, steps: number) => {
  const trace: GMM[] = [initGMM(X, K, seed)]
  for (let i = 0; i < steps; i++) trace.push(emStep(X, trace[i]))
  return trace
}

const CASES = [1, 2, 3, 4, 5, 6].map((seed) => ({ seed, X: sampleClusters(120, 3, 2, seed) }))

describe('sampleClusters', () => {
  it('is reproducible and has the requested shape', () => {
    const X = sampleClusters(50, 3, 2, 9)
    expect(X).toHaveLength(50)
    expect(X.every((x) => x.length === 2 && x.every(Number.isFinite))).toBe(true)
    expect(sampleClusters(50, 3, 2, 9)).toEqual(X)
  })
})

describe('E-step', () => {
  it.each(CASES)('responsibilities and log-likelihood match Bayes’ rule (seed $seed)', ({ X, seed }) => {
    const g = run(X, 3, seed, 3)[3]
    let ll = 0
    X.forEach((x, i) => {
      const joint = g.mu.map((m, k) => g.pi[k] * density(x, m, g.S[k]))
      const total = joint.reduce((a, b) => a + b, 0)
      joint.forEach((p, k) => expect(g.resp[i][k]).toBeCloseTo(p / total, 8))
      ll += Math.log(total)
    })
    expect(g.ll).toBeCloseTo(ll / X.length, 8)
  })

  it('works in 1D too', () => {
    const X = [[-2], [-1.8], [1.9], [2.1]]
    const g = initGMM(X, 2, 1)
    X.forEach((x, i) => {
      const joint = g.mu.map((m, k) => g.pi[k] * density(x, m, g.S[k]))
      const total = joint.reduce((a, b) => a + b, 0)
      joint.forEach((p, k) => expect(g.resp[i][k]).toBeCloseTo(p / total, 8))
    })
  })

  it('does not underflow for points far away from every cluster', () => {
    const g = initGMM([[0, 0], [0.1, 0], [1e4, 1e4]], 2, 1)
    expect(Number.isFinite(g.ll)).toBe(true)
    for (const r of g.resp) expect(r.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 10)
  })
})

describe('M-step', () => {
  it.each(CASES)('uses responsibility-weighted means, covariances and weights (seed $seed)', ({ X, seed }) => {
    const [prev, next] = run(X, 3, seed, 1)
    for (let k = 0; k < 3; k++) {
      const N = prev.resp.reduce((s, r) => s + r[k], 0)
      const mean = [0, 1].map((j) => X.reduce((s, x, i) => s + prev.resp[i][k] * x[j], 0) / N)
      expect(next.pi[k]).toBeCloseTo(N / X.length, 8)
      mean.forEach((m, j) => expect(next.mu[k][j]).toBeCloseTo(m, 6))
      for (const a of [0, 1])
        for (const b of [0, 1]) {
          const cov = X.reduce((s, x, i) => s + prev.resp[i][k] * (x[a] - mean[a]) * (x[b] - mean[b]), 0) / N
          expect(next.S[k][a][b]).toBeCloseTo(cov + (a === b ? 1e-3 : 0), 6) // 1e-3: intended ridge
        }
    }
  })
})

describe('EM', () => {
  it.each(CASES)('keeps a valid mixture in every iteration (seed $seed)', ({ X, seed }) => {
    run(X, 3, seed, 40).forEach((g, i) => {
      expect(g.iter).toBe(i)
      expect(g.pi.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 6)
      for (const r of g.resp) expect(r.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 10)
      for (const S of g.S) {
        expect(S[0][1]).toBeCloseTo(S[1][0], 10)
        expect(eig(S, true).values.every((v) => v > 0)).toBe(true)
      }
    })
  })

  // Exact EM never lowers the likelihood. The 1e-3 ridge on the covariance bends that rule slightly,
  // so a tiny decrease is allowed.
  it.each(CASES)('never lowers the log-likelihood noticeably (seed $seed)', ({ X, seed }) => {
    const trace = run(X, 3, seed, 40)
    for (let i = 1; i < trace.length; i++) expect(trace[i].ll).toBeGreaterThanOrEqual(trace[i - 1].ll - 1e-3)
    expect(trace[40].ll).toBeGreaterThan(trace[0].ll)
  })

  it('finds the sample mean and covariance when K = 1', () => {
    const X = sampleClusters(80, 2, 2, 4)
    const g = run(X, 1, 1, 1)[1]
    const mean = [0, 1].map((j) => X.reduce((s, x) => s + x[j], 0) / X.length)
    mean.forEach((m, j) => expect(g.mu[0][j]).toBeCloseTo(m, 6))
    for (const a of [0, 1])
      for (const b of [0, 1]) {
        const cov = X.reduce((s, x) => s + (x[a] - mean[a]) * (x[b] - mean[b]), 0) / X.length
        expect(g.S[0][a][b]).toBeCloseTo(cov + (a === b ? 1e-3 : 0), 6)
      }
    expect(g.pi[0]).toBeCloseTo(1, 6)
  })

  it('separates two far-apart clusters', () => {
    const X = Array.from({ length: 40 }, (_, i) => [(i % 2 ? 5 : -5) + Math.sin(i) * 0.3, Math.cos(i) * 0.3])
    // Both starting means must not come from the same cluster, so try several seeds.
    const best = [1, 2, 3, 4, 5, 6].map((s) => run(X, 2, s, 40)[40]).sort((a, b) => b.ll - a.ll)[0]
    const xs = best.mu.map((m) => m[0]).sort((a, b) => a - b)
    expect(xs[0]).toBeCloseTo(-5, 0)
    expect(xs[1]).toBeCloseTo(5, 0)
    best.pi.forEach((p) => expect(p).toBeCloseTo(0.5, 3))
  })

  it('survives identical points', () => {
    const X = Array.from({ length: 10 }, () => [1, 1])
    for (const g of run(X, 2, 1, 10)) {
      expect(Number.isFinite(g.ll)).toBe(true)
      expect(g.mu.flat().every(Number.isFinite)).toBe(true)
    }
  })
})
