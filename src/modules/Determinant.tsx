import { useMemo, useState } from 'react'
import * as THREE from 'three'
import { Edges } from '@react-three/drei'
import { Stage } from '@/components/Stage'
import { Arrow, Axes, Grid } from '@/components/three'
import { Bar, M, MatrixInput, Panel, PlayBar, Presets, Section, Segmented, Stat, Stats } from '@/components/controls'
import { det, fmt, identity, lerpMat, mulMV, rank, texMat, to3, toMatrix4, type Mat } from '@/lib/math'
import { C } from '@/lib/palette'

const PRESETS: Record<2 | 3, { name: string; value: Mat }[]> = {
  2: [
    { name: 'Stretch', value: [[2, 0], [0, 1.5]] },
    { name: 'Shear', value: [[1, 1.2], [0, 1]] },
    { name: 'Flip', value: [[0, 1], [1, 0]] },
    { name: 'Singular', value: [[1, 2], [0.5, 1]] },
  ],
  3: [
    { name: 'Stretch', value: [[1.5, 0, 0], [0, 1.2, 0], [0, 0, 1.4]] },
    { name: 'Shear', value: [[1, 0.6, 0.4], [0, 1, 0.5], [0, 0, 1]] },
    { name: 'Mirror', value: [[1, 0, 0], [0, 1, 0], [0, 0, -1]] },
    { name: '→ plane', value: [[1, 0, 1], [0, 1, 1], [0, 0, 0]] },
    { name: '→ line', value: [[1, 1, 1], [0.5, 0.5, 0.5], [0, 0, 0]] },
  ],
}

// Unit square / cube occupying [0,1]^d so the linear map sends it to the parallelogram / parallelepiped.
const square = new THREE.PlaneGeometry(1, 1).translate(0.5, 0.5, 0)
const cube = new THREE.BoxGeometry(1, 1, 1).translate(0.5, 0.5, 0.5)

export default function Determinant() {
  const [dim, setDim] = useState<2 | 3>(2)
  const [mats, setMats] = useState<Record<2 | 3, Mat>>({ 2: [[1.5, 0.6], [0.4, 1.2]], 3: [[1.2, 0.4, 0.2], [0.1, 1, 0.5], [0.2, 0.1, 1.3]] })
  const [t, setT] = useState(1)
  const A = mats[dim]
  const At = useMemo(() => lerpMat(A, t), [A, t])
  const M4 = useMemo(() => toMatrix4(At), [At])
  const d = det(At)
  const r = rank(At)
  const color = Math.abs(d) < 1e-3 ? C.amber : d > 0 ? C.pos : C.neg
  const unit = dim === 2 ? 'area' : 'volume'

  return (
    <>
      <Stage dim={dim} label={`${dim}D view: unit ${dim === 2 ? 'square' : 'cube'} and basis transformed by A_t`} extent={3.2} camPos={[4, -5, 4]} target={[0.5, 0.5, 0.5]}>
        <Grid extent={dim === 2 ? 8 : 2} lattice={dim === 3} opacity={0.08} />
        <Grid extent={dim === 2 ? 8 : 2} lattice={dim === 3} matrix={M4} color={C.warp} opacity={dim === 2 ? 0.3 : 0.14} />
        <Axes dim={dim} extent={dim === 2 ? 8 : 3} opacity={0.3} />
        <group matrixAutoUpdate={false} matrix={M4}>
          <mesh geometry={dim === 2 ? square : cube}>
            <meshBasicMaterial color={color} transparent opacity={dim === 2 ? 0.35 : 0.28} side={THREE.DoubleSide} depthWrite={false} />
            <Edges color={color} />
          </mesh>
        </group>
        {identity(dim).map((e, i) => (
          <Arrow key={i} to={to3(mulMV(At, e))} color={[C.i, C.j, C.k][i]} width={4} label={<M>{`A_t\\mathbf{e}_${i + 1}`}</M>} />
        ))}
      </Stage>
      <Panel title="Matrices & Determinants" formula={`\\det(A) = \\text{signed ${unit} of } A\\,[0,1]^${dim}`} hint="Amber = collapsed (det = 0) · magenta = orientation flipped">
        <Segmented label="Dimension" value={dim} onChange={setDim} options={[{ value: 2, label: '2D · area' }, { value: 3, label: '3D · volume' }]} />
        <Section title="Matrix">
          <MatrixInput label="A =" value={A} onChange={(m) => setMats({ ...mats, [dim]: m })} />
          <Presets items={PRESETS[dim]} onPick={(m) => setMats({ ...mats, [dim]: m })} />
        </Section>
        <Section title="Animate the warp">
          <PlayBar t={t} onChange={setT} name="Warp progress t" duration={2.5} />
        </Section>
        <Section title="Scaling factor">
          <Stats cols={3}>
            <Stat label="det(A_t)">{fmt(d, 3)}</Stat>
            <Stat label={`|${unit}| ×`}>{fmt(Math.abs(d), 2)}</Stat>
            <Stat label="rank">{r}</Stat>
          </Stats>
          <Bar value={Math.min(1, Math.abs(d) / Math.max(1, Math.abs(det(A)), 2))} color={color} label={unit} />
          <div className="math-scroll">
            <M>
              {dim === 2
                ? `\\det ${texMat(At)} = ${fmt(At[0][0])}\\cdot${fmt(At[1][1])} - ${fmt(At[0][1])}\\cdot${fmt(At[1][0])} = ${fmt(d, 3)}`
                : `\\det(A_t) = \\mathbf{a}_1\\cdot(\\mathbf{a}_2\\times\\mathbf{a}_3) = ${fmt(d, 3)}`}
            </M>
          </div>
          <p className="text-muted-foreground">
            {r < dim
              ? `Rank ${r} < ${dim}: the columns are linearly dependent and space collapses onto a ${r === 0 ? 'point' : r === 1 ? 'line' : 'plane'}. The ${unit} is zero, so A has no inverse.`
              : d < 0
                ? `Negative determinant: the ${unit} scales by ${fmt(Math.abs(d))} and orientation flips (a mirror image).`
                : `Every region's ${unit} is multiplied by ${fmt(d)}. This holds for any shape, not only the unit ${dim === 2 ? 'square' : 'cube'}.`}
          </p>
        </Section>
      </Panel>
    </>
  )
}
