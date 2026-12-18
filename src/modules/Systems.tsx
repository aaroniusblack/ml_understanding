import { useState } from 'react'
import { Stage } from '@/components/Stage'
import { Arrow, Axes, Dots, Grid, Label, PlaneQuad, Segs } from '@/components/three'
import { Explainer, M, MatrixInput, Panel, Presets, Section, Segmented, Stat, Stats, Swatch } from '@/components/controls'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { add, det, dot, norm, normalize, num, scale, sub, to3, transpose, type Mat, type Vec } from '@/lib/math'
import { closestInImage, solveSystem, type SystemCase } from '@/lib/systems'
import { C } from '@/lib/palette'
import { useT } from '@/i18n'

type Dim = 2 | 3
type View = 'row' | 'column'

/** Deck 01, s. 12 (2D) and original 3D counterparts. Rows are (a_i1 … a_ik | b_i). */
const PRESETS: Record<Dim, { key: SystemCase; value: Mat }[]> = {
  2: [
    { key: 'none', value: [[1, 1, 3], [1, 1, 1]] },
    { key: 'unique', value: [[1, 1, 3], [1, -1, 1]] },
    { key: 'infinite', value: [[1, 1, 3], [2, 2, 6]] },
  ],
  3: [
    { key: 'none', value: [[1, 1, 1, 3], [1, -1, 0, 0], [1, 1, 1, 1]] },
    { key: 'unique', value: [[1, 1, 1, 3], [1, -1, 0, 0], [0, 1, -1, 0]] },
    { key: 'infinite', value: [[1, 1, 1, 3], [1, -1, 0, 0], [2, 0, 1, 3]] },
  ],
}
const ROW_C = [C.pos, C.neg, C.violet]
const COL_C = [C.i, C.j, C.k]
const CASES: SystemCase[] = ['none', 'unique', 'infinite']

const vecTex = (v: Vec) => `(${v.map(num).join(',\\ ')})^\\top`
/** "x_1 - 2x_2 = 3" from one row of (A | b). */
function eqTex(row: Vec) {
  const a = row.slice(0, -1)
  const terms = a
    .map((c, j) => ({ c, j }))
    .filter(({ c }) => Math.abs(c) > 1e-12)
    .map(({ c, j }, n) => {
      const mag = Math.abs(c)
      const coef = Math.abs(mag - 1) < 1e-12 ? '' : num(mag)
      return `${c < 0 ? (n ? ' - ' : '-') : n ? ' + ' : ''}${coef}x_${j + 1}`
    })
  return `${terms.join('') || '0'} = ${num(row[row.length - 1])}`
}
/** Orthonormal basis of span(vs) by Gram–Schmidt. */
function orthonormal(vs: Vec[]): Vec[] {
  const out: Vec[] = []
  for (const v of vs) {
    const w = out.reduce((r, q) => sub(r, scale(q, dot(r, q))), v)
    if (norm(w) > 1e-9) out.push(normalize(w))
  }
  return out
}
function perpPlane(a: Vec): [Vec, Vec] {
  const [p, q] = orthonormal([a, [1, 0, 0], [0, 1, 0], [0, 0, 1]]).slice(1)
  return [p, q]
}
const seg = (p: Vec, q: Vec) => [...to3(p), ...to3(q)]

export default function Systems() {
  const t = useT()
  const T = t.systems
  const [dim, setDim] = useState<Dim>(2)
  const [view, setView] = useState<View>('row')
  const [augs, setAugs] = useState<Record<Dim, Mat>>({ 2: PRESETS[2][1].value, 3: PRESETS[3][1].value })
  const aug = augs[dim]
  const setAug = (m: Mat) => setAugs({ ...augs, [dim]: m })
  const load = (d: Dim, key: SystemCase) => (setDim(d), setAugs({ ...augs, [d]: PRESETS[d].find((p) => p.key === key)!.value }))

  const k = dim
  const A = aug.map((r) => r.slice(0, k))
  const b = aug.map((r) => r[k])
  const sol = solveSystem(A, b)
  const cols = transpose(A)
  const reach = sol.kind === 'none' ? closestInImage(A, b) : b
  const R = dim === 2 ? 15 : 4
  const rk = (s: string) => `\\operatorname{${T.rankName}}(${s})`
  const caseTex = (c: SystemCase) => `${rk('A\\mid b')} ${c === 'none' ? '>' : '='} ${rk('A')}${c === 'unique' ? ' = k' : c === 'infinite' ? ' < k' : ''}`
  const everything = sol.kind === 'infinite' && sol.nullBasis.length === k

  const rowScene = (
    <>
      {aug.map((row, i) => {
        const a = row.slice(0, k)
        if (norm(a) < 1e-9) return null
        const c0 = scale(a, row[k] / dot(a, a))
        if (dim === 2) {
          const w = normalize([-a[1], a[0]])
          return (
            <group key={i}>
              <Segs data={seg(sub(c0, scale(w, R)), add(c0, scale(w, R)))} color={ROW_C[i]} width={2.5} />
              <Label position={to3(add(add(c0, scale(w, [2.8, -2.8, 1.6][i])), scale(normalize(a), 0.4)))} color={ROW_C[i]}>
                <M>{eqTex(row)}</M>
              </Label>
            </group>
          )
        }
        const [p, q] = perpPlane(a)
        return <PlaneQuad key={i} u={to3(p)} v={to3(q)} center={to3(c0)} size={2.6} color={ROW_C[i]} opacity={0.16} />
      })}
      {sol.x && sol.kind === 'unique' && (
        <>
          <Dots pts={[to3(sol.x)]} colors={C.amber} r={0.11} />
          <Label position={to3(add(sol.x, dim === 2 ? [0.85, 0] : [0, 0, 0.45]))} color={C.amber}>
            <M>{vecTex(sol.x)}</M>
          </Label>
        </>
      )}
      {sol.x && sol.kind === 'infinite' && !everything && sol.nullBasis.length === 1 && (
        <Segs data={seg(sub(sol.x, scale(normalize(sol.nullBasis[0]), R)), add(sol.x, scale(normalize(sol.nullBasis[0]), R)))} color={C.amber} width={5} opacity={0.85} />
      )}
      {sol.x && sol.kind === 'infinite' && !everything && sol.nullBasis.length === 2 && dim === 3 && (() => {
        const [p, q] = orthonormal(sol.nullBasis)
        return <PlaneQuad u={to3(p)} v={to3(q)} center={to3(sol.x)} size={2.6} color={C.amber} opacity={0.3} />
      })()}
    </>
  )

  const colRank = orthonormal(cols)
  let acc: Vec = Array(k).fill(0)
  const colScene = (
    <>
      {colRank.length === 1 && <Segs data={seg(scale(colRank[0], -R), scale(colRank[0], R))} color={C.dim} width={1.2} dashed />}
      {colRank.length === 2 && dim === 3 && <PlaneQuad u={to3(colRank[0])} v={to3(colRank[1])} size={3} color={C.guide} opacity={0.12} />}
      {cols.map((a, j) => (
        <Arrow key={j} to={to3(a)} color={COL_C[j]} width={3.5} label={<M>{`\\mathbf a_${j + 1}`}</M>} />
      ))}
      <Arrow to={to3(b)} color={C.white} width={3} label={<M>{'\\mathbf b'}</M>} />
      {sol.x
        ? cols.map((a, j) => {
            const from = acc
            acc = add(acc, scale(a, sol.x![j]))
            return Math.abs(sol.x![j]) < 1e-9 ? null : <Arrow key={`c${j}`} from={to3(from)} to={to3(acc)} color={C.green} width={2.5} head={0.16} dashed />
          })
        : (
          <>
            <Arrow to={to3(reach)} color={C.green} width={3} label={<M>{'A\\hat{\\mathbf x}'}</M>} />
            <Segs data={seg(b, reach)} color={C.neg} width={2} dashed />
          </>
        )}
    </>
  )

  return (
    <>
      <Stage dim={dim} extent={4.5} camPos={[6, -8, 5.5]} label={T.stage(dim, view === 'row')}>
        {dim === 2 ? <Grid extent={10} opacity={0.1} /> : <Grid extent={3} opacity={0.12} />}
        <Axes dim={dim} extent={dim === 2 ? 10 : 3} opacity={0.35} />
        {view === 'row' ? rowScene : colScene}
      </Stage>
      <Panel title={t.app.titles.systems} formula="A\mathbf x = \mathbf b,\qquad (A\mid\mathbf b)" hint={T.hint[dim]}>
        <Explainer id="systems" content={T.plain} actions={[() => load(2, 'unique'), () => load(2, 'none'), () => setAug(aug.map((r) => [...r.slice(0, k), 0]))]} />
        <Section title={T.view}>
          <Segmented label={T.size} value={dim} onChange={setDim} options={[{ value: 2, label: '2 × 2' }, { value: 3, label: '3 × 3' }]} />
          <Segmented label={T.view} value={view} onChange={setView} options={[{ value: 'row', label: T.views.row }, { value: 'column', label: T.views.column }]} />
        </Section>
        <Section title={T.system}>
          <MatrixInput label="(A\mid\mathbf b) =" name={T.augmented} value={aug} onChange={setAug} cellLabel={(i, j) => T.cell(i + 1, j, k)} />
          <ul className="flex flex-col gap-2xs">
            {aug.map((row, i) => (
              <li key={i} className="math-scroll flex items-center gap-xs">
                {view === 'row' && <Swatch color={ROW_C[i]} />}
                <M>{eqTex(row)}</M>
              </li>
            ))}
          </ul>
          <Presets items={PRESETS[dim].map((p) => ({ name: T.presets[p.key], value: p.key }))} onPick={(key) => load(dim, key)} />
          <div>
            <Button size="sm" variant="ghost" onClick={() => setAug(aug.map((r) => [...r.slice(0, k), 0]))}>
              {T.zeroB}
            </Button>
          </div>
        </Section>
        <Section title={T.ranks}>
          <Stats cols={2}>
            <Stat label={`${T.rankName}(A)`}>{sol.rankA}</Stat>
            <Stat label={`${T.rankName}(A | b)`}>{sol.rankAb}</Stat>
            <Stat label={T.unknowns}>{k}</Stat>
            <Stat label="det A">{num(det(A))}</Stat>
          </Stats>
          <div className="flex flex-col gap-2xs">
            <span className="text-label text-muted-foreground">{T.table}</span>
            <ul className="flex flex-col gap-2xs">
              {CASES.map((c) => (
                <li key={c} aria-current={c === sol.kind || undefined} className={cn('math-scroll flex flex-col rounded-xs px-xs py-2xs', c === sol.kind ? 'bg-accent text-accent-foreground' : 'text-muted-foreground')}>
                  <M>{caseTex(c)}</M>
                  <span className={cn(c === sol.kind && 'font-semibold')}>{T.cases[c]}</span>
                </li>
              ))}
            </ul>
          </div>
          <p role="status" className="sr-only">
            {T.status(T.cases[sol.kind], sol.rankA, sol.rankAb)}
          </p>
        </Section>
        <Section title={T.solution}>
          {sol.kind === 'none' ? (
            <p className="text-muted-foreground">{view === 'column' ? T.closest : T.cases.none}</p>
          ) : everything ? (
            <p className="text-muted-foreground">{T.everything}</p>
          ) : (
            <div className="math-scroll">
              <M>{`\\mathbf x = ${vecTex(sol.x!)}${sol.nullBasis.map((n, i) => ` + ${'st'[i]}\\,${vecTex(n)}`).join('')}`}</M>
            </div>
          )}
        </Section>
      </Panel>
    </>
  )
}
