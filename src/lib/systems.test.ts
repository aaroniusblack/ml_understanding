import { expect, it } from 'vitest'
import { mulMM, mulMV, norm, rank, rng, sub, type Mat, type Vec } from './math'
import { closestInImage, solveSystem } from './systems'

const randomMat = (m: number, k: number, r: ReturnType<typeof rng>): Mat => Array.from({ length: m }, () => Array.from({ length: k }, () => r.n()))
const expectSolves = (A: Mat, b: Vec, x: Vec) => mulMV(A, x).forEach((v, i) => expect(v).toBeCloseTo(b[i], 8))

it('classifies the three slide systems', () => {
  const none = solveSystem([[1, 1], [1, 1]], [3, 1])
  expect(none).toMatchObject({ rankA: 1, rankAb: 2, kind: 'none', x: null })

  const one = solveSystem([[1, 1], [1, -1]], [3, 1])
  expect(one).toMatchObject({ rankA: 2, rankAb: 2, kind: 'unique' })
  one.x!.forEach((v, i) => expect(v).toBeCloseTo([2, 1][i]))
  expect(one.nullBasis).toEqual([])

  // x = (3 − s, s)ᵀ: particular solution (3, 0), null direction (−1, 1)
  const many = solveSystem([[1, 1], [2, 2]], [3, 6])
  expect(many).toMatchObject({ rankA: 1, rankAb: 1, kind: 'infinite' })
  expect(many.x).toEqual([3, 0])
  expect(many.nullBasis).toEqual([[-1, 1]])
})

it('always solves the homogeneous system', () => {
  const r = rng(2)
  for (let s = 0; s < 40; s++) {
    const k = 2 + (s % 2)
    const A = randomMat(k, 1 + (s % k), r)
    const square = mulMM(A, randomMat(1 + (s % k), k, r)) // rank ≤ s % k + 1
    const sol = solveSystem(square, Array(k).fill(0))
    expect(sol.kind).not.toBe('none')
    expect(norm(sol.x!)).toBe(0)
    expect(sol.kind === 'unique').toBe(sol.rankA === k)
  }
})

it('returns solutions and null vectors that satisfy the equations, with rank + nullity = k', () => {
  const r = rng(7)
  for (let s = 0; s < 80; s++) {
    const m = 2 + (s % 2)
    const k = 2 + ((s >> 1) % 2)
    const rk = 1 + (s % Math.min(m, k))
    const A = mulMM(randomMat(m, rk, r), randomMat(rk, k, r)) // rank exactly rk (almost surely)
    const consistent = s % 3 !== 0
    const b = consistent ? mulMV(A, randomMat(k, 1, r).map(([x]) => x)) : randomMat(m, 1, r).map(([x]) => x)
    const sol = solveSystem(A, b)
    expect(sol.rankA).toBe(rank(A))
    expect(sol.rankA).toBe(rk)
    expect(sol.rankA + sol.nullBasis.length).toBe(k)
    sol.nullBasis.forEach((n) => mulMV(A, n).forEach((v) => expect(v).toBeCloseTo(0, 8)))
    // table on deck 01, s. 11
    const expected = sol.rankAb > sol.rankA ? 'none' : sol.rankA === k ? 'unique' : 'infinite'
    expect(sol.kind).toBe(expected)
    if (consistent) {
      expect(sol.rankAb).toBe(sol.rankA)
      expectSolves(A, b, sol.x!)
      // adding any null vector keeps it a solution
      if (sol.nullBasis.length) expectSolves(A, b, sol.x!.map((x, i) => x + 2.5 * sol.nullBasis[0][i]))
      closestInImage(A, b).forEach((v, i) => expect(v).toBeCloseTo(b[i], 8))
    } else if (rk < m) {
      // a random b leaves the image of a rank-deficient A
      expect(sol.kind).toBe('none')
      expect(sol.rankAb).toBe(rk + 1)
      // the closest point leaves a residual perpendicular to every column
      const res = sub(b, closestInImage(A, b))
      A[0].forEach((_, j) => expect(A.reduce((acc, row, i) => acc + row[j] * res[i], 0)).toBeCloseTo(0, 8))
    }
  }
})

it('handles the zero matrix', () => {
  expect(solveSystem([[0, 0], [0, 0]], [0, 0])).toMatchObject({ rankA: 0, kind: 'infinite', nullBasis: [[1, 0], [0, 1]] })
  expect(solveSystem([[0, 0], [0, 0]], [1, 0])).toMatchObject({ rankA: 0, rankAb: 1, kind: 'none' })
})
