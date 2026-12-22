import { expect, test } from 'vitest'
import { folds, holdout, polyfit, range, sample, simulate, validate } from './polyfit'
import { design, methods, nested, noise, screen, screening, tune } from './selection'

test('mean risk decomposes, median training loss decreases for nested OLS spaces', () => {
  const results = simulate(1, 20, 0.3, 0)
  expect([0, 2, 6].map((i) => results[i].test.toFixed(2))).toEqual(['0.28', '0.11', '0.20'])
  results.forEach((r, i) => {
    expect(r.error).toBeCloseTo(r.bias2 + r.variance + 0.09, 9)
    if (i) expect(r.train).toBeLessThanOrEqual(results[i - 1].train)
  })
  for (const seed of range(12)) {
    const data = sample(seed, 20, 0.3)
    const losses = range(7).map((i) => polyfit(data, i + 2).train)
    expect(losses).toEqual([...losses].sort((a, b) => b - a))
  }
})

test('all rows scored once, PRESS matches explicit refits even with a penalty', () => {
  for (const k of [2, 5, 21]) {
    const splits = folds(21, k)
    expect(splits.flatMap((s) => s.test).sort((a, b) => a - b)).toEqual(range(21))
    for (const s of splits) expect(s.train.some((i) => s.test.includes(i))).toBe(false)
  }
  const data = sample(42, 21, 0.3)
  for (const lambda of [0, 0.5, 5]) {
    expect(polyfit(data, 6, lambda).loo).toBeCloseTo(validate(data, 6, lambda, 21).mse, 9)
  }
})

test('changing held-out labels leaves screening and all inner and fitted quantities unchanged', () => {
  for (const split of folds(40, 5)) {
    const data = design(1)
    const changed = { ...data, y: data.y.map((y, i) => (split.test.includes(i) ? 1000 * i : y)) }
    expect(screen(changed, split.train)).toBe(screen(data, split.train))
    for (const m of methods) expect(tune(changed, split, m)).toEqual(tune(data, split, m))
  }
})

test('screening noise globally understates prediction error over repeated samples', () => {
  const scores = range(20).map((i) => screening(noise(i + 1, 500)))
  expect(scores.filter((s) => s.leaked < s.clean).length).toBeGreaterThan(15)
})

test('exhaustive search minimizes training error at each size', () => {
  const [best, ...greedy] = methods.map((m) => nested(design(1), m))
  for (const g of greedy)
    g.splits.forEach((s, i) =>
      s.models.forEach((m, j) => {
        expect(best.splits[i].models[j].mse).toBeLessThanOrEqual(m.mse + 1e-10)
        expect(m.ids).toHaveLength(j)
      }),
    )
})

test('reshuffling only changes the validation partition and its score', () => {
  const data = sample(1, 20, 0.3)
  const a = holdout(data, 4, 0, 1)
  expect(new Set(a.test).size).toBe(10)
  expect(holdout(data, 4, 0, 1)).toEqual(a)
  expect(holdout(data, 4, 0, 2).mse).not.toBe(a.mse)
  expect(data).toEqual(sample(1, 20, 0.3))
})

test('BIC never selects more columns than AIC when log(n) exceeds two', () => {
  for (const method of methods)
    for (const split of nested(design(1), method).splits) {
      expect(split.bic).toBeLessThanOrEqual(split.aic)
      expect(split.cp).toBeGreaterThanOrEqual(0)
      expect(split.cp).toBeLessThanOrEqual(5)
    }
})
