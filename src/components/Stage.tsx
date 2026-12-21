import { createContext, useLayoutEffect, useRef, type ReactNode, type RefObject } from 'react'
import * as THREE from 'three'
import { Canvas, useThree } from '@react-three/fiber'
import { OrbitControls, OrthographicCamera, PerspectiveCamera } from '@react-three/drei'
import type { V3 } from '@/lib/math'
import { FILL_LIGHT } from '@/lib/palette'
import { IDS, useIsDesktop } from '@/lib/a11y'

/** Stable DOM layer for drei <Html> labels (avoids Html re-targeting when R3F's event source connects). */
export const LabelLayer = createContext<RefObject<HTMLDivElement | null> | null>(null)

/** Width reserved by the floating control panel on the right (desktop); below md the panel is a bottom sheet instead. */
const PANEL = 366
const usePanelOffset = () => (useIsDesktop() ? PANEL : 0)

/** Shift the projection centre into the visible area left of the panel (works for both camera types). */
function PanelOffset() {
  const camera = useThree((s) => s.camera)
  const { width: w, height: h } = useThree((s) => s.size)
  const panel = usePanelOffset()
  useLayoutEffect(() => {
    const W = w + panel
    if (camera instanceof THREE.PerspectiveCamera) camera.aspect = W / h
    if (camera instanceof THREE.OrthographicCamera) Object.assign(camera, { left: -W / 2, right: W / 2, top: h / 2, bottom: -h / 2 })
    camera.setViewOffset(W, h, panel, 0, w, h)
    camera.updateProjectionMatrix()
  }, [camera, w, h, panel])
  return null
}

function OrthoCam({ extent }: { extent: number }) {
  const { width, height } = useThree((s) => s.size)
  const panel = usePanelOffset()
  return <OrthographicCamera makeDefault manual position={[0, 0, 50]} up={[0, 1, 0]} near={0.1} far={500} zoom={Math.max(20, Math.min(width - panel, height) / (2 * extent))} />
}

/** Fixed-coordinate plots share the stage bounds and the panel hint. */
export function PlotStage({ label, children }: { label: string; children: ReactNode }) {
  return <div className="absolute inset-y-0 left-0 flex items-center justify-center pb-14 max-md:bottom-[58%] max-md:pt-14 max-md:pb-0" style={{ right: usePanelOffset() }}>
    <svg viewBox="0 0 380 320" role="img" aria-label={label} aria-describedby={IDS.hint}
      className="h-full max-h-[660px] w-full max-w-[784px] font-mono tabular-nums" fontSize={14} fill="currentColor" textAnchor="middle">
      {children}
    </svg>
  </div>
}

/**
 * Unified render stage. dim=2 → orthographic top-down view of the xy-plane (pan/zoom);
 * dim=3 → perspective camera with z-up orbit controls.
 * Exposed as one image to assistive tech: `label` names it, the panel's hint describes the pointer interaction.
 * Below md it takes the top 42% of <main>, above the panel's bottom sheet.
 */
export function Stage({ dim, label, children, extent = 5, camPos = [7, -9, 6], target = [0, 0, 0], pan = true, frameloop }: {
  dim: 2 | 3
  /** What the scene shows, e.g. "2D view: grid and vectors transformed by A_t". */
  label: string
  children: ReactNode
  extent?: number
  camPos?: V3
  target?: V3
  pan?: boolean
  frameloop?: 'always' | 'demand'
}) {
  const layer = useRef<HTMLDivElement>(null)
  const panel = usePanelOffset()
  return (
    <>
      {/* Labels are clipped at the panel's left edge so none sit hidden underneath it. Duplicates of the panel's math, so hidden from AT. */}
      <div ref={layer} aria-hidden className="pointer-events-none absolute inset-y-0 left-0 z-[1] overflow-hidden max-md:bottom-[58%]" style={{ right: panel }} />
      <Canvas key={dim} frameloop={frameloop} dpr={[1, 2]} gl={{ antialias: true }} role="img" aria-label={label} aria-describedby={IDS.hint} className="!absolute inset-0 touch-none max-md:!h-[42%]">
        {dim === 2 ? (
          <>
            <OrthoCam extent={extent} />
            <OrbitControls makeDefault enableRotate={false} enablePan={pan} enableDamping screenSpacePanning />
          </>
        ) : (
          <>
            <PerspectiveCamera makeDefault manual position={camPos} up={[0, 0, 1]} fov={42} />
            <OrbitControls makeDefault enableDamping target={target} />
          </>
        )}
        <PanelOffset />
        <ambientLight intensity={0.7} />
        <directionalLight position={[4, -6, 10]} intensity={1.6} />
        <directionalLight position={[-6, 4, -3]} intensity={0.4} color={FILL_LIGHT} />
        <LabelLayer.Provider value={layer}>{children}</LabelLayer.Provider>
      </Canvas>
    </>
  )
}
