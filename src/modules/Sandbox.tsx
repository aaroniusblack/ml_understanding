import { useMemo, useState } from 'react'
import { Plus, Minus } from 'lucide-react'
import { Stage } from '@/components/Stage'
import { Arrow, Axes, Grid } from '@/components/three'
import { Explainer, M, MatrixInput, Panel, PlayBar, Presets, Section, Segmented, Stat, Stats, Toggle } from '@/components/controls'
import { Button } from '@/components/ui/button'
import { det, identity, lerpMat, mulMV, texMat, to3, toMatrix4, fmt, type Mat } from '@/lib/math'
import { C } from '@/lib/palette'
import { useT } from '@/i18n'
import type { Dict } from '@/i18n/en'
import NDSpace from './NDSpace'
import SandboxProduct from './SandboxProduct'

export type Space = '2D' | '3D' | 'nD'

type PresetKey = keyof Dict['sandbox']['presets']
const PRESETS: Record<2 | 3, { key: PresetKey; value: Mat }[]> = {
  2: [
    { key: 'rot90', value: [[0, -1], [1, 0]] },
    { key: 'shear', value: [[1, 1], [0, 1]] },
    { key: 'scale', value: [[2, 0], [0, 0.5]] },
    { key: 'reflect', value: [[-1, 0], [0, 1]] },
    { key: 'project', value: [[1, 0], [0, 0]] },
  ],
  3: [
    { key: 'rotz', value: [[0, -1, 0], [1, 0, 0], [0, 0, 1]] },
    { key: 'shear', value: [[1, 0.8, 0], [0, 1, 0.5], [0, 0, 1]] },
    { key: 'stretch', value: [[1.5, 0, 0], [0, 0.6, 0], [0, 0, 1.3]] },
    { key: 'flatten', value: [[1, 0, 0], [0, 1, 0], [0, 0, 0]] },
  ],
}
const BASIS = ['\\hat{\\imath}', '\\hat{\\jmath}', '\\hat{k}']
const BASIS_C = [C.i, C.j, C.k]

export default function Sandbox() {
  const t = useT()
  const [mode, setMode] = useState<'map' | 'product'>('map')
  const [space, setSpace] = useState<Space>('2D')
  const [mats, setMats] = useState<Record<2 | 3, Mat>>({ 2: [[1, 1], [0.5, 1.5]], 3: [[1, 0.5, 0], [0, 1, 0.4], [0.3, 0, 1.2]] })
  const [vecs, setVecs] = useState<Record<2 | 3, Mat>>({ 2: [[2, 1], [-1, 1.5]], 3: [[1, 1, 1]] })
  const [tt, setT] = useState(1)
  const [basis, setBasis] = useState(true)
  const [grid, setGrid] = useState(true)

  const selector = <Segmented label={t.common.space} value={space} onChange={setSpace} options={[{ value: '2D', label: '2D' }, { value: '3D', label: '3D' }, { value: 'nD', label: 'nD → 3D' }]} />
  const dim = space === '2D' ? 2 : 3
  const A = mats[dim]
  const V = vecs[dim]
  const At = useMemo(() => lerpMat(A, tt), [A, tt])
  const M4 = useMemo(() => toMatrix4(At), [At])
  const modeSwitch = <Segmented label={t.common.mode} value={mode} onChange={setMode} options={[{ value: 'map', label: t.sandbox.modes.map }, { value: 'product', label: t.sandbox.modes.product }]} />
  if (mode === 'product') return <SandboxProduct modeSwitch={modeSwitch} />
  if (space === 'nD') return <NDSpace selector={selector} modeSwitch={modeSwitch} />

  const ext = dim === 2 ? 8 : 2
  const presets = PRESETS[dim].map((p) => ({ name: t.sandbox.presets[p.key], value: p.value }))
  return (
    <>
      <Stage dim={dim} extent={4} label={t.sandbox.stage(dim)}>
        {grid && <Grid extent={ext} lattice={dim === 3} opacity={0.1} />}
        {grid && <Grid extent={ext} lattice={dim === 3} matrix={M4} color={C.warp} opacity={dim === 2 ? 0.38 : 0.22} />}
        <Axes dim={dim} extent={dim === 2 ? 8 : 3} opacity={0.35} />
        {basis && identity(dim).map((e, i) => <Arrow key={i} to={to3(mulMV(At, e))} color={BASIS_C[i]} width={4} label={<M>{BASIS[i]}</M>} />)}
        {V.map((v, i) => (
          <group key={i}>
            <Arrow to={to3(v)} color={C.palette[(i + 2) % 6]} opacity={0.22} width={2} />
            <Arrow to={to3(mulMV(At, v))} color={C.palette[(i + 2) % 6]} width={3.5} label={<M>{`A_t\\mathbf{v}_{${i + 1}}`}</M>} />
          </group>
        ))}
      </Stage>
      <Panel title={t.app.titles.sandbox} formula="A_t = (1-t)\,I + t\,A,\qquad \mathbf{v}\mapsto A_t\mathbf{v}" hint={t.sandbox.hint}>
        <Explainer
          id="sandbox"
          content={t.sandbox.plain}
          actions={[undefined, undefined, () => (setSpace('2D'), setMats({ ...mats, 2: PRESETS[2].find((p) => p.key === 'project')!.value }), setT(1))]}
        />
        <Section title={t.common.mode}>{modeSwitch}</Section>
        <Section title={t.common.space}>{selector}</Section>
        <Section title={t.sandbox.transformation}>
          <MatrixInput label="A =" value={A} onChange={(m) => setMats({ ...mats, [dim]: m })} />
          <Presets items={presets} onPick={(m) => setMats({ ...mats, [dim]: m })} />
        </Section>
        <Section title={t.sandbox.interpolate}>
          <PlayBar t={tt} onChange={setT} />
          <Stats>
            <Stat label="det(A_t)">{fmt(det(At), 3)}</Stat>
            <Stat label="det(A)">{fmt(det(A), 3)}</Stat>
          </Stats>
          <div className="math-scroll">
            <M>{`A_t = ${texMat(At)}`}</M>
          </div>
        </Section>
        <Section title={t.common.display}>
          <Toggle label={<>{t.sandbox.basis} <M>{BASIS.slice(0, dim).join(',\\,')}</M></>} checked={basis} onChange={setBasis} />
          <Toggle label={t.sandbox.grid} checked={grid} onChange={setGrid} />
        </Section>
        <Section
          title={t.sandbox.vectors}
          aside={
            <div className="flex gap-2xs">
              <Button size="icon-sm" variant="ghost" onClick={() => setVecs({ ...vecs, [dim]: [...V, identity(dim)[V.length % dim].map((x) => x * 1.5)] })} aria-label={t.sandbox.addVector}>
                <Plus />
              </Button>
              <Button size="icon-sm" variant="ghost" disabled={!V.length} onClick={() => setVecs({ ...vecs, [dim]: V.slice(0, -1) })} aria-label={t.sandbox.removeVector}>
                <Minus />
              </Button>
            </div>
          }
        >
          {V.length > 0 && <MatrixInput label="V =" value={V} onChange={(m) => setVecs({ ...vecs, [dim]: m })} cellLabel={(i, j) => t.sandbox.vectorCell(i + 1, 'xyz'[j])} />}
        </Section>
      </Panel>
    </>
  )
}
