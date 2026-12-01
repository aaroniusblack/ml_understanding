import { useCallback, useMemo, useState } from 'react'
import { Line } from '@react-three/drei'
import { Stage } from '@/components/Stage'
import { Arrow, Label, Segs, Surface } from '@/components/three'
import { M, Panel, Presets, Section, SliderRow, Stat, Stats, Toggle } from '@/components/controls'
import { det, eig, fmt, mulMM, rot2, texMat, transpose, type V3 } from '@/lib/math'
import { isoLines, sampleGrid } from '@/lib/contour'
import { C } from '@/lib/palette'

const R = 2.2
const Z = 0.18 // vertical exaggeration for display
const PRESETS: { name: string; value: [number, number] }[] = [
  { name: 'Bowl', value: [1.5, 0.6] },
  { name: 'Saddle', value: [1.2, -1] },
  { name: 'Valley', value: [1.5, 0] },
  { name: 'Cap', value: [-1, -0.5] },
]

function classify(l1: number, l2: number) {
  const e = 0.02
  if (l1 > e && l2 > e) return { name: 'positive definite: bowl', note: 'unique minimum; every direction curves upward' }
  if (l1 < -e && l2 < -e) return { name: 'negative definite: cap', note: 'unique maximum; every direction curves downward' }
  if ((l1 > e && l2 < -e) || (l1 < -e && l2 > e)) return { name: 'indefinite: saddle', note: 'up along one eigenvector, down along the other' }
  return { name: 'semidefinite: ridge / valley', note: 'a zero eigenvalue leaves a flat direction (a line of minima or maxima)' }
}

export default function Quadratic() {
  const [l1, setL1] = useState(1.5)
  const [l2, setL2] = useState(-0.8)
  const [th, setTh] = useState(0.5)
  const [contours, setContours] = useState(true)
  const A = useMemo(() => {
    const Q = rot2(th)
    return mulMM(mulMM(Q, [[l1, 0], [0, l2]]), transpose(Q))
  }, [l1, l2, th])
  const e = useMemo(() => eig(A, true), [A])
  const f = useCallback((x: number, y: number) => Z * (A[0][0] * x * x + 2 * A[0][1] * x * y + A[1][1] * y * y), [A])
  const iso = useMemo(() => {
    const g = sampleGrid(f, -R, R, -R, R, 80)
    return [-3, -2, -1.2, -0.6, -0.2, 0.2, 0.6, 1.2, 2, 3].map((c) => ({ c, data: isoLines(g, c, c + 0.015) }))
  }, [f])
  const cls = classify(e.values[0], e.values[1])

  return (
    <>
      <Stage dim={3} camPos={[6.5, -8, 6]} label="3D surface of the quadratic form f(x) = xᵀAx with its eigenvector curves and level sets">
        <Surface f={f} range={R} />
        {contours && iso.map(({ c, data }) => <Segs key={c} data={data} color={c > 0 ? C.pos : C.neg} opacity={0.7} width={1.2} />)}
        {e.vectors.map((v, i) => {
          const curve: V3[] = Array.from({ length: 61 }, (_, k) => {
            const s = -R + (2 * R * k) / 60
            return [v[0] * s, v[1] * s, f(v[0] * s, v[1] * s) + 0.02]
          })
          const c = i ? C.violet : C.amber
          return (
            <group key={i}>
              <Line points={curve} color={c} lineWidth={4} />
              <Label position={curve[60].map((x, j) => (j === 2 ? x + 0.3 : x * 1.08)) as V3} color={c}>
                <M>{`\\mathbf{q}_${i + 1}:\\ \\lambda_${i + 1}=${fmt(e.values[i])}`}</M>
              </Label>
            </group>
          )
        })}
        <Arrow to={[0, 0, 1.2]} color={C.guide} width={1.5} head={0.15} label={<M>{'f'}</M>} />
      </Stage>
      <Panel title="Quadratic Forms" formula="f(\mathbf{x}) = \mathbf{x}^\top A\,\mathbf{x} = \lambda_1 (\mathbf{q}_1^\top\mathbf{x})^2 + \lambda_2 (\mathbf{q}_2^\top\mathbf{x})^2" hint="Highlighted curves follow the eigenvectors; their curvature is 2λ">
        <Section title={<>Spectrum <M>{'A = Q\\Lambda Q^\\top'}</M></>}>
          <SliderRow label={<M>{'\\lambda_1'}</M>} name="Eigenvalue λ1" value={l1} min={-2} max={2} onChange={setL1} />
          <SliderRow label={<M>{'\\lambda_2'}</M>} name="Eigenvalue λ2" value={l2} min={-2} max={2} onChange={setL2} />
          <SliderRow label={<>rotation <M>{'\\theta'}</M> of Q</>} name="Rotation θ of Q" value={th} min={0} max={Math.PI} onChange={setTh} format={(v) => `${((v * 180) / Math.PI).toFixed(0)}°`} />
          <Presets items={PRESETS} onPick={([a, b]) => (setL1(a), setL2(b))} />
        </Section>
        <Section title="Resulting matrix">
          <div className="math-scroll">
            <M>{`A = ${texMat(A)}`}</M>
          </div>
          <Stats>
            <Stat label="det A = λ₁λ₂">{fmt(det(A), 3)}</Stat>
            <Stat label="tr A = λ₁+λ₂">{fmt(A[0][0] + A[1][1], 3)}</Stat>
            <Stat label="classification" className="col-span-2">
              {cls.name}
              <span className="block font-normal text-muted-foreground">{cls.note}</span>
            </Stat>
          </Stats>
        </Section>
        <Section title="Display">
          <Toggle label="Level sets f(x) = c" checked={contours} onChange={setContours} />
          <p className="text-muted-foreground">
            Level sets are ellipses when both eigenvalues share a sign and hyperbolas when the signs differ. A zero eigenvalue turns them into parallel lines. The Hessian of f is <M>{'2A'}</M>, so the same test classifies critical points of any smooth function.
          </p>
        </Section>
      </Panel>
    </>
  )
}
