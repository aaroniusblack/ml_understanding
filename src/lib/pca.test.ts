import { expect, it } from 'vitest'
import { correlation, covariance } from 'ml-matrix'
import { dot, eig, type Mat } from './math'
import { covarianceEntry, fitPCA, practiceRows } from './pca'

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
