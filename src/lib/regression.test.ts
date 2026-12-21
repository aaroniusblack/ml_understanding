import { describe, expect, it } from 'vitest'
import { Matrix, QrDecomposition } from 'ml-matrix'
import { dot, mulMM, mulMV, rng, sub, transpose } from './math'
import { collinearityLesson, hatLesson, hatMatrix, leverageLesson, projectionDesign } from './regression'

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
