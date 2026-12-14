# Oxidation Station — TODO

## First prototype

- [x] Choose the initial implementation technology (plain HTML/CSS and inline SVG).
- [x] Create a single pathway view for carbohydrate and fat oxidation.
- [x] Make the main view an animated energy-flow story: carbohydrate through metabolism, oxygen entering at the electron transport chain, and ATP reaching muscle to drive a runner's stride. Keep the motion qualitative, not stoichiometric. (Agreed breakdown and increments: see `PLAN.md`.)
- [x] Add pause support and respect reduced-motion preferences.
- [x] Publish the static page with GitHub Pages (`master`, repository root).
- [x] Add fat oxidation as a second animated fuel route after the carbohydrate flow is clear.
- [x] Add concise explanations for glycolysis, pyruvate, lactate, beta oxidation, the TCA cycle, and oxidative phosphorylation (click-to-reveal on the map).
- [x] Add a reversible pyruvate ⇄ lactate branch with a short explanation.
- [x] Add the lactate shuttle (muscle → blood → heart/oxidative fibres) in the graph.
- [x] Add a toy lactate production/clearance balance in the graph.
- [x] Remove the oxygen slider; treat oxygen capacity as a fixed runner trait.
- [x] Add controls for carbohydrate/fat availability (glycogen and fat sliders).
- [ ] Add a potential/gradient inset (proton gradient or ATP free-energy staircase).
- [ ] Consider a Cori-cycle / whole-body glucose-return view.
- [ ] Show how the toy model's stated assumptions shift relative fuel contribution and bottlenecks, without claiming individual physiological prediction.
- [x] Explore how to include the central-governor concept as a clearly labelled hypothesis or interpretive layer, distinct from established metabolic pathways, with references and limitations. (Implemented as the protective pacing mode and documented in `MODEL.md`.)
- [ ] Add references and an assumptions/limitations section.

## Later

- [ ] Fold the separate reference map into the details toggle.
- [ ] Explore a parameterised toy flux model.
- [ ] Decide whether dynamic pools or constrained steady-state fluxes are useful.
- [ ] Connect selected concepts to endurance-performance models.
- [ ] Add experiments motivated by questions from personal training data.
