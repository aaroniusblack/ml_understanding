import { describe, expect, it } from 'vitest'
import { makeDataset, type DatasetName } from './data'
import { dot, norm } from './math'
import { linear, rbf, trainSVM, type Kernel, type SVMModel } from './svm'

const CASES: { name: string; data: DatasetName; C: number; K: Kernel }[] = [
  { name: 'blobs, linear, C=1', data: 'blobs', C: 1, K: linear },
  { name: 'blobs, linear, C=0.1', data: 'blobs', C: 0.1, K: linear },
  { name: 'moons, linear, C=1', data: 'moons', C: 1, K: linear },
  { name: 'moons, rbf, C=1', data: 'moons', C: 1, K: rbf(1) },
  { name: 'circles, rbf, C=10', data: 'circles', C: 10, K: rbf(0.5) },
  { name: 'xor, rbf, C=1', data: 'xor', C: 1, K: rbf(1) },
]

const accuracy = (m: SVMModel, X: number[][], y: number[]) => X.filter((x, i) => Math.sign(m.f(x)) === y[i]).length / X.length

describe('kernels', () => {
  it('linear is the dot product', () => {
    expect(linear([1, 2], [3, 4])).toBe(11)
  })

  it('rbf is exp(−γ|a−b|²): 1 at distance zero, symmetric, falling with distance', () => {
    const K = rbf(0.5)
    expect(K([1, 2], [1, 2])).toBe(1)
    expect(K([0, 0], [3, 4])).toBeCloseTo(Math.exp(-12.5), 12)
    expect(K([1, 0], [0, 2])).toBe(K([0, 2], [1, 0]))
    expect(K([0, 0], [2, 0])).toBeLessThan(K([0, 0], [1, 0]))
  })
})

describe('trainSVM on two points', () => {
  it('finds the exact maximum-margin line', () => {
    // Points at x = ±1: w = (1, 0), b = 0, margin width 2/|w| = 2.
    const m = trainSVM([[-1, 0], [1, 0]], [-1, 1], 10)
    expect(m.w[0]).toBeCloseTo(1, 6)
    expect(m.w[1]).toBeCloseTo(0, 6)
    expect(m.b).toBeCloseTo(0, 6)
    expect(m.alpha[0]).toBeCloseTo(0.5, 6)
    expect(m.alpha[1]).toBeCloseTo(0.5, 6)
  })

  it('finds the bias when the points are not centred', () => {
    // Points at x = 1 and x = 3: boundary at x = 2.
    const m = trainSVM([[1, 0], [3, 0]], [-1, 1], 10)
    expect(m.f([2, 0])).toBeCloseTo(0, 6)
    expect(m.f([1, 0])).toBeCloseTo(-1, 6)
    expect(m.f([3, 0])).toBeCloseTo(1, 6)
  })
})

describe.each(CASES)('trainSVM: $name', ({ data, C, K }) => {
  const { X, y } = makeDataset(data, 80)
  const m = trainSVM(X, y, C, K)

  it('satisfies the constraints 0 ≤ αᵢ ≤ C and Σ αᵢyᵢ = 0', () => {
    for (const a of m.alpha) {
      expect(a).toBeGreaterThanOrEqual(-1e-9)
      expect(a).toBeLessThanOrEqual(C + 1e-9)
    }
    expect(dot(m.alpha, y)).toBeCloseTo(0, 8)
  })

  it('f(x) = Σ αᵢyᵢK(xᵢ, x) + b, and sv lists the points with αᵢ > 0', () => {
    for (const x of X.slice(0, 10)) {
      const full = m.alpha.reduce((s, a, i) => s + a * y[i] * K(X[i], x), m.b)
      expect(m.f(x)).toBeCloseTo(full, 3)
    }
    expect(m.sv).toEqual(m.alpha.flatMap((a, i) => (a > 1e-5 ? [i] : [])))
  })

  // Together with the constraints above, KKT proves the result is the true optimum.
  // α = 0 → y·f ≥ 1, 0 < α < C → y·f = 1, α = C → y·f ≤ 1. Training tolerance is 1e-3.
  it('satisfies the KKT conditions', () => {
    const slack = 0.02
    X.forEach((x, i) => {
      const margin = y[i] * m.f(x)
      if (m.alpha[i] < C - 1e-6) expect(margin).toBeGreaterThanOrEqual(1 - slack)
      if (m.alpha[i] > 1e-6) expect(margin).toBeLessThanOrEqual(1 + slack)
    })
  })
})

describe('trainSVM results', () => {
  it('for the linear kernel f(x) = w·x + b', () => {
    const { X, y } = makeDataset('blobs', 80)
    const m = trainSVM(X, y, 1)
    for (const x of X) expect(m.f(x)).toBeCloseTo(dot(m.w, x) + m.b, 10)
  })

  it('separates circles with rbf, but not with a line', () => {
    const { X, y } = makeDataset('circles', 80)
    expect(accuracy(trainSVM(X, y, 10, rbf(0.5)), X, y)).toBe(1)
    expect(accuracy(trainSVM(X, y, 1), X, y)).toBeLessThan(0.8)
  })

  it('a smaller C gives a wider margin 2/|w|', () => {
    const { X, y } = makeDataset('blobs', 80)
    expect(2 / norm(trainSVM(X, y, 0.01).w)).toBeGreaterThan(2 / norm(trainSVM(X, y, 1).w))
  })
})

describe('trainSVM edge cases', () => {
  it('handles no points (Clear button)', () => {
    const m = trainSVM([], [], 1)
    expect(m.sv).toEqual([])
    expect(m.f([1, 2])).toBe(0)
  })

  it.each([1, -1])('with only class %i, predicts that class everywhere', (cls) => {
    const m = trainSVM([[0, 0], [1, 2]], [cls, cls], 1)
    expect(Math.sign(m.f([5, 5]))).toBe(cls)
    expect(m.sv).toEqual([])
  })

  it('survives the same point in both classes', () => {
    const m = trainSVM([[1, 1], [1, 1], [0, 0]], [1, -1, -1], 10)
    expect(m.alpha.every(Number.isFinite)).toBe(true)
    expect(Number.isFinite(m.f([1, 1]))).toBe(true)
  })
})

// The whole range of the C and γ sliders, on the datasets the app offers.
describe.each(['blobs', 'moons', 'circles', 'xor'] as const)('trainSVM over the slider range: %s', (data) => {
  it.each([-1.5, -0.5, 0, 1, 2])('meets the KKT conditions for C = 10^%d', (logC) => {
    const C = 10 ** logC
    for (const seed of [3, 8])
      for (const K of [linear, rbf(0.05), rbf(0.6), rbf(3)]) {
        const { X, y } = makeDataset(data, 80, 0.15, seed)
        const m = trainSVM(X, y, C, K)
        expect(dot(m.alpha, y)).toBeCloseTo(0, 8)
        X.forEach((x, i) => {
          const margin = y[i] * m.f(x)
          if (m.alpha[i] < C) expect(margin).toBeGreaterThanOrEqual(1 - 0.005)
          if (m.alpha[i] > 0) expect(margin).toBeLessThanOrEqual(1 + 0.005)
        })
      }
  })
})
