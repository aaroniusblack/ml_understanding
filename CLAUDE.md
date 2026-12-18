# Vector Space Lab

@AGENTS.md

Interactive linear algebra → ML visualizations. React 19 + TypeScript + Vite + Tailwind v4, 3D via `@react-three/fiber`/`drei`, math via `ml-matrix` + `mathjs`, formulas via KaTeX. Fully client-side; must work offline (fonts are bundled `@fontsource-variable/*` packages, no CDNs).

## Commands

`node` is not on the default PATH on this machine:

```bash
export PATH=/Users/aaron/.local/node-v26.14.0-darwin-arm64/bin:$PATH
npm run dev        # http://localhost:5173
npm run typecheck  # tsc -b — must pass
npm test           # Vitest, must pass
npm run build      # typecheck + bundle to dist/
```

## Structure

- `src/App.tsx`: nav + hash router (`#sandbox`, `#svm`, …), mobile drawer, skip link, route focus.
- `src/modules/*.tsx`: one lazy-loaded visualization per file, registered in `modules/index.ts`.
- `src/components/controls.tsx`: panel primitives (Section, SliderRow, MatrixInput, Segmented, PlayBar…).
- `src/components/ui/`: shadcn-style Button/Slider/Switch on Radix.
- `src/components/Stage.tsx`, `three.tsx`: canvas + 3D primitives.
- `src/lib/palette.ts`: scene colors (colorblind-checked). `lib/a11y.ts`: reduced-motion, media-query, route-focus helpers.
- `src/i18n/`: `en.ts` (source) and `de.ts` (typed as `en`), `useT()` / `useLocale()`. Every UI string, aria label and stage label comes from there; write inline math in prose as `$…$` and render it with `<Tx>`. Numbers keep the decimal point in both languages.

## Tests

- The math in `src/lib` is tested by `src/lib/*.test.ts`. When you change it, add or extend tests that check properties (`A·v = λ·v`, gradient = numerical derivative, KKT), not just example values.
- Do not weaken, skip or delete tests to get them green. If a test itself looks wrong, stop and ask.
- The Stop hook (`.claude/hooks/check.sh`) runs typecheck and tests before Claude finishes. It does not check the UI.

## Design rules

The design context lives in `.impeccable.md` and is authoritative: students self-studying; **technical, dense, sharp**; dark; the scene is the hero.

- **Tokens only.** Use the semantic OKLCH tokens in `src/index.css` (`bg-background`, `bg-card`, `text-muted-foreground`, `border-border`, `bg-primary`, `ring`…). Don't use raw Tailwind colors (`cyan-400`, `slate-500`) or hex in components. Scene colors come from `lib/palette.ts`.
- **Accent.** Signal orange (`--primary`) is UI-state only and is never drawn in the scene. Don't reintroduce cyan/violet.
- **Banned (impeccable).** No gradient text, glow shadows, glassmorphism/blur, nested cards, side-stripe borders, or Inter and other reflex fonts.
- **Type.** 11 / 14 / 18px scale; nothing functional below 11px; numbers use tabular figures; all text meets WCAG AA.
- **shadcn conventions.** `gap-*` not `space-y-*`, `size-*`, `cn()` for conditional classes.

## Accessibility rules (Vercel web-design-guidelines)

- Every control needs an accessible name. Sliders put the name on the Radix Thumb and set an `aria-valuetext` that matches the displayed value.
- Keep MatrixInput keyboard editing working: Enter/F2/typing edits, arrows step, Escape reverts.
- Segmented controls are radiogroups with arrow-key support.
- Any canvas-only interaction needs a keyboard alternative in the panel.
- Respect `prefers-reduced-motion`: no autoplay or auto-rotate, and PlayBar jumps.
- Desktop layout at ≥768px must not change when fixing mobile; use `max-md:` classes.

## Skills (in `.claude/skills/`)

- `impeccable` (+ `polish`, `quieter`, `typeset`): design direction and polish. Run the slop detector after UI changes:
  `IMPECCABLE_NO_TELEMETRY=1 npx impeccable detect src index.html`.
  For the full check, scan the running app with `IMPECCABLE_BROWSER=<chromium path> npx impeccable detect http://localhost:5173/#<module>`.
- `web-design-guidelines`: a11y/keyboard/interaction audit against its bundled `references/command.md`.
- `shadcn`: component and token conventions. Don't run `shadcn init`; there is no `components.json` by design.
- `webapp-testing`: verify visually with Python Playwright (headless Chromium) and screenshot changed modules before calling UI work done.

## Known follow-ups

- Optimization `x₀` label renders as "x0".
- No undo for Clear/New/Randomize.
- Module sub-state isn't persisted in the URL.
- No keyboard orbit/zoom for the 3D view.
