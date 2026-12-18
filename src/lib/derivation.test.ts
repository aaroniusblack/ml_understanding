import { expect, it } from 'vitest'
import { form, gram, hasOffset, splitForm } from './forms'
import { dot, mulMV, norm, rng, sub, transpose } from './math'
import { compile, slideExpression } from './landscape'
import { normalLesson } from './normal'

it('reserves column zero for an exact leading column of ones', () => {
  expect(hasOffset([[1, 0], [1, -3]])).toBe(true)
  expect(hasOffset([[1, 1], [1.00001, 1]])).toBe(false)
})

it('preserves the form under symmetrization and squares lengths under the Gram map', () => {
  const r = rng(33)
  for (let i = 0; i < 40; i++) {
    const row = () => [r.n(), r.n()]
    const A = [row(), row()], x = row(), B = [...A, row()]
    const { symmetric, skew } = splitForm(A)
    expect(symmetric).toEqual(transpose(symmetric))
    expect(form(skew, x)).toBeCloseTo(0, 10)
    expect(form(A, x)).toBeCloseTo(form(symmetric, x), 10)
    expect(form(gram(B), x)).toBeCloseTo(norm(mulMV(B, x)) ** 2, 10)
  }
  expect(form(gram([[1, 1], [1, 1]]), [1, -1])).toBe(0)
  expect(form(gram([[1, 0], [0, 1]]), [1, -1])).toBe(2)
})

it('differentiates the two slide slices with the other coordinate held fixed', () => {
  const { f, fx, fy } = compile(slideExpression)
  expect([fx(0.5, 0), fy(0.5, 0)]).toEqual([2, 1])
  const h = 1e-5
  for (const [x, y] of [[-0.5, 0], [0, 0], [0.2, -0.7]]) {
    expect(fx(x, y)).toBeCloseTo((f(x+h, y)-f(x-h, y))/(2*h), 8)
    expect(fy(x, y)).toBeCloseTo((f(x, y+h)-f(x, y-h))/(2*h), 8)
  }
})

it('matches expansion, per-row contributions and central differences, even at rank loss', () => {
  for (const duplicate of [false, true]) for (const lambda of [0, 0.1, 2, 4]) {
    const run = (b: number[]) => normalLesson(duplicate, false, b, lambda)
    const b = [0.33, -0.62], m = run(b)
    expect(m.rss).toBeCloseTo(dot(m.y, m.y) - 2*dot(m.rhs, b) + form(m.A, b))
    b.forEach((v, j) => {
      const loss = (h: number) => {
        const a = run(b.map((w, i) => i === j ? v+h : w))
        return a.rss + a.penalty
      }
      expect(m.gradient[j]).toBeCloseTo((loss(1e-5)-loss(-1e-5))/2e-5, 8)
      expect(m.gradient[j]).toBeCloseTo(m.partials[j].reduce((s, x) => s+x) + 2*lambda*v)
    })
    if (duplicate && !lambda) {
      expect(m.fit).toBeNull()
      for (const v of [0, 0.25, 1]) expect(norm(run([v, 1-v]).gradient)).toBe(0)
    } else {
      const shifted = normalLesson(duplicate, true, b, lambda)
      expect(shifted.fit).toEqual(m.fit)
      expect(shifted.offset! - m.offset!).toBeCloseTo(5)
      expect(norm(run(m.fit!).gradient)).toBeCloseTo(0)
      expect(norm(sub(mulMV(m.system, m.fit!), m.rhs))).toBeCloseTo(0)
      if (duplicate && lambda === 2) m.fit!.forEach(v => expect(v).toBeCloseTo(1/3))
    }
  }
})
