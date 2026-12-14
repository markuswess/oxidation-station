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
focus is the detailed pathway: glycolysis, beta oxidation, the TCA cycle,
electron carriers, and approximate ATP yields are all shown, while the simple
view, view switch, advanced panel, and reference map are hidden for now. An
ATP/ADP conserved-pool split bar sits at the bend: green ATP, orange ADP + Pi;
glycolysis sends two ATP markers into it, and the demand pipe runs from ATP green
to ADP orange as it reaches the runner. The pace slider sits with the brain/pacing box. Fuel boxes show the
current carb/fat share and use distinct colours; pathway nodes and pipes also
carry distinct colours. The Over time view, which depletes reserves and offers
protective pacing, remains implemented but hidden. The page is an educational
toy, not a validated physiological model.

## Development

The first prototype uses plain HTML, CSS, and SVG with a small vanilla JavaScript
file, no build system, and no external dependencies. The model structure,
parameter layers, and planned control modes are specified in `MODEL.md`. Start
with the smallest understandable interactive example before committing to a
detailed simulation framework.
