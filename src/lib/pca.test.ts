import { expect, it } from 'vitest'
import { correlation, covariance } from 'ml-matrix'
import { dot, eig, mulMM, rank, type Mat } from './math'
import { directionBreakdown, explainedVariance, orthogonalAngle, reconstruct, slideSpectrum, spectralSum, covarianceEntry, directionPreset, fitPCA, practiceRows, projectDirection } from './pca'

function fit(...args: Parameters<typeof fitPCA>) {
  const result = fitPCA(...args)
  if ('constant' in result) throw Error()
  return result
}

const rows = [...practiceRows, [4, 2, 5], [2, 6, 3]]
function close(A: Mat, B: Mat) {
  A.forEach((row, j) => row.forEach((x, k) => expect(x).toBeCloseTo(B[j][k], 10)))
}

it('builds every symmetric entry from centered products', () => {
  const { X, S, d } = fit(practiceRows, 'n', false)
  expect(covarianceEntry(X, 0, 1)).toEqual({ products: [1.5, -0.5, -0.5, 1.5], sum: 2 })
  expect(S[0][1]).toBe(0.5)
  S.forEach((row, j) => row.forEach((x, k) => {
    expect(x).toBe(S[k][j])
    expect(x).toBeCloseTo(covarianceEntry(X, j, k).sum / d)
  }))
})

it('preserves sample eigenspaces and rescales eigenvalues with the divisor', () => {
  const a = fit(rows, 'sample', false)
  const b = fit(rows, 'n', false)
  close(a.S, covariance(rows).to2DArray())
  a.values.forEach((v, i) => {
    expect(b.values[i]).toBeCloseTo(v * a.d / b.d)
    expect(Math.abs(dot(a.vectors[i], b.vectors[i]))).toBeCloseTo(1)
  })
})

it('recovers correlation PCA for either divisor and any tested unit', () => {
  const R = correlation(rows).to2DArray()
  const e = eig(R, true)
  for (const divisor of ['sample', 'n'] as const) {
    for (const unit of [1, 2.5, 4]) {
      const fitR = fit(rows, divisor, true, unit)
      close(fitR.S, R)
      e.values.forEach((v, i) => {
        expect(fitR.values[i]).toBeCloseTo(v)
        expect(Math.abs(dot(fitR.vectors[i], e.vectors[i]))).toBeCloseTo(1)
      })
    }
  }
})

it('makes the third axis dominant in the scaled practice data', () => {
  expect(Math.abs(fit(practiceRows, 'n', false).vectors[0][2])).toBeCloseTo(0)
  expect(Math.abs(fit(practiceRows, 'n', false, 4).vectors[0][2])).toBeCloseTo(1)
})

it('flags constant columns before standardizing', () => {
  const flat = rows.map(([x]) => [x, 0.1])
  expect(fitPCA(flat, 'n', true)).toEqual({ constant: 1 })
  expect(fit(flat, 'n', false).S[1][1]).toBe(0)
  expect(() => fitPCA([[1]], 'sample', false)).toThrow()
})

it('projects orthogonally and matches the centred second moment for arbitrary angles', () => {
  for (const tied of [true, false]) {
    const fit = directionPreset(tied)
    for (const angle of [-90, 0, 17.34, 45, 93, 179.1, 270, 360]) {
      const { scores, projected, v, variance } = projectDirection(fit, angle)
      expect(dot(v, v)).toBeCloseTo(1, 12)
      expect(scores.reduce((a, b) => a + b)).toBeCloseTo(0, 12)
      expect(dot(scores, scores) / fit.d).toBeCloseTo(variance, 12)
      projected.forEach((point, i) => {
        expect(dot(point, v)).toBeCloseTo(dot(fit.X[i], v), 12)
        expect(point[0] * v[1]).toBeCloseTo(point[1] * v[0], 12)
      })
      const opposite = projectDirection(fit, angle + 180)
      close(opposite.projected, projected)
      opposite.scores.forEach((z, i) => expect(z).toBeCloseTo(-scores[i], 12))
      if (tied) expect(variance).toBeCloseTo(1, 12)
    }
  }
})

it('reaches the largest eigenvalue only at the two leading directions for the tilted cloud', () => {
  const fit = directionPreset(false)
  const grid = Array.from({ length: 3600 }, (_, i) => projectDirection(fit, i / 10))
  const best = grid.filter(p => Math.abs(p.variance - fit.values[0]) < 1e-12)
  expect(best).toHaveLength(2)
  best.forEach(p => expect(Math.abs(dot(p.v, fit.vectors[0]))).toBeCloseTo(1, 12))
  expect(Math.max(...grid.map(p => p.variance))).toBeCloseTo(1.8, 12)
  expect(grid[450].variance).toBeCloseTo(1.8, 12)
  expect(grid[1350].variance).toBeCloseTo(0.2, 12)
})

it('rebuilds the slide and sample matrices from rank-one scaled projections', () => {
  for (const model of [{ ...slideSpectrum, S: [[6, 2], [2, 3]] }, fit(rows, 'sample', true)]) {
    const { layers, sum } = spectralSum(model, model.values.map(() => true))
    close(sum, model.S)
    layers.forEach((layer, i) => {
      expect(rank(layer)).toBe(1)
      const P = layer.map(row => row.map(x => x / model.values[i]))
      close(mulMM(P, P), P)
    })
  }
  close(spectralSum(slideSpectrum, [true, false]).sum, [[5.6, 2.8], [2.8, 1.4]])
  close(spectralSum(slideSpectrum, [false, false]).sum, [[0, 0], [0, 0]])
})

it('matches deck 06 at 75° and bounds every weighted mean, including ties', () => {
  const model = directionPreset(false)
  const slide = directionBreakdown(model, projectDirection(model, 75).v)
  close([slide.coordinates, slide.weights], [[Math.sqrt(0.75), 0.5], [0.75, 0.25]])
  expect(slide.average).toBeCloseTo(1.4)
  for (const f of [model, directionPreset(true)]) {
    for (let angle = 0; angle < 360; angle += 3) {
      const { v, variance } = projectDirection(f, angle)
      const { weights, average } = directionBreakdown(f, v)
      expect(weights[0] + weights[1]).toBeCloseTo(1, 12)
      expect(average).toBeCloseTo(variance, 12)
      expect(average).toBeGreaterThanOrEqual(f.values[1] - 1e-12)
      expect(average).toBeLessThanOrEqual(f.values[0] + 1e-12)
    }
    for (const reverse of [false, true]) {
      const { v, variance } = projectDirection(f, orthogonalAngle(f, reverse))
      expect(dot(f.vectors[0], v)).toBeCloseTo(0, 12)
      expect(dot(f.vectors[1], v)).toBeCloseTo(reverse ? -1 : 1, 12)
      expect(variance).toBeCloseTo(f.values[1], 12)
    }
  }
})

it('accounts for score variance and the full squared error in fitting coordinates', () => {
  expect(explainedVariance([0, 0, 0])).toBeNull()
  for (const divisor of ['n', 'sample'] as const) {
    for (const standardized of [true, false]) {
      const f = fit(rows, divisor, standardized, 3)
      const { shares, cumulative } = explainedVariance(f.values)!
      expect(cumulative[2]).toBeCloseTo(1, 12)
      f.vectors.forEach((q, i) => {
        const scores = f.X.map(x => dot(x, q))
        expect(dot(scores, scores) / f.d).toBeCloseTo(f.values[i], 11)
        if (i) expect(shares[i]).toBeLessThanOrEqual(shares[i - 1])
      })
      for (const k of [1, 2]) {
        const best = reconstruct(f, k, 0)
        expect(best.error).toBeCloseTo(best.minimum, 10)
        for (const angle of [1, 30, 60, 90]) {
          const alt = reconstruct(f, k, angle)
          expect(alt.error).toBeGreaterThan(best.error)
          expect(alt.error - best.error).toBeCloseTo(f.d * (f.values[k - 1] - f.values[k]) * Math.sin(angle * Math.PI / 180) ** 2, 10)
        }
      }
    }
  }
})

it('matches the four-parcel error experiment and keeps all tied fits optimal', () => {
  const parcels = fit(practiceRows, 'n', false)
  expect(reconstruct(parcels, 1, 0).error).toBeCloseTo(6.4384, 4)
  expect(reconstruct(parcels, 2, 0).error).toBeCloseTo(2.4384, 4)
  expect(reconstruct(parcels, 2, 90).error).toBeCloseTo(4, 12)
  const tied = directionPreset(true)
  for (const degrees of [0, 15, 75, 90]) {
    const { error, minimum } = reconstruct(tied, 1, degrees)
    expect(error).toBeCloseTo(minimum, 12)
  }
  const zero = fit([[1, 3], [1, 3]], 'n', false)
  expect(explainedVariance(zero.values)).toBeNull()
  expect(reconstruct(zero, 1, 30).error).toBe(0)
})
