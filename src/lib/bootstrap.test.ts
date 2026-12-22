import { expect, it } from 'vitest'
import { bootstrap, draw, estimate, expectedShare } from './bootstrap'
import { rng } from './math'

it('draws n valid row indices with replacement, replayable one step at a time', () => {
  const u = rng(5).u
  for (const n of [1, 8, 13, 16, 50]) {
    const ids = draw(n, u)
    expect(ids).toHaveLength(n)
    expect(ids.every((i) => Number.isInteger(i) && i >= 0 && i < n)).toBe(true)
  }
  expect(draw(4, () => 0)).toEqual([0, 0, 0, 0])
  for (const stat of ['mean', 'median', 'slope'] as const) {
    const one = bootstrap(stat, 16, 1, 7)
    const many = bootstrap(stat, 16, 1000, 7)
    expect(one.se).toBeNull()
    expect(many.fits[0]).toEqual(one.current)
    expect(many.copies.reduce((a, b) => a + b)).toBe(16)
    expect(many.bins.reduce((a, b) => a + b)).toBe(1000)
    expect(many.share).toBeCloseTo(expectedShare(16), 2)
  }
})
it('approaches the distinct fraction and empirical mean SE', () => {
  expect(expectedShare(1)).toBe(1)
  expect(expectedShare(10000)).toBeCloseTo(0.6321, 4)
  const r = bootstrap('mean', 16, 1000, 7)
  expect(Math.abs(r.se! / r.original.se! - 1)).toBeLessThan(0.08)
  expect(r.se).toBeCloseTo(r.original.se! * Math.sqrt(15 / 16), 1)
})
it('handles ties, middle pairs, exact lines and resamples with constant x', () => {
  const rows = [4, 1, 9, 2].map((x) => ({ x, y: 2 * x + 1 }))
  expect(estimate(rows, 'median')).toMatchObject({ value: 7, se: null })
  expect(estimate(rows.slice(1), 'median')?.value).toBe(5)
  expect(estimate(rows, 'slope')).toEqual({ value: 2, intercept: 1, se: 0 })
  expect(estimate(Array(8).fill(rows[0]), 'slope')).toBeNull()
  expect(estimate(Array(8).fill(rows[0]), 'mean')?.se).toBe(0)
  expect(
    estimate(
      [
        { x: 0, y: 1 },
        { x: 1, y: 0 },
        { x: 2, y: 1 },
      ],
      'slope',
    )?.se,
  ).toBeCloseTo(Math.sqrt(1 / 3))
})

it('reproduces the first draw and the 1000-draw comparison in the lesson', () => {
  const first = bootstrap('mean', 16, 1, 7)
  expect(first.copies).toEqual([2, 0, 1, 2, 1, 1, 1, 1, 3, 0, 0, 2, 1, 0, 0, 1])
  expect(first.current?.value).toBeCloseTo(4.675, 3)
  const result = bootstrap('mean', 16, 1000, 7)
  expect(result.se).toBeCloseTo(0.680, 3)
  expect(result.original.se).toBeCloseTo(0.694, 3)
  expect(result.share).toBeCloseTo(0.645, 3)
})
