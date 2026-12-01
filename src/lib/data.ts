import { rng } from './math'

export type P2 = [number, number]
export interface Labeled {
  X: P2[]
  /** labels in {-1, +1} */
  y: number[]
}
export type DatasetName = 'blobs' | 'moons' | 'circles' | 'xor' | 'spiral'

export function makeDataset(name: DatasetName, n = 160, noise = 0.12, seed = 7): Labeled {
  const r = rng(seed)
  const X: P2[] = []
  const y: number[] = []
  const push = (a: number, b: number, l: number) => {
    X.push([a + noise * r.n(), b + noise * r.n()])
    y.push(l)
  }
  for (let i = 0; i < n; i++) {
    const l = i % 2 ? 1 : -1
    const s = r.u()
    switch (name) {
      case 'blobs':
        push(l * 1.3 + 0.6 * r.n(), l * 0.9 + 0.6 * r.n(), l)
        break
      case 'moons': {
        const a = Math.PI * s
        if (l > 0) push(2 * Math.cos(a) - 1, 2 * Math.sin(a) - 0.5, l)
        else push(2 * (1 - Math.cos(a)) - 1, -2 * Math.sin(a) + 0.5, l)
        break
      }
      case 'circles': {
        const a = 2 * Math.PI * s
        const rad = l > 0 ? 0.9 : 2.3
        push(rad * Math.cos(a), rad * Math.sin(a), l)
        break
      }
      case 'xor': {
        const a = (r.u() * 2 - 1) * 2.4
        const b = (r.u() * 2 - 1) * 2.4
        X.push([a, b])
        y.push(a * b > 0 ? 1 : -1)
        break
      }
      case 'spiral': {
        const t = 0.4 + 2.6 * s
        const a = t * 2.2 + (l > 0 ? 0 : Math.PI)
        push(t * Math.cos(a) * 0.85, t * Math.sin(a) * 0.85, l)
        break
      }
    }
  }
  return { X, y }
}
