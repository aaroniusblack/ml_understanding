import { Matrix, solve } from 'ml-matrix'
import { add, dot, mulMV, rank, scale, sub, transpose, type Vec } from './math'
import { gram } from './forms'

const mean = (v: Vec) => v.reduce((sum, a) => sum + a, 0) / v.length

/** Eliminate the unpenalized intercept before taking derivatives in the slopes. */
export function normalLesson(duplicate: boolean, shift: boolean, beta: Vec, lambda: number) {
  const raw = [0, 1, 2].map((x, i) => [x, duplicate ? x : [1, -2, 1][i]])
  const target = [1, 2, 3].map(y => y + (shift ? 5 : 0))
  const means = transpose(raw).map(mean)
  const yBar = mean(target)
  const X = raw.map(row => sub(row, means))
  const y = target.map(v => v - yBar)
  const Xt = transpose(X)
  const A = gram(X)
  const rhs = mulMV(Xt, y)
  const system = A.map((row, i) => row.map((a, j) => a + (i === j ? lambda : 0)))
  const fit = lambda > 0 || rank(X) === means.length
    ? solve(new Matrix(system), Matrix.columnVector(rhs)).getColumn(0) : null
  const prediction = mulMV(X, beta)
  const residual = sub(y, prediction)
  const rss = dot(residual, residual)
  const penalty = lambda * dot(beta, beta)
  const partials = Xt.map(col => col.map((x, i) => -2 * x * residual[i]))
  const rssGradient = partials.map(row => row.reduce((sum, term) => sum + term, 0))
  const gradient = add(rssGradient, scale(beta, 2 * lambda))
  return { X, y, means, yBar, A, rhs, system, prediction, residual, partials, rssGradient, rss, penalty, gradient,
    fit, offset: fit ? yBar - dot(means, fit) : null }
}
