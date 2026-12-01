/**
 * Scene palette: semantic colours for the 3D / 2D plots and the small SVG charts in the panel.
 * three.js needs hex strings, so these stay JS constants; the UI chrome uses the CSS tokens in index.css.
 *
 * Checked with Machado (2009) protan/deutan/tritan simulation in OKLab:
 * - pos/neg (classes, det sign) and green/neg (fit vs. residual, residual vs. plain, -∇f vs. ∇f)
 *   stay ≥ 14 ΔE·100 apart under deuteranopia. neg is a deeper magenta and green a lighter mint
 *   for that reason (the earlier pink/emerald pair collapsed to 8.5 / 6.7).
 * - The UI accent (signal orange, --primary) is ≥ 8 apart from every scene colour and is never
 *   drawn in the scene, so a control's colour never implies a link to a scene element.
 * - i/j/k follow the universal x/y/z = red/green/blue convention. i/j overlap under deuteranopia,
 *   so basis vectors are always labelled (î, ĵ, k̂) rather than told apart by colour alone.
 */
export const C = {
  i: '#f87171',
  j: '#4ade80',
  k: '#60a5fa',
  /** positive class, det > 0 */
  pos: '#22d3ee',
  /** negative class, det < 0, gradient ascent, residual error */
  neg: '#e24ea0',
  /** the highlighted object: eigen-direction 1, descent path, support vectors, query */
  amber: '#fbbf24',
  violet: '#a78bfa',
  /** fitted value, -∇f, residual path, aligned state */
  green: '#51eead',
  white: '#f0eae6',
  /** grid after the linear map */
  warp: '#38bdf8',
  /** reference grid */
  grid: '#4d4642',
  /** secondary guides and their labels (8.5:1 on the stage) */
  guide: '#b1a9a4',
  /** de-emphasised arrows and drop lines (non-text) */
  dim: '#807974',
  /** ghosted start state */
  faint: '#5f5955',
  /** categorical series (GMM components, sandbox vectors); the 6th is neutral because no 6th hue survives CVD */
  palette: ['#22d3ee', '#e24ea0', '#fbbf24', '#a78bfa', '#4ade80', '#f0eae6'],
} as const

/** Sequential height ramp (indigo → cyan → lime → yellow): lightness rises monotonically, so it reads in greyscale too. */
export const RAMP = ['#1e1b4b', '#3730a3', '#0891b2', '#2dd4bf', '#a3e635', '#fde047'] as const

/** Cool fill light from below; gives surfaces a second shading direction. */
export const FILL_LIGHT = '#a78bfa'

/** Evenly spaced hues for identity-only colouring of many points (no semantic meaning). */
export const pointHue = (i: number, n: number) => `hsl(${Math.round((i / n) * 360)}, 85%, 62%)`

/** Translucent tint of a scene colour for HTML overlays (attention weights, chips). */
export const tint = (color: string, amount: number) => `color-mix(in oklab, ${color} ${Math.round(Math.max(0, Math.min(1, amount)) * 100)}%, transparent)`
