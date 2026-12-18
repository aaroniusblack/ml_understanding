import type { Mat } from './math'

/** Rows × columns, the order used on the slides (deck 01, s. 2–5). */
export type Shape = [number, number]
export const shape = (A: Mat): Shape => [A.length, A[0]?.length ?? 0]

/** AB is defined when the inner dimensions agree: (m×k)(k×l) = m×l. */
export const canMultiply = (A: Mat, B: Mat) => shape(A)[1] === shape(B)[0]

const zeros = (m: number, l: number): Mat => Array.from({ length: m }, () => Array(l).fill(0))
export const addM = (A: Mat, B: Mat): Mat => A.map((r, i) => r.map((a, j) => a + B[i][j]))

/** The k terms a_ir · b_rj whose sum is the entry c_ij (row i of A times column j of B). */
export function entryTerms(A: Mat, B: Mat, i: number, j: number): number[] {
  if (!canMultiply(A, B)) throw new Error('inner dimensions differ')
  return A[i].map((a, r) => a * B[r][j])
}

/** C = AB entry by entry: c_ij = Σ_r a_ir b_rj. */
export function product(A: Mat, B: Mat): Mat {
  if (!canMultiply(A, B)) throw new Error('inner dimensions differ')
  return A.map((_, i) => B[0].map((_, j) => entryTerms(A, B, i, j).reduce((s, x) => s + x, 0)))
}

/** Layer r: column r of A times row r of B, an m×l matrix of rank at most 1. */
export function layer(A: Mat, B: Mat, r: number): Mat {
  if (!canMultiply(A, B)) throw new Error('inner dimensions differ')
  return A.map((row) => B[r].map((b) => row[r] * b))
}

/** Sum of the first s column × row layers; s = k rebuilds AB (deck 02, s. 15). */
export function partialSum(A: Mat, B: Mat, s: number): Mat {
  let C = zeros(A.length, B[0]?.length ?? 0)
  for (let r = 0; r < Math.min(s, shape(A)[1]); r++) C = addM(C, layer(A, B, r))
  return C
}

export interface SarrusTerm {
  sign: 1 | -1
  /** Entries (row, column) of A that the diagonal multiplies. */
  cells: [number, number][]
  /** Column in the scheme with the first two columns repeated on the right (0…4). */
  scheme: [number, number][]
  /** sign · product of the three entries */
  value: number
}

/**
 * The six signed diagonal products of Sarrus' rule in the order of deck 01, s. 14:
 * a11a22a33 + a12a23a31 + a13a21a32 − a13a22a31 − a11a23a32 − a12a21a33. Only for 3×3.
 */
export function sarrus(A: Mat): SarrusTerm[] {
  const [m, k] = shape(A)
  if (m !== 3 || k !== 3) throw new Error('Sarrus applies only to 3×3 matrices')
  const term = (sign: 1 | -1, scheme: [number, number][]): SarrusTerm => {
    const cells = scheme.map(([i, c]) => [i, c % 3] as [number, number])
    return { sign, cells, scheme, value: sign * cells.reduce((p, [i, j]) => p * A[i][j], 1) }
  }
  const down = [0, 1, 2].map((c) => term(1, [[0, c], [1, c + 1], [2, c + 2]]))
  const up = [0, 1, 2].map((c) => term(-1, [[0, c + 2], [1, c + 1], [2, c]]))
  return [...down, ...up]
}

export const swapRows = (A: Mat, i: number, j: number): Mat => A.map((r, a) => [...(a === i ? A[j] : a === j ? A[i] : r)])
