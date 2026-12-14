import { useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { Pause, Play, RotateCcw } from 'lucide-react'
import { Stage } from '@/components/Stage'
import { Axes } from '@/components/three'
import { Explainer, Panel, PlayBar, Section, Segmented, SliderRow, Stat, Stats, Tx } from '@/components/controls'
import { Button } from '@/components/ui/button'
import { makeDataset, type DatasetName } from '@/lib/data'
import { createMLP, forward, trainStep, type MLP } from '@/lib/mlp'
import { isoLines } from '@/lib/contour'
import { C } from '@/lib/palette'
import { prefersReducedMotion } from '@/lib/a11y'
import { useT } from '@/i18n'

const R = 3.2 // input range
const G = 36 // sheet resolution
const IN = 0.72 // input-plane display scale
const HID = 2.2 // hidden-space display scale (tanh ∈ (−1,1))
const ARCH = { '2-3-1': [2, 3, 1], '2-8-3-1': [2, 8, 3, 1] } as const
type Arch = keyof typeof ARCH
interface TrainStats { epoch: number; loss: number; acc: number }

/** Input point → display position, morphing from the input plane (t=0) to last-hidden-layer space (t=1). */
function morph(net: MLP, x: number, y: number, t: number, out: THREE.Vector3) {
  const acts = forward(net, [x, y])
  const h = acts[acts.length - 2]
  out.set((1 - t) * x * IN + t * h[0] * HID, (1 - t) * y * IN + t * h[1] * HID, t * h[2] * HID)
  return acts[acts.length - 1][0]
}

function NNScene({ net, data, t, playing, lr, onStats }: { net: RefObject<MLP>; data: { X: number[][]; y01: number[] }; t: number; playing: boolean; lr: number; onStats: (s: TrainStats) => void }) {
  const P = useRef({ t, playing, lr })
  P.current = { t, playing, lr }
  const frame = useRef(0)
  const drawn = useRef({ t: -1, net: null as MLP | null, step: -1 })
  const loss = useRef(NaN)

  const { sheet, lines, boundary, dots, plane } = useMemo(() => {
    const pos = new THREE.BufferAttribute(new Float32Array((G + 1) ** 2 * 3), 3)
    const col = new THREE.BufferAttribute(new Float32Array((G + 1) ** 2 * 3), 3)
    const tri: number[] = [], seg: number[] = []
    const id = (i: number, j: number) => j * (G + 1) + i
    for (let j = 0; j < G; j++)
      for (let i = 0; i < G; i++) tri.push(id(i, j), id(i + 1, j), id(i + 1, j + 1), id(i, j), id(i + 1, j + 1), id(i, j + 1))
    for (let k = 0; k <= G; k += 4)
      for (let m = 0; m < G; m++) seg.push(id(k, m), id(k, m + 1), id(m, k), id(m + 1, k))
    const sheet = new THREE.BufferGeometry().setAttribute('position', pos).setAttribute('color', col).setIndex(tri)
    const lines = new THREE.BufferGeometry().setAttribute('position', pos).setIndex(seg)
    const boundary = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(G * G * 12), 3))
    const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.055, 12, 8), new THREE.MeshStandardMaterial({ roughness: 0.4 }), data.X.length)
    data.y01.forEach((l, i) => dots.setColorAt(i, new THREE.Color(l ? C.pos : C.neg)))
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), new THREE.MeshBasicMaterial({ color: C.amber, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false }))
    return { sheet, lines, boundary, dots, plane }
  }, [data])

  useFrame(() => {
    const n = net.current
    const { t, playing, lr } = P.current
    if (playing) for (let k = 0; k < 2; k++) loss.current = trainStep(n, data.X, data.y01, lr)
    const d = drawn.current
    if (d.t === t && d.net === n && d.step === n.t) return // nothing changed since last frame
    drawn.current = { t, net: n, step: n.t }
    const v = new THREE.Vector3()
    const pos = sheet.attributes.position as THREE.BufferAttribute
    const col = sheet.attributes.color as THREE.BufferAttribute
    const [cp, cn, c] = [new THREE.Color(C.pos), new THREE.Color(C.neg), new THREE.Color()]
    const vals = new Float64Array((G + 1) ** 2)
    for (let j = 0; j <= G; j++)
      for (let i = 0; i <= G; i++) {
        const k = j * (G + 1) + i
        const p = morph(n, -R + (2 * R * i) / G, -R + (2 * R * j) / G, t, v)
        pos.setXYZ(k, v.x, v.y, v.z)
        vals[k] = p - 0.5
        c.copy(cn).lerp(cp, 1 / (1 + Math.exp(-12 * (p - 0.5)))).multiplyScalar(0.35 + 0.4 * Math.abs(2 * p - 1))
        col.setXYZ(k, c.r, c.g, c.b)
      }
    pos.needsUpdate = col.needsUpdate = true
    sheet.computeVertexNormals()
    sheet.computeBoundingSphere()

    // Decision boundary p = ½, traced in input space then pushed through the same morph.
    const iso = isoLines({ vals, n: G, x0: -R, x1: R, y0: -R, y1: R }, 0)
    const bp = boundary.attributes.position as THREE.BufferAttribute
    const cnt = Math.min(iso.length / 3, bp.count)
    for (let k = 0; k < cnt; k++) {
      morph(n, iso[3 * k], iso[3 * k + 1], t, v)
      bp.setXYZ(k, v.x, v.y, v.z + 0.01)
    }
    boundary.setDrawRange(0, cnt)
    bp.needsUpdate = true
    boundary.computeBoundingSphere()

    const m = new THREE.Matrix4()
    data.X.forEach(([x, y], i) => {
      morph(n, x, y, t, v)
      dots.setMatrixAt(i, m.makeTranslation(v.x, v.y, v.z + 0.02))
    })
    dots.instanceMatrix.needsUpdate = true
    dots.computeBoundingSphere()

    // Output layer: σ(wᵀh + b) = ½ is a plane in hidden space.
    const L = n.W.length - 1
    const w = new THREE.Vector3(n.W[L][0], n.W[L][1], n.W[L][2])
    const wl = w.length()
    plane.visible = t > 0.6 && wl > 1e-6
    if (plane.visible) {
      w.divideScalar(wl)
      plane.position.copy(w).multiplyScalar((-n.b[L][0] / wl) * HID)
      plane.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), w)
      ;(plane.material as THREE.MeshBasicMaterial).opacity = 0.32 * ((t - 0.6) / 0.4)
    }

    if (++frame.current % 10 === 0 || !playing) {
      let correct = 0
      data.X.forEach((x, i) => (correct += +((forward(n, x).at(-1)![0] > 0.5) === !!data.y01[i])))
      onStats({ epoch: n.t, loss: loss.current, acc: correct / data.X.length })
    }
  })

  return (
    <group>
      <mesh geometry={sheet}>
        <meshStandardMaterial vertexColors side={THREE.DoubleSide} transparent opacity={0.6} roughness={0.7} depthWrite={false} />
      </mesh>
      <lineSegments geometry={lines}>
        <lineBasicMaterial color={C.white} transparent opacity={0.18} />
      </lineSegments>
      <lineSegments geometry={boundary}>
        <lineBasicMaterial color={C.amber} />
      </lineSegments>
      <primitive object={dots} />
      <primitive object={plane} />
    </group>
  )
}

export default function NeuralNet() {
  const tr = useT()
  const T = tr.nn
  const [ds, setDs] = useState<DatasetName>('circles')
  const [arch, setArch] = useState<Arch>('2-3-1')
  const [seed, setSeed] = useState(1)
  const [lr, setLr] = useState(-1.5)
  const [playing, setPlaying] = useState(() => !prefersReducedMotion())
  const [t, setT] = useState(0.0)
  const [stats, setStats] = useState<TrainStats>({ epoch: 0, loss: NaN, acc: 0 })
  const data = useMemo(() => {
    const d = makeDataset(ds, 220, ds === 'spiral' ? 0.08 : 0.15, 11)
    return { X: d.X, y01: d.y.map((v) => (v > 0 ? 1 : 0)) }
  }, [ds])
  const net = useRef<MLP>(createMLP([...ARCH[arch]], seed))
  useEffect(() => {
    net.current = createMLP([...ARCH[arch]], seed)
  }, [arch, seed, ds])

  return (
    <>
      <Stage dim={3} camPos={[6, -8.5, 6.5]} label={T.stage}>
        <Axes dim={3} extent={2.6} opacity={0.2} />
        <NNScene net={net} data={data} t={t} playing={playing} lr={10 ** lr} onStats={setStats} />
      </Stage>
      <Panel title={T.title} formula="\mathbf{h} = \tanh(W\mathbf{x}+\mathbf{b}) \in (-1,1)^3,\qquad \hat{y} = \sigma(\mathbf{w}^\top\mathbf{h} + b_{\text{out}})" hint={T.hint}>
        <Explainer
          id="nn"
          content={T.plain}
          actions={[
            undefined,
            // XOR, 2-3-1, seed 1, η = 10^-1.5 stalls near 79 %; seeds 2 and 3 (two re-inits) reach 79 % and 99 %.
            () => {
              setDs('xor')
              setArch('2-3-1')
              setSeed(1)
              setLr(-1.5)
              net.current = createMLP([...ARCH['2-3-1']], 1)
              setPlaying(true)
            },
          ]}
        />
        <Section title={T.task}>
          <Segmented label={tr.common.dataset} value={ds} onChange={setDs} options={(['circles', 'moons', 'xor', 'spiral'] as const).map((d) => ({ value: d, label: tr.common.datasets[d] }))} />
          <Segmented label={T.architecture} value={arch} onChange={setArch} options={[{ value: '2-3-1', label: '2 → 3 → 1' }, { value: '2-8-3-1', label: '2 → 8 → 3 → 1' }]} />
        </Section>
        <Section title={T.training}>
          <div className="flex gap-xs">
            <Button variant="default" onClick={() => setPlaying(!playing)}>{playing ? <Pause /> : <Play />}{playing ? tr.common.pause : T.train}</Button>
            <Button onClick={() => setSeed(seed + 1)}><RotateCcw />{T.reinit}</Button>
          </div>
          <SliderRow label={<Tx>{tr.common.learningRate}</Tx>} name={tr.common.learningRateName} value={lr} min={-3} max={-0.5} onChange={setLr} format={(v) => (10 ** v).toPrecision(2)} />
          <Stats cols={3}>
            <Stat label={T.step}>{stats.epoch}</Stat>
            <Stat label={T.loss}>{Number.isFinite(stats.loss) ? stats.loss.toFixed(3) : '—'}</Stat>
            <Stat label={T.accuracy}>{(stats.acc * 100).toFixed(0)}%</Stat>
          </Stats>
        </Section>
        <Section title={T.morph}>
          <PlayBar t={t} onChange={setT} label="t" name={T.morphName} duration={2.5} />
          <p className="text-muted-foreground">
            <Tx>{T.explain}</Tx>
          </p>
        </Section>
      </Panel>
    </>
  )
}
