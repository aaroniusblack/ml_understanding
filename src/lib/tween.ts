import { lerp } from './math'

/**
 * One frame of exponential smoothing: moves each value toward its target.
 * `dtMs` is the time since the last frame. The first rAF timestamp can be earlier than the
 * start time, so dtMs can be negative; it is treated as 0 so values never overshoot backwards.
 */
export function tweenStep(cur: number[], target: number[], dtMs: number, speed: number): number[] {
  const a = 1 - Math.exp((-Math.max(0, dtMs) / 1000) * speed)
  return target.map((v, i) => lerp(cur[i] ?? v, v, a))
}
