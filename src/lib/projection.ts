import { dot, norm, scale, sub, type Vec } from './math'

const EPS = 1e-12

/** Orthogonal projection of x onto the line through y: (xᵀy / yᵀy)·y. Zero when y = 0. */
export function project(x: Vec, y: Vec): Vec {
  const yy = dot(y, y)
  return yy < EPS ? y.map(() => 0) : scale(y, dot(x, y) / yy)
}

/** Signed length of the shadow of x on the direction of y: xᵀy / ‖y‖ = ‖x‖ cos θ. */
export function shadow(x: Vec, y: Vec): number | null {
  const ny = norm(y)
  return ny < EPS ? null : dot(x, y) / ny
}

/** Cosine similarity xᵀy / (‖x‖‖y‖) ∈ [−1, 1]; undefined (null) for a zero vector. */
export function cosine(x: Vec, y: Vec): number | null {
  const n = norm(x) * norm(y)
  return n < EPS ? null : Math.max(-1, Math.min(1, dot(x, y) / n))
}

/** Angle θ in radians between x and y, or null for a zero vector. */
export function angle(x: Vec, y: Vec): number | null {
  const c = cosine(x, y)
  return c === null ? null : Math.acos(c)
}

/**
 * Signed distance of x₀ to the hyperplane H = {x : uᵀx = d}: (uᵀx₀ − d) / ‖u‖.
 * With ‖u‖ = 1, as on deck 01, s. 8, this is uᵀx₀ − d. Positive on the side u points to.
 */
export function signedDistance(u: Vec, d: number, x0: Vec): number | null {
  const nu = norm(u)
  return nu < EPS ? null : (dot(u, x0) - d) / nu
}

/** Closest point of H to x₀: x₀ minus the signed distance along the unit normal. */
export function foot(u: Vec, d: number, x0: Vec): Vec | null {
  const s = signedDistance(u, d, x0)
  return s === null ? null : sub(x0, scale(u, s / norm(u)))
}
