import { Matrix, pseudoInverse } from 'ml-matrix'
import { mulMV, type Mat, type Vec } from './math'

/** The three rows of the table on deck 01, s. 11. */
export type SystemCase = 'none' | 'unique' | 'infinite'

export interface SystemSolution {
  rankA: number
  rankAb: number
  /** number of unknowns */
  k: number
  kind: SystemCase
  /** One solution with every free variable set to 0, or null when there is none. */
  x: Vec | null
  /** A basis of the null space {n : An = 0}: one vector per free variable, that variable set to 1. */
  nullBasis: Vec[]
  /** Pivot column of each nonzero row of the reduced augmented matrix. */
  pivots: number[]
  /** Reduced row echelon form of (A | b). */
  R: Mat
}

/** Reduced row echelon form by Gauss–Jordan elimination with partial pivoting. */
export function rref(M: Mat, tol?: number): { R: Mat; pivots: number[] } {
  const R = M.map((r) => [...r])
  const rows = R.length
  const cols = R[0]?.length ?? 0
  const eps = tol ?? 1e-9 * Math.max(1, ...R.flat().map(Math.abs))
  const pivots: number[] = []
  let row = 0
  for (let c = 0; c < cols && row < rows; c++) {
    let best = row
    for (let i = row + 1; i < rows; i++) if (Math.abs(R[i][c]) > Math.abs(R[best][c])) best = i
    if (Math.abs(R[best][c]) <= eps) {
      for (let i = row; i < rows; i++) R[i][c] = 0
      continue
    }
    ;[R[row], R[best]] = [R[best], R[row]]
    const p = R[row][c]
    R[row] = R[row].map((x) => x / p)
    for (let i = 0; i < rows; i++) {
      if (i === row) continue
      const f = R[i][c]
      if (f !== 0) R[i] = R[i].map((x, j) => (Math.abs(x - f * R[row][j]) <= eps ? 0 : x - f * R[row][j]))
    }
    pivots.push(c)
    row++
  }
  return { R, pivots }
}

/** Classify and solve Ax = b with the ranks of A and of the augmented matrix (A | b). */
export function solveSystem(A: Mat, b: Vec): SystemSolution {
  const k = A[0]?.length ?? 0
  const { R, pivots } = rref(A.map((r, i) => [...r, b[i]]))
  const rankA = pivots.filter((c) => c < k).length
  const rankAb = pivots.length
  const free = Array.from({ length: k }, (_, j) => j).filter((j) => !pivots.includes(j))
  const nullBasis = free.map((f) => {
    const n = Array(k).fill(0)
    n[f] = 1
    pivots.forEach((c, row) => c < k && (n[c] = -R[row][f]))
    return n
  })
  if (rankAb > rankA) return { rankA, rankAb, k, kind: 'none', x: null, nullBasis, pivots, R }
  const x = Array(k).fill(0)
  pivots.forEach((c, row) => (x[c] = R[row][k]))
  return { rankA, rankAb, k, kind: rankA === k ? 'unique' : 'infinite', x, nullBasis, pivots, R }
}

/** The point of the image {Ax} closest to b: A A⁺ b. Equals b exactly when the system is solvable. */
export const closestInImage = (A: Mat, b: Vec): Vec => mulMV(A, pseudoInverse(new Matrix(A)).mmul(Matrix.columnVector(b)).getColumn(0))
