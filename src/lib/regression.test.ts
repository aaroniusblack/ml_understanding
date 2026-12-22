import { describe, expect, it } from 'vitest'
import { Matrix, QrDecomposition } from 'ml-matrix'
import { dot, mulMM, mulMV, rng, sub, transpose } from './math'
import { diagnostics, featureLesson, orthogonalize, orthogonalLesson, collinearityLesson, hatLesson, hatMatrix, leverageLesson, projectionDesign } from './regression'

describe('regression diagnostics', () => {
  it('projects orthogonally with trace equal to the column count', () => {
    const random = rng(7)
    for (const X of [projectionDesign, collinearityLesson(0.99).X,
      Array.from({ length: 15 }, () => [1, random.n(), random.n(), random.n()])]) {
      const H = hatMatrix(X)
      const square = mulMM(H, H)
      H.forEach((row, i) => {
        expect(row[i]).toBeGreaterThanOrEqual(1 / X.length - 1e-12)
        expect(row[i]).toBeLessThanOrEqual(1 + 1e-12)
        row.forEach((v, j) => {
          expect(v).toBeCloseTo(H[j][i], 12)
          expect(v).toBeCloseTo(square[i][j], 12)
        })
      })
      expect(H.reduce((s, row, i) => s + row[i], 0)).toBeCloseTo(X[0].length)
      const y = X.map(random.n)
      mulMV(transpose(X), sub(y, mulMV(H, y))).forEach(v => expect(v).toBeCloseTo(0, 10))
    }
    expect(() => hatMatrix([[1, 1], [1, 1], [1, 1]])).toThrow()
    expect(() => hatMatrix([[1, 0], [1, 0]])).toThrow()
  })

  it('moves each prediction by the corresponding column weight times Δ', () => {
    for (const j of [0, 1, 2]) for (const delta of [-3, 0, 3]) {
      const m = hatLesson(j, delta)
      mulMV(m.H, m.y).forEach((v, i) => expect(v).toBeCloseTo(m.fitted[i]))
    }
    expect(hatLesson(0, 3).changes.map(x => +x.toFixed(2))).toEqual([2.5, 1, -0.5])
    hatLesson(1, 3).changes.forEach(v => expect(v).toBeCloseTo(1))
  })

  it('separates leverage from the size of the residual', () => {
    const center = leverageLesson(0, 5)
    expect(center.h).toBeCloseTo(1 / 9)
    expect(center.beta[1]).toBeCloseTo(0.5)
    expect(center.student).toBeGreaterThan(2)
    const far = leverageLesson(8, -2)
    expect(far.h).toBeGreaterThan(0.8)
    expect(far.beta[1]).toBeLessThan(0)
    expect(far.leverage.reduce((a, b) => a + b)).toBeCloseTo(2)
    const aligned = leverageLesson(8, 4)
    expect(aligned.student).toBeCloseTo(0)
    expect(aligned.h).toBe(far.h)
  })

  it('keeps the joint 95% boundary on one RSS contour', () => {
    for (const rho of [0, 0.8, 0.99]) {
      const m = collinearityLesson(rho)
      expect(m.vif).toBeGreaterThanOrEqual(1)
      expect(m.variance).toBeCloseTo(0.16)
      expect(m.excess / (2 * m.variance)).toBeCloseTo(4.45897, 5)
      m.se.forEach(s => expect(s ** 2).toBeCloseTo(m.variance * m.vif / 11))
      for (const [a, b] of m.contour(1)) {
        const e = sub(m.y, mulMV(m.X, [m.beta[0], a, b]))
        expect(dot(e, e)).toBeCloseTo(m.rss + m.excess, 10)
      }
    }
    expect(() => collinearityLesson(1)).toThrow()
  })

  it('matches the full covariance of repeated QR fits under independent noise', () => {
    const { X, covariance } = collinearityLesson(0.9)
    const random = rng(307)
    const repeats = 12000
    const noise = X.map(() => Array.from({ length: repeats }, () => 0.4 * random.n()))
    const errors = new QrDecomposition(new Matrix(X)).solve(new Matrix(noise)).to2DArray()
    const centered = errors.map(row => {
      const mean = row.reduce((s, x) => s + x) / repeats
      return row.map(x => x - mean)
    })
    centered.forEach((a, i) => centered.forEach((b, j) => {
      const observed = dot(a, b) / (repeats - 1)
      expect(Math.abs(observed - covariance[i][j])).toBeLessThan(0.05 * Math.sqrt(covariance[i][i] * covariance[j][j]))
    }))
  })
})

describe('built features and orthogonalization', () => {
  it('recovers all three response rules and rejects the redundant dummy', () => {
    for (const kind of ['square', 'product', 'dummy'] as const) {
      expect(featureLesson(kind, false).model!.rss).toBeGreaterThan(0)
      const m = featureLesson(kind, true)
      m.points.forEach(p => expect(m.predict(p.x, p.b)).toBeCloseTo(p.y, 10))
      expect(m.model!.rss).toBeCloseTo(0, 10)
    }
    expect(featureLesson('dummy', true, true).model).toBeNull()
  })
  it('removes each projection and reconstructs tall designs', () => {
    const r = rng(19)
    for (const p of [2, 3, 5]) {
      const X = Array.from({ length: 10 }, () => [1, ...Array.from({ length: p }, r.n)])
      const y = X.map(r.n)
      const { z, Q, R, slope } = orthogonalize(X, y)
      z.forEach((v, j) => z.slice(0, j).forEach(u => expect(dot(u, v)).toBeCloseTo(0, 10)))
      mulMM(Q, R).forEach((row, i) => row.forEach((v, j) => expect(v).toBeCloseTo(X[i][j], 10)))
      expect(slope).toBeCloseTo(new QrDecomposition(new Matrix(X)).solve(Matrix.columnVector(y)).get(p, 0), 10)
    }
    expect(() => orthogonalize([[1, 1], [1, 1]], [1, 2])).toThrow()
    for (const adjust of [true, false]) {
      const m = orthogonalLesson(adjust, 1)
      expect(m.current).toEqual(m.z)
      expect(m.slope).toBeCloseTo(adjust ? 1 : 1.5)
    }
  })
})

it('uses pointwise Student intervals and one slope with an intercept', () => {
  expect(diagnostics(2, false).inference).toBeNull()
  for (const n of [16, 32] as const) {
    let covered = 0
    for (let seed = 1; seed <= 500; seed++) {
      const m = diagnostics(n, false, seed)
      const a = m.inference!
      expect(a.F).toBeCloseTo(a.t**2, 8)
      for (const x of [-2, 0, 1]) {
        const b = a.interval(x)
        expect(b.predVar - b.meanVar).toBeCloseTo(a.rse**2, 10)
        expect(b.prediction).toBeGreaterThan(b.mean)
      }
      if (Math.abs(m.predict(0)) <= a.interval(0).mean) covered++
    }
    expect(covered / 500).toBeCloseTo(0.95, 1)
  }
  expect(diagnostics(32, false).inference!.interval(0).mean).toBeLessThan(diagnostics(16, false).inference!.interval(0).mean)
})
