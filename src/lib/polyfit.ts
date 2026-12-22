import { dot, rng } from './math'

export const range = (n: number) => Array.from({ length: n }, (_, i) => i)
export const mean = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length
export const truth = (x: number) => Math.sin(3 * x)
export const grid = range(161).map((i) => i / 80 - 1)
export function sample(seed: number, n: number, sigma: number) {
  const r = rng(seed)
  return range(n).map(() => {
    const x = 2 * r.u() - 1
    return { x, y: truth(x) + sigma * r.n() }
  })
}

// Legendre basis on [-1,1]. QR on the augmented design also yields the
// smoother diagonal from squared row norms in the observed block of Q.
function basis(x: number, p: number) {
  const a = [1, x]
  for (let j = 2; j < p; j++) a.push(((2 * j - 1) * x * a[j - 1] - (j - 1) * a[j - 2]) / j)
  return a
}

export function polyfit(data: ReturnType<typeof sample>, p: number, lambda = 0) {
  const rows = data.map((d) => basis(d.x, p))
  const y = data.map((d) => d.y)
  const h = y.map(() => 0)
  const q: number[][] = [],
    R: number[][] = [],
    beta: number[] = []
  for (let j = 0; j < p; j++) {
    const v = rows.map((row) => row[j])
    if (lambda) v.push(...range(p - 1).map((i) => (i + 1 === j ? Math.sqrt(lambda) : 0)))
    R[j] = []
    for (let k = 0; k < j; k++) {
      const c = (R[k][j] = dot(q[k], v))
      for (let i = 0; i < v.length; i++) v[i] -= c * q[k][i]
    }
    const length = (R[j][j] = Math.sqrt(dot(v, v)))
    q.push(v.map((x) => x / length))
    beta.push(dot(y, q[j]))
    h.forEach((_, i) => (h[i] += q[j][i] ** 2))
  }
  for (let j = p - 1; j >= 0; j--) {
    for (let k = j + 1; k < p; k++) beta[j] -= R[j][k] * beta[k]
    beta[j] /= R[j][j]
  }
  const predict = (x: number) => dot(beta, basis(x, p))
  const residual = data.map((d) => d.y - predict(d.x))
  return { predict, train: mean(residual.map((e) => e * e)), loo: mean(residual.map((e, i) => (e / (1 - h[i])) ** 2)) }
}

export function folds(n: number, k: number) {
  const indices = range(n)
  return range(k).map((j) => ({
    train: indices.filter((i) => i % k !== j),
    test: indices.filter((i) => i % k === j),
  }))
}

export function validate(data: ReturnType<typeof sample>, p: number, lambda: number, k: number) {
  const splits = folds(data.length, k).map((split) => {
    const model = polyfit(
      split.train.map((i) => data[i]),
      p,
      lambda,
    )
    const losses = split.test.map((i) => (data[i].y - model.predict(data[i].x)) ** 2)
    return { ...split, model, losses }
  })
  return { splits, mse: mean(splits.flatMap((s) => s.losses)) }
}

function median(a: number[]) {
  a.sort((x, y) => x - y)
  return (a[Math.floor((a.length - 1) / 2)] + a[Math.floor(a.length / 2)]) / 2
}

// Integrate out fresh response noise analytically on the same test grid.
export function simulate(seed: number, n: number, sigma: number, lambda: number, count = 100) {
  const sets = range(count).map((i) => sample(seed + i, n, sigma))
  return range(7).map((j) => {
    const models = sets.map((data) => polyfit(data, j + 2, lambda))
    const curves = models.map((m) => grid.map(m.predict))
    const average = grid.map((_, i) => mean(curves.map((c) => c[i])))
    const bias2 = mean(grid.map((x, i) => (average[i] - truth(x)) ** 2))
    const variance = mean(curves.map((c) => mean(c.map((y, i) => (y - average[i]) ** 2))))
    const tests = curves.map((c) => mean(grid.map((x, i) => (c[i] - truth(x)) ** 2)) + sigma ** 2)
    return {
      curves,
      average,
      bias2,
      variance,
      error: mean(tests),
      train: median(models.map((m) => m.train)),
      test: median(tests),
    }
  })
}

export function holdout(data: ReturnType<typeof sample>, p: number, lambda: number, seed: number) {
  const order = range(data.length)
  const { u } = rng(seed)
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(u() * (i + 1))
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  const test = order.slice(0, data.length / 2)
  const fit = polyfit(
    order.slice(test.length).map((i) => data[i]),
    p,
    lambda,
  )
  return { test, mse: mean(test.map((i) => (fit.predict(data[i].x) - data[i].y) ** 2)) }
}
