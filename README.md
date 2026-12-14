# Oxidation Station

Interactive explanations and small experiments about the metabolism and cardiorespiratory physiology of endurance exercise.

The project starts as an educational visualisation rather than a complete physiological simulator. It will show how carbohydrate and fat oxidation, glycolysis, pyruvate, lactate, the TCA cycle, oxidative phosphorylation, oxygen use, and ATP demand are connected. Later versions may add parameterised toy models and constrained flux experiments.

## Direction

The aim is to make difficult endurance-physiology concepts easier to understand by combining:

- animated pathway diagrams;
- concise explanations and references;
- adjustable parameters;
- qualitative and semi-quantitative experiments;
- eventually, small mechanistic models.

The project should be scientifically careful about the difference between a biochemical pathway illustration, a toy model, a physiological interpretation, and an empirical prediction.

## Initial scope

The first version may cover:

- carbohydrate entry through glycolysis;
- pyruvate branching toward lactate or mitochondrial oxidation;
- fatty-acid beta oxidation;
- acetyl-CoA and the TCA cycle;
- NADH/FADH₂ and the electron-transport chain;
- ATP demand and production;
- qualitative changes in substrate contribution and pathway flux.

The initial controls should demonstrate concepts rather than claim to predict an individual athlete's metabolism.

## Relationship to the running projects

`oxidation-station` is part of the [Running and Training](../_AIDA/roadmaps/running-and-training.md) workspace. It is an independent project focused on physiology education and metabolic modelling.

It may eventually connect to:

- `laufen_private/` for personal training context and questions;
- `hobbyjogging/` for training data and observations;
- `the-running-model/` for related endurance models;
- scientific literature and notes developed across the workspace.

These connections should not create duplicate databases or imply that personal data validates general physiological claims.

## Status

Early prototype: a dependency-free browser page shows an interactive energy-flow
map and a static reference map of carbohydrate and fat oxidation. The current
focus is the detailed pathway, laid out vertically: carbohydrate, fat, and
oxygen enter at the top; glycolysis, beta oxidation, and the TCA cycle share the
mitochondrion in the middle; ATP leaves into an ATP/ADP pool and a demand pipe
leads down to the runner at the bottom. Approximate ATP yields are shown in the
fuel boxes, and the current carb/fat share appears on the fuel pipes. A second
bar beside the pool splits ATP output into glycolysis versus mitochondrial
sources. A discrete emission clock runs every time unit: the sources emit labelled ATP
packets with the ATP they made during that unit,
so the packet amounts grow with pace and shift with the fuel mix. Blue markers
show oxygen entering and water leaving. The pace slider sits with the
brain/pacing box. Pyruvate has a reversible branch to lactate, drawn outside the
mitochondrion with a two-headed arrow; the explanation notes that lactate
regenerates NAD⁺ and can be reused elsewhere. The same graph also shows the
lactate shuttle from glycolytic muscle → blood → heart/oxidative fibre →
pyruvate → ATP, and a lactate balance with production versus clearance and a
relative blood lactate level that rises or falls as pace changes. That balance
is a toy first-order model, not mmol/L. Oxygen capacity is treated as a fixed runner
trait rather than a pacing control, and the visible oxygen slider has been
removed. Pathway nodes and pipes use distinct
colours. Clicking a labelled step, or the mitochondrion, opens a short
explanation in a fixed panel; the lower limits, transport, notes, and caution
sections are hidden in the focused view. The simple view, view switch, advanced
panel, reference map, and Over time view are implemented but hidden for now. The
page is an educational toy, not a validated physiological model.

## Development

The first prototype uses plain HTML, CSS, and SVG with a small vanilla JavaScript
file, no build system, and no external dependencies. The model structure,
parameter layers, and planned control modes are specified in `MODEL.md`. Start
with the smallest understandable interactive example before committing to a
detailed simulation framework.

## Deployment

The site is published with GitHub Pages:

<https://markuswess.github.io/oxidation-station/>

- Repository: `github.com/markuswess/oxidation-station`
- Source: `master` branch, repository root
- Pages setting: **Settings → Pages → Deploy from a branch → `master` → `/ (root)`**
- No build step: the published files are `index.html`, `styles.css`, and `app.js`
- Release step: commit and `git push` to `master`; GitHub Pages rebuilds automatically
- Deployment status: repository **Actions** tab; the build usually finishes in a minute or two

GitHub Pages requires a public repository on the free plan. Asset paths are
relative, so the page works correctly under the `/oxidation-station/` subpath.
