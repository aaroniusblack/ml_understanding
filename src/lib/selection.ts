import { Matrix, QrDecomposition } from 'ml-matrix'
import { dot, rng } from './math'
import { folds, mean, range } from './polyfit'

type Data = { columns: number[][]; y: number[] }
type Split = { train: number[]; test: number[] }
const take = (a: number[], rows: number[]) => rows.map((i) => a[i])
const loss = (y: number[], rows: number[], predictions: number[]) =>
  mean(rows.map((i, j) => (y[i] - predictions[j]) ** 2))

export function noise(seed: number, p: number): Data {
  const r = rng(seed)
  const column = () => range(40).map(r.n)
  return { y: column(), columns: range(p).map(column) }
}

function scale(column: number[], rows: number[]) {
  const values = take(column, rows)
  const center = mean(values)
  const sd = Math.sqrt(mean(values.map((v) => (v - center) ** 2))) || 1
  return { center, sd }
}

export function screen({ columns, y }: Data, rows: number[]) {
  const avg = mean(take(y, rows))
  // The target norm is common to all absolute correlations.
  let best = -1,
    winner = 0
  columns.forEach((column, j) => {
    const { center, sd } = scale(column, rows)
    const score = Math.abs(rows.reduce((s, i) => s + (column[i] - center) * (y[i] - avg), 0) / sd)
    if (score > best) {
      best = score
      winner = j
    }
  })
  return winner
}

function fit({ columns, y }: Data, { train, test }: Split, ids: number[]) {
  const scales = ids.map((j) => scale(columns[j], train))
  const row = (i: number) => [1, ...ids.map((j, k) => (columns[j][i] - scales[k].center) / scales[k].sd)]
  const X = train.map(row)
  const beta = new QrDecomposition(new Matrix(X)).solve(Matrix.columnVector(take(y, train))).to1DArray()
  const predictions = test.map((i) => dot(row(i), beta))
  const mse = loss(
    y,
    train,
    X.map((x) => dot(x, beta)),
  )
  return { ids, scales, beta, predictions, mse }
}

export function screening(data: Data) {
  const global = screen(data, range(data.y.length))
  const splits = folds(data.y.length, 5).map((split) => {
    const local = screen(data, split.train)
    const score = (id: number) => loss(data.y, split.test, fit(data, split, [id]).predictions)
    return { local, leaked: score(global), clean: score(local) }
  })
  return { global, splits, leaked: mean(splits.map((s) => s.leaked)), clean: mean(splits.map((s) => s.clean)) }
}

export const methods = ['best', 'forward', 'backward'] as const
export type Method = (typeof methods)[number]

export function design(seed: number): Data {
  const r = rng(seed)
  const [a, b, c, d, e] = range(5).map(() => range(40).map(r.n))
  // A noisy proxy looks good alone. Together the first two cancel a shared nuisance.
  const columns = [a.map((x, i) => x + 2 * b[i]), b, a.map((x, i) => x + c[i]), d, e]
  return { columns, y: a.map((x) => x + 0.65 * r.n()) }
}

function path(data: Data, split: Split, method: Method) {
  const ids = range(data.columns.length)
  const results: ReturnType<typeof fit>[] = []
  const backward = method === 'backward'
  let selected = backward ? ids : []
  for (const step of range(ids.length + 1)) {
    const size = backward ? ids.length - step : step
    const candidates =
      method === 'best'
        ? range(2 ** ids.length)
            .map((mask) => ids.filter((j) => mask & (1 << j)))
            .filter((a) => a.length === size)
        : step === 0
          ? [selected]
          : backward
            ? selected.map((j) => selected.filter((k) => k !== j))
            : ids.filter((j) => !selected.includes(j)).map((j) => [...selected, j].sort((a, b) => a - b))
    const winner = candidates.map((a) => fit(data, split, a)).reduce((a, b) => (a.mse <= b.mse ? a : b))
    selected = winner.ids
    results[size] = winner
  }
  return results
}

// Rebuild the entire search path inside each inner split. Outer responses
// enter only when the caller scores the resulting predictions.
export function tune(data: Data, outer: Split, method: Method) {
  const inner = folds(outer.train.length, 4).map(({ train, test }) => {
    const split = { train: take(outer.train, train), test: take(outer.train, test) }
    return path(data, split, method).map((m) => loss(data.y, split.test, m.predictions))
  })
  const models = path(data, outer, method)
  const errors = models.map((_, j) => mean(inner.map((a) => a[j])))
  const size = errors.indexOf(Math.min(...errors))
  // Gaussian likelihood up to terms shared by all sizes, including the variance parameter.
  const n = outer.train.length
  const full = models[models.length - 1]
  const variance = (full.mse * n) / (n - full.beta.length)
  const choose = (score: (rss: number, d: number) => number) => {
    const values = models.map((m) => score(m.mse * n, m.beta.length))
    return values.indexOf(Math.min(...values))
  }
  const cp = choose((rss, d) => rss / variance + 2 * d - n)
  const aic = choose((rss, d) => n * Math.log(rss / n) + 2 * d)
  const bic = choose((rss, d) => n * Math.log(rss / n) + Math.log(n) * d)
  return { size, errors, models, cp, aic, bic }
}

export function nested(data: Data, method: Method) {
  const splits = folds(data.y.length, 5).map((split) => {
    const result = tune(data, split, method)
    return { ...result, error: loss(data.y, split.test, result.models[result.size].predictions) }
  })
  return { splits, error: mean(splits.map((s) => s.error)) }
}
