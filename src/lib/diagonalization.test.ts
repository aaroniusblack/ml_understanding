import { expect, it } from 'vitest'
import { add, basisFrame, diagonalize, identity, mulMM, mulMV, orbit, rng, transpose, type Mat } from './math'
import { quarterTurn, shear, slide, symmetricSlide } from './eigenExamples'

function real(A: Mat) {
  const result = diagonalize(A)
  if (result.kind !== 'real') throw Error(result.kind)
  return result
}

function close(A: Mat, B: Mat) {
  A.flat().forEach((v, i) => expect(v).toBeCloseTo(B.flat()[i], 7))
}

it('reproduces slides 5, 8 and 9 in the lecture basis', () => {
  const { P, D, inverse, power } = real(slide)
  close(P, [[2, -1], [1, 1]])
  close(D, [[5, 0], [0, 2]])
  close([0, 1, 2, 3].map(i => mulMV(basisFrame(slide, inverse, D, i / 3), [3, 3])),
    [[3, 3], [2, 1], [10, 2], [18, 12]])
  close(power(2), [[18, 14], [7, 11]])
  close(orbit(slide, [-1, 1], 3), [[-1, 1], [-2, 2], [-4, 4], [-8, 8]])
})

it('reconstructs real maps and their powers, including zero and repeated eigenvalues', () => {
  const random = rng(5)
  for (const A of [slide, symmetricSlide, [[0, 0], [0, 0]], identity(2), [[0, 0], [1, -2]],
    ...Array.from({ length: 30 }, () => [[random.n(), random.n()], [0, random.n()]])]) {
    const { P, D, inverse, power } = real(A)
    close(mulMM(mulMM(P, D), inverse), A)
    let result = identity(2)
    for (let k = 0; k <= 6; k++) {
      close(power(k), result)
      result = mulMM(result, A)
    }
  }
})

it('reconstructs symmetric matrices from orthogonal spectral layers', () => {
  close(real(symmetricSlide).D, [[7, 0], [0, 2]])
  for (const A of [symmetricSlide, identity(2), [[-2, -3], [-3, 1]], [[0, 0], [0, 1]]]) {
    const { P, layers } = real(A)
    close(mulMM(transpose(P), P), identity(2))
    close(layers[0].map((row, i) => add(row, layers[1][i])), A)
  }
})

it('distinguishes a missing second direction from complex roots', () => {
  expect(diagonalize(shear)).toEqual({ kind: 'defective', direction: [1, 0] })
  expect(diagonalize(quarterTurn)).toEqual({ kind: 'complex' })
})
