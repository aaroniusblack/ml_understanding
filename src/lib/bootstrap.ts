import { rng } from './math'
import { mean, range } from './polyfit'

export type Statistic = 'mean' | 'median' | 'slope'
type Point = { x: number; y: number }

// Fixed teaching sample with room for multiplicities at all 16 points.
// The learner's seed controls only the sequence of resamples.
export function observations(n: number) {
  const random = rng(13121)
  return range(n).map(() => {
    const x = 10 * random.u()
    return { x, y: 2 + 0.55 * x + 1.45 * random.n() }
  })
}

const ss = (values: number[], center = mean(values)) => values.reduce((sum, v) => sum + (v - center) ** 2, 0)
const sd = (values: number[]) => Math.sqrt(ss(values) / (values.length - 1))

export function estimate(rows: Point[], stat: Statistic) {
  const n = rows.length
  const y = rows.map((r) => r.y)
  const my = mean(y)
  if (stat === 'mean') return { value: my, intercept: my, se: sd(y) / Math.sqrt(n) }
  if (stat === 'median') {
    y.sort((a, b) => a - b)
    const value = (y[Math.floor(n / 2)] + y[Math.floor((n - 1) / 2)]) / 2
    return { value, intercept: value, se: null }
  }
  const x = rows.map((r) => r.x)
  if (x.every((v) => v === x[0])) return null
  const mx = mean(x)
  const sxx = ss(x, mx)
  const value = rows.reduce((sum, r) => sum + (r.x - mx) * (r.y - my), 0) / sxx
  const intercept = my - value * mx
  const rss = ss(
    rows.map((r) => r.y - intercept - value * r.x),
    0,
  )
  return { value, intercept, se: n > 2 ? Math.sqrt(rss / (n - 2) / sxx) : null }
}

export function draw(n: number, uniform: () => number) {
  return range(n).map(() => Math.floor(n * uniform()))
}

export const expectedShare = (n: number) => 1 - (1 - 1 / n) ** n

export function bootstrap(stat: Statistic, n: number, count: number, seed: number) {
  const rows = observations(n)
  const original = estimate(rows, stat)!
  const random = rng(seed)
  const copies = range(n).fill(0)
  const fits: (typeof original)[] = []
  let current = null
  let distinct = 0
  for (let b = 0; b < count; b++) {
    const ids = draw(n, random.u)
    distinct += new Set(ids).size
    if (b === count - 1) for (const id of ids) copies[id]++
    current = estimate(
      ids.map((i) => rows[i]),
      stat,
    )
    if (current) fits.push(current)
  }
  const values = fits.map((f) => f.value)
  // Keep the scale fixed as the learner steps through typical draws.
  const radius = Math.max(
    4 * (original.se ?? sd(rows.map((r) => r.y)) / Math.sqrt(n)),
    ...values.map((v) => Math.abs(v - original.value)),
  )
  const bins = range(31).fill(0)
  const low = original.value - radius
  for (const v of values)
    bins[Math.min(bins.length - 1, Math.max(0, Math.floor(((v - low) * bins.length) / (2 * radius))))]++
  return {
    rows,
    original,
    copies,
    fits,
    current,
    low,
    high: original.value + radius,
    bins,
    distinct: copies.filter(Boolean).length,
    share: distinct / (count * n),
    expected: expectedShare(n),
    se: values.length > 1 ? sd(values) : null,
  }
}
