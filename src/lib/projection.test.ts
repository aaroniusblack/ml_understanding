import { expect, it } from 'vitest'
import { dot, norm, rng, scale, sub, type Vec } from './math'
import { angle, cosine, foot, project, shadow, signedDistance } from './projection'

const vec = (d: number, r: ReturnType<typeof rng>): Vec => Array.from({ length: d }, () => r.n() * 2)

it('reproduces the slide dot product', () => {
  expect(dot([1, 2, 3], [4, 0, -1])).toBe(1)
  expect(norm([3, 4])).toBe(5)
})

it('leaves a remainder perpendicular to y and is idempotent', () => {
  const r = rng(4)
  for (let s = 0; s < 50; s++) {
    const d = 2 + (s % 2)
    const x = vec(d, r)
    const y = vec(d, r)
    const p = project(x, y)
    expect(dot(sub(x, p), y)).toBeCloseTo(0, 10)
    project(p, y).forEach((v, i) => expect(v).toBeCloseTo(p[i], 10))
    // the shadow length is ‖x‖ cos θ, and the projection has that length
    expect(shadow(x, y)!).toBeCloseTo(norm(x) * cosine(x, y)!, 10)
    expect(norm(p)).toBeCloseTo(Math.abs(shadow(x, y)!), 10)
    // with a unit y the dot product itself is the shadow
    expect(dot(x, scale(y, 1 / norm(y)))).toBeCloseTo(shadow(x, y)!, 10)
  }
})

it('ignores positive scaling in the cosine while the dot product scales', () => {
  const r = rng(9)
  for (let s = 0; s < 50; s++) {
    const x = vec(3, r)
    const y = vec(3, r)
    const k = 0.1 + Math.abs(r.n()) * 3
    expect(cosine(x, scale(y, k))!).toBeCloseTo(cosine(x, y)!, 10)
    expect(cosine(scale(x, k), y)!).toBeCloseTo(cosine(x, y)!, 10)
    expect(cosine(x, scale(y, -k))!).toBeCloseTo(-cosine(x, y)!, 10)
    expect(dot(x, scale(y, 2))).toBeCloseTo(2 * dot(x, y), 10)
    expect(cosine(x, y)!).toBeGreaterThanOrEqual(-1)
    expect(cosine(x, y)!).toBeLessThanOrEqual(1)
  }
  expect(angle([1, 0], [0, 2])).toBeCloseTo(Math.PI / 2)
  expect(cosine([0, 0], [1, 1])).toBeNull()
  expect(project([1, 2], [0, 0])).toEqual([0, 0])
})

it('measures signed distances to a hyperplane', () => {
  // u = (0.6, 0.8), d = 2: x₀ = (3, 1) lies 0.6 on the positive side, (1, 1) 0.6 on the other
  expect(signedDistance([0.6, 0.8], 2, [3, 1])!).toBeCloseTo(0.6)
  expect(signedDistance([0.6, 0.8], 2, [1, 1])!).toBeCloseTo(-0.6)
  // d is the distance of H to the origin
  expect(signedDistance([0.6, 0.8], 2, [0, 0])!).toBeCloseTo(-2)
  expect(signedDistance([0, 0], 1, [1, 1])).toBeNull()
  const r = rng(12)
  for (let s = 0; s < 50; s++) {
    const dim = 2 + (s % 2)
    const u = vec(dim, r)
    const d = r.n()
    const x0 = vec(dim, r)
    const f = foot(u, d, x0)!
    expect(dot(u, f)).toBeCloseTo(d, 10) // the foot lies on H
    expect(signedDistance(u, d, f)!).toBeCloseTo(0, 10) // points on H have distance 0
    expect(norm(sub(x0, f))).toBeCloseTo(Math.abs(signedDistance(u, d, x0)!), 10)
    // scaling u and d together describes the same plane
    expect(signedDistance(scale(u, 3), 3 * d, x0)!).toBeCloseTo(signedDistance(u, d, x0)!, 10)
    // the sign flips when x₀ is mirrored through H
    const mirror = sub(scale(f, 2), x0)
    expect(signedDistance(u, d, mirror)!).toBeCloseTo(-signedDistance(u, d, x0)!, 10)
  }
})
