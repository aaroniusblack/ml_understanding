import { expect, it } from 'vitest'
import { det, mulMM, rank, rng, transpose, type Mat } from './math'
import { canMultiply, entryTerms, layer, partialSum, product, sarrus, shape, swapRows } from './products'

const random = (m: number, k: number, seed: number): Mat => {
  const r = rng(seed)
  return Array.from({ length: m }, () => Array.from({ length: k }, () => Math.round(r.n() * 30) / 10))
}
const close = (A: Mat, B: Mat) => A.forEach((r, i) => r.forEach((a, j) => expect(a).toBeCloseTo(B[i][j], 10)))

it('reproduces the slide product and its shapes', () => {
  const A = [[1, 2], [0, 1]]
  const B = [[3, 0], [1, 2]]
  expect(product(A, B)).toEqual([[5, 4], [1, 2]])
  expect(entryTerms(A, B, 0, 0)).toEqual([3, 2])
  expect(shape([[2], [-1], [3]])).toEqual([3, 1])
  expect(shape(transpose([[2], [-1], [3]]))).toEqual([1, 3])
})

it('needs matching inner dimensions and gives the outer ones', () => {
  for (let s = 1; s <= 30; s++) {
    const [m, k, l] = [1 + (s % 3), 1 + ((s >> 1) % 3), 1 + ((s >> 2) % 3)]
    const A = random(m, k, s)
    const B = random(k, l, 100 + s)
    expect(canMultiply(A, B)).toBe(true)
    expect(shape(product(A, B))).toEqual([m, l])
    close(product(A, B), mulMM(A, B))
    if (k !== l) expect(() => product(A, transpose(B))).toThrow()
    // (AB)ᵀ = BᵀAᵀ
    close(transpose(product(A, B)), product(transpose(B), transpose(A)))
  }
})

it('rebuilds rectangular products from column × row layers of rank at most one', () => {
  for (let s = 1; s <= 30; s++) {
    const [m, k, l] = [1 + (s % 3), 1 + ((s * 7) % 3), 1 + ((s * 5) % 3)]
    const A = random(m, k, s)
    const B = random(k, l, 50 + s)
    close(partialSum(A, B, k), mulMM(A, B))
    expect(partialSum(A, B, 0).flat().every((x) => x === 0)).toBe(true)
    for (let r = 0; r < k; r++) {
      expect(rank(layer(A, B, r))).toBeLessThanOrEqual(1)
      close(partialSum(A, B, r + 1), partialSum(A, B, r).map((row, i) => row.map((x, j) => x + layer(A, B, r)[i][j])))
    }
    // every entry is the sum of its row × column terms
    A.forEach((_, i) => B[0].forEach((_, j) => expect(entryTerms(A, B, i, j).reduce((a, b) => a + b, 0)).toBeCloseTo(mulMM(A, B)[i][j], 10)))
  }
})

it('follows the six Sarrus diagonals of the slide example and flips sign on a row swap', () => {
  const A = [[2, 1, 1], [1, 2, 1], [1, 1, 2]]
  const terms = sarrus(A)
  expect(terms.map((t) => t.value)).toEqual([8, 1, 1, -2, -2, -2])
  expect(terms.map((t) => t.sign)).toEqual([1, 1, 1, -1, -1, -1])
  // a11a22a33 + a12a23a31 + a13a21a32 − a13a22a31 − a11a23a32 − a12a21a33
  expect(terms.map((t) => t.cells.map(([i, j]) => `${i + 1}${j + 1}`).join(' '))).toEqual([
    '11 22 33', '12 23 31', '13 21 32', '13 22 31', '11 23 32', '12 21 33',
  ])
  terms.forEach((t) => {
    expect(new Set(t.cells.map(([i]) => i)).size).toBe(3) // one entry per row
    expect(new Set(t.cells.map(([, j]) => j)).size).toBe(3) // and per column
    t.scheme.forEach(([, c]) => expect(c).toBeLessThan(5))
  })
  const swapped = swapRows(A, 0, 1)
  expect(swapped).toEqual([[1, 2, 1], [2, 1, 1], [1, 1, 2]])
  expect(sarrus(swapped).reduce((s, t) => s + t.value, 0)).toBe(-4)
})

it('agrees with the determinant for random 3×3 matrices and row swaps', () => {
  for (let s = 1; s <= 40; s++) {
    const A = random(3, 3, s)
    const sum = sarrus(A).reduce((acc, t) => acc + t.value, 0)
    expect(sum).toBeCloseTo(det(A), 9)
    for (const [i, j] of [[0, 1], [0, 2], [1, 2]]) {
      expect(sarrus(swapRows(A, i, j)).reduce((acc, t) => acc + t.value, 0)).toBeCloseTo(-det(A), 9)
      expect(swapRows(swapRows(A, i, j), i, j)).toEqual(A)
    }
  }
})

it('rejects Sarrus outside 3×3', () => {
  expect(() => sarrus([[1, 2], [3, 4]])).toThrow()
  expect(() => sarrus(random(4, 4, 3))).toThrow()
  expect(() => sarrus(random(3, 2, 3))).toThrow()
})
