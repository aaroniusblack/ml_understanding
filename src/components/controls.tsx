import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { animate, motion, type AnimationPlaybackControls } from 'framer-motion'
import katex from 'katex'
import { ChevronDown, Pause, Play } from 'lucide-react'
import { Slider } from './ui/slider'
import { Switch } from './ui/switch'
import { Button } from './ui/button'
import { cn } from '@/lib/utils'
import { fmt, parseExpr, type Mat } from '@/lib/math'
import { IDS, routeFocus, useReducedMotion } from '@/lib/a11y'
import { useT } from '@/i18n'
import type { Explain } from '@/i18n/en'

/**
 * Rendered with the app's own KaTeX so the markup matches the loaded `katex/dist/katex.min.css`.
 * (react-katex bundles KaTeX 0.16, whose class names such as `.base` no longer exist in the 0.19 stylesheet,
 * so inline formulas lost `white-space: nowrap` and broke mid-symbol.)
 */
function Katex({ math, display = false }: { math: string; display?: boolean }) {
  const html = useMemo(() => katex.renderToString(math, { displayMode: display, throwOnError: false }), [math, display])
  return display ? <div dangerouslySetInnerHTML={{ __html: html }} /> : <span dangerouslySetInnerHTML={{ __html: html }} />
}
export const M = ({ children }: { children: string }) => <Katex math={children} />
export const MB = ({ children }: { children: string }) => <Katex math={children} display />

/** Translated prose with inline math between `$…$` and terms between `**…**` (the dictionary convention). */
export function Tx({ children }: { children: string }) {
  return children.split('$').map((s, i) =>
    i % 2 ? (
      <M key={i}>{s}</M>
    ) : (
      s.split('**').map((w, j) => (j % 2 ? <strong key={`${i}-${j}`} className="font-semibold text-foreground">{w}</strong> : w))
    ),
  )
}

const explainKey = (id: string) => `vsl-explain-${id}`
const readOpen = (id: string) => {
  try {
    return localStorage.getItem(explainKey(id)) !== '0' // first visit: open
  } catch {
    return true
  }
}

/**
 * "In plain words" section at the top of a panel. Open on a module's first visit; the state is saved per module.
 * `actions[i]` wires the optional button of experiment i to the scene.
 */
export function Explainer({ id, content, actions = [] }: { id: string; content: Explain; actions?: ((() => void) | undefined)[] }) {
  const t = useT()
  const L = t.common.explain
  const [open, setOpen] = useState(() => readOpen(id))
  const bodyId = useId()
  const toggle = () => {
    setOpen(!open)
    try {
      localStorage.setItem(explainKey(id), open ? '0' : '1')
    } catch {
      // storage blocked: the state lasts for this visit only
    }
  }
  const label = (s: string) => <span className="font-semibold text-foreground">{s}</span>
  return (
    <section className="flex flex-col gap-sm">
      <h3 className="flex min-h-6 items-center">
        <button type="button" aria-expanded={open} aria-controls={bodyId} onClick={toggle} className="type-eyebrow flex w-full items-center justify-between gap-xs rounded-xs text-left transition-colors duration-150 hover:text-foreground">
          {L.title}
          <ChevronDown aria-hidden className={cn('size-4 shrink-0 text-muted-foreground', open && 'rotate-180')} />
        </button>
      </h3>
      <div id={bodyId} hidden={!open} className="max-w-[65ch] text-pretty text-body">
        <div className="flex flex-col gap-sm">
          <p className="text-foreground">
            <Tx>{content.picture}</Tx>
          </p>
          <p className="text-muted-foreground">
            {label(L.watch)} <Tx>{content.watch}</Tx>
          </p>
          <div className="flex flex-col gap-xs text-muted-foreground">
            {label(L.try)}
            <ol className="flex list-decimal flex-col gap-xs pl-md marker:text-muted-foreground">
              {content.try.map((x, i) => (
                <li key={i}>
                  <Tx>{x.text}</Tx>
                  {x.action && actions[i] && (
                    <div className="pt-xs">
                      <Button size="sm" onClick={actions[i]}>
                        {x.action}
                      </Button>
                    </div>
                  )}
                </li>
              ))}
            </ol>
          </div>
          <p className="text-muted-foreground">
            {label(L.aha)} <Tx>{content.aha}</Tx>
          </p>
          {content.pitfall && (
            <p className="text-muted-foreground">
              {label(L.pitfall)} <Tx>{content.pitfall}</Tx>
            </p>
          )}
        </div>
      </div>
    </section>
  )
}

const EASE = [0.25, 1, 0.5, 1] as const // ease-out-quart

/**
 * Flat floating control panel + optional interaction hint overlay.
 * Below md the panel docks as a scrollable bottom sheet under the stage (see Stage's matching split).
 */
export function Panel({ title, formula, hint, children }: { title: string; formula?: string; hint?: string; children: ReactNode }) {
  const t = useT()
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (!routeFocus.pending) return
    routeFocus.pending = false
    heading.current?.focus({ preventScroll: true })
  }, [])
  return (
    <>
      <motion.aside
        id={IDS.panel}
        aria-labelledby={IDS.panelTitle}
        initial={{ opacity: 0, x: 12 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.3, ease: EASE }}
        className="absolute top-sm right-sm bottom-sm z-10 flex w-[350px] flex-col overflow-hidden rounded-lg border border-border bg-card text-card-foreground max-md:inset-x-0 max-md:top-[42%] max-md:bottom-0 max-md:w-auto max-md:rounded-b-none max-md:border-x-0 max-md:border-b-0"
      >
        <header className="flex flex-col gap-xs border-b border-border px-md pt-md pb-sm">
          <h2 ref={heading} id={IDS.panelTitle} tabIndex={-1} className="w-fit text-title font-bold tracking-tight text-foreground">
            {title}
          </h2>
          {formula && (
            <div role="group" aria-label={t.common.formula} className="math-scroll katex-compact text-foreground" translate="no">
              <M>{formula}</M>
            </div>
          )}
        </header>
        <div className="katex-compact flex flex-1 flex-col gap-lg overflow-y-auto overscroll-contain p-md max-md:pb-[calc(var(--spacing-md)+env(safe-area-inset-bottom))]">{children}</div>
      </motion.aside>
      {hint && (
        <motion.div
          id={IDS.hint}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.25, ease: EASE }}
          className="pointer-events-none absolute bottom-sm left-sm z-10 flex h-7 items-center rounded-lg border border-border bg-card px-sm text-label text-muted-foreground max-md:top-sm max-md:right-sm max-md:bottom-auto max-md:h-auto max-md:py-2xs"
        >
          {hint}
        </motion.div>
      )}
    </>
  )
}

export function Section({ title, children, aside }: { title: ReactNode; children: ReactNode; aside?: ReactNode }) {
  return (
    <section className="flex flex-col gap-sm">
      <div className="flex min-h-6 items-center justify-between gap-xs">
        <h3 className="type-eyebrow">{title}</h3>
        {aside}
      </div>
      {children}
    </section>
  )
}

const KEY_DIR: Record<string, number> = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10 }

/**
 * Labelled slider. The visible label names the thumb via aria-labelledby, or pass `name` when the
 * label is KaTeX-only. aria-valuetext mirrors the formatted readout (η and C are log sliders, angles show degrees).
 * `keyStep` decouples keyboard increments from the drag resolution; by default very fine sliders step 1% per arrow.
 */
export function SliderRow(props: {
  label: ReactNode
  name?: string
  value: number
  min: number
  max: number
  step?: number
  keyStep?: number
  onChange: (v: number) => void
  format?: (v: number) => string
  /** Spoken value when it should differ from the visible readout (defaults to `format`). */
  valueText?: (v: number) => string
}) {
  const { label, name, value, min, max, step = 0.01, onChange, format = (v) => fmt(v), valueText = format } = props
  const keyStep = props.keyStep ?? ((max - min) / step > 200 ? (max - min) / 100 : step)
  const labelId = useId()
  const onKeyDown = (e: KeyboardEvent<HTMLSpanElement>) => {
    const dir = KEY_DIR[e.key]
    if (!dir || keyStep === step) return // Radix handles it with `step`
    e.preventDefault()
    const d = dir * (e.shiftKey && Math.abs(dir) === 1 ? 10 : 1) * keyStep
    const snapped = min + Math.round((value + d - min) / keyStep) * keyStep
    onChange(+Math.min(max, Math.max(min, snapped)).toFixed(10))
  }
  return (
    <div className="flex flex-col gap-xs">
      <div className="flex items-baseline justify-between gap-sm">
        <span id={labelId}>{label}</span>
        <span className="font-semibold tabular-nums">{format(value)}</span>
      </div>
      <Slider
        value={[value]}
        min={min}
        max={max}
        step={step}
        onValueChange={([v]) => onChange(v)}
        onKeyDown={onKeyDown}
        aria-label={name}
        aria-labelledby={name ? undefined : labelId}
        aria-valuetext={valueText(value)}
      />
    </div>
  )
}

export function Toggle({ label, checked, onChange }: { label: ReactNode; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-sm">
      <span>{label}</span>
      <Switch checked={checked} onCheckedChange={onChange} />
    </label>
  )
}

/**
 * Single-choice segmented control with radio semantics: one tab stop (roving tabindex), arrows/Home/End
 * move the selection. Focus follows the selection even when the change remounts the panel (e.g. 3D → nD).
 */
export function Segmented<T extends string | number>({
  value,
  options,
  onChange,
  label,
  vertical = false,
}: {
  value: T
  options: readonly { value: T; label: ReactNode }[]
  onChange: (v: T) => void
  /** Accessible group name, e.g. "Kernel". */
  label: string
  /** Stack the options (narrow spaces such as the collapsed sidebar). Arrow keys work in both directions either way. */
  vertical?: boolean
}) {
  const current = options.findIndex((o) => o.value === value)
  // Read the label after the change commits: switching the language renames the language switch itself.
  const labelRef = useRef(label)
  labelRef.current = label
  const select = (i: number) => {
    const o = options[(i + options.length) % options.length]
    if (o.value !== value) onChange(o.value)
    requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-segmented="${CSS.escape(labelRef.current)}"] [aria-checked="true"]`)?.focus())
  }
  return (
    <div
      role="radiogroup"
      aria-label={label}
      data-segmented={label}
      onKeyDown={(e) => {
        const next = { ArrowRight: current + 1, ArrowDown: current + 1, ArrowLeft: current - 1, ArrowUp: current - 1, Home: 0, End: options.length - 1 }[e.key]
        if (next === undefined) return
        e.preventDefault()
        select(next)
      }}
      className={cn('flex overflow-hidden rounded-md border border-input bg-background', vertical && 'flex-col')}
    >
      {options.map((o, i) => {
        const on = value === o.value
        return (
          <button
            key={String(o.value)}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={on || (current < 0 && i === 0) ? 0 : -1}
            onClick={() => onChange(o.value)}
            className={cn('relative isolate flex h-7 flex-1 items-center justify-center px-xs font-medium transition-colors duration-150 focus-visible:-outline-offset-2', on ? 'text-accent-foreground' : 'text-muted-foreground hover:text-foreground')}
          >
            {/* -z-10 inside an isolated button: the highlight paints under the inset focus outline */}
            {on && <motion.span layoutId={`seg-${options.map((x) => x.value).join()}`} className="absolute inset-0 -z-10 bg-accent" transition={{ duration: 0.2, ease: EASE }} />}
            <span className="relative flex items-center gap-2xs">{o.label}</span>
          </button>
        )
      })}
    </div>
  )
}

/** Square legend chip tying a panel label to the scene colour it describes. */
export function Swatch({ color }: { color: string }) {
  return <span aria-hidden className="inline-block size-2 shrink-0 rounded-xs" style={{ background: color }} />
}

/** Readout grid: unboxed stats separated by hairline rules (no card-in-card). */
export function Stats({ cols = 2, children }: { cols?: 2 | 3; children: ReactNode }) {
  return <div className={cn('grid gap-x-md gap-y-sm', cols === 3 ? 'grid-cols-3' : 'grid-cols-2')}>{children}</div>
}

export function Stat({ label, children, className }: { label: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={cn('flex min-w-0 flex-col border-t border-border pt-xs', className)}>
      <div className="flex items-center gap-2xs text-label text-muted-foreground">{label}</div>
      <div className="font-semibold tabular-nums">{children}</div>
    </div>
  )
}

export function Bar({ value, color, label }: { value: number; color: string; label?: ReactNode }) {
  return (
    <div className="flex items-center gap-xs">
      {label && <span className="flex w-14 shrink-0 items-center gap-2xs text-muted-foreground">{label}</span>}
      <div aria-hidden className="h-1.5 flex-1 overflow-hidden rounded-xs bg-muted">
        <motion.div className="h-full w-full" style={{ background: color, originX: 0 }} initial={false} animate={{ scaleX: Math.max(0, Math.min(1, value)) }} transition={{ duration: 0.3, ease: EASE }} />
      </div>
      <span className="w-11 text-right font-semibold tabular-nums">{(value * 100).toFixed(0)}%</span>
    </div>
  )
}

const CELL_STEP = 0.1

/**
 * Number cell. Pointer: drag horizontally to scrub, click to type. Keyboard: Enter/F2 or any printable key
 * starts editing (the key seeds the text), ArrowUp/Down nudge by 0.1 (Shift ×10, Alt ×0.1), Escape reverts,
 * Enter commits, Tab commits and moves on. Text accepts mathjs expressions, e.g. cos(pi/3), applied live.
 */
function Cell({ value, onChange, label, describedBy, name }: { value: number; onChange: (v: number) => void; label: string; describedBy: string; name: string }) {
  const [text, setText] = useState(fmt(value))
  const [editing, setEditing] = useState(false)
  const start = useRef(value)
  const drag = useRef<{ x: number; v: number; moved: boolean } | null>(null)
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (!editing) setText(fmt(value))
  }, [value, editing])
  const invalid = editing && parseExpr(text) === null

  /** Synchronous focus/select so keys typed right after Enter/F2 land in the selection (a seeded value puts the caret at the end on render). */
  const begin = (seed?: string) => {
    start.current = value
    ref.current?.focus()
    if (seed === undefined) ref.current?.select()
    setEditing(true)
    if (seed !== undefined) {
      setText(seed)
      const v = parseExpr(seed)
      if (v !== null) onChange(v)
    }
  }
  /** Leave edit mode; invalid text (or Escape) restores the value from before editing. */
  const finish = (revert: boolean) => {
    if (revert || parseExpr(text) === null) onChange(start.current)
    setEditing(false)
  }

  return (
    <input
      ref={ref}
      value={text}
      readOnly={!editing}
      name={name}
      aria-label={label}
      aria-describedby={describedBy}
      aria-invalid={invalid || undefined}
      autoComplete="off"
      autoCorrect="off"
      autoCapitalize="off"
      spellCheck={false}
      enterKeyHint="done"
      onPointerDown={(e) => {
        if (editing) return
        e.preventDefault()
        drag.current = { x: e.clientX, v: value, moved: false }
        e.currentTarget.setPointerCapture(e.pointerId)
      }}
      onPointerMove={(e) => {
        const d = drag.current
        if (!d) return
        const dx = e.clientX - d.x
        if (Math.abs(dx) > 3) d.moved = true
        if (d.moved) onChange(Math.round((d.v + dx * 0.02) * 20) / 20)
      }}
      onPointerUp={() => {
        const d = drag.current
        drag.current = null
        if (d && !d.moved) begin()
      }}
      onPointerCancel={() => (drag.current = null)}
      onChange={(e) => {
        setText(e.target.value)
        const v = parseExpr(e.target.value)
        if (v !== null) onChange(v)
      }}
      onBlur={() => editing && finish(false)}
      onKeyDown={(e) => {
        if (editing) {
          if (e.key === 'Escape') {
            e.preventDefault()
            e.stopPropagation()
            finish(true)
          } else if (e.key === 'Enter') {
            e.preventDefault()
            if (!invalid) finish(false)
          }
          return
        }
        if (e.key === 'Enter' || e.key === 'F2') {
          e.preventDefault()
          begin()
        } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
          e.preventDefault()
          const d = (e.key === 'ArrowUp' ? 1 : -1) * CELL_STEP * (e.shiftKey ? 10 : e.altKey ? 0.1 : 1)
          onChange(Math.round((value + d) * 1e6) / 1e6)
        } else if (e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey) {
          e.preventDefault()
          begin(e.key)
        }
      }}
      className={cn(
        'h-7 w-full min-w-0 rounded-xs border bg-background text-center font-medium tabular-nums transition-colors duration-150',
        editing ? 'cursor-text border-ring' : 'cursor-ew-resize touch-pan-y border-input hover:border-muted-foreground',
        invalid && 'border-destructive',
      )}
    />
  )
}

/** "\mathbf{y} =" → "y", "A =" → "A": plain-text matrix name for accessible labels. */
const plainLabel = (tex: string | undefined, fallback: string) => tex?.replace(/\\[a-zA-Z]+\{([^}]*)\}/g, '$1').replace(/[\\{}=\s]/g, '') || fallback

export function MatrixInput({ value, onChange, label, name, cellLabel }: {
  value: Mat
  onChange: (m: Mat) => void
  /** KaTeX label shown left of the brackets, e.g. "A =". */
  label?: string
  /** Plain-text name for screen readers (defaults to the label without TeX). */
  name?: string
  /** Accessible name per cell; defaults to "<name> row i column j". */
  cellLabel?: (i: number, j: number) => string
}) {
  const t = useT()
  const cols = value[0]?.length ?? 1
  const plain = name ?? plainLabel(label, t.common.matrix)
  const hintId = useId()
  return (
    <div role="group" aria-label={plain} className="flex items-center gap-xs">
      {label && (
        <span aria-hidden>
          <M>{label}</M>
        </span>
      )}
      <div className="matrix-brackets grid flex-1 gap-2xs" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {value.map((row, i) =>
          row.map((x, j) => (
            <Cell
              key={`${i}-${j}`}
              value={x}
              label={cellLabel?.(i, j) ?? t.common.cell(plain, i + 1, j + 1)}
              name={`${plain}-${i + 1}-${j + 1}`}
              describedBy={hintId}
              onChange={(v) => onChange(value.map((r, a) => r.map((y, b) => (a === i && b === j ? v : y))))}
            />
          )),
        )}
      </div>
      <span id={hintId} className="sr-only">
        {t.common.cellHint}
      </span>
    </div>
  )
}

export function Presets<T>({ items, onPick }: { items: readonly { name: string; value: T }[]; onPick: (v: T) => void }) {
  return (
    <div className="flex flex-wrap gap-2xs">
      {items.map((p) => (
        <Button key={p.name} size="sm" onClick={() => onPick(p.value)}>
          {p.name}
        </Button>
      ))}
    </div>
  )
}

/**
 * Interpolation scrubber t ∈ [0,1] with a Framer-Motion driven play button.
 * Drag resolution 0.001, keyboard 0.01 per arrow (0.1 with Shift/PageUp). Under reduced motion Play jumps to the end
 * (or back to the start when already there) instead of animating.
 */
export function PlayBar({ t, onChange, label = 't', name, valueText, duration = 2 }: {
  t: number
  onChange: (t: number) => void
  label?: string
  /** Plain-text slider name (the visible label is KaTeX). */
  name?: string
  valueText?: (t: number) => string
  duration?: number
}) {
  const tr = useT()
  const ctl = useRef<AnimationPlaybackControls | null>(null)
  const [playing, setPlaying] = useState(false)
  const reduced = useReducedMotion()
  useEffect(() => () => ctl.current?.stop(), [])
  const toggle = () => {
    if (playing) {
      ctl.current?.stop()
      setPlaying(false)
      return
    }
    if (reduced) return onChange(t >= 0.999 ? 0 : 1)
    const from = t >= 0.999 ? 0 : t
    setPlaying(true)
    ctl.current = animate(from, 1, {
      duration: duration * (1 - from),
      ease: [0.45, 0, 0.25, 1],
      onUpdate: onChange,
      onComplete: () => setPlaying(false),
    })
  }
  return (
    <div className="flex items-center gap-sm">
      <Button size="icon" variant="default" onClick={toggle} aria-label={playing ? tr.common.pause : tr.common.play}>
        {playing ? <Pause /> : <Play />}
      </Button>
      <div className="flex-1">
        <SliderRow
          label={<M>{label}</M>}
          name={name ?? tr.common.interpolation}
          value={t}
          min={0}
          max={1}
          step={0.001}
          keyStep={0.01}
          valueText={valueText}
          onChange={(v) => {
            ctl.current?.stop()
            setPlaying(false)
            onChange(v)
          }}
        />
      </div>
    </div>
  )
}
