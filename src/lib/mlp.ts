import { rng } from './math'

/** Tiny fully-connected net: tanh hidden layers, sigmoid output, binary cross-entropy, Adam. */
export interface MLP {
  sizes: number[]
  W: Float64Array[] // W[l][o * in + i]
  b: Float64Array[]
  mW: Float64Array[]
  vW: Float64Array[]
  mb: Float64Array[]
  vb: Float64Array[]
  t: number
}

export function createMLP(sizes: number[], seed = 1): MLP {
  const r = rng(seed)
  const L = sizes.length - 1
  const W = Array.from({ length: L }, (_, l) => Float64Array.from({ length: sizes[l] * sizes[l + 1] }, () => r.n() * Math.sqrt(1.5 / sizes[l])))
  const b = Array.from({ length: L }, (_, l) => new Float64Array(sizes[l + 1]))
  const z = (a: Float64Array[]) => a.map((x) => new Float64Array(x.length))
  return { sizes, W, b, mW: z(W), vW: z(W), mb: z(b), vb: z(b), t: 0 }
}

/** All layer activations; acts[0] = input, acts[L] = [p]. */
export function forward(net: MLP, x: ArrayLike<number>): Float64Array[] {
  const acts = [Float64Array.from(x)]
  for (let l = 0; l < net.W.length; l++) {
    const [nin, nout] = [net.sizes[l], net.sizes[l + 1]]
    const a = acts[l]
    const out = new Float64Array(nout)
    for (let o = 0; o < nout; o++) {
      let s = net.b[l][o]
      for (let i = 0; i < nin; i++) s += net.W[l][o * nin + i] * a[i]
      out[o] = l === net.W.length - 1 ? 1 / (1 + Math.exp(-s)) : Math.tanh(s)
    }
    acts.push(out)
  }
  return acts
}

/** One full-batch Adam step; y in {0,1}. Returns mean BCE loss. */
export function trainStep(net: MLP, X: number[][], y: number[], lr: number): number {
  const L = net.W.length
  const gW = net.W.map((w) => new Float64Array(w.length))
  const gb = net.b.map((b) => new Float64Array(b.length))
  let loss = 0
  for (let n = 0; n < X.length; n++) {
    const acts = forward(net, X[n])
    const p = acts[L][0]
    loss -= y[n] * Math.log(p + 1e-12) + (1 - y[n]) * Math.log(1 - p + 1e-12)
    let delta = Float64Array.of(p - y[n])
    for (let l = L - 1; l >= 0; l--) {
      const [nin, nout] = [net.sizes[l], net.sizes[l + 1]]
      const a = acts[l]
      for (let o = 0; o < nout; o++) {
        gb[l][o] += delta[o]
        for (let i = 0; i < nin; i++) gW[l][o * nin + i] += delta[o] * a[i]
      }
      if (l > 0) {
        const prev = new Float64Array(nin)
        for (let i = 0; i < nin; i++) {
          let s = 0
          for (let o = 0; o < nout; o++) s += net.W[l][o * nin + i] * delta[o]
          prev[i] = s * (1 - a[i] * a[i]) // tanh'
        }
        delta = prev
      }
    }
  }
  net.t++
  const [b1, b2] = [0.9, 0.999]
  const adam = (p: Float64Array, g: Float64Array, m: Float64Array, v: Float64Array) => {
    for (let i = 0; i < p.length; i++) {
      const gi = g[i] / X.length
      m[i] = b1 * m[i] + (1 - b1) * gi
      v[i] = b2 * v[i] + (1 - b2) * gi * gi
      p[i] -= (lr * (m[i] / (1 - b1 ** net.t))) / (Math.sqrt(v[i] / (1 - b2 ** net.t)) + 1e-8)
    }
  }
  for (let l = 0; l < L; l++) {
    adam(net.W[l], gW[l], net.mW[l], net.vW[l])
    adam(net.b[l], gb[l], net.mb[l], net.vb[l])
  }
  return loss / X.length
}
