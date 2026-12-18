import { useState, type ReactNode } from 'react'
import { Line } from '@react-three/drei'
import { Stage } from '@/components/Stage'
import { Label } from '@/components/three'
import { Explainer, M, MatrixInput, Panel, Presets, Section, Segmented, SliderRow } from '@/components/controls'
import { num, transpose, type Mat, type V3 } from '@/lib/math'
import { canMultiply, entryTerms, layer, partialSum, product, shape } from '@/lib/products'
import { C } from '@/lib/palette'
import { useT } from '@/i18n'
import type { Dict } from '@/i18n/en'

type Order = 'AB' | 'AtB' | 'ABt' | 'BtAt'
type Read = 'entry' | 'layers'
type PresetKey = keyof Dict['sandbox']['product']['presets']

const ORDERS: { value: Order; tex: string; text: string }[] = [
  { value: 'AB', tex: 'AB', text: 'AB' },
  { value: 'AtB', tex: 'A^\\top B', text: 'AᵀB' },
  { value: 'ABt', tex: 'AB^\\top', text: 'ABᵀ' },
  { value: 'BtAt', tex: 'B^\\top A^\\top', text: 'BᵀAᵀ' },
]
const PRESETS: { key: PresetKey; A: Mat; B: Mat }[] = [
  { key: 'slide', A: [[1, 2], [0, 1]], B: [[3, 0], [1, 2]] },
  { key: 'rect', A: [[1, 2, 0], [0, 1, -1]], B: [[2, 1], [0, 1], [1, 3]] },
  { key: 'inner', A: [[1, 2, 3]], B: [[4], [0], [-1]] },
  { key: 'outer', A: [[1], [2], [3]], B: [[4, 0, -1]] },
]
const preset = (k: PresetKey) => PRESETS.find((p) => p.key === k)!

const par = (x: number) => (x < 0 ? `(${num(x)})` : num(x))
const texM = (A: Mat) => `\\begin{bmatrix}${A.map((r) => r.map(num).join(' & ')).join(' \\\\ ')}\\end{bmatrix}`
const resize = (A: Mat, rows: number, cols: number): Mat => Array.from({ length: rows }, (_, i) => Array.from({ length: cols }, (_, j) => A[i]?.[j] ?? +(i === j)))

const GAP = 0.35
const TILE = 0.9

function Tile({ at, v, max, onClick }: { at: [number, number]; v: number; max: number; onClick?: () => void }) {
  const a = max > 0 ? Math.abs(v) / max : 0
  return (
    <group position={[at[0], at[1], 0]}>
      <mesh onClick={onClick ? (e) => (e.stopPropagation(), onClick()) : undefined}>
        <planeGeometry args={[TILE, TILE]} />
        <meshBasicMaterial color={v >= 0 ? C.pos : C.neg} transparent opacity={0.08 + 0.42 * a} depthWrite={false} />
      </mesh>
      <Label position={[0, 0, 0.01]}>{num(v)}</Label>
    </group>
  )
}

/** Gold frame around the cell block [x0, x1] × [y0, y1]. */
function Frame({ x0, x1, y0, y1 }: { x0: number; x1: number; y0: number; y1: number }) {
  const p: V3[] = [[x0, y0, 0.02], [x1, y0, 0.02], [x1, y1, 0.02], [x0, y1, 0.02], [x0, y0, 0.02]]
  return <Line points={p} color={C.amber} lineWidth={3} />
}

/**
 * Falk scheme: left factor P (m×k) bottom left, right factor Q (k×l) top right, result bottom right.
 * Cell (i, r) of P sits at x = r − k + ½, y = −i − ½; cell (r, j) of Q at x = GAP + j + ½, y = GAP + k − r − ½.
 */
function Falk({ P, Q, names, result, frame, onPick }: {
  P: Mat
  Q: Mat
  names: [string, string, string]
  result: Mat | null
  frame: { row?: number; col?: number; pCol?: number; qRow?: number }
  onPick?: (i: number, j: number) => void
}) {
  const [m, k] = shape(P)
  const [kq, l] = shape(Q)
  const max = Math.max(1e-9, ...[...P.flat(), ...Q.flat(), ...(result?.flat() ?? [])].map(Math.abs))
  const cx = (GAP + l - k) / 2
  const cy = (GAP + kq - m) / 2
  const px = (r: number) => r - k + 0.5
  const qx = (j: number) => GAP + j + 0.5
  const ry = (i: number) => -i - 0.5
  const qy = (r: number) => GAP + kq - r - 0.5
  const h = 0.5
  return (
    <group position={[-cx, -cy, 0]}>
      {P.map((row, i) => row.map((v, r) => <Tile key={`p${i}${r}`} at={[px(r), ry(i)]} v={v} max={max} />))}
      {Q.map((row, r) => row.map((v, j) => <Tile key={`q${r}${j}`} at={[qx(j), qy(r)]} v={v} max={max} />))}
      {result?.map((row, i) => row.map((v, j) => <Tile key={`c${i}${j}`} at={[qx(j), ry(i)]} v={v} max={max} onClick={onPick && (() => onPick(i, j))} />))}
      <Label position={[-k / 2, -m - 0.35, 0]} color={C.guide}><M>{names[0]}</M></Label>
      <Label position={[GAP + l / 2, GAP + kq + 0.35, 0]} color={C.guide}><M>{names[1]}</M></Label>
      {result ? (
        <Label position={[GAP + l / 2, -m - 0.35, 0]} color={C.guide}><M>{names[2]}</M></Label>
      ) : (
        <Label position={[GAP + l / 2, -m / 2, 0]} color={C.neg}><M>{`${k} \\ne ${kq}`}</M></Label>
      )}
      {frame.row !== undefined && <Frame x0={-k} x1={0} y0={ry(frame.row) + h} y1={ry(frame.row) - h} />}
      {frame.col !== undefined && <Frame x0={qx(frame.col) - h} x1={qx(frame.col) + h} y0={GAP} y1={GAP + kq} />}
      {frame.row !== undefined && frame.col !== undefined && <Frame x0={qx(frame.col) - h} x1={qx(frame.col) + h} y0={ry(frame.row) + h} y1={ry(frame.row) - h} />}
      {frame.pCol !== undefined && <Frame x0={px(frame.pCol) - h} x1={px(frame.pCol) + h} y0={0} y1={-m} />}
      {frame.qRow !== undefined && <Frame x0={GAP} x1={GAP + l} y0={qy(frame.qRow) + h} y1={qy(frame.qRow) - h} />}
    </group>
  )
}

export default function SandboxProduct({ modeSwitch }: { modeSwitch: ReactNode }) {
  const t = useT()
  const P = t.sandbox.product
  const [A, setA] = useState<Mat>(preset('slide').A)
  const [B, setB] = useState<Mat>(preset('slide').B)
  const [order, setOrder] = useState<Order>('AB')
  const [read, setRead] = useState<Read>('entry')
  const [sel, setSel] = useState<[number, number]>([0, 0])
  const [layers, setLayers] = useState(0)

  const [m, k] = shape(A)
  const l = shape(B)[1]
  const resizeTo = (key: 'm' | 'k' | 'l', n: number) => {
    if (key === 'm') setA(resize(A, n, k))
    if (key === 'k') (setA(resize(A, m, n)), setB(resize(B, n, l)))
    if (key === 'l') setB(resize(B, k, n))
  }
  const load = (key: PresetKey, o: Order = 'AB', r: Read = 'entry') => {
    const p = preset(key)
    setA(p.A)
    setB(p.B)
    setOrder(o)
    setRead(r)
    setSel([0, 0])
    setLayers(0)
  }

  const At = transpose(A)
  const Bt = transpose(B)
  const pair: Record<Order, [Mat, Mat, string, string]> = {
    AB: [A, B, 'A', 'B'],
    AtB: [At, B, 'A^\\top', 'B'],
    ABt: [A, Bt, 'A', 'B^\\top'],
    BtAt: [Bt, At, 'B^\\top', 'A^\\top'],
  }
  const [L, R, ln, rn] = pair[order]
  const [lm, lk] = shape(L)
  const [rk, rl] = shape(R)
  const ok = canMultiply(L, R)
  const full = ok ? product(L, R) : null
  const i = Math.min(sel[0], lm - 1)
  const j = Math.min(sel[1], rl - 1)
  const s = Math.min(layers, lk)
  const shown = ok ? (read === 'entry' ? full : partialSum(L, R, s)) : null
  const tex = ORDERS.find((o) => o.value === order)!
  const sh = (a: number, b: number) => `${a}\\times ${b}`
  const shapeTex = `\\underset{${sh(lm, lk)}}{${ln}}\\;\\underset{${sh(rk, rl)}}{${rn}}${ok ? ` = \\underset{${sh(lm, rl)}}{${order === 'BtAt' ? '(AB)^\\top' : 'C'}}` : ''}`
  const terms = ok ? entryTerms(L, R, i, j) : []
  const entryTex = `c_{${i + 1}${j + 1}} = ${L[i].map((a, r) => `${par(a)}\\cdot ${par(R[r][j])}`).join(' + ')} = ${num(terms.reduce((x, y) => x + y, 0))}`
  const layerTex = ok
    ? Array.from({ length: s }, (_, r) => `\\underbrace{${texM(layer(L, R, r))}}_{r=${r + 1}}`).join(' + ')
    : ''
  const sumTex = `\\sum_{r=1}^{${s}} A_{:r}B_{r:} = ${s === 0 ? '\\mathbf 0' : texM(partialSum(L, R, s))}`

  return (
    <>
      <Stage dim={2} extent={4} pan={false} label={P.stage(tex.text)}>
        <Falk
          P={L}
          Q={R}
          names={[`${ln}\\;(${sh(lm, lk)})`, `${rn}\\;(${sh(rk, rl)})`, `${tex.tex}\\;(${sh(lm, rl)})`]}
          result={shown}
          frame={!ok ? {} : read === 'entry' ? { row: i, col: j } : s > 0 ? { pCol: s - 1, qRow: s - 1 } : {}}
          onPick={read === 'entry' ? (a, b) => setSel([a, b]) : undefined}
        />
      </Stage>
      <Panel title={t.app.titles.sandbox} formula={read === 'layers' ? 'AB = \\sum_{r=1}^{k} A_{:r}\\,B_{r:}' : 'c_{ij} = \\sum_{r=1}^{k} a_{ir}\\,b_{rj}'} hint={P.hint}>
        <Explainer
          id="sandbox-product"
          content={P.plain}
          actions={[() => load('slide'), () => load('rect', 'AtB'), () => load('rect', 'AB', 'layers')]}
        />
        <Section title={t.common.mode}>{modeSwitch}</Section>
        <Section title={P.factors}>
          <div className="grid grid-cols-3 gap-xs">
            {(['m', 'k', 'l'] as const).map((key) => (
              <div key={key} className="flex flex-col gap-2xs">
                <span aria-hidden className="text-label text-muted-foreground">
                  <M>{key}</M>
                </span>
                <Segmented label={P.shapeName[key]} value={{ m, k, l }[key]} onChange={(n) => resizeTo(key, n)} options={[1, 2, 3].map((n) => ({ value: n, label: String(n) }))} />
              </div>
            ))}
          </div>
          <MatrixInput label="A =" value={A} onChange={setA} />
          <MatrixInput label="B =" value={B} onChange={setB} />
          <Presets items={PRESETS.map((p) => ({ name: P.presets[p.key], value: p.key }))} onPick={(key) => load(key)} />
        </Section>
        <Section title={P.order}>
          <Segmented label={P.order} value={order} onChange={setOrder} options={ORDERS.map((o) => ({ value: o.value, label: o.text }))} />
          <div className="math-scroll">
            <M>{shapeTex}</M>
          </div>
          <p role="status" className="text-muted-foreground">
            {ok ? P.fits(lm, lk, rl) : P.clash(lk, rk)}
          </p>
        </Section>
        {ok && (
          <Section title={P.read}>
            <Segmented label={P.read} value={read} onChange={setRead} options={[{ value: 'entry', label: P.entry }, { value: 'layers', label: P.layers }]} />
            {read === 'entry' ? (
              <>
                <div className="grid grid-cols-2 gap-xs">
                  <div className="flex flex-col gap-2xs">
                    <span aria-hidden className="text-label text-muted-foreground">{P.row}</span>
                    <Segmented label={P.row} value={i} onChange={(a) => setSel([a, j])} options={Array.from({ length: lm }, (_, a) => ({ value: a, label: String(a + 1) }))} />
                  </div>
                  <div className="flex flex-col gap-2xs">
                    <span aria-hidden className="text-label text-muted-foreground">{P.column}</span>
                    <Segmented label={P.column} value={j} onChange={(b) => setSel([i, b])} options={Array.from({ length: rl }, (_, b) => ({ value: b, label: String(b + 1) }))} />
                  </div>
                </div>
                <div className="math-scroll">
                  <M>{entryTex}</M>
                </div>
                <span role="status" className="sr-only">
                  {P.entryStatus(i + 1, j + 1, num(full![i][j]))}
                </span>
              </>
            ) : (
              <>
                <SliderRow label={P.layerCount} name={P.layerName} value={s} min={0} max={lk} step={1} keyStep={1} onChange={setLayers} format={(v) => `${v} / ${lk}`} valueText={(v) => P.layerStatus(v, lk)} />
                {s > 0 && (
                  <div className="math-scroll">
                    <M>{layerTex}</M>
                  </div>
                )}
                <div className="math-scroll">
                  <M>{sumTex}</M>
                </div>
              </>
            )}
          </Section>
        )}
        {ok && (
          <Section title={P.result}>
            <div className="math-scroll">
              <M>{`${tex.tex} = ${texM(full!)}`}</M>
            </div>
          </Section>
        )}
      </Panel>
    </>
  )
}
