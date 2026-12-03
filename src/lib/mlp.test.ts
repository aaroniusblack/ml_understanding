import { describe, expect, it } from 'vitest'
import { createMLP, forward, trainStep, type MLP } from './mlp'

const X = [[0.5, -1.2], [1.1, 0.3], [-0.7, 0.8], [0.2, 0.1]]
const y = [1, 0, 1, 0]

const predict = (net: MLP, x: number[]) => forward(net, x)[net.W.length][0]

/** Mean binary cross-entropy, written independently of trainStep. */
const bce = (net: MLP) =>
  X.reduce((s, x, n) => {
    const p = predict(net, x)
    return s - (y[n] === 1 ? Math.log(p) : Math.log(1 - p))
  }, 0) / X.length

const XOR = [[0, 0], [0, 1], [1, 0], [1, 1]]
const XOR_Y = [0, 1, 1, 0]

describe('forward', () => {
  it('matches a hand-computed 2-1-1 network', () => {
    const net = createMLP([2, 1, 1])
    net.W[0].set([0.5, -1])
    net.b[0].set([0.25])
    net.W[1].set([2])
    net.b[1].set([-0.5])
    const h = Math.tanh(0.5 * 1 - 1 * 2 + 0.25)
    const acts = forward(net, [1, 2])
    expect([...acts[0]]).toEqual([1, 2])
    expect(acts[1][0]).toBeCloseTo(h, 12)
    expect(acts[2][0]).toBeCloseTo(1 / (1 + Math.exp(-(2 * h - 0.5))), 12)
  })

  it('reads W[l] as [output * inputs + input]', () => {
    const net = createMLP([2, 2, 1])
    net.W[0].set([1, 0, 0, 2])
    net.b[0].fill(0)
    const hidden = forward(net, [0.3, 0.4])[1]
    expect(hidden[0]).toBeCloseTo(Math.tanh(0.3), 12)
    expect(hidden[1]).toBeCloseTo(Math.tanh(0.8), 12)
  })

  it('outputs probabilities and tanh-bounded hidden activations', () => {
    const net = createMLP([2, 6, 4, 1], 5)
    for (const x of X) {
      const acts = forward(net, x)
      expect(acts.map((a) => a.length)).toEqual([2, 6, 4, 1])
      for (const a of [...acts[1], ...acts[2]]) expect(Math.abs(a)).toBeLessThan(1)
      expect(acts[3][0]).toBeGreaterThan(0)
      expect(acts[3][0]).toBeLessThan(1)
    }
  })
})

describe('createMLP', () => {
  it('is reproducible for a seed', () => {
    expect(createMLP([2, 4, 1], 3).W).toEqual(createMLP([2, 4, 1], 3).W)
    expect(createMLP([2, 4, 1], 3).W).not.toEqual(createMLP([2, 4, 1], 4).W)
  })
})

describe('trainStep', () => {
  it('returns the loss from before the update', () => {
    const net = createMLP([2, 4, 1], 2)
    const before = bce(net)
    expect(trainStep(net, X, y, 0.05)).toBeCloseTo(before, 8)
  })

  // After the first Adam step m = (1 − β₁)·g with β₁ = 0.9, so m / 0.1 is the gradient.
  it.each([[[2, 1]], [[2, 3, 1]], [[2, 4, 3, 1]]])('backprop equals the numerical derivative for layers %j', (sizes) => {
    for (const seed of [1, 2, 3]) {
      const trained = createMLP(sizes, seed)
      trainStep(trained, X, y, 0.01)
      const probe = createMLP(sizes, seed)
      const h = 1e-5
      const check = (params: Float64Array[], moments: Float64Array[]) =>
        params.forEach((p, l) => {
          for (let i = 0; i < p.length; i++) {
            const orig = p[i]
            p[i] = orig + h
            const up = bce(probe)
            p[i] = orig - h
            const down = bce(probe)
            p[i] = orig
            expect(moments[l][i] / 0.1).toBeCloseTo((up - down) / (2 * h), 6)
          }
        })
      check(probe.W, trained.mW)
      check(probe.b, trained.mb)
    }
  })

  it('first Adam step moves each weight by lr against the gradient sign', () => {
    const lr = 0.01
    const before = createMLP([2, 3, 1], 1)
    const after = createMLP([2, 3, 1], 1)
    trainStep(after, X, y, lr)
    before.W.forEach((w, l) =>
      w.forEach((v, i) => expect(after.W[l][i] - v).toBeCloseTo(-lr * Math.sign(after.mW[l][i]), 5)),
    )
  })

  it('matches a reference Adam over several steps on one parameter', () => {
    // A 1-1 net with zero input has only one active parameter, the bias.
    const net = createMLP([1, 1])
    net.b[0][0] = 0.5
    let [b, m, v] = [0.5, 0, 0]
    for (let t = 1; t <= 5; t++) {
      const g = 1 / (1 + Math.exp(-b)) - 1
      m = 0.9 * m + 0.1 * g
      v = 0.999 * v + 0.001 * g * g
      b -= (0.1 * (m / (1 - 0.9 ** t))) / (Math.sqrt(v / (1 - 0.999 ** t)) + 1e-8)
      trainStep(net, [[0]], [1], 0.1)
      expect(net.b[0][0]).toBeCloseTo(b, 10)
    }
  })

  it('learns XOR, which no linear model can', () => {
    const net = createMLP([2, 8, 1], 1)
    for (let i = 0; i < 600; i++) trainStep(net, XOR, XOR_Y, 0.05)
    XOR.forEach((x, i) => expect(Math.round(predict(net, x))).toBe(XOR_Y[i]))
  })

  it('stays finite when the network is extremely sure and wrong', () => {
    const net = createMLP([1, 1])
    net.b[0][0] = 1000
    expect(Number.isFinite(trainStep(net, [[0]], [0], 0.1))).toBe(true)
    expect(Number.isFinite(net.b[0][0])).toBe(true)
  })
})
