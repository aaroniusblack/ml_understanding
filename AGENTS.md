# Vector Space Lab teaching guidelines

Apply these defaults to every new or revised chapter, module, lesson, mode and extension, including topics outside the roadmap. When the user says “go make it”, implement the agreed topic through verification. If they ask for the next topic without naming one, follow the first unfinished item in `docs/ROADMAP.md` §2 after checking the actual app. Keep the scope to the requested work.

Before coding, read the relevant roadmap entry, the checklist in §3 and `.impeccable.md`. Compare the closest existing scene and both of its translations. Use PCA as a reference for a full lesson and SVM for mode-specific explanations. Check the relevant slides and book sections when available. Write original explanations and examples. Keep local PDFs out of the repository.

## Teach the whole lesson in German and English

- Write German first, using **du**, short active sentences and the vocabulary of the Folien. Then write natural English. Keep the same concepts, actions, numbers, caveats and level of detail in both languages.
- Put all user-facing text in `src/i18n/de.ts` and `src/i18n/en.ts`. Include navigation, headings, scene and chart labels, legends, presets, controls, hints, errors, empty states, accessible names and live announcements. Use `useT()` and `<Tx>` for translated prose with inline math. Keep formulas language-neutral and decimal points in both languages.
- Switching languages must preserve the experiment, including inputs and progress. Check for untranslated text, clipped German labels and mismatched instructions.

## Einfach erklärt / In plain words

Put the existing `Explainer` at the top of the panel. Give each distinct teaching mode relevant content for the active scene. For a smaller extension, update the existing explanation and add a hands-on step covering the change. Keep 2–3 steps visible per mode.

1. `picture` — Start with a familiar situation the student can imagine. No formulas or unexplained jargon. Introduce the **technical term** in bold once the intuition is clear.
2. `watch` — Point to specific objects in the scene. Explain what moves, what stays fixed and what to compare.
3. `try` — Give 2–3 short experiments. Name the actual control in that language, ask the learner to predict a change and tell them what to look for. At least one step must have a localized setup button wired to the matching `actions[i]`. Make the result reproducible even after the learner changes other controls.
4. `aha` — Explain why the observed change happens. Connect it to the mathematical rule in plain language. Keep the precise formula and derivation available alongside the scene.
5. `pitfall` — Where useful, show a common misconception or a case where the rule stops working. State the relevant assumption.

For example, before introducing projection, ask “Dreh den Pfeil. Wann ist der Schatten am längsten?” / “Turn the arrow. When is the shadow longest?” Then let the learner check the prediction. Match every claim and numerical example to the running scene.

## Preserve the lab's style

Keep the interactive scene dominant, with dark surfaces, left navigation, compact right panel, sharp edges, tabular numbers and KaTeX. Reuse `Stage`, `Panel`, the shared controls and scene primitives. Show only controls relevant to the active mode. Use semantic UI tokens and `src/lib/palette.ts` for scene colors. Reserve orange for UI state. Keep functional text at least 11px and contrast at WCAG AA.

Keep the app offline-capable. Provide keyboard equivalents for canvas actions, visible focus, accessible labels, status announcements and reduced-motion behavior. Follow the relevant local design and testing skills in `.claude/skills/` (also available through `.agents/skills/`).

## Before calling a lesson complete

- Keep math in `src/lib` and test mathematical properties, edge cases and worked examples. Follow lecture notation and include a reproducible slide preset when available. Register new modules in `src/modules/index.ts` and update the README module table.
- Run `npm run typecheck`, `npm test`, `npm run build` and the design checks in roadmap §3.
- Use Playwright to inspect German and English at 1440×900 and 390×844. Exercise every new mode and setup button, switch languages mid-experiment, check keyboard access and verify the stated results. Inspect screenshots for layout and readability.
- Report what shipped, what was verified and any remaining gaps. Never mark an unverified check as passed.

## Keep the roadmap current

After implementing a roadmap item and passing the applicable checks above, update `docs/ROADMAP.md` before reporting completion.

- Mark each verified item with ✅ immediately before its ID in the detailed entry (before `Batch NN` for a standalone §5 module). Split grouped items when only part is complete. Leave unfinished or unverified work unmarked and note any remaining gaps.
- Update the current coverage in §1 and revise or remove stale descriptions and risks. Keep the sources, examples and test criteria.
- Check the app against §2 in order. Run `npm run roadmap` after verification, including after a partial batch and before starting another batch. It synchronizes the §2 item marks, marks a batch ✅ only when all its detailed items are verified and sets **Next** to the first unfinished item. Review the diff before reporting completion.
- After finishing each batch, commit the implementation and roadmap update together. Push the commit to the current branch’s remote and verify that the remote branch contains it before reporting completion or starting another batch. If the push fails, report the blocker and the local commit ID.
