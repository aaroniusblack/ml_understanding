import { useSyncExternalStore } from 'react'

/** Live `matchMedia` subscription (client-only app, so no SSR fallback needed). */
export function useMediaQuery(query: string) {
  return useSyncExternalStore(
    (cb) => {
      const m = matchMedia(query)
      m.addEventListener('change', cb)
      return () => m.removeEventListener('change', cb)
    },
    () => matchMedia(query).matches,
  )
}

/** Tailwind's `md` breakpoint: side nav + floating panel above it, drawer + bottom sheet below. */
export const DESKTOP_QUERY = '(min-width: 48rem)'
export const useIsDesktop = () => useMediaQuery(DESKTOP_QUERY)

const REDUCED_QUERY = '(prefers-reduced-motion: reduce)'
/** One-shot read, for initial state (autoplay / auto-rotate defaults). */
export const prefersReducedMotion = () => typeof matchMedia !== 'undefined' && matchMedia(REDUCED_QUERY).matches
export const useReducedMotion = () => useMediaQuery(REDUCED_QUERY)

/**
 * Focus hand-off for route changes: App flags a user navigation, and the next Panel to mount
 * moves focus to its heading. Initial load and in-module remounts (e.g. 2D → nD) never set the flag.
 */
export const routeFocus = { pending: false }

/** Ids shared between the Panel and the Stage (only one module is mounted at a time). */
export const IDS = { panel: 'controls', panelTitle: 'controls-title', hint: 'stage-hint' } as const
