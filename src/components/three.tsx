import { useContext, useLayoutEffect, useMemo, useRef, type ReactNode, type RefObject } from 'react'
import * as THREE from 'three'
import { Html, Line } from '@react-three/drei'
import type { ThreeEvent } from '@react-three/fiber'
import type { V3 } from '@/lib/math'
import { C, RAMP as RAMP_HEX } from '@/lib/palette'
import { LabelLayer } from './Stage'

const Y = new THREE.Vector3(0, 1, 0)

export function Label({ position, children, color = C.white }: { position: V3; children: ReactNode; color?: string }) {
  const layer = useContext(LabelLayer)
  return (
    <Html position={position} center zIndexRange={[5, 0]} pointerEvents="none" portal={(layer ?? undefined) as RefObject<HTMLElement> | undefined}>
      <div className="tex-label" style={{ color }}>
        {children}
      </div>
    </Html>
  )
}

/** Fat-line arrow with an undistorted cone head. */
export function Arrow({ to, from = [0, 0, 0], color = C.white, width = 3, head = 0.22, label, opacity = 1, dashed = false }: {
  to: V3
  from?: V3
  color?: string
  width?: number
  head?: number
  label?: ReactNode
  opacity?: number
  dashed?: boolean
}) {
  const a = new THREE.Vector3(...from)
  const d = new THREE.Vector3(...to).sub(a)
  const len = d.length()
  if (len < 1e-6 || !Number.isFinite(len)) return null
  const dir = d.divideScalar(len)
  const h = Math.min(head, len * 0.45)
  const shaftEnd = a.clone().addScaledVector(dir, len - h * 0.9)
  const conePos = a.clone().addScaledVector(dir, len - h / 2)
  const q = new THREE.Quaternion().setFromUnitVectors(Y, dir)
  const lab = a.clone().addScaledVector(dir, len + 0.32)
  return (
    <group>
      <Line points={[from, shaftEnd.toArray()]} color={color} lineWidth={width} transparent opacity={opacity} dashed={dashed} dashSize={0.12} gapSize={0.08} />
      <mesh position={conePos} quaternion={q}>
        <coneGeometry args={[h * 0.4, h, 18]} />
        <meshBasicMaterial color={color} transparent opacity={opacity} />
      </mesh>
      {label && <Label position={lab.toArray() as V3} color={color}>{label}</Label>}
    </group>
  )
}

/** Fat line segments from a flat [x,y,z,…] pair list. */
export function Segs({ data, color = C.white, width = 1.5, opacity = 1, dashed = false }: { data: number[]; color?: string; width?: number; opacity?: number; dashed?: boolean }) {
  const pts = useMemo(() => {
    const out: V3[] = []
    for (let i = 0; i + 2 < data.length; i += 3) out.push([data[i], data[i + 1], data[i + 2]])
    return out
  }, [data])
  if (pts.length < 2) return null
  return <Line points={pts} segments color={color} lineWidth={width} transparent opacity={opacity} dashed={dashed} dashSize={0.1} gapSize={0.08} />
}

const gridGeo = (extent: number, step: number, z = 0) => {
  const p: number[] = []
  for (let v = -extent; v <= extent + 1e-9; v += step) p.push(v, -extent, z, v, extent, z, -extent, v, z, extent, v, z)
  return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
}

const latticeGeo = (n: number) => {
  const p: number[] = []
  for (let a = -n; a <= n; a++)
    for (let b = -n; b <= n; b++) p.push(-n, a, b, n, a, b, a, -n, b, a, n, b, a, b, -n, a, b, n)
  return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
}

/** xy-plane grid (2D) or cubic lattice (3D), optionally warped on the GPU by a linear map. */
export function Grid({ extent = 6, step = 1, color = C.grid, opacity = 0.55, matrix, lattice = false }: {
  extent?: number
  step?: number
  color?: string
  opacity?: number
  matrix?: THREE.Matrix4
  lattice?: boolean
}) {
  const geo = useMemo(() => (lattice ? latticeGeo(extent) : gridGeo(extent, step)), [extent, step, lattice])
  return (
    <group matrixAutoUpdate={false} matrix={matrix ?? new THREE.Matrix4()}>
      <lineSegments geometry={geo}>
        <lineBasicMaterial color={color} transparent opacity={opacity} depthWrite={false} />
      </lineSegments>
    </group>
  )
}

export function Axes({ extent = 6, dim = 2, opacity = 0.5 }: { extent?: number; dim?: 2 | 3; opacity?: number }) {
  const e = extent
  return (
    <group>
      <Line points={[[-e, 0, 0], [e, 0, 0]]} color={C.i} lineWidth={1} transparent opacity={opacity} />
      <Line points={[[0, -e, 0], [0, e, 0]]} color={C.j} lineWidth={1} transparent opacity={opacity} />
      {dim === 3 && <Line points={[[0, 0, -e], [0, 0, e]]} color={C.k} lineWidth={1} transparent opacity={opacity} />}
    </group>
  )
}

const RAMP = RAMP_HEX.map((c) => new THREE.Color(c))
export function ramp(t: number, out = new THREE.Color()) {
  const x = Math.min(0.9999, Math.max(0, t)) * (RAMP.length - 1)
  const i = Math.floor(x)
  return out.copy(RAMP[i]).lerp(RAMP[i + 1], x - i)
}

/** Height-field surface z = f(x, y) over [-range, range]², vertex-coloured by height. */
export function Surface({ f, range = 3, seg = 96, opacity = 0.92, wire = true, onClick, colorRange }: {
  f: (x: number, y: number) => number
  range?: number
  seg?: number
  opacity?: number
  wire?: boolean
  onClick?: (e: ThreeEvent<MouseEvent>) => void
  colorRange?: [number, number]
}) {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(2 * range, 2 * range, seg, seg)
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3))
    return g
  }, [range, seg])
  useLayoutEffect(() => {
    const p = geo.attributes.position as THREE.BufferAttribute
    const col = geo.attributes.color as THREE.BufferAttribute
    let lo = Infinity, hi = -Infinity
    for (let i = 0; i < p.count; i++) {
      const z = f(p.getX(i), p.getY(i))
      p.setZ(i, Number.isFinite(z) ? z : 0)
      lo = Math.min(lo, z)
      hi = Math.max(hi, z)
    }
    const [a, b] = colorRange ?? [lo, hi]
    const c = new THREE.Color()
    for (let i = 0; i < p.count; i++) {
      ramp((p.getZ(i) - a) / (b - a || 1), c)
      col.setXYZ(i, c.r, c.g, c.b)
    }
    p.needsUpdate = col.needsUpdate = true
    geo.computeVertexNormals()
    geo.computeBoundingSphere()
  }, [geo, f, colorRange])
  return (
    <group>
      <mesh geometry={geo} onClick={onClick}>
        <meshStandardMaterial vertexColors side={THREE.DoubleSide} transparent opacity={opacity} roughness={0.55} metalness={0.05} depthWrite={opacity > 0.5} />
      </mesh>
      {wire && (
        <mesh geometry={geo} raycast={() => null}>
          <meshBasicMaterial wireframe color={C.white} transparent opacity={0.05} depthWrite={false} />
        </mesh>
      )}
    </group>
  )
}

/** Instanced spheres; cheap enough to re-layout every frame for ~2k points. */
export function Dots({ pts, colors, r = 0.06, opacity = 1 }: { pts: V3[]; colors: THREE.ColorRepresentation | THREE.ColorRepresentation[]; r?: number; opacity?: number }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const cap = Math.max(256, Math.ceil(pts.length / 256) * 256)
  useLayoutEffect(() => {
    const m = ref.current
    if (!m) return
    const mat = new THREE.Matrix4()
    const c = new THREE.Color()
    pts.forEach((p, i) => {
      m.setMatrixAt(i, mat.makeTranslation(p[0], p[1], p[2]))
      m.setColorAt(i, c.set(Array.isArray(colors) ? colors[i] ?? C.white : colors))
    })
    m.count = pts.length
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
    m.computeBoundingSphere()
  })
  return (
    <instancedMesh key={cap} ref={ref} args={[undefined, undefined, cap]} raycast={() => null}>
      <sphereGeometry args={[r, 14, 10]} />
      <meshStandardMaterial roughness={0.35} transparent={opacity < 1} opacity={opacity} />
    </instancedMesh>
  )
}

/** Translucent flat quad spanned by u, v (scaled by size) around a centre. */
export function PlaneQuad({ u, v, center = [0, 0, 0], size = 3, color = C.violet, opacity = 0.16 }: { u: V3; v: V3; center?: V3; size?: number; color?: string; opacity?: number }) {
  const geo = useMemo(() => {
    const c = new THREE.Vector3(...center)
    const U = new THREE.Vector3(...u).multiplyScalar(size)
    const V = new THREE.Vector3(...v).multiplyScalar(size)
    const corners = [c.clone().sub(U).sub(V), c.clone().add(U).sub(V), c.clone().add(U).add(V), c.clone().sub(U).add(V)]
    const g = new THREE.BufferGeometry().setFromPoints(corners)
    g.setIndex([0, 1, 2, 0, 2, 3])
    return g
  }, [u, v, center, size])
  return (
    <mesh geometry={geo} raycast={() => null}>
      <meshBasicMaterial color={color} transparent opacity={opacity} side={THREE.DoubleSide} depthWrite={false} />
    </mesh>
  )
}

/** Invisible z=0 plane that reports pointer positions (for click-to-add / drag interactions). */
export function PointerPlane({ onDown, onMove, onUp, size = 40 }: { onDown?: (p: THREE.Vector3, e: ThreeEvent<PointerEvent>) => void; onMove?: (p: THREE.Vector3) => void; onUp?: () => void; size?: number }) {
  return (
    <mesh
      onPointerDown={(e) => {
        ;(e.target as Element).setPointerCapture?.(e.pointerId)
        onDown?.(e.point, e)
      }}
      onPointerMove={(e) => onMove?.(e.point)}
      onPointerUp={(e) => {
        ;(e.target as Element).releasePointerCapture?.(e.pointerId)
        onUp?.()
      }}
    >
      <planeGeometry args={[size, size]} />
      <meshBasicMaterial visible={false} />
    </mesh>
  )
}
