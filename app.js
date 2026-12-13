(() => {
  'use strict';

  // Duration of one full animation cycle. All motion is derived from a single
  // phase value, so pausing, reduced motion, and later stepping stay simple.
  const BASE_LOOP_MS = 1400;
  const MIN_LOOP_MS = 800;
  const ATP_DOTS = 7;
  const O2_DEMAND_MAX = 4; // L/min at 100% pace, illustrative
  const MAX_SPEED_KMH = 20; // speed at 100% pace, illustrative
  const TIME_LIMIT_MIN = 240;
  const MODEL_MINUTES_PER_SECOND = 1;

  // The story is data-driven; later increments add steps here and mark scene
  // layers with data-min-step so they appear from that step onward.
  const STEPS = [
    {
      title: 'The loop',
      caption: 'Muscles run on ATP, and they spend it within seconds. To keep running, ATP has to be remade continuously from the fuel you eat.',
      note: 'Simplified for now: the converter is a black box, and the oxygen route appears later.',
      desc: 'Carbohydrate and fat flow into a converter box that makes ATP. ATP travels to a running stick figure. For now the converter is a black box and oxygen is not shown.',
    },
    {
      title: 'Inside the converter',
      caption: 'The converter is a mitochondrion, a small structure inside the muscle cell. Most of the ATP used during endurance exercise is made here.',
      note: 'The drawing is schematic: the folded inner membrane where the machinery sits is left out.',
      desc: 'Carbohydrate and fat flow into a mitochondrion, which makes ATP. ATP travels to a running stick figure.',
    },
    {
      title: "Oxygen's job",
      caption: 'Oxygen is the end of the line: it accepts electrons from carrier molecules and becomes water. That keeps the conveyor moving and ATP being made — which is why breathing rises with pace.',
      note: "Oxygen doesn't burn fuel directly; it takes electrons at the end of a chain.",
      desc: 'Carbohydrate and fat flow into a mitochondrion. Inside, electron carriers move along a chain toward oxygen, which becomes water. ATP travels to a running stick figure.',
    },
    {
      title: 'Carbohydrate',
      caption: 'Carbohydrate is broken down in the cytosol, outside the mitochondrion. The product, pyruvate, enters the mitochondrion, where far more ATP can be made. Glycolysis itself makes only a little ATP.',
      note: 'Glycolysis happens in the cytosol, the fluid around the mitochondrion. It does not need oxygen.',
      desc: 'Carbohydrate is broken down through glycolysis to pyruvate outside the mitochondrion, making a little ATP. Pyruvate enters the mitochondrion. ATP travels to a running stick figure.',
    },
    {
      title: 'Fat',
      caption: 'Fat is stored as fatty acids. They are carried into the mitochondrion and chopped into two-carbon pieces, which feed the same machinery as carbohydrate.',
      note: 'Fat is energy-dense, but it needs more oxygen and responds more slowly to a change in pace than carbohydrate.',
      desc: 'Fatty acids enter the mitochondrion and are broken into two-carbon pieces through beta oxidation. Both fuels feed the same machinery. ATP travels to a running stick figure.',
    },
    {
      title: 'The shared furnace',
      caption: 'Both fuels end up in the same cycle, the TCA cycle. It loads electron carriers, which deliver electrons to oxygen and keep ATP being made.',
      note: 'The TCA cycle is also called the citric acid cycle. The story shows it as a single furnace.',
      desc: 'Carbohydrate and fat both enter the TCA cycle inside the mitochondrion. The cycle loads electron carriers, which pass electrons to oxygen. ATP travels to a running stick figure.',
    },
    {
      title: 'The mix',
      caption: 'Which fuel supplies more ATP depends on pace, training, oxygen, and what is available. At higher pace or lower oxygen, carbohydrate supplies a larger share. The bars below show the mix for the current settings.',
      note: "Illustrative, not a measurement: fat's share falls as pace rises, but absolute fat oxidation peaks at moderate intensity. Training and diet shift the curve.",
      desc: 'The story ends with both fuels feeding the same mitochondrial machinery. A pace slider below changes the carbohydrate and fat shares, which are illustrative rather than measured.',
    },
    {
      title: 'Speed and yield',
      caption: 'Carbohydrate can supply ATP quickly; fat is slower to mobilise and oxidise. But one fatty acid yields far more ATP than one glucose. The carbohydrate route is drawn moving faster here.',
      note: 'Approximate yields for complete oxidation: about 30 ATP per glucose and 106 per 16-carbon fatty acid. Speeds and yields are illustrative.',
      desc: 'The carbohydrate route is drawn moving faster than the fat route. Approximate ATP yields are shown per molecule. ATP travels to a running stick figure.',
    },
    {
      title: 'How long?',
      caption: 'Sustainable duration falls steeply as pace rises or oxygen falls. The estimate under the sliders combines a finite anaerobic reserve with glycogen use. Start a run to watch it happen.',
      note: 'Uncontrolled pacing crashes when a reserve empties — a counterfactual. Protective pacing slows first, so it lasts longer. Both are illustrative.',
      desc: 'The model estimates how long the current pace can be held and can run the reserves down over time. Uncontrolled pacing stops when a reserve empties; protective pacing slows instead. The estimates are illustrative.',
    },
  ];

  const scene = document.getElementById('scene');
  const stepTitle = document.getElementById('story-step');
  const caption = document.getElementById('story-caption');
  const note = document.getElementById('story-note');
  const reducedNote = document.getElementById('reduced-note');
  const prevBtn = document.getElementById('story-prev');
  const nextBtn = document.getElementById('story-next');
  const pauseBtn = document.getElementById('story-pause');

  const paceInput = document.getElementById('pace');
  const paceValue = document.getElementById('pace-value');
  const oxygenInput = document.getElementById('oxygen');
  const oxygenValue = document.getElementById('oxygen-value');
  const glycogenInput = document.getElementById('glycogen');
  const glycogenValue = document.getElementById('glycogen-value');
  const fatInput = document.getElementById('fat');
  const fatValue = document.getElementById('fat-value');
  const goalDistanceInput = document.getElementById('goal-distance');
  const goalDistanceValue = document.getElementById('goal-distance-value');
  const heartRateInput = document.getElementById('heart-rate');
  const heartRateValue = document.getElementById('heart-rate-value');
  const strokeVolumeInput = document.getElementById('stroke-volume');
  const strokeVolumeValue = document.getElementById('stroke-volume-value');
  const o2SourceInput = document.getElementById('o2-source');
  const physioReadout = document.getElementById('physio-readout');
  const runStartBtn = document.getElementById('run-start');
  const runResetBtn = document.getElementById('run-reset');
  const pacingModeInput = document.getElementById('pacing-mode');
  const runTimeEl = document.getElementById('run-time');
  const runDistanceEl = document.getElementById('run-distance');
  const runGoalEl = document.getElementById('run-goal');
  const runSpeedEl = document.getElementById('run-speed');
  const runStatusEl = document.getElementById('run-status');
  const runGlycogenEl = document.getElementById('run-glycogen');
  const runGlycogenPct = document.getElementById('run-glycogen-pct');
  const runReserveEl = document.getElementById('run-reserve');
  const runReservePct = document.getElementById('run-reserve-pct');
  const runFatigueEl = document.getElementById('run-fatigue');
  const runFatiguePct = document.getElementById('run-fatigue-pct');
  const runNoteEl = document.getElementById('run-note');
  const mixCarb = document.getElementById('mix-carb');
  const mixFat = document.getElementById('mix-fat');
  const carbShareEl = document.getElementById('carb-share');
  const fatShareEl = document.getElementById('fat-share');
  const anaerobicFill = document.getElementById('anaerobic-fill');
  const anaerobicSummary = document.getElementById('anaerobic-summary');
  const sustainValue = document.getElementById('sustain-value');
  const sustainLimit = document.getElementById('sustain-limit');
  const sustainFill = document.getElementById('sustain-fill');
  const o2Flows = document.querySelectorAll('.o2-flow');

  const atpPath = document.getElementById('atp-path');
  const atpDots = document.getElementById('atp-dots');
  const sceneDesc = document.getElementById('scene-desc');
  const bob = document.getElementById('bob');
  const flows = {
    carb: document.getElementById('flow-carb'),
    fat: document.getElementById('flow-fat'),
  };

  const legs = [
    { hip: document.getElementById('leg-a'), knee: document.getElementById('leg-a-lower'), offset: 0 },
    { hip: document.getElementById('leg-b'), knee: document.getElementById('leg-b-lower'), offset: Math.PI },
  ];
  const arms = [
    { shoulder: document.getElementById('arm-a'), elbow: document.getElementById('arm-a-lower'), offset: 0 },
    { shoulder: document.getElementById('arm-b'), elbow: document.getElementById('arm-b-lower'), offset: Math.PI },
  ];

  const dots = [];
  for (let i = 0; i < ATP_DOTS; i++) {
    const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    dot.setAttribute('class', 'atp-dot');
    dot.setAttribute('r', '5');
    atpDots.appendChild(dot);
    dots.push(dot);
  }

  const atpLength = atpPath.getTotalLength();

  const carrierHost = document.getElementById('carrier-dots');
  const carriers = [];
  for (let i = 0; i < 4; i++) {
    const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    dot.setAttribute('class', 'carrier-dot');
    dot.setAttribute('r', '3.5');
    carrierHost.appendChild(dot);
    carriers.push(dot);
  }

  // The instructional model, following MODEL.md. Only the parameters wired to
  // the current page are active; the rest document the structure for later
  // stages and are not yet used by derive().
  const model = {
    task: {
      targetSpeed: 0.5, // fraction of maximal aerobic speed
      goalDistance: 10,
    },
    environment: {
      altitude: 0,
      temperature: 15,
    },
    athlete: {
      bodyMass: 70,
      glycogen: 1,
      fat: 1,
      trainingStatus: 0.5,
    },
    physiology: {
      o2Source: 'override', // 'override' or 'physiology'
      o2Override: 1, // fraction of demand
      heartRate: 160,
      strokeVolume: 100,
      o2Content: 200,
      aVo2diff: 150,
    },
    control: {
      pacingMode: 'uncontrolled',
      controllerGain: 0.5,
    },
    derived: {},
  };

  const sim = {
    status: 'ready',
    time: 0,
    distance: 0,
    glycogen: model.athlete.glycogen,
    reserve: 1,
    fatigue: 0,
    actualSpeed: model.task.targetSpeed,
  };

  const state = {
    step: 0,
    phase: 0,
    playing: false,
    reduced: false,
    lastFrame: 0,
  };

  let frameId = 0;

  // Illustrative proportion of ATP from carbohydrate, from 0 (easy) to 1
  // (maximal pace). Fat supplies the rest. This is a toy curve: it ignores
  // training status, fuel availability, and absolute fat oxidation, which
  // peaks at moderate intensity rather than declining monotonically.
  function carbShare(pace) {
    const t = Math.min(1, Math.max(0, (pace - 0.3) / 0.7));
    const smooth = t * t * (3 - 2 * t);
    return 0.32 + 0.63 * smooth;
  }

  function loopMs() {
    const speed = sim.status === 'running' ? sim.actualSpeed : model.task.targetSpeed;
    return BASE_LOOP_MS + (MIN_LOOP_MS - BASE_LOOP_MS) * Math.max(0.05, speed);
  }

  // Oxygen is the aerobic capacity as a fraction of maximal ATP demand. Any
  // deficit is covered by glycolysis until demand is met. This is a toy, not a
  // physiological model.
  function fuelSplit(pace, oxygen) {
    if (pace <= 0) return { carb: carbShare(0), oxygenLimited: 0 };
    const aerobic = Math.min(pace, oxygen);
    const deficit = pace - aerobic;
    const carb = (deficit + aerobic * carbShare(aerobic)) / pace;
    return {
      carb: Math.min(1, Math.max(0, carb)),
      oxygenLimited: deficit / pace,
    };
  }

  // Illustrative endurance model: a finite anaerobic reserve and a finite
  // glycogen store. Constants are chosen for plausible durations, not fitted to
  // data. Above 80% pace a small anaerobic contribution is assumed even with
  // ample oxygen.
  const ANAEROBIC_RESERVE = 1.5;
  const GLYCOGEN_STORE = 12;

  function estimateDuration(pace, carb, oxygenLimited, glycogen) {
    const baseline = Math.max(0, pace - 0.8) * 1.25;
    const anaerobicLoad = Math.min(1, oxygenLimited + baseline);
    const anaerobicTime = anaerobicLoad > 0
      ? ANAEROBIC_RESERVE / (anaerobicLoad * Math.max(pace, 0.01))
      : Infinity;
    const store = GLYCOGEN_STORE * Math.min(1, Math.max(0, glycogen));
    const glycogenTime = store / (Math.pow(pace, 2.5) * carb + 0.0001);
    return anaerobicTime < glycogenTime
      ? { minutes: anaerobicTime, limit: 'anaerobic capacity' }
      : { minutes: glycogenTime, limit: 'glycogen' };
  }

  function formatDuration(minutes) {
    if (!Number.isFinite(minutes) || minutes >= 240) return '4 h+';
    if (minutes >= 90) return `~${(minutes / 60).toFixed(1)} h`;
    return `~${Math.round(minutes)} min`;
  }

  // Single derivation path for the current model.
  function oxygenState(m) {
    const cardiacOutput = (m.physiology.heartRate * m.physiology.strokeVolume) / 1000;
    const o2Delivery = (cardiacOutput * m.physiology.o2Content) / 1000;
    const vo2 = (cardiacOutput * m.physiology.aVo2diff) / 1000;
    const capacity = m.physiology.o2Source === 'physiology'
      ? Math.min(1, vo2 / O2_DEMAND_MAX)
      : Math.min(1, Math.max(0, m.physiology.o2Override));
    return { cardiacOutput, o2Delivery, vo2, capacity };
  }

  function deriveAtSpeed(m, speed, glycogen, reserve) {
    const pace = Math.min(1, Math.max(0, speed));
    const o2 = oxygenState(m);
    const demand = Math.max(pace, 0.01) * O2_DEMAND_MAX;
    const supply = Math.min(1, o2.vo2 / demand);
    const split = fuelSplit(pace, o2.capacity);
    const fatAvailable = Math.min(1, Math.max(0, m.athlete.fat));
    const fat = Math.min(1 - split.carb, fatAvailable);
    const carb = 1 - fat;
    const baseline = Math.max(0, pace - 0.8) * 1.25;
    const anaerobicLoad = Math.min(1, split.oxygenLimited + baseline);
    const fatigue = Math.min(
      1,
      Math.max(
        0,
        0.5 * anaerobicLoad + 0.6 * (1 - glycogen) + 0.4 * (1 - reserve),
      ),
    );
    return {
      pace,
      oxygen: o2.capacity,
      carb,
      fat,
      oxygenLimited: split.oxygenLimited,
      anaerobicLoad,
      fatigue,
      physiology: {
        cardiacOutput: o2.cardiacOutput,
        o2Delivery: o2.o2Delivery,
        vo2: o2.vo2,
        demand,
        capacity: o2.capacity,
        supply,
      },
    };
  }

  function derive(m) {
    const result = deriveAtSpeed(m, m.task.targetSpeed, m.athlete.glycogen, 1);
    const duration = estimateDuration(
      result.pace,
      result.carb,
      result.oxygenLimited,
      m.athlete.glycogen,
    );
    return {
      ...result,
      duration: {
        minutes: duration.minutes,
        limit: duration.limit,
        label: formatDuration(duration.minutes),
      },
    };
  }

  function updateModel() {
    model.task.targetSpeed = Number(paceInput.value) / 100;
    model.task.goalDistance = Number(goalDistanceInput.value);
    model.athlete.glycogen = Number(glycogenInput.value) / 100;
    model.athlete.fat = Number(fatInput.value) / 100;
    model.physiology.heartRate = Number(heartRateInput.value);
    model.physiology.strokeVolume = Number(strokeVolumeInput.value);

    const wasPhysiology = model.physiology.o2Source === 'physiology';
    const usePhysiology = o2SourceInput.checked;
    model.physiology.o2Source = usePhysiology ? 'physiology' : 'override';
    if (!usePhysiology) {
      if (wasPhysiology) {
        oxygenInput.value = String(Math.round(model.physiology.o2Override * 100));
      } else {
        model.physiology.o2Override = Number(oxygenInput.value) / 100;
      }
    }

    const derived = derive(model);
    model.derived = derived;
    if (usePhysiology) {
      oxygenInput.value = String(Math.round(derived.oxygen * 100));
    }
    oxygenInput.disabled = usePhysiology;

    const { pace, oxygen, carb, oxygenLimited, duration } = derived;
    const phys = derived.physiology;

    const carbPct = Math.round(carb * 100);
    const fatPct = 100 - carbPct;
    const limitedPct = Math.round(oxygenLimited * 100);
    const glycogenPct = Math.round(model.athlete.glycogen * 100);
    const fatStorePct = Math.round(model.athlete.fat * 100);

    paceValue.textContent = `${Math.round(pace * 100)}% of max`;
    oxygenValue.textContent = usePhysiology
      ? `${Math.round(oxygen * 100)}% (derived)`
      : `${Math.round(oxygen * 100)}% of max`;
    glycogenValue.textContent = `${glycogenPct}%`;
    fatValue.textContent = `${fatStorePct}%`;
    goalDistanceValue.textContent = `${model.task.goalDistance} km`;
    heartRateValue.textContent = `${model.physiology.heartRate} bpm`;
    strokeVolumeValue.textContent = `${model.physiology.strokeVolume} mL`;
    physioReadout.textContent = `Cardiac output ${phys.cardiacOutput.toFixed(1)} L/min · O₂ delivery ${phys.o2Delivery.toFixed(1)} L/min · VO₂ ${phys.vo2.toFixed(1)} L/min · supply ${Math.round(phys.supply * 100)}% of demand`;
    mixCarb.style.width = `${carbPct}%`;
    mixFat.style.width = `${fatPct}%`;
    carbShareEl.textContent = `${carbPct}%`;
    fatShareEl.textContent = `${fatPct}%`;
    anaerobicFill.style.transform = `scaleX(${oxygenLimited.toFixed(2)})`;
    anaerobicSummary.textContent = `Oxygen-limited ${limitedPct}%`;

    sustainValue.textContent = duration.label;
    sustainLimit.textContent = `limited by ${duration.limit}`;
    const barPct = Math.min(
      100,
      (Math.log10(Math.min(duration.minutes, 240) + 1) / Math.log10(241)) * 100,
    );
    sustainFill.style.transform = `scaleX(${(barPct / 100).toFixed(3)})`;
    sustainFill.style.background = duration.limit === 'anaerobic capacity' ? '#c2603a' : '#4a86a8';

    paceInput.setAttribute(
      'aria-valuetext',
      `${Math.round(pace * 100)} percent of maximum pace, ${carbPct} percent carbohydrate, ${fatPct} percent fat, sustainable for ${duration.label}`,
    );
    const oxygenSourceText = usePhysiology ? ', derived from heart rate and stroke volume' : '';
    oxygenInput.setAttribute(
      'aria-valuetext',
      `${Math.round(oxygen * 100)} percent of maximal oxygen demand${oxygenSourceText}, ${limitedPct} percent of ATP oxygen-limited, sustainable for ${duration.label}`,
    );
    heartRateInput.setAttribute('aria-valuetext', `${model.physiology.heartRate} beats per minute`);
    strokeVolumeInput.setAttribute('aria-valuetext', `${model.physiology.strokeVolume} millilitres`);
    glycogenInput.setAttribute('aria-valuetext', `${glycogenPct} percent of full glycogen store`);
    fatInput.setAttribute('aria-valuetext', `${fatStorePct} percent of full fat store`);
    goalDistanceInput.setAttribute('aria-valuetext', `${model.task.goalDistance} kilometres`);

    flows.carb.style.strokeWidth = (1.5 + 2.5 * carb).toFixed(2);
    flows.fat.style.strokeWidth = (1.5 + 2.5 * (1 - carb)).toFixed(2);

    const o2Width = (1 + 1.4 * oxygen).toFixed(2);
    const o2Opacity = (0.3 + 0.7 * oxygen).toFixed(2);
    o2Flows.forEach((path) => {
      path.style.strokeWidth = o2Width;
      path.style.opacity = o2Opacity;
    });

    if (sim.status === 'ready') {
      resetRunState();
      updateRunUI();
      syncRunButtons();
    }
  }

  const STATUS_LABELS = {
    ready: 'ready',
    running: 'running',
    crashed: 'crashed',
    finished: 'finished',
    timeout: '4 h cap',
  };

  const LOCKED_INPUTS = [
    paceInput,
    goalDistanceInput,
    glycogenInput,
    fatInput,
    heartRateInput,
    strokeVolumeInput,
    o2SourceInput,
    pacingModeInput,
  ];

  function setInputsLocked(locked) {
    LOCKED_INPUTS.forEach((input) => {
      input.disabled = locked;
    });
    oxygenInput.disabled = locked || model.physiology.o2Source === 'physiology';
  }

  function formatRunTime(minutes) {
    const total = Math.max(0, Math.round(minutes * 60));
    const seconds = total % 60;
    const totalMinutes = Math.floor(total / 60);
    if (totalMinutes >= 60) {
      const hours = Math.floor(totalMinutes / 60);
      const mins = totalMinutes % 60;
      return `${hours}:${String(mins).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    }
    return `${totalMinutes}:${String(seconds).padStart(2, '0')}`;
  }

  function setRunBar(element, label, value) {
    const clamped = Math.min(1, Math.max(0, value));
    element.style.transform = `scaleX(${clamped.toFixed(3)})`;
    label.textContent = `${Math.round(clamped * 100)}%`;
  }

  function updateRunUI() {
    runTimeEl.textContent = formatRunTime(sim.time);
    runDistanceEl.textContent = `${sim.distance.toFixed(1)} km`;
    runGoalEl.textContent = `${model.task.goalDistance.toFixed(1)} km`;
    runSpeedEl.textContent = `${Math.round(sim.actualSpeed * 100)}%`;
    runStatusEl.textContent = STATUS_LABELS[sim.status] || sim.status;
    setRunBar(runGlycogenEl, runGlycogenPct, sim.glycogen);
    setRunBar(runReserveEl, runReservePct, sim.reserve);
    setRunBar(runFatigueEl, runFatiguePct, sim.fatigue);
  }

  function updateRunNote() {
    if (state.reduced) {
      runNoteEl.textContent = 'The run is unavailable while reduced motion is active.';
      return;
    }
    const controlled = model.control.pacingMode === 'controlled';
    runNoteEl.textContent = controlled
      ? 'Hypothesis: speed falls as fatigue rises, so the run slows instead of crashing. A toy controller, not a proven mechanism.'
      : 'Counterfactual: speed is held until a reserve empties; the run then crashes. Real athletes slow first.';
  }

  function syncRunButtons() {
    runStartBtn.disabled = state.reduced || sim.status !== 'ready';
    runStartBtn.title = state.reduced ? 'Unavailable while reduced motion is active' : '';
    runResetBtn.disabled = sim.status === 'ready';
  }

  function resetRunState() {
    sim.time = 0;
    sim.distance = 0;
    sim.glycogen = model.athlete.glycogen;
    sim.reserve = 1;
    sim.fatigue = deriveAtSpeed(model, model.task.targetSpeed, sim.glycogen, 1).fatigue;
    sim.actualSpeed = model.task.targetSpeed;
  }

  function startRun() {
    if (sim.status !== 'ready' || state.reduced) return;
    resetRunState();
    sim.status = 'running';
    setInputsLocked(true);
    syncRunButtons();
    updateRunUI();
    setPlaying(true);
  }

  function resetRun() {
    sim.status = 'ready';
    resetRunState();
    setInputsLocked(false);
    syncRunButtons();
    updateRunUI();
  }

  function stepSimulation(dtMin) {
    if (sim.status !== 'running') return;

    const target = model.task.targetSpeed;
    const speed = model.control.pacingMode === 'controlled'
      ? Math.max(0, target * (1 - model.control.controllerGain * sim.fatigue))
      : target;
    sim.actualSpeed = speed;

    const before = deriveAtSpeed(model, speed, sim.glycogen, sim.reserve);
    const glycogenRate = (Math.pow(before.pace, 2.5) * before.carb) / GLYCOGEN_STORE;
    const reserveRate = (before.anaerobicLoad * before.pace) / ANAEROBIC_RESERVE;
    sim.glycogen = Math.max(0, sim.glycogen - glycogenRate * dtMin);
    sim.reserve = Math.max(0, sim.reserve - reserveRate * dtMin);
    sim.distance += ((speed * MAX_SPEED_KMH) / 60) * dtMin;
    sim.time += dtMin;

    sim.fatigue = deriveAtSpeed(model, speed, sim.glycogen, sim.reserve).fatigue;

    if (sim.distance >= model.task.goalDistance) {
      sim.status = 'finished';
    } else if (sim.time >= TIME_LIMIT_MIN) {
      sim.status = 'timeout';
    } else if (sim.glycogen <= 0 || sim.reserve <= 0) {
      sim.status = 'crashed';
    }

    if (sim.status !== 'running') {
      syncRunButtons();
    }
    updateRunUI();
  }

  function render(phase) {
    const theta = phase * Math.PI * 2;

    for (const leg of legs) {
      const t = theta + leg.offset;
      const hip = -30 * Math.sin(t);
      const knee = 14 + 80 * Math.pow(Math.max(0, Math.cos(t)), 2);
      leg.hip.setAttribute('transform', `rotate(${hip.toFixed(2)} 760 258)`);
      leg.knee.setAttribute('transform', `rotate(${knee.toFixed(2)} 760 298)`);
    }

    for (const arm of arms) {
      const t = theta + arm.offset;
      const shoulder = 22 * Math.sin(t);
      const elbow = -(62 + 10 * Math.sin(t + 0.6));
      arm.shoulder.setAttribute('transform', `rotate(${shoulder.toFixed(2)} 764 204)`);
      arm.elbow.setAttribute('transform', `rotate(${elbow.toFixed(2)} 764 230)`);
    }

    // Drop the body as the legs split, so the stance foot stays near the ground.
    const bobY = 6 - 6 * Math.cos(2 * theta);
    bob.setAttribute('transform', `translate(0 ${bobY.toFixed(2)})`);

    const travelled = phase * 2;
    dots.forEach((dot, index) => {
      const position = (travelled + index / ATP_DOTS) % 1;
      const point = atpPath.getPointAtLength(position * atpLength);
      dot.setAttribute('cx', point.x.toFixed(1));
      dot.setAttribute('cy', point.y.toFixed(1));
      const fadeIn = Math.min(1, position / 0.08);
      const fadeOut = Math.min(1, (1 - position) / 0.16);
      dot.style.opacity = Math.min(fadeIn, fadeOut).toFixed(2);
    });

    // Illustrative relative rates: carbohydrate flows faster than fat.
    flows.carb.style.strokeDashoffset = (-(phase * 96)).toFixed(1);
    flows.fat.style.strokeDashoffset = (-(phase * 32)).toFixed(1);

    carriers.forEach((dot, index) => {
      const position = (phase * 2 + index / carriers.length) % 1;
      dot.setAttribute('cx', (462 + position * 78).toFixed(1));
      dot.setAttribute('cy', '252');
      dot.style.opacity = Math.min(1, position / 0.12, (1 - position) / 0.12).toFixed(2);
    });
  }

  function frame(now) {
    if (!state.lastFrame) state.lastFrame = now;
    const delta = Math.min(now - state.lastFrame, 100);
    state.lastFrame = now;

    if (sim.status === 'running') {
      stepSimulation((delta / 1000) * MODEL_MINUTES_PER_SECOND);
    }

    const frozen = sim.status === 'crashed'
      || sim.status === 'finished'
      || sim.status === 'timeout';
    if (!frozen) {
      state.phase = (state.phase + delta / loopMs()) % 1;
    }
    render(state.phase);
    frameId = requestAnimationFrame(frame);
  }

  function start() {
    if (frameId) return;
    state.lastFrame = 0;
    frameId = requestAnimationFrame(frame);
  }

  function stop() {
    if (!frameId) return;
    cancelAnimationFrame(frameId);
    frameId = 0;
  }

  function setPlaying(playing) {
    state.playing = playing;
    pauseBtn.textContent = playing ? 'Pause' : 'Play';
    if (playing) start();
    else stop();
  }

  function setStep(index) {
    const clamped = Math.max(0, Math.min(STEPS.length - 1, index));
    state.step = clamped;
    const step = STEPS[clamped];

    stepTitle.textContent = `${clamped + 1} / ${STEPS.length} · ${step.title}`;
    caption.textContent = step.caption;
    note.textContent = step.note || '';
    note.hidden = !step.note;
    sceneDesc.textContent = step.desc;

    scene.dataset.step = String(clamped);
    scene.querySelectorAll('[data-min-step], [data-max-step]').forEach((layer) => {
      const min = layer.dataset.minStep === undefined ? 0 : Number(layer.dataset.minStep);
      const max = layer.dataset.maxStep === undefined ? Infinity : Number(layer.dataset.maxStep);
      const hidden = clamped < min || clamped > max;
      layer.classList.toggle('is-hidden', hidden);
      layer.setAttribute('aria-hidden', hidden ? 'true' : 'false');
    });

    prevBtn.disabled = clamped === 0;
    nextBtn.disabled = clamped === STEPS.length - 1;
  }

  const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  function applyMotionPreference() {
    state.reduced = reduceQuery.matches;
    if (state.reduced) {
      stop();
      state.playing = false;
      state.phase = 0.12;
      render(state.phase);
      pauseBtn.disabled = true;
      pauseBtn.textContent = 'Paused';
      reducedNote.hidden = false;
    } else {
      pauseBtn.disabled = false;
      reducedNote.hidden = true;
      setPlaying(true);
    }
    syncRunButtons();
    updateRunNote();
  }

  prevBtn.addEventListener('click', () => setStep(state.step - 1));
  nextBtn.addEventListener('click', () => setStep(state.step + 1));
  pauseBtn.addEventListener('click', () => setPlaying(!state.playing));
  paceInput.addEventListener('input', updateModel);
  goalDistanceInput.addEventListener('input', updateModel);
  oxygenInput.addEventListener('input', updateModel);
  glycogenInput.addEventListener('input', updateModel);
  fatInput.addEventListener('input', updateModel);
  heartRateInput.addEventListener('input', updateModel);
  strokeVolumeInput.addEventListener('input', updateModel);
  o2SourceInput.addEventListener('change', updateModel);
  pacingModeInput.addEventListener('change', () => {
    model.control.pacingMode = pacingModeInput.checked ? 'controlled' : 'uncontrolled';
    updateRunNote();
  });
  runStartBtn.addEventListener('click', startRun);
  runResetBtn.addEventListener('click', resetRun);

  document.addEventListener('keydown', (event) => {
    if (event.target.closest('input, textarea, select, button')) return;
    if (event.key === 'ArrowRight' && !nextBtn.disabled) {
      setStep(state.step + 1);
      event.preventDefault();
    } else if (event.key === 'ArrowLeft' && !prevBtn.disabled) {
      setStep(state.step - 1);
      event.preventDefault();
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else if (state.playing) start();
  });

  reduceQuery.addEventListener('change', applyMotionPreference);

  setStep(0);
  updateModel();
  updateRunNote();
  resetRunState();
  updateRunUI();
  syncRunButtons();
  render(state.phase);
  applyMotionPreference();
})();
