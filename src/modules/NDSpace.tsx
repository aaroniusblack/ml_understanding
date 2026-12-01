import { useMemo, useRef, useState, type ReactNode } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { Stage } from '@/components/Stage'
import { Axes, ramp } from '@/components/three'
import { M, Panel, Section, Segmented, SliderRow, Stat, Stats, Toggle } from '@/components/controls'
import { fmt, rng } from '@/lib/math'
import { prefersReducedMotion } from '@/lib/a11y'

type Shape = 'cube' | 'sphere'
type Mode = 'project' | 'slice'
interface Params { n: number; shape: Shape; mode: Mode; angles: number[]; slice: number[]; spin: boolean; persp: boolean }

let sprite: THREE.Texture | null = null
export function roundSprite() {
  if (sprite) return sprite
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')!
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  grad.addColorStop(0, '#fff')
  grad.addColorStop(0.6, '#fff')
  grad.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = grad
  g.fillRect(0, 0, 64, 64)
  return (sprite = new THREE.CanvasTexture(c))
}

/** Compose Givens rotations: for each extra axis k ≥ 3, rotate in planes (k−3 mod 3, k) and (k−2 mod 3, k). */
function rotation(n: number, angles: number[]): number[][] {
  const R = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => +(i === j)))
  const giv = (i: number, k: number, th: number) => {
    const [c, s] = [Math.cos(th), Math.sin(th)]
    for (let col = 0; col < n; col++) {
      const a = R[i][col], b = R[k][col]
      R[i][col] = c * a - s * b
      R[k][col] = s * a + c * b
    }
  }
  for (let k = 3; k < n; k++) {
    giv((k - 3) % 3, k, angles[2 * (k - 3)])
    giv((k - 2) % 3, k, angles[2 * (k - 3) + 1])
  }
  return R
}

const G = 42, L = 2.2, H = (2 * L) / G
const MAXN = 6

function NDScene({ p }: { p: Params }) {
  const P = useRef(p)
  P.current = p
  const time = useRef(0)
  const { n, shape, mode } = p

  const data = useMemo(() => {
    const r = rng(3)
    const verts: number[][] = []
    for (let v = 0; v < 1 << n; v++) verts.push(Array.from({ length: n }, (_, b) => (v >> b) & 1 ? 1 : -1))
    const edges: [number, number][] = []
    for (let v = 0; v < 1 << n; v++) for (let b = 0; b < n; b++) if (!((v >> b) & 1)) edges.push([v, v | (1 << b)])
    const sphere: number[][] = Array.from({ length: 3000 }, () => {
      const x = Array.from({ length: n }, () => r.n())
      const l = Math.hypot(...x)
      return x.map((a) => a / l)
    })
    const jitter = Float32Array.from({ length: (G + 1) ** 3 * 3 }, () => (r.u() - 0.5) * H)
    return { verts, edges, sphere, jitter }
  }, [n])

  const lines = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAXN * 2 ** (MAXN - 1) * 6), 3))
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(MAXN * 2 ** (MAXN - 1) * 6), 3))
    return g
  }, [])
  const pts = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((G + 1) ** 3 * 3), 3))
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array((G + 1) ** 3 * 3), 3))
    return g
  }, [])

  useFrame((_, dt) => {
    const q = P.current
    if (q.spin) time.current += dt
    const ang = q.angles.map((a, i) => a + time.current * (0.35 + 0.13 * i))
    const R = rotation(q.n, ang)
    const lp = lines.attributes.position as THREE.BufferAttribute
    const lc = lines.attributes.color as THREE.BufferAttribute
    const pp = pts.attributes.position as THREE.BufferAttribute
    const pc = pts.attributes.color as THREE.BufferAttribute
    const col = new THREE.Color()
    const D = Math.sqrt(q.n) + 1.4

    // y = R x, then a perspective divide by the combined "hidden depth" w of the extra coordinates
    const project = (x: number[]) => {
      const y = R.map((row) => row.reduce((s, a, j) => s + a * x[j], 0))
      const w = y.slice(3).reduce((s, v) => s + v, 0) / Math.sqrt(q.n - 3)
      if (q.persp) for (let j = 0; j < 3; j++) y[j] *= D / (D - w)
      return { y, w }
    }

    let np = 0
    if (q.mode === 'project') {
      const proj = q.shape === 'cube' ? data.verts.map(project) : []
      data.edges.forEach(([a, b], e) => {
        if (q.shape !== 'cube') return
        for (const [s, v] of [[0, a], [1, b]]) {
          const { y, w } = proj[v]
          lp.setXYZ(2 * e + s, y[0], y[1], y[2])
          ramp(0.5 + w / (2 * Math.sqrt(q.n)), col)
          lc.setXYZ(2 * e + s, col.r, col.g, col.b)
        }
      })
      lines.setDrawRange(0, q.shape === 'cube' ? data.edges.length * 2 : 0)
      const src = q.shape === 'cube' ? proj : data.sphere.map(project)
      for (const { y, w } of src) {
        pp.setXYZ(np, y[0], y[1], y[2])
        ramp(0.5 + w / (q.shape === 'cube' ? 2 * Math.sqrt(q.n) : 2), col)
        pc.setXYZ(np++, col.r, col.g, col.b)
      }
    } else {
      // Slice: rotated frame point y = (a, b, c, s₃ … s_{n−1}); original coords q = Rᵀ y.
      lines.setDrawRange(0, 0)
      const base = Array.from({ length: q.n }, (_, i) => R.slice(3).reduce((s, row, k) => s + row[i] * (q.slice[k] ?? 0), 0))
      const gn = Array.from({ length: q.n }, (_, i) => Math.hypot(R[0][i], R[1][i], R[2][i]))
      const s2 = q.slice.slice(0, q.n - 3).reduce((s, x) => s + x * x, 0)
      let idx = 0
      for (let ia = 0; ia <= G; ia++)
        for (let ib = 0; ib <= G; ib++)
          for (let ic = 0; ic <= G; ic++, idx++) {
            const a = -L + ia * H + data.jitter[idx * 3], b = -L + ib * H + data.jitter[idx * 3 + 1], c = -L + ic * H + data.jitter[idx * 3 + 2]
            if (q.shape === 'sphere') {
              const r = Math.sqrt(a * a + b * b + c * c + s2)
              if (r > 1 || r < 1 - H * 0.9) continue
              col.setRGB(0.5 + a / 2, 0.5 + b / 2, 0.6 + c / 2)
            } else {
              let face = -1, inside = true
              for (let i = 0; i < q.n && inside; i++) {
                const v = base[i] + R[0][i] * a + R[1][i] * b + R[2][i] * c
                if (Math.abs(v) > 1) inside = false
                else if (Math.abs(v) > 1 - H * 0.9 * gn[i]) face = 2 * i + (v > 0 ? 1 : 0)
              }
              if (!inside || face < 0) continue
              col.setHSL((face >> 1) / q.n, 0.75, face & 1 ? 0.62 : 0.45)
            }
            pp.setXYZ(np, a, b, c)
            pc.setXYZ(np++, col.r, col.g, col.b)
          }
    }
    pts.setDrawRange(0, np)
    lp.needsUpdate = lc.needsUpdate = pp.needsUpdate = pc.needsUpdate = true
    lines.computeBoundingSphere()
    pts.computeBoundingSphere()
  })

  const size = mode === 'slice' ? 0.1 : shape === 'cube' ? 0.14 : 0.05
  return (
    <group>
      <lineSegments geometry={lines}>
        <lineBasicMaterial vertexColors transparent opacity={0.9} />
      </lineSegments>
      <points geometry={pts}>
        <pointsMaterial size={size} vertexColors map={roundSprite()} alphaTest={0.35} transparent sizeAttenuation />
      </points>
    </group>
  )
}

export default function NDSpace({ selector }: { selector: ReactNode }) {
  const [n, setN] = useState(4)
  const [shape, setShape] = useState<Shape>('cube')
  const [mode, setMode] = useState<Mode>('project')
  const [angles, setAngles] = useState<number[]>(Array(2 * (MAXN - 3)).fill(0.3))
  const [slice, setSlice] = useState<number[]>(Array(MAXN - 3).fill(0))
  const [spin, setSpin] = useState(() => !prefersReducedMotion())
  const [persp, setPersp] = useState(true)
  const extra = Array.from({ length: n - 3 }, (_, k) => k + 3)
  const s2 = slice.slice(0, n - 3).reduce((s, x) => s + x * x, 0)

  return (
    <>
      <Stage dim={3} camPos={[4.5, -5.5, 3.5]} label={`${n}-dimensional ${shape === 'cube' ? 'hypercube' : 'hypersphere'} ${mode === 'project' ? 'projected' : 'sliced'} into 3D`}>
        <Axes dim={3} extent={2.6} opacity={0.25} />
        <NDScene p={{ n, shape, mode, angles, slice, spin, persp }} />
      </Stage>
      <Panel
        title="nD → 3D Projection & Slicing"
        formula={mode === 'project' ? 'y = R(\\theta)\\,x,\\quad (y_1,y_2,y_3)\\cdot\\tfrac{D}{D-w},\\ \\ w = \\tfrac{1}{\\sqrt{n-3}}\\textstyle\\sum_{k>3} y_k' : '\\{(a,b,c): R^\\top(a,b,c,s_4,\\dots,s_n)\\in \\mathcal{S}\\}'}
        hint="Hypercube faces are coloured by the coordinate axis they belong to"
      >
        <Section title="Space">{selector}</Section>
        <Section title="Object">
          <SliderRow label="Dimension n" value={n} min={4} max={MAXN} step={1} onChange={setN} format={(v) => `${v}D`} />
          <Segmented label="Shape" value={shape} onChange={setShape} options={[{ value: 'cube', label: 'Hypercube' }, { value: 'sphere', label: 'Hypersphere' }]} />
          <Segmented label="View" value={mode} onChange={setMode} options={[{ value: 'project', label: 'Projection' }, { value: 'slice', label: 'Slice' }]} />
          <Stats>
            {shape === 'cube' ? (
              <>
                <Stat label="vertices 2ⁿ">{2 ** n}</Stat>
                <Stat label="edges n·2ⁿ⁻¹">{n * 2 ** (n - 1)}</Stat>
              </>
            ) : (
              <Stat label="slice radius √(1−Σs²)" className="col-span-2">{s2 < 1 ? fmt(Math.sqrt(1 - s2), 3) : 'empty'}</Stat>
            )}
          </Stats>
        </Section>
        <Section title="Rotation in higher planes">
          <Toggle label="Auto-rotate" checked={spin} onChange={setSpin} />
          {mode === 'project' && <Toggle label="Perspective divide" checked={persp} onChange={setPersp} />}
          {extra.flatMap((k) =>
            [0, 1].map((h) => {
              const i = 2 * (k - 3) + h
              const axis = 'xyz'[(k - 3 + h) % 3]
              return <SliderRow key={i} label={<M>{`\\theta_{${axis}\\,x_{${k + 1}}}`}</M>} name={`Rotation angle in the ${axis}–x${k + 1} plane`} value={angles[i]} min={-Math.PI} max={Math.PI} onChange={(v) => setAngles(angles.map((a, j) => (j === i ? v : a)))} />
            }),
          )}
        </Section>
        {mode === 'slice' && (
          <Section title="Slice offsets">
            {extra.map((k) => (
              <SliderRow key={k} label={<M>{`s_{${k + 1}}\\;(x_{${k + 1}} = s)`}</M>} name={`Slice offset x${k + 1}`} value={slice[k - 3]} min={-1.5} max={1.5} onChange={(v) => setSlice(slice.map((a, j) => (j === k - 3 ? v : a)))} />
            ))}
            <p className="text-muted-foreground">
              We intersect the rotated object with the 3-flat where every extra coordinate is fixed. A 4-cube sliced through its centre along a long diagonal reveals an octahedron, and other angles give other polyhedra.
            </p>
          </Section>
        )}
      </Panel>
    </>
  )
}
