import { expect, it } from 'vitest'
import { det, dot, identity, mulMV, norm } from './math'
import { form } from './forms'
import { directionPreset, fitPCA } from './pca'
import { symmetricSlide } from './eigenExamples'
import { conditioning, ellipse, gaussianDisk, nearColumns, powerStep, spectralPower } from './spectral'

it('converges to the largest magnitude line even with sign changes', () => {
  for (const A of [symmetricSlide, [[-3, 1], [1, 1]]]) {
    let x = [0, 1]
    for (let k = 0; k < 30; k++) {
      x = powerStep(A, x).next!
      expect(norm(x)).toBeCloseTo(1, 12)
    }
    expect(powerStep(A, x).angle).toBeCloseTo(0, 9)
  }
  expect(powerStep(symmetricSlide, [-1, 2]).angle).toBeCloseTo(90)
  expect(powerStep(symmetricSlide, [1, 0]).ratio).toBeCloseTo(2 / 7)
  expect(powerStep(identity(2), [1, 0]).angle).toBeNull()
  expect(powerStep([[1, 0], [0, 0]], [0, 1]).next).toBeNull()
})

it('recovers axis variance and spheres the whole cloud including tied axes', () => {
  for (const tied of [true, false]) {
    const { X, S, vectors, values } = directionPreset(tied)
    vectors.forEach((v, i) => expect(X.reduce((s, x) => s + dot(x, v) ** 2, 0) / X.length).toBeCloseTo(values[i]))
    const W = spectralPower(S, -0.5)
    const Z = X.map(x => mulMV(W, x))
    const fit = fitPCA(Z, 'n', false)
    fit.S!.forEach((row, i) => row.forEach((v, j) => expect(v).toBeCloseTo(+(i === j), 10)))
    X.forEach((x, i) => expect(norm(Z[i]) ** 2).toBeCloseTo(form(spectralPower(S, -1), x), 10))
  }
  expect(() => spectralPower([[1, 1], [1, 1]], -0.5)).toThrow()
})

it('shortens the valley strictly unless the spectrum is flat', () => {
  expect(conditioning(nearColumns, 0).aspect).toBeCloseTo(10)
  expect(conditioning(nearColumns, 1).kappa).toBeCloseTo(3 / 1.02)
  for (const p of [0.01, 1, 20]) {
    for (const X of [nearColumns, symmetricSlide, [[1, 1], [1, 1]]])
      expect(conditioning(X, p).kappa).toBeLessThan(conditioning(X, 0).kappa)
    expect(conditioning(identity(2), p).kappa).toBe(1)
  }
})

it('matches polygon area and Gaussian normalization even after reflection or collapse', () => {
  for (const A of [identity(2), [[2, 1], [0, 1.5]], [[0, 1], [1, 0]], [[1, 2], [0.5, 1]]]) {
    const disk = gaussianDisk(A)
    const pts = ellipse(A)
    const area = pts.slice(1).reduce((s, [x, y], i) => s + pts[i][0] * y - pts[i][1] * x, 0) / 2
    expect(Math.abs(area)).toBeCloseTo(disk.area, 2)
    expect(det(disk.covariance)).toBeCloseTo(disk.factor ** 2)
    if (disk.factor) {
      expect(disk.peak! * disk.area).toBeCloseTo(0.5)
      expect(disk.logDet).toBeCloseTo(Math.log(det(disk.covariance)))
    } else expect([disk.peak, disk.logDet]).toEqual([null, null])
  }
})
