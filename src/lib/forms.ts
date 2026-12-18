import { dot, mulMM, mulMV, transpose, type Mat } from './math'

export const hasOffset = (X: Mat) => X.every(row => row[0] === 1)
export const gram = (B: Mat) => mulMM(transpose(B), B)
export const form = (A: Mat, x: number[]) => dot(x, mulMV(A, x))

export function splitForm(A: Mat) {
  const part = (sign: number) => A.map((row, i) => row.map((a, j) => (a + sign * A[j][i]) / 2))
  return { symmetric: part(1), skew: part(-1) }
}
