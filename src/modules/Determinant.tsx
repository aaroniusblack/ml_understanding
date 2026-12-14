import { useMemo, useState } from 'react'
import * as THREE from 'three'
import { Edges } from '@react-three/drei'
import { Stage } from '@/components/Stage'
import { Arrow, Axes, Grid } from '@/components/three'
import { Bar, Explainer, M, MatrixInput, Panel, PlayBar, Presets, Section, Segmented, Stat, Stats } from '@/components/controls'
import { det, fmt, identity, lerpMat, mulMV, rank, texMat, to3, toMatrix4, type Mat } from '@/lib/math'
import { C } from '@/lib/palette'
import { useT } from '@/i18n'
import type { Dict } from '@/i18n/en'

type PresetKey = keyof Dict['determinant']['presets']
const PRESETS: Record<2 | 3, { key: PresetKey; value: Mat }[]> = {
  2: [
    { key: 'stretch', value: [[2, 0], [0, 1.5]] },
    { key: 'shear', value: [[1, 1.2], [0, 1]] },
    { key: 'flip', value: [[0, 1], [1, 0]] },
    { key: 'singular', value: [[1, 2], [0.5, 1]] },
  ],
  3: [
    { key: 'stretch', value: [[1.5, 0, 0], [0, 1.2, 0], [0, 0, 1.4]] },
    { key: 'shear', value: [[1, 0.6, 0.4], [0, 1, 0.5], [0, 0, 1]] },
    { key: 'mirror', value: [[1, 0, 0], [0, 1, 0], [0, 0, -1]] },
    { key: 'plane', value: [[1, 0, 1], [0, 1, 1], [0, 0, 0]] },
    { key: 'line', value: [[1, 1, 1], [0.5, 0.5, 0.5], [0, 0, 0]] },
  ],
}

// Unit square / cube occupying [0,1]^d so the linear map sends it to the parallelogram / parallelepiped.
const square = new THREE.PlaneGeometry(1, 1).translate(0.5, 0.5, 0)
const cube = new THREE.BoxGeometry(1, 1, 1).translate(0.5, 0.5, 0.5)

export default function Determinant() {
  const t = useT()
  const T = t.determinant
  const [dim, setDim] = useState<2 | 3>(2)
  const [mats, setMats] = useState<Record<2 | 3, Mat>>({ 2: [[1.5, 0.6], [0.4, 1.2]], 3: [[1.2, 0.4, 0.2], [0.1, 1, 0.5], [0.2, 0.1, 1.3]] })
  const [tt, setT] = useState(1)
  const A = mats[dim]
  const At = useMemo(() => lerpMat(A, tt), [A, tt])
  const M4 = useMemo(() => toMatrix4(At), [At])
  const d = det(At)
  const r = rank(At)
  const color = Math.abs(d) < 1e-3 ? C.amber : d > 0 ? C.pos : C.neg
  const unit = T.unit[dim]
  const presets = PRESETS[dim].map((p) => ({ name: T.presets[p.key], value: p.value }))
  const load2 = (k: PresetKey) => (setDim(2), setMats({ ...mats, 2: PRESETS[2].find((p) => p.key === k)!.value }), setT(1))

  return (
    <>
      <Stage dim={dim} label={T.stage(dim)} extent={3.2} camPos={[4, -5, 4]} target={[0.5, 0.5, 0.5]}>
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
      <Panel title={T.title} formula={T.formula(dim)} hint={T.hint}>
        <Explainer id="determinant" content={T.plain} actions={[() => load2('stretch'), () => load2('flip'), () => load2('singular')]} />
        <Segmented label={t.common.dimension} value={dim} onChange={setDim} options={[{ value: 2, label: T.dims[2] }, { value: 3, label: T.dims[3] }]} />
        <Section title={t.common.matrix}>
          <MatrixInput label="A =" value={A} onChange={(m) => setMats({ ...mats, [dim]: m })} />
          <Presets items={presets} onPick={(m) => setMats({ ...mats, [dim]: m })} />
        </Section>
        <Section title={T.animate}>
          <PlayBar t={tt} onChange={setT} name={T.warp} duration={2.5} />
        </Section>
        <Section title={T.scaling}>
          <Stats cols={3}>
            <Stat label="det(A_t)">{fmt(d, 3)}</Stat>
            <Stat label={`|${unit}| ×`}>{fmt(Math.abs(d), 2)}</Stat>
            <Stat label={T.rank}>{r}</Stat>
          </Stats>
          <Bar value={Math.min(1, Math.abs(d) / Math.max(1, Math.abs(det(A)), 2))} color={color} label={unit} />
          <div className="math-scroll">
            <M>
              {dim === 2
                ? `\\det ${texMat(At)} = ${fmt(At[0][0])}\\cdot${fmt(At[1][1])} - ${fmt(At[0][1])}\\cdot${fmt(At[1][0])} = ${fmt(d, 3)}`
                : `\\det(A_t) = \\mathbf{a}_1\\cdot(\\mathbf{a}_2\\times\\mathbf{a}_3) = ${fmt(d, 3)}`}
            </M>
          </div>
          <p className="text-muted-foreground">{r < dim ? T.collapse(dim, r) : d < 0 ? T.negative(dim, fmt(Math.abs(d))) : T.positive(dim, fmt(d))}</p>
        </Section>
      </Panel>
    </>
  )
}
