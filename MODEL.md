# Oxidation Station — model specification

Status: stages 1–4 implemented, 2026-12-13. The layered `model` object,
store controls, cardiovascular chain, and dynamic pacing modes are in place.

## 1. Purpose

This is an **instructional causal model**, not a realistic simulator. It exists
to show how the task, the athlete's stores, oxygen transport, substrate mix, and
pacing control interact, and to make the assumptions behind the animation
explicit.

Goals:

- keep the number of parameters small enough to understand;
- separate inputs, evolving state, and derived quantities;
- separate established physiology from interpretive hypotheses;
- make every unit, default, and simplification visible.

Non-goals:

- predicting an individual athlete's performance;
- reproducing detailed biochemistry or fatigue mechanisms;
- calibration to training data;
- modelling heat, hydration, motivation, or end-spurt behaviour in v0.

The project rule still applies: distinguish pathway illustration, toy model,
physiological interpretation, and empirical prediction.

## 2. Types of quantity

Every quantity is one of:

| Type | Meaning | Example |
|---|---|---|
| **input** | set by the user or environment | target speed, heart rate |
| **state** | evolves during a simulation | glycogen, fatigue, elapsed time |
| **derived** | computed from inputs and state | cardiac output, fuel mix |
| **output** | headline result | time to exhaustion, finish time |

Not every number should become a slider. Derived values are readouts; state
values change over time.

## 3. Layers

| Layer | Contains | Role |
|---|---|---|
| **Task and environment** | target speed, goal distance, gradient, altitude, temperature | what the athlete is trying to do |
| **Athlete state** | body mass, glycogen, fat, training status, oxygen capacity, haemoglobin | starting reserves and capacities |
| **Physiology** | heart rate, stroke volume, cardiac output, O₂ content and delivery, a-vO₂ difference | oxygen transport chain |
| **Control** | pacing mode, controller gain, actual speed | protective pacing (hypothesis) |
| **Metabolism and output** | ATP demand, aerobic/anaerobic ATP, fuel mix, glycogen remaining, fatigue, duration | what emerges |

The control layer is the only one that is explicitly interpretive. The oxygen
transport chain and the store constraints are standard physiology; the claim
that a controller regulates pace is a hypothesis with competing accounts.

## 4. Parameters

Stages refer to section 11. Stage 1 is the structural refactor that moves
existing values into the model object; later stages add parameters.

### Task and environment

| Parameter | Type | Unit | Default | Stage | Meaning |
|---|---|---|---|---|---|
| target speed | input | % max aerobic | 50 | 1 | desired pace |
| goal distance | input | km | 10 | 4 | finish line for the controlled run |
| gradient | input | % | 0 | 5 | later; changes demand |
| altitude | input | m | 0 | 5 | later; lowers inspired O₂ |
| temperature | input | °C | 15 | 5 | later; adds a thermal signal |

### Athlete state

| Parameter | Type | Unit | Default | Stage | Meaning |
|---|---|---|---|---|---|
| body mass | input | kg | 70 | 1 | scales demand |
| glycogen | state | % of full | 100 | 2 | nominal full store ≈ 500 g CHO |
| fat store | state | % of full | 100 | 2 | nominal ≈ 15 kg; rarely limiting |
| training status | input | 0–1 | 0.5 | 5 | shifts capacity and fat oxidation |
| oxygen capacity | input | 0–1 | 1 | 1 | fixed fraction of maximal demand; a runner trait |
| haemoglobin | input | g/L | 150 | 5 | later; sets O₂ content |

### Physiology

| Parameter | Type | Unit | Default | Stage | Meaning |
|---|---|---|---|---|---|
| heart rate | input | bpm | 160 | 3 | regulated in reality; an input in the toy |
| stroke volume | input | mL | 100 | 3 | |
| cardiac output | derived | L/min | — | 3 | HR × SV / 1000 |
| O₂ content | input | mL/L | 200 | 3 | later from haemoglobin |
| O₂ delivery | derived | L/min | — | 3 | cardiac output × O₂ content / 1000 |
| a-vO₂ difference | input | mL/L | 150 | 3 | Fick principle |
| VO₂ | derived | L/min | — | 3 | cardiac output × a-vO₂ difference / 1000 |
| O₂ source | input | mode | override | 3 | `override` or `physiology` |
| O₂ capacity | derived | 0–1 | — | 3 | athlete trait or VO₂ / maximal demand |
| O₂ supply fraction | derived | 0–1 | — | 3 | min(1, VO₂ / current demand) |

### Control

| Parameter | Type | Unit | Default | Stage | Meaning |
|---|---|---|---|---|---|
| pacing mode | input | mode | uncontrolled | 4 | `uncontrolled` or `controlled` |
| controller gain | input | 0–1 | 0.5 | 4 | strength of the slowdown |
| actual speed | derived | % max | — | 4 | fixed in uncontrolled mode, controller output otherwise |

### Metabolism and simulation

| Parameter | Type | Unit | Default | Stage | Meaning |
|---|---|---|---|---|---|
| ATP demand | derived | 0–1 | — | 1 | normalised from actual speed |
| aerobic ATP | derived | 0–1 | — | 1 | limited by O₂ supply |
| anaerobic ATP | derived | 0–1 | — | 1 | demand minus aerobic |
| carbohydrate share | derived | % | — | 1 | existing toy curve |
| fat share | derived | % | — | 1 | remainder |
| glycogen remaining | state | % | 100 | 2 | depletes during a run |
| anaerobic reserve | state | % | 100 | 4 | finite capacity above the aerobic ceiling |
| fatigue | derived | 0–1 | — | 4 | combined signal |
| relative blood lactate | state | 0–1 | — | 4 | toy production/clearance pool |
| lactate production | derived | relative | — | 4 | base + glycolytic load + anaerobic load |
| lactate clearance | derived | relative | — | 4 | clearance capacity × relative blood lactate |
| energy charge | derived | 0–1 | — | 4 | ATP/ADP potential indicator, 1 − 0.15 × speed − 0.25 × anaerobic load |
| elapsed time | state | min | 0 | 4 | accelerated simulation clock |
| distance covered | state | km | 0 | 4 | integrates actual speed |
| time to exhaustion | output | min | — | 1 | static estimate first, dynamic later |
| status | output | — | running | 4 | `running`, `crashed`, `finished`, `timeout` |

## 5. Derivation order

At each simulation step:

1. Read inputs.
2. Resolve O₂ capacity: the direct override or the heart-rate/stroke-volume
   chain.
3. Compute ATP demand from **actual speed** (one-step lag; see below).
4. Split demand into aerobic and anaerobic ATP.
5. Compute the carbohydrate/fat mix.
6. Update glycogen, the anaerobic reserve, distance, and elapsed time.
7. Compute fatigue.
8. Update actual speed according to the pacing mode.
9. Check for a crash or finish.

Because actual speed affects demand, which affects the fatigue that may change
actual speed, the controller uses the previous step's speed. With a small time
step this is invisible; it also keeps the model stable and easy to reason about.

## 6. Toy equations

All constants are chosen for plausible behaviour, not fitted to data.

```text
cardiac output      = heart rate × stroke volume / 1000
O₂ content          ≈ 200 mL/L                      (later from haemoglobin)
O₂ delivery         = cardiac output × O₂ content / 1000
VO₂                 = cardiac output × a-vO₂ difference / 1000
O₂ demand at 100%   ≈ 4 L/min                       (calibration constant)
O₂ capacity        = override or min(1, VO₂ / 4)
O₂ supply fraction = min(1, VO₂ / current demand)

ATP demand          = actual speed (0–1)
aerobic ATP         = min(demand, O₂ capacity)
anaerobic ATP       = demand − aerobic ATP

glycogen use        = k_glycogen × carb share × demand × dt
reserve use         = k_reserve × anaerobic ATP × dt

glycogen store      = nominal × glycogen availability
fat share           = min(base fat share, fat availability)

fatigue             = clamp(0.5 × anaerobic load
                          + 0.6 × (1 − glycogen)
                          + 0.4 × (1 − anaerobic reserve), 0, 1)

controlled speed    = target speed × (1 − controller gain × fatigue)

energy charge       = clamp(1 − 0.15 × speed − 0.25 × anaerobic load, 0.1, 1)
ATP share label     = energy charge
glycolytic share    = carb share × 2/30               (illustrative)
ATP per time unit   = round(60 × speed)               (illustrative)
glycolytic ATP/unit = ATP per time unit × glycolytic share
mito ATP/unit       = ATP per time unit − glycolytic ATP/unit
demand casing width = 10 + 14 × actual speed         (illustrative)
demand flow width   = 3 + 6 × actual speed
fuel flow width     = 2 + 6 × fuel share

max speed at 100%   ≈ 20 km/h                       (illustrative)
distance            += actual speed × 20 / 60 × dt
```

The carbohydrate share keeps the current smoothstep curve, anchored at roughly
30% carbohydrate / 70% fat at rest and rising toward about 95% carbohydrate at
maximal pace. These anchors are illustrative, not measured; the oxygen deficit
is assigned to carbohydrate, as already implemented.

VO₂ is the oxygen actually taken up (Fick principle); O₂ delivery is the
convective supply and an upper bound. The supply fraction uses VO₂, not delivery,
so oxygen extraction is part of the chain.

## 7. Control modes

Both modes share the same oxygen chain, stores, and fuel model. **The only
difference is the control law**, so the comparison isolates pacing.

### Uncontrolled — counterfactual

- Actual speed is held at the target until a limiting reserve is empty.
- The runner then **crashes**: movement stops and ATP output collapses.
- This is deliberately unrealistic. Real fatigue is graded, and "hitting the
  wall" or heat collapse is not a clean tank-empty.
- Label: *"Counterfactual: no pacing control. Real athletes rarely fail this
  way."*

### Controlled — hypothesis

- A simple feedback controller reduces actual speed as fatigue rises.
- The runner slows gradually, demand falls, and the reserves stabilise.
- It can finish the goal distance; if the target is not sustainable, it settles
  at a slower pace.
- The controller is reactive, not truly anticipatory. Label it *"Protective
  pacing (hypothesis)"*, not "the central governor".
- If the controller cannot prevent depletion at an extreme target, the run still
  ends as crashed.
- Competing accounts (psychobiological, anticipatory regulation) are noted in
  the UI and the spec.

### Presentation

- An accelerated clock, initially **1 real second = 1 model minute**, with
  Start and Reset.
- Hard stop for the crash, with a didactic label.
- Goal distance **10 km** by default, so the controlled run has a finish. The
  run also ends at a 4 h cap, so a very slow settle cannot run forever.
- Readouts: elapsed time, distance, reserves, fatigue, status.

## 8. User interface

### Views

- **Steady state** (default): full stores, no fatigue or start-up transient.
  Shows the instantaneous ATP demand, the carb/fat shares on the fuel pipes, and
  the cardiovascular chain. Stores, duration, the run, and the redundant bottom
  fuel-mix/oxygen-limited readouts are hidden.
- **Over time**: adds glycogen and fat stores, goal distance, the duration
  estimate, and the dynamic run with fatigue and pacing.

### Map

- The map runs vertically: carbohydrate, fat, and oxygen enter at the top; the
  mitochondrion occupies the middle; the ATP/ADP pool and demand pipe lead down
  to the runner at the bottom.
- The ATP/ADP box is a conserved-pool split bar: green ATP, orange ADP + Pi;
  the green share is labelled ATP share and stands for ATP / (ATP + ADP). It is
  a fast buffer, not a fuel store. The displayed share is illustrative; the real
  ratio is tightly buffered and compartmentalized.
- Glycolysis contributes 2 ATP net per glucose directly to the pool via a small
  branch; its per-unit ATP packet travels that branch. The detailed text also
  notes the 2 NADH.
- The picture uses one shared ATP/ADP pool; cytosolic and mitochondrial pools
  are linked by shuttles in reality.
- A second bar beside the pool splits ATP output by source. The glycolytic share
  is `carb fraction × 2/30`; fat contributes no ATP directly through
  glycolysis. The split is illustrative but uses the same yield assumptions as
  the fuel boxes.
- The current carb/fat share of ATP is written beside the fuel pipes, below the
  fuel boxes.
- Pyruvate has a reversible branch to lactate outside the mitochondrion, drawn
  with a two-headed dashed arrow labelled LDH. The branch shows that lactate
  formation is reversible and can regenerate NAD⁺, and that lactate can leave
  the muscle and be reused. Absolute lactate concentration (mmol/L) is not
  modelled.
- The same graph includes a lactate shuttle from glycolytic muscle → blood →
  heart/oxidative fibre → pyruvate → ATP. It is schematic; the liver/glucose
  Cori cycle is mentioned but not drawn.
- The same graph includes a lactate balance showing relative blood lactate from
  production versus clearance, using a first-order toy model:
  `glycolytic load = pace × carb`;
  `production = 0.12 + 0.45 × glycolytic load + 0.45 × anaerobic load`;
  `clearance capacity = 0.45 + 0.35 × oxygen capacity`;
  `clearance = clearance capacity × relative blood lactate`;
  `dL/dt = (production − clearance) / 6 s`.
  Bars are scaled to 0.8 and the blood-lactate level is relative (0–1), not
  mmol/L. The balance is illustrative: it omits lactate transport delays, Cori
  cycle dynamics, acidosis, and individual calibration.
- Blue markers show oxygen entering from the top and water leaving to the right.
  Marker density and line width follow actual oxygen use
  (`min(pace, oxygen capacity)`), so the stream follows use rather than the
  athlete's capacity alone.
- The map uses a discrete emission clock of one illustrative time unit (1 s).
  Each unit, the sources emit labelled packets with the ATP made during that
  unit: glycolysis gets `total × carb × 2/30`, and the mitochondrion gets the
  remainder. Packet amounts are per time unit, not per fuel molecule; the
  absolute scale (`ATP_PER_UNIT_MAX = 60`) is illustrative. Fractional
  glycolytic ATP is carried forward so the average share is preserved.
- A demand pipe from the pool to the runner widens with actual speed; its width
  is an illustrative demand cue, not a measured conductance.
- The pace slider sits with the brain/pacing box at the runner; the box is
  labelled a hypothesis.
- Demand and carrier markers move at a constant speed. Demand is conveyed by
  marker density, parallel lanes, and pipe width, not by marker speed. The
  runner's cadence still follows pace.
- The energy charge is demand-driven; the slow reserves are shown separately in
  the Over time view when it is enabled.
- Fuels, pathway nodes, and pipes use distinct colours: carbs pink, fat amber,
  glycolysis teal, pyruvate purple, beta oxidation gold, TCA green, carriers
  indigo, ATP green; oxygen and water are blue. The ATP source bar uses teal for
  glycolysis and purple for the mitochondrion. The demand pipe runs from ATP
  green to ADP orange.
- In the current focused view the detailed pathway is always shown; clicking
  glycolysis, pyruvate, beta oxidation, the TCA cycle, electron carriers, the
  mitochondrion (oxidative phosphorylation), or the ATP/ADP pool opens a short
  explanation below the map. The details/view toggles, advanced panel, reference
  map, and lower limits/transport/notes/caution sections are hidden for now.

### Quick view

- target pace
- pacing mode switch
- Start / Reset
- elapsed time and distance
- glycogen and anaerobic-reserve bars
- duration estimate

### Advanced panel

- heart rate and stroke volume
- O₂ source (`override` / `physiology`)
- a-vO₂ difference
- glycogen and fat stores
- training status
- controller gain
- goal distance

### Run panel

- Start and Reset.
- Protective pacing toggle.
- Time, distance, pace, and status.
- Glycogen, anaerobic-reserve, and fatigue bars.
- The run advances at one model minute per real second and ends at 10 km, a
  crash, or the 4 h cap.

### Readouts

- cardiac output, O₂ delivery, and supply fraction
- ATP supply split
- carbohydrate/fat mix
- fatigue and limiting factor
- status (running / crashed / finished)

Oxygen capacity is not exposed as a pacing control. By default it is a fixed
athlete trait; the hidden advanced option can derive it from heart rate and
stroke volume. The readout shows the resulting supply fraction relative to
current demand.

The controlled mode carries a visible "hypothesis" badge.

### Transport view (Level 1, static)

- Oxygen cascade from air to mitochondria, with fixed illustrative capacities
  and a bottleneck marker.
- Proton circuit showing the ETC charging the membrane and ATP synthase
  discharging it.
- No solver and no live coupling yet; the view establishes the visual language
  for gradients and pipe capacities.

## 9. Scientific framing

**Established:**

- fatigue is multifactorial;
- athletes regulate pace and slow before absolute failure;
- the oxygen transport chain and the Fick principle;
- substrate use shifts with intensity and oxygen availability.

**Model choices:**

- normalised ATP demand;
- fixed, illustrative constants;
- a reactive feedback controller;
- fat stores treated as effectively non-limiting.

**Visualization cues:**

- Flow markers move at a constant speed. Demand is shown by marker density,
  parallel lanes, and pipe width; the runner's cadence still follows pace.
- The carbohydrate fuel dashes move faster than the fat dashes as a qualitative
  rate cue.
- The energy charge is a visual proxy, not a measured ATP/ADP ratio.
- ATP yields are approximate textbook values.

**Hypothesis:**

- protective pacing, often discussed as the central governor;
- competing accounts: psychobiological model, anticipatory regulation;
- the uncontrolled crash is a counterfactual, not a claim about real failure.

**Limitations:**

- no heat, hydration, motivation, or end-spurt;
- no individual calibration;
- the controller is not a validated model of the brain;
- the hard stop is a teaching device.

## 10. References

- Brooks GA, Mercier J. Balance of carbohydrate and lipid utilization during
  exercise: the "crossover" concept. *J Appl Physiol.* 1994.
- van Loon LJC, Greenhaff PL, Constantin-Teodosiu D, Saris WHM, Wagenmakers AJM.
  The effects of increasing exercise intensity on muscle fuel utilisation in
  humans. *J Physiol.* 2001.
- Noakes TD. Fatigue is a brain-derived emotion that regulates the exercise
  behavior to ensure the protection of whole body homeostasis. *Front Physiol.*
  2012.
- Marcora SM, Staiano W. The limit to exercise tolerance in humans: mind over
  muscle? *Eur J Appl Physiol.* 2010.
- Edwards AM, Polman RCJ. Pacing and awareness: brain regulation of physical
  activity. *Sports Med.* 2013.
- Lambert EV, St Clair Gibson A, Noakes TD. Complex systems model of fatigue.
  *Br J Sports Med.* 2005.
- Jones AM, Vanhatalo A, Burnley M, Morton RH, Poole DC. Critical power:
  implications for determination of VO₂max and exercise tolerance.
  *Med Sci Sports Exerc.* 2010.
- Åstrand P-O, Rodahl K. *Textbook of Work Physiology.* Standard reference for
  oxygen transport.

## 11. Implementation stages

1. **Structural refactor (implemented).** A single `model` object and a `derive()`
   function; the existing pace, oxygen, mix, and duration values are moved into
   it. No visual change.
2. **Stores (implemented).** Expose glycogen and fat; glycogen scales the
   duration estimate and fat availability caps the fat share.
3. **Physiology chain (implemented).** Add heart rate, stroke volume, cardiac
   output, and O₂ delivery, with the direct override retained.
4. **Control modes (implemented).** Add the dynamic run loop, Start/Reset,
   crash/finish, and the controlled controller.
5. **Environment and training.** Altitude, temperature, training status.

After each stage: review, then continue.

## 12. Open questions

- Should training status shift the carbohydrate curve or only capacity?
- Should heat and hydration become fatigue signals, or stay out of scope?
- Is a simple feedback controller enough, or does the demonstration need an
  anticipatory/goal-aware controller?
- Should the two modes be shown side by side later?
- Should any of the constants ever be calibrated, or remain illustrative?
