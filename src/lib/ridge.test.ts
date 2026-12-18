import { expect, it } from 'vitest'
import { add, dot, mulMV, norm, scale, sub, transpose } from './math'
import { equalColumns, nearColumns, penalties, ridge } from './ridge'

it('matches the centered hand calculation at OLS and λ = 0.2', () => {
  const model = ridge(nearColumns)
  const ols = model.fit(0)
  expect(ols.unique).toBe(true)
  expect(ols.beta[0]).toBeCloseTo(-11/3)
  expect(ols.beta[1]).toBeCloseTo(40/9)
  expect(ols.rss).toBeCloseTo(0)
  expect(ols.df).toBe(2)
  expect(model.fit(0.2).beta.map(x => x.toFixed(2))).toEqual(['0.26','0.55'])
})

it('solves the normal equations along a shrinking path, including deficient designs', () => {
  for (const data of [nearColumns, equalColumns, [[1,2,4],[2,5,1],[4,2,9]], [[1,1,1],[1,1,2],[1,1,3]]]) {
    const m = ridge(data)
    let length = Infinity
    let df = Infinity
    for (const lambda of penalties) {
      const f = m.fit(lambda)
      const residual = sub(m.y, mulMV(m.X, f.beta))
      const gradient = add(scale(mulMV(transpose(m.X), residual), -2), scale(f.beta, 2 * lambda))
      expect(norm(gradient)).toBeLessThan(1e-10)
      expect(f.rss).toBeCloseTo(dot(residual, residual), 10)
      expect(f.penalty).toBeCloseTo(lambda * norm(f.beta) ** 2, 10)
      expect(norm(f.beta)).toBeLessThanOrEqual(length + 1e-12)
      expect(f.df).toBeLessThanOrEqual(df)
      length = norm(f.beta)
      df = f.df
    }
  }
})

it('selects the shortest OLS fit and lifts the null direction for positive λ', () => {
  const m = ridge(equalColumns)
  const ols = m.fit(0)
  expect(ols.unique).toBe(false)
  expect(ols.df).toBe(1)
  expect(m.rss(ols.beta[0]+1, ols.beta[1]-1)).toBeCloseTo(ols.rss)
  const f = m.fit(0.2)
  expect(f.unique).toBe(true)
  expect(f.shifted[1]).toBe(0.2)
  expect(f.beta[0]).toBeCloseTo(f.beta[1])
  expect(f.df).toBeCloseTo(3.36/3.56)
})

it('recovers the unpenalized offset from the original means', () => {
  const f = ridge(nearColumns.map(([a,b,y]) => [a+2,b,y+5])).fit(2)
  expect(f.offset).toBeCloseTo(5 - 2*f.beta[0])
  expect(f.beta[0]).toBeCloseTo(ridge(nearColumns).fit(2).beta[0])
})
