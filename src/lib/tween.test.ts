import { describe, expect, it } from 'vitest'
import { rng } from './math'
import { tweenStep } from './tween'

describe('tweenStep', () => {
  it('a negative time step (rAF timestamp before the start) changes nothing', () => {
    expect(tweenStep([0, 0.5, 1], [1, 0, 0.2], -5, 9)).toEqual([0, 0.5, 1])
  })

  it('a value of 0 never drops below 0, even with a negative time step', () => {
    // This is the case that gave NaN radii in the Attention module: √(negative weight).
    const [w] = tweenStep([0], [0.8], -3, 9)
    expect(w).toBeGreaterThanOrEqual(0)
    expect(Number.isNaN(Math.sqrt(w))).toBe(false)
  })

  it('every value stays between its old value and its target', () => {
    const r = rng(3)
    for (let k = 0; k < 2000; k++) {
      const cur = [r.u(), r.u(), r.u()]
      const target = [r.u(), r.u(), r.u()]
      const next = tweenStep(cur, target, (r.u() - 0.3) * 100, 9)
      next.forEach((v, i) => {
        expect(v).toBeGreaterThanOrEqual(Math.min(cur[i], target[i]) - 1e-12)
        expect(v).toBeLessThanOrEqual(Math.max(cur[i], target[i]) + 1e-12)
      })
    }
  })

  it('moves the right share of the way: 1 − e^(−speed·dt)', () => {
    const [v] = tweenStep([0], [1], 100, 9)
    expect(v).toBeCloseTo(1 - Math.exp(-0.9), 12)
  })

  it('reaches the target after enough frames', () => {
    let cur = [0, 1]
    for (let k = 0; k < 120; k++) cur = tweenStep(cur, [0.3, 0.6], 16, 9)
    expect(cur[0]).toBeCloseTo(0.3, 6)
    expect(cur[1]).toBeCloseTo(0.6, 6)
  })

  it('starts new entries at their target when the list grows', () => {
    expect(tweenStep([0.5], [0.5, 0.2], 16, 9)[1]).toBe(0.2)
  })
})
