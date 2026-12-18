import { Matrix, EigenvalueDecomposition, SingularValueDecomposition, determinant } from 'ml-matrix'
import { evaluate } from 'mathjs'
import * as THREE from 'three'

export type Vec = number[]
export type Mat = number[][]
export type V3 = [number, number, number]

export const identity = (n: number): Mat =>
  Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => +(i === j)))

/** A_t = (1 - t) I + t A */
export const lerpMat = (A: Mat, t: number): Mat => A.map((r, i) => r.map((a, j) => (1 - t) * +(i === j) + t * a))
export const mulMV = (A: Mat, v: Vec): Vec => A.map((r) => r.reduce((s, a, j) => s + a * (v[j] ?? 0), 0))
export const dot = (a: Vec, b: Vec) => a.reduce((s, x, i) => s + x * (b[i] ?? 0), 0)
export const norm = (a: Vec) => Math.hypot(...a)
export const scale = (a: Vec, k: number) => a.map((x) => x * k)
export const add = (a: Vec, b: Vec) => a.map((x, i) => x + (b[i] ?? 0))
export const sub = (a: Vec, b: Vec) => a.map((x, i) => x - (b[i] ?? 0))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const lerpV = (a: Vec, b: Vec, t: number) => a.map((x, i) => lerp(x, b[i] ?? 0, t))
export const normalize = (a: Vec) => {
  const n = norm(a)
  return n < 1e-12 ? a.map(() => 0) : scale(a, 1 / n)
}
export const to3 = (v: Vec): V3 => [v[0] ?? 0, v[1] ?? 0, v[2] ?? 0]
export const transpose = (A: Mat): Mat => A[0].map((_, j) => A.map((r) => r[j]))
export const det = (A: Mat) => determinant(new Matrix(A))
export const rank = (A: Mat) => new SingularValueDecomposition(new Matrix(A)).rank
export const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x))

/** Embed a 2×2 / 3×3 linear map into a THREE.Matrix4 (optionally with translation). */
export function toMatrix4(A: Mat, t: Vec = [0, 0, 0]): THREE.Matrix4 {
  const g = (i: number, j: number) => A[i]?.[j] ?? +(i === j)
  return new THREE.Matrix4().set(
    g(0, 0), g(0, 1), g(0, 2), t[0] ?? 0,
    g(1, 0), g(1, 1), g(1, 2), t[1] ?? 0,
    g(2, 0), g(2, 1), g(2, 2), t[2] ?? 0,
    0, 0, 0, 1,
  )
}

export interface Eigen {
  values: number[]
  imag: number[]
  vectors: Vec[]
  complex: boolean
}

/** Eigen-decomposition via ml-matrix. Symmetric results are sorted by descending eigenvalue. */
export function eig(A: Mat, symmetric = false): Eigen {
  const e = new EigenvalueDecomposition(new Matrix(A), { assumeSymmetric: symmetric })
  const V = e.eigenvectorMatrix
  let idx = A.map((_, i) => i)
  if (symmetric) idx = idx.sort((a, b) => e.realEigenvalues[b] - e.realEigenvalues[a])
  return {
    values: idx.map((i) => e.realEigenvalues[i]),
    imag: idx.map((i) => e.imaginaryEigenvalues[i]),
    vectors: idx.map((i) => normalize(V.getColumn(i))),
    complex: e.imaginaryEigenvalues.some((x) => Math.abs(x) > 1e-9),
  }
}

/** Parse a user expression ("cos(pi/4)", "-1/2") with mathjs. */
export function parseExpr(s: string): number | null {
  try {
    const v: unknown = evaluate(s)
    return typeof v === 'number' && Number.isFinite(v) ? v : null
  } catch {
    return null
  }
}

/** Seeded RNG (mulberry32) with Box–Muller normals. */
export function rng(seed = 1) {
  let a = seed >>> 0
  const u = () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const n = () => Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u())
  return { u, n }
}

export const rot2 = (th: number): Mat => [
  [Math.cos(th), -Math.sin(th)],
  [Math.sin(th), Math.cos(th)],
]

/** Rotation about z then x (yaw/pitch), handy for orienting 3D covariances. */
export function rot3(yaw: number, pitch: number): Mat {
  const [cy, sy, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)]
  return [
    [cy, -sy * cp, sy * sp],
    [sy, cy * cp, -cy * sp],
    [0, sp, cp],
  ]
}

export const mulMM = (A: Mat, B: Mat): Mat => new Matrix(A).mmul(new Matrix(B)).to2DArray()

// ---------- LaTeX formatting ----------
export const fmt = (x: number, d = 2) => {
  const s = x.toFixed(d)
  return /^-0\.?0*$/.test(s) ? s.slice(1) : s
}
/** Hand-check numbers: integers without decimals (3, not 3.00), everything else like `fmt`. */
export const num = (x: number, d = 2) => (Math.abs(x - Math.round(x)) < 1e-9 ? String(Math.round(x) || 0) : fmt(x, d))
export const texMat = (A: Mat, d = 2) => `\\begin{bmatrix}${A.map((r) => r.map((x) => fmt(x, d)).join(' & ')).join(' \\\\ ')}\\end{bmatrix}`
export const texVec = (v: Vec, d = 2) => texMat(v.map((x) => [x]), d)
