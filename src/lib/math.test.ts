import { describe, expect, it } from 'vitest'
import {
  clamp, det, dot, eig, fmt, identity, num, lerpMat, lerpV, mulMM, mulMV, norm, normalize, parseExpr, rank, rng, rot2, rot3, scale, texMat, to3, toMatrix4, transpose,
  type Mat, type Vec,
} from './math'

const SEEDS = Array.from({ length: 25 }, (_, i) => i + 1)

const randomMat = (rows: number, cols: number, seed: number): Mat => {
  const r = rng(seed)
  return Array.from({ length: rows }, () => Array.from({ length: cols }, () => r.n()))
}

const randomSymmetric = (n: number, seed: number): Mat => {
  const A = randomMat(n, n, seed)
  return A.map((row, i) => row.map((a, j) => (a + A[j][i]) / 2))
}

const expectVec = (actual: Vec, expected: Vec, digits = 8) => {
  expect(actual).toHaveLength(expected.length)
  actual.forEach((x, i) => expect(x).toBeCloseTo(expected[i], digits))
}

const expectMat = (actual: Mat, expected: Mat, digits = 8) => {
  expect(actual).toHaveLength(expected.length)
  actual.forEach((row, i) => expectVec(row, expected[i], digits))
}

describe('vectors', () => {
  it('normalize returns a unit vector in the same direction', () => {
    expectVec(normalize([3, 4]), [0.6, 0.8])
  })

  it('normalize maps the zero vector to zero instead of NaN', () => {
    expect(normalize([0, 0, 0])).toEqual([0, 0, 0])
  })

  it('satisfies Cauchy-Schwarz: |a·b| ≤ |a||b|', () => {
    for (const s of SEEDS) {
      const [a, b] = randomMat(2, 4, s)
      expect(Math.abs(dot(a, b))).toBeLessThanOrEqual(norm(a) * norm(b) + 1e-12)
    }
  })

  it('lerpV hits both endpoints and the midpoint', () => {
    expectVec(lerpV([1, 2], [3, 6], 0), [1, 2])
    expectVec(lerpV([1, 2], [3, 6], 1), [3, 6])
    expectVec(lerpV([1, 2], [3, 6], 0.5), [2, 4])
  })

  it('to3 pads with zeros', () => {
    expect(to3([1, 2])).toEqual([1, 2, 0])
  })

  it('clamp limits both sides', () => {
    expect([clamp(-1, 0, 2), clamp(1, 0, 2), clamp(3, 0, 2)]).toEqual([0, 1, 2])
  })
})

describe('matrices', () => {
  it('mulMV and mulMM match a hand-computed example', () => {
    expectVec(mulMV([[1, 2], [3, 4]], [5, 6]), [17, 39])
    expectMat(mulMM([[1, 2], [3, 4]], [[0, 1], [1, 0]]), [[2, 1], [4, 3]])
  })

  it('(AB)v = A(Bv)', () => {
    for (const s of SEEDS) {
      const [A, B, [v]] = [randomMat(3, 3, s), randomMat(3, 3, s + 100), randomMat(1, 3, s + 200)]
      expectVec(mulMV(mulMM(A, B), v), mulMV(A, mulMV(B, v)))
    }
  })

  it('(AB)ᵀ = BᵀAᵀ, also for non-square matrices', () => {
    for (const s of SEEDS) {
      const [A, B] = [randomMat(2, 3, s), randomMat(3, 4, s + 100)]
      expectMat(transpose(mulMM(A, B)), mulMM(transpose(B), transpose(A)))
    }
  })

  it('lerpMat goes from I to A', () => {
    const A = randomMat(3, 3, 1)
    expectMat(lerpMat(A, 0), identity(3))
    expectMat(lerpMat(A, 1), A)
  })
})

describe('determinant and rank', () => {
  it('matches ad − bc in 2D, including orientation flips', () => {
    expect(det([[1, 2], [3, 4]])).toBeCloseTo(-2, 10)
    expect(det([[0, 1], [1, 0]])).toBeCloseTo(-1, 10)
  })

  it('matches a hand-computed 3×3 value', () => {
    expect(det([[2, 0, 1], [1, 3, 2], [1, 1, 4]])).toBeCloseTo(18, 10)
  })

  it('det(AB) = det(A)det(B)', () => {
    for (const s of SEEDS) {
      const [A, B] = [randomMat(3, 3, s), randomMat(3, 3, s + 100)]
      expect(det(mulMM(A, B))).toBeCloseTo(det(A) * det(B), 8)
    }
  })

  it('finds the rank of full, deficient and zero matrices', () => {
    expect(rank(identity(3))).toBe(3)
    expect(rank([[1, 2], [2, 4]])).toBe(1)
    expect(rank([[1, 2, 3], [4, 5, 6], [7, 8, 9]])).toBe(2)
    expect(rank([[0, 0], [0, 0]])).toBe(0)
  })
})

describe('eig', () => {
  it('symmetric: A·v = λ·v with unit, orthogonal, sorted eigenvectors', () => {
    for (const n of [2, 3, 5])
      for (const s of SEEDS) {
        const A = randomSymmetric(n, s)
        const { values, vectors, complex } = eig(A, true)
        expect(complex).toBe(false)
        vectors.forEach((v, i) => {
          expectVec(mulMV(A, v), scale(v, values[i]))
          vectors.forEach((w, j) => expect(dot(v, w)).toBeCloseTo(+(i === j), 8))
          if (i > 0) expect(values[i - 1]).toBeGreaterThanOrEqual(values[i])
        })
      }
  })

  it('symmetric: Σλ = trace and Πλ = det', () => {
    for (const s of SEEDS) {
      const A = randomSymmetric(3, s)
      const { values } = eig(A, true)
      expect(values.reduce((a, b) => a + b, 0)).toBeCloseTo(A[0][0] + A[1][1] + A[2][2], 8)
      expect(values.reduce((a, b) => a * b, 1)).toBeCloseTo(det(A), 8)
    }
  })

  it('non-symmetric with real eigenvalues: A·v = λ·v', () => {
    for (const A of [[[4, 1], [2, 3]], [[2, 1], [0, 3]], [[1, 2, 0], [0, 3, 4], [0, 0, 5]]]) {
      const { values, vectors, complex } = eig(A)
      expect(complex).toBe(false)
      vectors.forEach((v, i) => {
        expect(norm(v)).toBeCloseTo(1, 8)
        expectVec(mulMV(A, v), scale(v, values[i]))
      })
    }
  })

  it('a rotation has complex eigenvalues cos θ ± i·sin θ', () => {
    const th = 0.7
    const { values, imag, complex } = eig(rot2(th))
    expect(complex).toBe(true)
    values.forEach((v) => expect(v).toBeCloseTo(Math.cos(th), 8))
    expectVec([...imag].sort((a, b) => a - b), [-Math.sin(th), Math.sin(th)])
  })

  it('a shear is defective: the only eigenvalue is 1 and every vector lies on the x-axis', () => {
    const { values, vectors } = eig([[1, 1], [0, 1]])
    values.forEach((v) => expect(v).toBeCloseTo(1, 6))
    vectors.forEach((v) => expect(v[1]).toBeCloseTo(0, 6))
  })
})

describe('rotations', () => {
  it('rot2 turns x into y after 90°', () => {
    expectVec(mulMV(rot2(Math.PI / 2), [1, 0]), [0, 1])
  })

  it('are orthogonal with determinant 1', () => {
    for (const R of [rot2(0.3), rot2(-2), rot3(0.4, 1.1), rot3(-2.5, 0.2)]) {
      expectMat(mulMM(transpose(R), R), identity(R.length))
      expect(det(R)).toBeCloseTo(1, 10)
    }
  })

  it('rot3 turns about z for pure yaw and about x for pure pitch', () => {
    expectVec(mulMV(rot3(Math.PI / 2, 0), [1, 0, 0]), [0, 1, 0])
    expectVec(mulMV(rot3(0, Math.PI / 2), [0, 1, 0]), [0, 0, 1])
  })
})

describe('toMatrix4', () => {
  it('embeds a 2×2 map, leaves z alone and adds the translation', () => {
    // three.js stores matrices column by column
    expect(toMatrix4([[1, 2], [3, 4]], [5, 6, 7]).elements).toEqual([1, 3, 0, 0, 2, 4, 0, 0, 0, 0, 1, 0, 5, 6, 7, 1])
  })
})

describe('rng', () => {
  it('repeats for the same seed and differs for another', () => {
    const draw = (seed: number) => {
      const r = rng(seed)
      return Array.from({ length: 10 }, () => r.u())
    }
    expect(draw(3)).toEqual(draw(3))
    expect(draw(3)).not.toEqual(draw(4))
  })

  it('u is uniform on [0, 1): mean 1/2, variance 1/12', () => {
    const r = rng(11)
    const xs = Array.from({ length: 20000 }, () => r.u())
    const mean = xs.reduce((a, b) => a + b, 0) / xs.length
    const variance = xs.reduce((a, x) => a + (x - mean) ** 2, 0) / xs.length
    expect(xs.every((x) => x >= 0 && x < 1)).toBe(true)
    expect(Math.abs(mean - 1 / 2)).toBeLessThan(0.01)
    expect(Math.abs(variance - 1 / 12)).toBeLessThan(0.005)
  })

  it('n is standard normal: mean 0, variance 1, 68% within one σ', () => {
    const r = rng(12)
    const xs = Array.from({ length: 20000 }, () => r.n())
    const mean = xs.reduce((a, b) => a + b, 0) / xs.length
    const variance = xs.reduce((a, x) => a + (x - mean) ** 2, 0) / xs.length
    const within = xs.filter((x) => Math.abs(x) < 1).length / xs.length
    expect(Math.abs(mean)).toBeLessThan(0.03)
    expect(Math.abs(variance - 1)).toBeLessThan(0.05)
    expect(Math.abs(within - 0.6827)).toBeLessThan(0.015)
  })
})

describe('input and formatting', () => {
  it('parseExpr evaluates expressions', () => {
    expect(parseExpr('-1/2')).toBe(-0.5)
    expect(parseExpr('cos(pi/4)')).toBeCloseTo(Math.SQRT1_2, 12)
  })

  it('parseExpr rejects anything that is not a finite number', () => {
    for (const s of ['', 'abc', '1/0', 'sqrt(-1)', '[1,2]', '2 +']) expect(parseExpr(s)).toBeNull()
  })

  it('fmt never shows a negative zero, but keeps real minus signs', () => {
    expect(fmt(-0.001)).toBe('0.00')
    expect(fmt(-0.4, 0)).toBe('0')
    expect(fmt(-0.01)).toBe('-0.01')
    expect(fmt(1.5)).toBe('1.50')
  })

  it('texMat writes rows and columns in order', () => {
    expect(texMat([[1, 2], [3, 4]], 0)).toBe('\\begin{bmatrix}1 & 2 \\\\ 3 & 4\\end{bmatrix}')
  })

  it('num drops decimals only for whole numbers', () => {
    expect([num(3), num(-2), num(-1e-12), num(0.6), num(-0.25), num(1 / 3, 3)]).toEqual(['3', '-2', '0', '0.60', '-0.25', '0.333'])
  })
})
