import { useEffect, useMemo, useState, type ReactNode } from 'react'
import * as THREE from 'three'
import { Line } from '@react-three/drei'
import { Eraser, Plus, Shuffle } from 'lucide-react'
import { Stage } from '@/components/Stage'
import { Arrow, Dots, PointerPlane, Segs, Surface } from '@/components/three'
import { Explainer, M, MatrixInput, Panel, PlayBar, Section, Segmented, SliderRow, Stat, Stats, Swatch, Tx } from '@/components/controls'
import { Button } from '@/components/ui/button'
import { makeDataset, type DatasetName, type P2 } from '@/lib/data'
import { isoLines, sampleGrid } from '@/lib/contour'
import { linear, rbf, trainSVM } from '@/lib/svm'
import { fmt, norm, type V3 } from '@/lib/math'
import { C } from '@/lib/palette'
import { useT } from '@/i18n'

const E = 4.5
const LIFT = 0.35
const cls = (l: number) => (l > 0 ? C.pos : C.neg)

function Rings({ pts }: { pts: V3[] }) {
  return pts.map((p, i) => (
    <mesh key={i} position={p}>
      <ringGeometry args={[0.13, 0.17, 28]} />
      <meshBasicMaterial color={C.amber} side={THREE.DoubleSide} />
    </mesh>
  ))
}

/** Background tint by the sign/magnitude of the decision function. */
function DecisionField({ f }: { f: (x: number[]) => number }) {
  const tex = useMemo(() => {
    const n = 96
    const data = new Uint8Array(n * n * 4)
    const [p, q] = [new THREE.Color(C.pos), new THREE.Color(C.neg)]
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const v = f([-E + (2 * E * (i + 0.5)) / n, -E + (2 * E * (j + 0.5)) / n])
        const c = v > 0 ? p : q
        data.set([c.r * 255, c.g * 255, c.b * 255, 255 * (0.06 + 0.16 * Math.min(1, Math.abs(v)))], (j * n + i) * 4)
      }
    const t = new THREE.DataTexture(data, n, n)
    t.magFilter = t.minFilter = THREE.LinearFilter
    t.needsUpdate = true
    return t
  }, [f])
  useEffect(() => () => tex.dispose(), [tex])
  return (
    <mesh position={[0, 0, -0.01]} raycast={() => null}>
      <planeGeometry args={[2 * E, 2 * E]} />
      <meshBasicMaterial map={tex} transparent depthWrite={false} />
    </mesh>
  )
}

function MarginView({ modeSwitch }: { modeSwitch: ReactNode }) {
  const t = useT()
  const T = t.svm
  const [ds, setDs] = useState<DatasetName>('blobs')
  const [pts, setPts] = useState(() => makeDataset('blobs', 50, 0.1, 3))
  const [kernel, setKernel] = useState<'linear' | 'rbf'>('linear')
  const [gamma, setGamma] = useState(0.6)
  const [logC, setLogC] = useState(1)
  const [addCls, setAddCls] = useState(1)
  const [newPt, setNewPt] = useState<P2>([1, 1])
  const [added, setAdded] = useState('')
  const model = useMemo(() => trainSVM(pts.X, pts.y, 10 ** logC, kernel === 'linear' ? linear : rbf(gamma)), [pts, logC, kernel, gamma])
  const iso = useMemo(() => {
    const g = sampleGrid((x, y) => model.f([x, y]), -E, E, -E, E, 90)
    return [-1, 0, 1].map((c) => isoLines(g, c, 0.01))
  }, [model])
  const acc = pts.y.filter((l, i) => Math.sign(model.f(pts.X[i])) === l).length / Math.max(1, pts.y.length)
  const wn = norm(model.w)
  const p0: P2 = [(-model.b * model.w[0]) / wn ** 2, (-model.b * model.w[1]) / wn ** 2]
  /** Shared by canvas clicks and the keyboard "Add point" control; announces the result politely. */
  const addPoint = (x: number, y: number) => {
    const p: P2 = [Math.max(-E, Math.min(E, x)), Math.max(-E, Math.min(E, y))]
    setPts({ X: [...pts.X, p], y: [...pts.y, addCls] })
    setAdded(T.added(fmt(p[0]), fmt(p[1]), addCls > 0 ? '+1' : '−1', pts.X.length + 1))
  }
  const load = (d: DatasetName) => (setDs(d), setPts(makeDataset(d, d === 'blobs' ? 50 : 80, d === 'blobs' ? 0.1 : 0.15, Math.floor(Math.random() * 1e5))))

  return (
    <>
      <Stage dim={2} extent={4.6} pan={false} label={T.stage(pts.X.length)}>
        <DecisionField f={model.f} />
        <Segs data={iso[1]} color={C.white} width={2.5} />
        <Segs data={iso[0]} color={C.neg} width={1.5} dashed opacity={0.8} />
        <Segs data={iso[2]} color={C.pos} width={1.5} dashed opacity={0.8} />
        <Dots pts={pts.X.map(([x, y]) => [x, y, 0.02] as V3)} colors={pts.y.map(cls)} r={0.09} />
        <Rings pts={model.sv.map((i) => [pts.X[i][0], pts.X[i][1], 0.03] as V3)} />
        {kernel === 'linear' && wn > 1e-6 && Math.hypot(...p0) < E && <Arrow from={[p0[0], p0[1], 0.02]} to={[p0[0] + model.w[0] / wn, p0[1] + model.w[1] / wn, 0.02]} color={C.amber} width={3} label={<M>{'\\mathbf{w}'}</M>} />}
        <PointerPlane onDown={(p) => addPoint(p.x, p.y)} />
      </Stage>
      <Panel title={t.app.titles.svm} formula={T.formula} hint={T.hint}>
        <Explainer id="svm" content={T.plain} actions={[undefined, undefined, () => (load('circles'), setKernel('linear'), setLogC(1))]} />
        <Section title={t.common.mode}>{modeSwitch}</Section>
        <Section title={t.common.data} aside={<div className="flex gap-2xs"><Button size="sm" variant="ghost" onClick={() => load(ds)}><Shuffle />{t.common.new}</Button><Button size="sm" variant="ghost" onClick={() => setPts({ X: [], y: [] })}><Eraser />{t.common.clear}</Button></div>}>
          <Segmented label={t.common.dataset} value={ds} onChange={load} options={(['blobs', 'moons', 'circles', 'xor'] as const).map((d) => ({ value: d, label: t.common.datasets[d] }))} />
          <Segmented label={T.newClass} value={addCls} onChange={setAddCls} options={[{ value: 1, label: <><Swatch color={C.pos} />{T.addClass('+1')}</> }, { value: -1, label: <><Swatch color={C.neg} />{T.addClass('−1')}</> }]} />
          <div className="flex items-center gap-xs">
            <div className="min-w-0 flex-1">
              <MatrixInput label="\mathbf{x} =" name={T.newPoint} value={[newPt]} onChange={([[x, y]]) => setNewPt([x, y])} cellLabel={(_, j) => T.newPointCell(j ? 'y' : 'x')} />
            </div>
            <Button size="sm" onClick={() => addPoint(...newPt)}>
              <Plus />
              {T.addPoint}
            </Button>
          </div>
          <span role="status" className="sr-only">
            {added}
          </span>
        </Section>
        <Section title={T.model}>
          <Segmented label={T.kernel} value={kernel} onChange={setKernel} options={[{ value: 'linear', label: T.linear }, { value: 'rbf', label: T.rbf }]} />
          <SliderRow label={<Tx>{T.softMargin}</Tx>} name={T.softMarginName} value={logC} min={-1.5} max={2} onChange={setLogC} format={(v) => (10 ** v).toPrecision(2)} />
          {kernel === 'rbf' && <SliderRow label={<M>{'\\gamma\\ \\ (K=e^{-\\gamma\\|\\mathbf{x}-\\mathbf{x}\'\\|^2})'}</M>} name={T.gammaName} value={gamma} min={0.05} max={3} onChange={setGamma} />}
          <Stats cols={3}>
            <Stat label={T.supportVecs}>{model.sv.length}</Stat>
            <Stat label={T.trainAcc}>{(acc * 100).toFixed(0)}%</Stat>
            <Stat label={T.margin}>{kernel === 'linear' && wn > 1e-6 ? fmt(2 / wn) : '—'}</Stat>
          </Stats>
          <p className="text-muted-foreground">
            <Tx>{T.explain}</Tx>
          </p>
        </Section>
      </Panel>
    </>
  )
}

function KernelView({ modeSwitch }: { modeSwitch: ReactNode }) {
  const tr = useT()
  const T = tr.svm
  const [t, setT] = useState(0)
  const [logC, setLogC] = useState(1)
  const [seed, setSeed] = useState(5)
  const data = useMemo(() => makeDataset('circles', 90, 0.18, seed), [seed])
  const phi = (p: P2) => [p[0], p[1], p[0] ** 2 + p[1] ** 2]
  const model = useMemo(() => trainSVM(data.X.map(phi), data.y, 10 ** logC, linear), [data, logC])
  const [w1, w2, w3] = model.w
  const lifted = data.X.map((p): V3 => [p[0], p[1], t * LIFT * (p[0] ** 2 + p[1] ** 2)])
  // w·φ + b = 0 with φ₃ = x²+y² ⇒ circle: centre −(w₁,w₂)/(2w₃), r² = (w₁²+w₂²)/(4w₃²) − b/w₃
  const cx = -w1 / (2 * w3), cy = -w2 / (2 * w3)
  const r2 = (w1 ** 2 + w2 ** 2) / (4 * w3 ** 2) - model.b / w3
  const circle = (lift: number): V3[] =>
    Array.from({ length: 97 }, (_, k) => {
      const a = (2 * Math.PI * k) / 96
      const x = cx + Math.sqrt(r2) * Math.cos(a), y = cy + Math.sqrt(r2) * Math.sin(a)
      return [x, y, lift * LIFT * (x * x + y * y) + 0.01]
    })
  const plane = useMemo(() => (x: number, y: number) => (-LIFT * (w1 * x + w2 * y + model.b)) / w3, [w1, w2, w3, model.b])
  const fade = t ** 3
  const ok = Math.abs(w3) > 1e-6 && r2 > 0

  return (
    <>
      <Stage dim={3} camPos={[7, -9, 6]} target={[0, 0, 0.8]} label={T.kernelStage}>
        <Surface f={(x, y) => t * LIFT * (x * x + y * y) - 0.02} range={3.2} seg={48} opacity={0.12} wire={false} />
        <Dots pts={lifted} colors={data.y.map(cls)} r={0.08} />
        {model.sv.map((i) => (
          <mesh key={i} position={lifted[i]}>
            <sphereGeometry args={[0.15, 16, 12]} />
            <meshBasicMaterial color={C.amber} transparent opacity={0.35} depthWrite={false} />
          </mesh>
        ))}
        {ok && <Line points={circle(0).map(([x, y]): V3 => [x, y, 0.01])} color={C.white} lineWidth={2.5} />}
        {ok && t > 0.05 && <Line points={circle(t)} color={C.amber} lineWidth={2.5} />}
        {ok && fade > 0.02 && (
          <group>
            <Surface f={plane} range={3} seg={2} opacity={0.3 * fade} wire={false} colorRange={[-100, 100]} />
          </group>
        )}
      </Stage>
      <Panel title={T.kernelTitle} formula="\varphi(x_1,x_2) = (x_1,\,x_2,\,x_1^2+x_2^2),\quad K(\mathbf{x},\mathbf{x}') = \mathbf{x}^\top\mathbf{x}' + \|\mathbf{x}\|^2\|\mathbf{x}'\|^2" hint={T.kernelHint}>
        <Explainer id="svm-kernel" content={T.kernelPlain} actions={[undefined, () => setLogC(-1)]} />
        <Section title={tr.common.mode}>{modeSwitch}</Section>
        <Section title={T.lift} aside={<Button size="sm" variant="ghost" onClick={() => setSeed(seed + 1)}><Shuffle />{tr.common.new}</Button>}>
          <PlayBar t={t} onChange={setT} label="\mathbf{x}\to\varphi(\mathbf{x})" name={T.liftName} duration={2.5} />
          <SliderRow label={<Tx>{T.softMargin}</Tx>} name={T.softMarginName} value={logC} min={-1} max={2} onChange={setLogC} format={(v) => (10 ** v).toPrecision(2)} />
        </Section>
        <Section title={T.linear3}>
          <div className="math-scroll">
            <M>{`\\mathbf{w} = (${model.w.map((v) => fmt(v)).join(', ')}),\\; b = ${fmt(model.b)}`}</M>
          </div>
          {ok && (
            <div className="math-scroll">
              <M>{`\\text{${T.boundary2d}} (x_1-${fmt(cx)})^2 + (x_2-${fmt(cy)})^2 = ${fmt(Math.sqrt(r2))}^2`}</M>
            </div>
          )}
          <Stats>
            <Stat label={T.supportVecs}>{model.sv.length}</Stat>
            <Stat label={T.trainAcc}>{((data.y.filter((l, i) => Math.sign(model.f(phi(data.X[i]))) === l).length / data.y.length) * 100).toFixed(0)}%</Stat>
          </Stats>
          <p className="text-muted-foreground">
            <Tx>{T.kernelExplain}</Tx>
          </p>
        </Section>
      </Panel>
    </>
  )
}

export default function SVM() {
  const t = useT()
  const [mode, setMode] = useState<'margin' | 'kernel'>('margin')
  const modeSwitch = <Segmented label={t.common.mode} value={mode} onChange={setMode} options={[{ value: 'margin', label: t.svm.modes.margin }, { value: 'kernel', label: t.svm.modes.kernel }]} />
  return mode === 'margin' ? <MarginView modeSwitch={modeSwitch} /> : <KernelView modeSwitch={modeSwitch} />
}
