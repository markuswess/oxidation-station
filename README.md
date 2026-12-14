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
map and a static reference map of carbohydrate and fat oxidation. The map starts
simple; a details toggle reveals glycolysis, beta oxidation, the TCA cycle, the
electron carriers, and approximate ATP yields. Glycolysis also feeds the
ATP/ADP pool directly with 2 ATP net. An ATP/ADP energy-charge tank sits at the
bend, a demand pipe that widens with pace leads down to the runner, and a
brain/pacing control is labelled as a hypothesis. A Steady state / Over time switch separates the
instantaneous flux balance from the depleting-store picture. Pace and
oxygen-supply sliders preview an illustrative carbohydrate/fat mix,
oxygen-limited share, and duration estimate. In the over-time view a run panel
depletes the reserves, either holding pace until a crash (counterfactual) or
slowing protectively (hypothesis). A comparison section covers speed, ATP yield,
oxygen cost, and the limits of each route. The page is an educational toy, not a
validated physiological model.

## Development

The first prototype uses plain HTML, CSS, and SVG with a small vanilla JavaScript
file, no build system, and no external dependencies. The model structure,
parameter layers, and planned control modes are specified in `MODEL.md`. Start
with the smallest understandable interactive example before committing to a
detailed simulation framework.
