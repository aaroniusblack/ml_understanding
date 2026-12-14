# Plan: German/English, collapsible sidebar, plain-language explanations

Status: all three features are implemented, in the order **1 → 2 → 3** (feature 3 needs the i18n structure from feature 1).

---

## 1. Localization (DE / EN)

**Goal:** a language switch in the sidebar. All UI text, hints, aria labels, `document.title` and the new explanations exist in German and English.

**Approach: no extra library.** There are 12 modules and only two languages, so a typed dictionary is enough. It costs no bundle weight and TypeScript catches any missing key.

- `src/i18n/en.ts` is the source dictionary, nested per module (`nav`, `common`, `sandbox`, `svm`, …).
- `src/i18n/de.ts` has type `typeof en`, so a missing German key is a type error.
- `src/i18n/index.tsx` provides `LocaleProvider`, a `useT()` hook and `useLocale()`.
- **Choosing the language:**
  - Precedence is `?lang=de` in the URL, then `localStorage`, then `navigator.language`, then `en`.
  - The choice is saved in `localStorage`.
  - `<html lang>` is set so screen readers pronounce text correctly.
- **Switch:** a segmented control `EN | DE` at the bottom of the sidebar. It reuses `Segmented`, which is already a keyboard-accessible radiogroup.
- **KaTeX formulas stay language-neutral.** Only the surrounding text gets translated.
- **Numbers:** keep the decimal point (`1.50`) in DE too. Matrix cells are parsed with mathjs, which only understands `.`. Mixing a comma for display with a point for input would confuse people. This is a deliberate decision; record it in the README.
- **Module metadata** (`modules/index.ts`: title, group) moves into the dictionary.

**Migration:** go one module at a time and replace hard-coded strings with `t.svm.…`. Afterwards, a grep check for leftover English text in JSX.

**Done when:** every module is fully German after the switch (UI, hints, aria labels, title); a reload keeps the language; `tsc -b` passes; the impeccable detector stays clean.

---

## 2. Collapsible sidebar

**Goal:** collapse the left nav into a narrow icon rail (~56px) so the stage gets more room.

- A toggle button at the top of the nav (`PanelLeftClose` / `PanelLeftOpen` from lucide) with `aria-expanded`, `aria-controls` and a translated label.
- **Keyboard shortcut:** `[` toggles it, ignored while typing in an input. Mention it in the nav footer hint.
- **Collapsed state:**
  - Only the module icons show. Each link keeps `aria-label` and `title`, so the name is still announced and shows on hover.
  - Group headings become thin dividers.
  - The active module stays highlighted.
  - The language switch shrinks to `EN/DE`.
- **Persistence:** the state is saved in `localStorage`.
- **Animation:** animate the width with `grid-template-columns` on the outer layout, or use a transform plus a fixed rail, rather than animating width directly. Skip the animation under `prefers-reduced-motion`.
- **Canvas:** react-three-fiber already resizes through ResizeObserver; check that the panel and labels sit correctly afterwards.
- **Mobile (<768px):** no change. The drawer stays, and the toggle only exists from `md` up.

**Done when:** it collapses and expands by mouse and by `[`; focus doesn't get lost; the state survives a reload; there are screenshots of both states.

---

## 3. Plain-language explanations ("Einfach erklärt")

**Goal:** every module gets an intuition that works before the formula. The model is the ball on the loss landscape: *"The ball always rolls the steepest way downhill. Where it's flat, it stops. That's why it's called gradient descent."*

### Structure per module (in the i18n dictionary)

```ts
plain: {
  picture: string      // one everyday image in a few short sentences
  watch: string        // what to look at in the scene right now
  try: { text: string; action?: string }[]  // 2–3 small experiments; `action` labels an optional button
  aha: string          // the key insight, e.g. why the method has its name
  pitfall?: string     // a common misconception
}
```

The type is `Explain` in `src/i18n/en.ts`, rendered by `Explainer` in `src/components/controls.tsx`. SVM has a second block, `kernelPlain`, for its kernel mode. The nD view of the sandbox has none.

### UI

- A collapsible section **"Einfach erklärt" / "In plain words"** at the top of every panel, above the controls. It's open on a module's first visit and its state is saved.
- An "Experiment" entry can carry an optional action button (e.g. "Start at the saddle point"), so the explanation triggers the matching state in the scene.
- **Tone:**
  - Use "du" in German.
  - Short sentences.
  - Introduce a technical term only after the picture, and put it in bold.
  - No formulas in the picture sentence.

### Content sketch (everyday image per module)

| Module | Picture |
|---|---|
| Sandbox | A matrix is a machine that stretches, turns or mirrors the whole rubber grid. Straight lines stay straight. |
| Determinants | How much bigger does an area get? Negative means mirrored; 0 means squashed flat, and you can't undo that. |
| Eigen | Arrows the matrix doesn't turn, only makes longer or shorter. The stretch factor is λ. |
| Quadratic forms | A bowl, a saddle or a gutter: the eigenvalues say how strongly it curves in each direction. |
| Optimization | The ball rolls the steepest way downhill until it's flat (∇f = 0). Flat doesn't always mean the lowest point; saddles are flat too. |
| Regression | The best prediction is the shadow of y on the plane of all possible predictions. The error stands at a right angle, which makes it the shortest. |
| PCA | Turn the point cloud until you're looking at it from its widest side. Like photographing a pencil from the side instead of from the end. |
| SVM | The widest possible street between two groups. Only the points at the edge of the street (support vectors) decide where it runs. |
| GMM & EM | Guess groups, assign points, adjust the groups, repeat. Like sorting socks in the dark and getting better each round. |
| NN training | The network bends space until a single straight cut separates the classes. |
| ResNet | The skip connection is a bypass: the signal doesn't fade away like in a game of telephone. |
| Attention | Every word asks "who in this sentence matters to me?" and listens to those words more. |

**Workflow:** for each module, write DE first in the "ball" style, then EN, then check against the actual behaviour in the code (example: in Optimization, convergence happens when ‖∇f‖ < 1e-5, and the run stops after 600 steps).

**Done when:** all 12 modules have `picture/watch/try/aha` in DE and EN; every experiment can be reproduced in the scene; text stays at 14px or larger at ~65ch line length.

---

## Verification (all features)

- `npm run typecheck` and `npm run build`
- `npx impeccable detect src index.html` plus a live scan of 3–4 modules
- Playwright: switch language and check the strings, collapse/expand the sidebar by keyboard, screenshots at 1440×900 and 390×844
- web-design-guidelines check on the new components (labels, `aria-expanded`, `lang`)
