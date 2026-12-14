# Oxidation Station — v1 implementation plan

Status: agreed 2026-12-12. All increments (1, 1b, 2, 3, 4, 5, 6, 7) are
implemented. Update 2026-12-14: the guided step-through was replaced by a single
energy-flow map with a "Show details" toggle. The base/detail split reuses the
scene layers described here.

This plan covers the animated "energy-flow story" that replaces the static-only
first view. It is an educational illustration, not a quantitative model; see the
guardrails at the end.

## Audience

Runners and coaches who understand training vocabulary (aerobic/anaerobic,
lactate threshold, VO₂max, "fat-burning", fuelling) but have no biochemistry
background. The page must never assume knowledge of acetyl-CoA, NADH, the TCA
cycle, or similar, and must gloss every term it introduces in everyday language.

The audience's working model — "carbs are fast, fat is slow and oxygen-hungry,
oxygen matters" — is broadly correct. The story confirms and sharpens it rather
than contradicting it.

## Agreed decisions

1. **Oxygen is revealed at step 2**, not in the opening frame. Step 0 carries a
   one-line note that it is deliberately incomplete ("we'll come back to what
   else is needed").
2. **The detailed pathway map stays as the reference view** below the story. The
   story builds its own cumulative scene; a "Full pathway map" link jumps to the
   reference so returning visitors can skip the story. The story's final state is
   deliberately simpler than the reference, not a duplicate of it.
3. **Step order:** runner → converter → oxygen → carbs → fat → shared furnace →
   the mix.
4. **The runner is a stick figure.** Friendlier than an abstract muscle block and
   cheap to animate.
5. **Files split** into `index.html`, `styles.css`, `app.js` (classic script, no
   modules, no build). Still opens directly from `file://` and works on Pages.
6. **A pace control was added early (increment 1b).** A slider from 0 to 100% of
   maximum pace changes stride speed and an illustrative carbohydrate/fat split,
   shown as a bar. This front-loads part of step 6; the curve and disclaimers are
   provisional and step 6 later expands the model.
7. **An oxygen-supply control was added after the initial plan.** A slider from 0
   to 100% of demand: when supply falls short, the deficit is assumed to be met by
   carbohydrate/glycolytic ATP. This shifts the mix and fills an "oxygen-limited"
   bar. It is a toy, not a measured anaerobic contribution.
8. **A duration estimate was added.** A finite anaerobic reserve and glycogen
   store produce a "Sustainable for …" estimate and its limiting factor.
   Constants are illustrative, not fitted; the estimate ignores heat, hydration,
   and fatigue perception.

## Story arc

One fixed scene that grows. Each step adds a layer; earlier layers stay visible
but fade back, so the user watches the simple picture accumulate into the full
map.

| # | Step | What appears | Idea |
|---|---|---|---|
| 0 | The loop | Runner, carbs + fat feeding a plain "converter" box, ATP dots flowing to the legs, fuel draining | Muscles run on ATP; it is spent within seconds and must be continuously remade |
| 1 | The converter | The box unfolds into a simplified mitochondrion | Nearly all ATP is made inside mitochondria |
| 2 | Oxygen | O₂ inlet, water out, conveyor-belt sketch of electron carriers | Oxygen is the end of the line: it accepts electrons, which keeps ATP synthesis running |
| 3 | Carbs | Glucose → pyruvate (cytosol) with a little ATP; pyruvate enters the mitochondrion | Carbs are fast: some ATP without oxygen, much more with it |
| 4 | Fat | Fatty acids escorted in and chopped into two-carbon pieces | Fat is energy-dense but oxygen-hungry and slower to ramp |
| 5 | Shared furnace | Carb and fat arrows merge on the same cycle → carriers → chain → ATP | Both fuels pour into the same machinery |
| 6 | The mix | Refined carb/fat proportion, expanding the pace control, explicitly labelled a toy model | Which fuel dominates depends on intensity, training, and availability; it is modelled, not measured |
| 7 | Speed and yield | Faster carb flow, approximate ATP yields per molecule, comparison cards | Carbs are fast but yield less per molecule; fat is slower but yields more per molecule |
| 8 | How long? | Duration estimate and its limiting factor | Pace and oxygen set how long the current effort can be held; the anaerobic reserve or glycogen binds first |

Steps 0–5 are pathway illustration. Only step 6 is a model, and it must say so
on screen.

## Interaction model

Two separate mechanisms, built in order:

1. **Narrative steps (v1).** Back/Next controls, keyboard arrows, a short caption
   per step. This is the guided story for a first-time visitor: they uncover the
   system by advancing.
2. **Detail-on-demand (v2, out of scope now).** Clicking a node opens a short
   plain-language explanation ("what is the TCA cycle?"). For a curious second
   pass; must not complicate the first cut.

## Technical shape

- No dependencies. `index.html` shell, `styles.css`, `app.js` with `defer`.
- One `requestAnimationFrame` loop driving a single `phase` value; all motion is
  derived from it. Pause, stepping, and reduced motion become trivial, and
  scrubbing is possible later.
- Stick figure by rotating nested SVG groups; ATP dots move along a path.
- `prefers-reduced-motion`: no loop, a static labelled frame, step controls still
  work.
- Story/full-map modes toggle layer visibility via a `data-step` attribute rather
  than duplicating markup.
- Responsive: the scene keeps a fixed viewBox and scrolls horizontally on narrow
  screens, consistent with the current page.

## Increments

Each increment ends in a working, committed state.

### Increment 1 — scaffold + scene 0

- Split the existing page into the three files without changing behaviour.
- Add the phase loop, pause control, reduced-motion handling, step buttons, and
  caption area.
- Build scene 0: converter box, carb and fat inputs, ATP stream, stick runner,
  with the "deliberately incomplete" note.

Done when: the page animates, pauses, respects reduced motion, and step 0 is
readable on its own.

### Increment 1b — pace and fuel mix (implemented)

- Add a pace slider from easy to maximal.
- Speed up the stride and the ATP flow as pace rises.
- Show an illustrative carbohydrate/fat share, with the disclaimer that this is
  a toy curve, not a measurement or prediction.

The curve is monotonic: carbohydrate share rises from roughly one third at rest
to almost all at maximal pace. It deliberately ignores training status and fuel
availability, and it does not show that absolute fat oxidation peaks at
moderate intensity. Step 6 should revisit those points.

Done when: moving the slider changes stride speed and the mix bar, and the model
is clearly labelled as illustrative.

### Increment 2 — the converter and oxygen (steps 1–2, implemented)

- Unfold the converter into a simplified mitochondrion.
- Add the O₂ inlet, water output, and the electron-carrier conveyor sketch.

Done when: a viewer can follow "ATP is made in mitochondria" and "oxygen is
needed at the end of the chain" from these two steps alone.

### Increment 3 — carbohydrate and fat (steps 3–4, implemented)

- Add the glycolysis → pyruvate → mitochondrion route with its small early ATP.
- Add the fatty-acid route and its oxygen-hungry, slower character.

Done when: both fuel routes read clearly in the accumulated picture.

### Increment 4 — shared furnace and the mix (steps 5–6, implemented)

- Add a TCA-cycle marker inside the mitochondrion, with both fuel routes feeding
  it and the electron carriers leading on to oxygen.
- Make the final step explain the pace-driven carbohydrate/fat mix, including the
  caveat about absolute fat oxidation and training/availability.
- Link to the detailed reference map instead of duplicating it.

Done when: both routes visibly converge on the same machinery, the final step
frames the mix as a model, and the reference map is one click away.

### Increment 5 — speed, yield, and limits (implemented)

- Draw the carbohydrate route moving faster than the fat route.
- Show approximate ATP yields per molecule in a final story step.
- Add a comparison section covering speed, yield, oxygen cost, and the main
  limiting factors for each route.

Done when: the rate/yield trade-off is visible, and every number is labelled as
approximate and illustrative.

### Increment 6 — oxygen supply (implemented)

- Add an oxygen slider relative to ATP demand.
- When supply falls short, shift the mix toward carbohydrate and show the
  oxygen-limited share of ATP.
- Fade the oxygen and water arrows with supply.

Done when: changing oxygen visibly shifts the mix and the limitation bar, and
the model is labelled as illustrative.

### Increment 7 — duration estimate (implemented)

- Estimate time to exhaustion from pace, oxygen, and carbohydrate share using a
  finite anaerobic reserve and glycogen store.
- Show the estimate, its limiting factor, and a proportional bar.
- Add a final story step explaining the readout.

Done when: low oxygen and high pace visibly shorten the estimate, the limiting
factor is named, and the toy assumptions are visible.

## Scientific guardrails

- Animation speed is a labelled qualitative cue for relative pathway rate, not a
  measured flux. The carbohydrate route is drawn faster than the fat route.
- ATP yields are approximate textbook values and appear only in the labelled
  comparison and final step (about 30 per glucose, 106 per 16-carbon fatty acid).
- The oxygen slider is relative to demand, and the "oxygen-limited" bar is a toy
  for the carbohydrate/glycolytic share; it is not a measured anaerobic rate.
- The duration estimate is a toy: fixed reserves, a baseline anaerobic
  contribution above 80% pace, and no heat, hydration, or fatigue perception.
  Constants are chosen for plausible durations, not fitted to data.
- Terms are introduced with plain glosses, e.g. "electron transport chain — a
  conveyor belt that passes electrons to oxygen".
- The permanent scope note stays visible.
- Step 6 is marked as interpretation, citing assumptions and limitations.
- Keep personal training data out of examples.

## Out of scope for v1

- Detail-on-demand popovers.
- The central-governor interpretive layer.
- Controls for running speed, oxygen availability, and fuel availability beyond
  the step-6 toy model.
- Sharing/reloading a specific step via URL.
- References section beyond the scope note.

## Workflow

After completing each increment: summarise what changed, check the increment's
"done when" criteria (including reduced motion and keyboard use), commit, then
**stop and ask the user whether to continue**. Do not start the next increment
without that confirmation.
