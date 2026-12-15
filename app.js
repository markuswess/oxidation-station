(() => {
  'use strict';

  // Duration of one full animation cycle. All motion is derived from a single
  // phase value, so pausing and reduced motion stay simple.
  const BASE_LOOP_MS = 1400;
  // The stride cycle shortens as pace rises. Easy pace stays close to the old
  // cadence; fast paces get a noticeably quicker turnover.
  const MIN_LOOP_MS = 640;
  const DEMAND_DOTS = 6;
  const O2_DOTS = 8;
  const WATER_DOTS = 5;
  // Toy lactate balance. Rates and levels are relative and illustrative.
  const LACTATE_BASE_PRODUCTION = 0.12;
  const LACTATE_GLYCOLYTIC_GAIN = 0.45;
  const LACTATE_ANAEROBIC_GAIN = 0.45;
  const LACTATE_CLEARANCE_BASE = 0.45;
  const LACTATE_CLEARANCE_O2_GAIN = 0.35;
  const LACTATE_TAU_S = 6; // animation seconds
  const LACTATE_RATE_SCALE = 0.8;
  const LACTATE_DIFF_EPS = 0.02;
  // Discrete emission clock. Each time unit, every process emits a packet with
  // the ATP it made during that unit. The absolute scale is illustrative; the
  // relative amounts follow the current pace and fuel mix.
  const EMISSION_UNIT_MS = 1000;
  const ATP_PER_UNIT_MAX = 60; // ATP per time unit at 100% pace, illustrative
  const GLUCOSE_ATP = 30;
  const GLYCOLYSIS_ATP = 2;
  const PACKET_TRAVEL_MS = 1700;
  const O2_DEMAND_MAX = 4; // L/min at 100% pace, illustrative
  const MAX_SPEED_KMH = 20; // speed at 100% pace, illustrative
  const TIME_LIMIT_MIN = 240;
  const MODEL_MINUTES_PER_SECOND = 1;

  const scene = document.getElementById('scene');
  const storyPanel = document.getElementById('story-panel');
  const storyCaption = document.getElementById('story-caption');
  const nodeExplain = document.getElementById('node-explain');
  const nodeExplainTitle = document.getElementById('node-explain-title');
  const nodeExplainBody = document.getElementById('node-explain-body');
  const nodeExplainClose = document.getElementById('node-explain-close');
  const detailsToggle = document.getElementById('details-toggle');
  const viewSteadyBtn = document.getElementById('view-steady');
  const viewTimeBtn = document.getElementById('view-time');
  const viewNote = document.getElementById('view-note');
  const reducedNote = document.getElementById('reduced-note');
  const pauseBtn = document.getElementById('story-pause');

  const paceInput = document.getElementById('pace');
  const paceValue = document.getElementById('pace-value');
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
  const carbMapPct = document.getElementById('carb-map-pct');
  const fatMapPct = document.getElementById('fat-map-pct');
  const sustainValue = document.getElementById('sustain-value');
  const sustainLimit = document.getElementById('sustain-limit');
  const sustainFill = document.getElementById('sustain-fill');
  const o2Flows = document.querySelectorAll('.o2-flow');
  const o2InPath = document.getElementById('o2-in');
  const o2OutPath = document.getElementById('o2-out');
  const o2DotsHost = document.getElementById('o2-dots');
  const waterDotsHost = document.getElementById('water-dots');

  const atpPath = document.getElementById('atp-path');
  const atpPacketsHost = document.getElementById('atp-packets');
  const tankAtp = document.getElementById('tank-atp');
  const tankAdp = document.getElementById('tank-adp');
  const demandPipe = document.getElementById('demand-path');
  const demandCasing = document.getElementById('demand-casing');
  const demandPulseEl = document.getElementById('demand-pulse');
  const demandDotsHost = document.getElementById('demand-dots');
  const glycolysisPath = document.getElementById('glycolysis-path');
  const sourceGlyc = document.getElementById('source-glyc');
  const sourceMito = document.getElementById('source-mito');
  const sourceLabel = document.getElementById('source-label');
  const lactateProductionEl = document.getElementById('lactate-production');
  const lactateClearanceEl = document.getElementById('lactate-clearance');
  const lactateLevelEl = document.getElementById('lactate-level');
  const lactateTrendEl = document.getElementById('lactate-trend');
  const lactateStatusEl = document.getElementById('lactate-status');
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

  const demandDots = [];
  for (let i = 0; i < DEMAND_DOTS; i++) {
    const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    dot.setAttribute('class', 'atp-dot');
    dot.setAttribute('r', '4');
    demandDotsHost.appendChild(dot);
    demandDots.push(dot);
  }

  const o2Dots = [];
  for (let i = 0; i < O2_DOTS; i++) {
    const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    dot.setAttribute('class', 'o2-dot');
    dot.setAttribute('r', '3');
    o2DotsHost.appendChild(dot);
    o2Dots.push(dot);
  }

  const waterDots = [];
  for (let i = 0; i < WATER_DOTS; i++) {
    const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    dot.setAttribute('class', 'water-dot');
    dot.setAttribute('r', '2.5');
    waterDotsHost.appendChild(dot);
    waterDots.push(dot);
  }

  const atpLength = atpPath.getTotalLength();
  const demandLength = demandPipe.getTotalLength();
  const glycolysisLength = glycolysisPath.getTotalLength();
  const o2Length = o2InPath.getTotalLength();
  const waterLength = o2OutPath.getTotalLength();
  const carrierPath = document.getElementById('carrier-path');
  const carrierLength = carrierPath.getTotalLength();

  // The ATP/ADP bar uses fixed SVG geometry; keep these in step with index.html.
  const TANK_X = 440;
  const TANK_WIDTH = 120;
  const SOURCE_X = 650;
  const SOURCE_WIDTH = 180;

  const emission = {
    clock: 0,
    glycCredit: 0,
    packets: [],
  };

  const lactate = {
    level: 0,
    initialized: false,
  };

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
      oxygenCapacity: 1, // fixed fraction of maximal demand, a runner trait
    },
    physiology: {
      o2Source: 'override', // 'override' or 'physiology'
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
    phase: 0,
    flowPhase: 0,
    playing: false,
    reduced: false,
    lastFrame: 0,
  };

  let detailsShown = false;
  let viewMode = 'steady';
  let activeExplainNode = null;
  let demandPulseT = 1;

  let frameId = 0;

  // Illustrative proportion of ATP from carbohydrate, from 0 (easy) to 1
  // (maximal pace). Fat supplies the rest. This is a toy curve: it ignores
  // training status, fuel availability, and absolute fat oxidation, which
  // peaks at moderate intensity rather than declining monotonically.
  function carbShare(pace) {
    const t = Math.min(1, Math.max(0, (pace - 0.3) / 0.7));
    const smooth = t * t * (3 - 2 * t);
    // Roughly 30% carbohydrate at rest, rising toward about 95% at maximal pace.
    return 0.30 + 0.65 * smooth;
  }

  function loopMs() {
    const speed = sim.status === 'running' ? sim.actualSpeed : model.task.targetSpeed;
    return BASE_LOOP_MS + (MIN_LOOP_MS - BASE_LOOP_MS) * Math.max(0, speed);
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
      : Math.min(1, Math.max(0, m.athlete.oxygenCapacity));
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
    const energyCharge = Math.min(1, Math.max(0.1, 1 - 0.15 * pace - 0.25 * anaerobicLoad));
    return {
      pace,
      oxygen: o2.capacity,
      carb,
      fat,
      oxygenLimited: split.oxygenLimited,
      anaerobicLoad,
      fatigue,
      energyCharge,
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
    model.athlete.glycogen = viewMode === 'steady' ? 1 : Number(glycogenInput.value) / 100;
    model.athlete.fat = viewMode === 'steady' ? 1 : Number(fatInput.value) / 100;
    model.physiology.heartRate = Number(heartRateInput.value);
    model.physiology.strokeVolume = Number(strokeVolumeInput.value);

    model.physiology.o2Source = o2SourceInput.checked ? 'physiology' : 'override';

    const derived = derive(model);
    model.derived = derived;

    const { pace, carb, duration } = derived;
    const phys = derived.physiology;

    const carbPct = Math.round(carb * 100);
    const fatPct = 100 - carbPct;
    const glycogenPct = Math.round(model.athlete.glycogen * 100);
    const fatStorePct = Math.round(model.athlete.fat * 100);

    paceValue.textContent = `${Math.round(pace * 100)}% of max`;
    glycogenValue.textContent = `${glycogenPct}%`;
    fatValue.textContent = `${fatStorePct}%`;
    goalDistanceValue.textContent = `${model.task.goalDistance} km`;
    heartRateValue.textContent = `${model.physiology.heartRate} bpm`;
    strokeVolumeValue.textContent = `${model.physiology.strokeVolume} mL`;
    physioReadout.textContent = `Cardiac output ${phys.cardiacOutput.toFixed(1)} L/min · O₂ delivery ${phys.o2Delivery.toFixed(1)} L/min · VO₂ ${phys.vo2.toFixed(1)} L/min · supply ${Math.round(phys.supply * 100)}% of demand`;
    carbMapPct.textContent = `${carbPct}% of ATP`;
    fatMapPct.textContent = `${fatPct}% of ATP`;
    setSourceSplit(carb);
    if (!lactate.initialized) {
      lactate.level = lactateEquilibrium(derived);
      lactate.initialized = true;
    }
    if (state.reduced) lactate.level = lactateEquilibrium(derived);
    updateLactateUI(derived);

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
    heartRateInput.setAttribute('aria-valuetext', `${model.physiology.heartRate} beats per minute`);
    strokeVolumeInput.setAttribute('aria-valuetext', `${model.physiology.strokeVolume} millilitres`);
    glycogenInput.setAttribute('aria-valuetext', `${glycogenPct} percent of full glycogen store`);
    fatInput.setAttribute('aria-valuetext', `${fatStorePct} percent of full fat store`);
    goalDistanceInput.setAttribute('aria-valuetext', `${model.task.goalDistance} kilometres`);

    flows.carb.style.strokeWidth = (2 + 6 * carb).toFixed(2);
    flows.fat.style.strokeWidth = (2 + 6 * (1 - carb)).toFixed(2);

    const o2Use = Math.min(derived.pace, derived.oxygen);
    const o2Width = (1 + 1.4 * o2Use).toFixed(2);
    const o2Opacity = (0.3 + 0.7 * o2Use).toFixed(2);
    o2Flows.forEach((path) => {
      path.style.strokeWidth = o2Width;
      path.style.opacity = o2Opacity;
    });

    setTankCharge(derived.energyCharge);
    demandCasing.style.strokeWidth = (10 + 14 * derived.pace).toFixed(2);
    demandPipe.style.strokeWidth = (3 + 6 * derived.pace).toFixed(2);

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

  function setTankCharge(charge) {
    const clamped = Math.min(1, Math.max(0, charge));
    const width = TANK_WIDTH * clamped;
    tankAtp.setAttribute('width', width.toFixed(1));
    tankAdp.setAttribute('x', (TANK_X + width).toFixed(1));
    tankAdp.setAttribute('width', (TANK_WIDTH - width).toFixed(1));
  }

  function setSourceSplit(carb) {
    // About 2 of the ~30 ATP per glucose come from glycolysis; fat adds none.
    const glycolyticShare = carb * (GLYCOLYSIS_ATP / GLUCOSE_ATP);
    const glycWidth = SOURCE_WIDTH * glycolyticShare;
    sourceGlyc.setAttribute('width', glycWidth.toFixed(1));
    sourceMito.setAttribute('x', (SOURCE_X + glycWidth + 1).toFixed(1));
    sourceMito.setAttribute('width', (SOURCE_WIDTH - glycWidth - 1).toFixed(1));
    const glycPct = Math.round(glycolyticShare * 100);
    sourceLabel.textContent = `Glycolysis ${glycPct}% · Mitochondria ${100 - glycPct}%`;
  }

  function lactateTerms(derived) {
    const glycolyticLoad = derived.pace * derived.carb;
    const production = LACTATE_BASE_PRODUCTION
      + LACTATE_GLYCOLYTIC_GAIN * glycolyticLoad
      + LACTATE_ANAEROBIC_GAIN * derived.anaerobicLoad;
    const clearanceCapacity = LACTATE_CLEARANCE_BASE
      + LACTATE_CLEARANCE_O2_GAIN * derived.oxygen;
    return { production, clearanceCapacity };
  }

  function lactateEquilibrium(derived) {
    const { production, clearanceCapacity } = lactateTerms(derived);
    return Math.min(1, production / clearanceCapacity);
  }

  function setLactateBar(element, value, width) {
    const clamped = Math.min(1, Math.max(0, value));
    element.setAttribute('width', (width * clamped).toFixed(1));
  }

  function updateLactateUI(derived) {
    const { production, clearanceCapacity } = lactateTerms(derived);
    const clearance = clearanceCapacity * lactate.level;
    setLactateBar(lactateProductionEl, production / LACTATE_RATE_SCALE, 140);
    setLactateBar(lactateClearanceEl, clearance / LACTATE_RATE_SCALE, 140);
    setLactateBar(lactateLevelEl, lactate.level, 150);

    const diff = production - clearance;
    let trend = '↔ stable';
    let trendKey = 'stable';
    let status = 'Production ≈ clearance — stable';
    if (diff > LACTATE_DIFF_EPS) {
      trend = '↑ rising';
      trendKey = 'rising';
      status = 'Production > clearance — rising';
    } else if (diff < -LACTATE_DIFF_EPS) {
      trend = '↓ falling';
      trendKey = 'falling';
      status = 'Clearance > production — falling';
    }
    lactateTrendEl.textContent = trend;
    lactateTrendEl.setAttribute('data-trend', trendKey);
    if (lactateStatusEl.textContent !== status) lactateStatusEl.textContent = status;
  }

  function stepLactate(dtSeconds) {
    const speed = sim.status === 'ready' ? model.task.targetSpeed : sim.actualSpeed;
    const derived = deriveAtSpeed(model, speed, sim.glycogen, sim.reserve);
    if (!lactate.initialized) {
      lactate.level = lactateEquilibrium(derived);
      lactate.initialized = true;
    }
    const { production, clearanceCapacity } = lactateTerms(derived);
    const clearance = clearanceCapacity * lactate.level;
    lactate.level = Math.min(
      1,
      Math.max(0, lactate.level + ((production - clearance) / LACTATE_TAU_S) * dtSeconds),
    );
    updateLactateUI(derived);
  }

  function spawnPacket(label, kind, path, length, offset) {
    const NS = 'http://www.w3.org/2000/svg';
    const width = 12 + label.length * 5.2;
    const height = 14;
    const group = document.createElementNS(NS, 'g');
    group.setAttribute('class', `atp-packet ${kind}`);

    const bg = document.createElementNS(NS, 'rect');
    bg.setAttribute('class', 'atp-packet-bg');
    bg.setAttribute('x', (-width / 2).toFixed(1));
    bg.setAttribute('y', (-height / 2).toFixed(1));
    bg.setAttribute('width', width.toFixed(1));
    bg.setAttribute('height', String(height));
    bg.setAttribute('rx', String(height / 2));

    const text = document.createElementNS(NS, 'text');
    text.setAttribute('class', 'atp-packet-text');
    text.setAttribute('x', '0');
    text.setAttribute('y', '3.2');
    text.textContent = label;

    group.appendChild(bg);
    group.appendChild(text);
    group.style.opacity = '0';
    atpPacketsHost.appendChild(group);

    emission.packets.push({ el: group, path, length, offset, age: 0 });
  }

  function stepEmission() {
    const speed = sim.status === 'ready' ? model.task.targetSpeed : sim.actualSpeed;
    const carb = deriveAtSpeed(model, speed, sim.glycogen, sim.reserve).carb;
    const totalAtp = Math.round(ATP_PER_UNIT_MAX * speed);
    if (totalAtp <= 0) return;

    // Glycolysis is a small share, so keep a fractional credit and emit whole
    // ATP packets only when the credit crosses an integer.
    const glycShare = carb * (GLYCOLYSIS_ATP / GLUCOSE_ATP);
    emission.glycCredit += totalAtp * glycShare;
    const glycAtp = Math.floor(emission.glycCredit);
    emission.glycCredit -= glycAtp;
    const mitoAtp = totalAtp - glycAtp;

    if (glycAtp > 0) {
      spawnPacket(`+${glycAtp} ATP`, 'packet-glyc', glycolysisPath, glycolysisLength, -4);
    }
    if (mitoAtp > 0) {
      spawnPacket(`+${mitoAtp} ATP`, 'packet-mito', atpPath, atpLength, 4);
    }
  }

  function updatePackets(deltaMs) {
    for (let i = emission.packets.length - 1; i >= 0; i--) {
      const packet = emission.packets[i];
      packet.age += deltaMs;
      const progress = packet.age / PACKET_TRAVEL_MS;
      if (progress >= 1) {
        packet.el.remove();
        emission.packets.splice(i, 1);
        continue;
      }
      const distance = progress * packet.length;
      const point = packet.path.getPointAtLength(distance);
      const ahead = packet.path.getPointAtLength(Math.min(packet.length, distance + 1));
      const dx = ahead.x - point.x;
      const dy = ahead.y - point.y;
      const len = Math.hypot(dx, dy) || 1;
      const ox = (-dy / len) * packet.offset;
      const oy = (dx / len) * packet.offset;
      packet.el.setAttribute(
        'transform',
        `translate(${(point.x + ox).toFixed(1)} ${(point.y + oy).toFixed(1)})`,
      );
      const fade = Math.min(1, progress / 0.1, (1 - progress) / 0.16);
      packet.el.style.opacity = fade.toFixed(2);
    }
  }

  function clearPackets() {
    emission.packets.forEach((packet) => packet.el.remove());
    emission.packets = [];
    emission.clock = 0;
    emission.glycCredit = 0;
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

    const live = deriveAtSpeed(model, sim.actualSpeed, sim.glycogen, sim.reserve);
    setTankCharge(live.energyCharge);
    demandCasing.style.strokeWidth = (10 + 14 * sim.actualSpeed).toFixed(2);
    demandPipe.style.strokeWidth = (3 + 6 * sim.actualSpeed).toFixed(2);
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
    clearPackets();
    resetRunState();
    sim.status = 'running';
    setInputsLocked(true);
    syncRunButtons();
    updateRunUI();
    setPlaying(true);
  }

  function resetRun() {
    sim.status = 'ready';
    clearPackets();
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

  function render(phase, flowPhase) {
    const theta = phase * Math.PI * 2;
    const speed = sim.status === 'ready' ? model.task.targetSpeed : sim.actualSpeed;

    if (speed <= 0) {
      // Stand still at zero pace instead of freezing in a running pose.
      legs.forEach((leg) => {
        leg.hip.setAttribute('transform', 'rotate(0 760 258)');
        leg.knee.setAttribute('transform', 'rotate(0 760 298)');
      });
      arms.forEach((arm) => {
        arm.shoulder.setAttribute('transform', 'rotate(0 764 204)');
        arm.elbow.setAttribute('transform', 'rotate(0 764 230)');
      });
      bob.setAttribute('transform', 'translate(0 0)');
    } else {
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
    }

    // Demand stream: constant speed, more parallel lanes as the pipe widens.
    const lanes = speed <= 0 ? 0 : 1 + Math.round(2 * speed);
    const spread = Math.max(0, (10 + 14 * speed) / 2 - 4.5);
    demandDots.forEach((dot, index) => {
      const lane = index % 3;
      const slot = Math.floor(index / 3);
      if (lane >= lanes) {
        dot.style.opacity = '0';
        return;
      }
      const u = (flowPhase + slot * 0.5) % 1;
      const point = demandPipe.getPointAtLength(u * demandLength);
      const ahead = demandPipe.getPointAtLength(Math.min(demandLength, u * demandLength + 1));
      const dx = ahead.x - point.x;
      const dy = ahead.y - point.y;
      const length = Math.hypot(dx, dy) || 1;
      const offset = lanes === 1 ? 0 : ((lane / (lanes - 1)) - 0.5) * 2 * spread;
      dot.setAttribute('cx', (point.x + (-dy / length) * offset).toFixed(1));
      dot.setAttribute('cy', (point.y + (dx / length) * offset).toFixed(1));
      const fade = Math.min(1, u / 0.12, (1 - u) / 0.12);
      dot.style.opacity = fade.toFixed(2);
      const rr = Math.round(46 + (194 - 46) * u);
      const gg = Math.round(125 + (96 - 125) * u);
      const bb = Math.round(79 + (58 - 79) * u);
      dot.style.fill = `rgb(${rr}, ${gg}, ${bb})`;
    });

    // Oxygen in and water out. Marker density follows actual oxygen use,
    // not the runner's capacity alone.
    const o2Capacity = model.derived && typeof model.derived.oxygen === 'number'
      ? model.derived.oxygen
      : 1;
    const o2Use = Math.min(speed, o2Capacity);
    const activeO2 = o2Use <= 0 ? 0 : Math.max(1, Math.round(1 + 7 * o2Use));
    o2Dots.forEach((dot, index) => {
      if (index >= activeO2) {
        dot.style.opacity = '0';
        return;
      }
      const position = (flowPhase + index / activeO2) % 1;
      const point = o2InPath.getPointAtLength(position * o2Length);
      dot.setAttribute('cx', point.x.toFixed(1));
      dot.setAttribute('cy', point.y.toFixed(1));
      const fade = Math.min(1, position / 0.08, (1 - position) / 0.12);
      dot.style.opacity = fade.toFixed(2);
    });

    const activeWater = o2Use <= 0 ? 0 : Math.max(1, Math.round(1 + 4 * o2Use));
    waterDots.forEach((dot, index) => {
      if (index >= activeWater) {
        dot.style.opacity = '0';
        return;
      }
      const position = (flowPhase * 0.8 + index / activeWater) % 1;
      const point = o2OutPath.getPointAtLength(position * waterLength);
      dot.setAttribute('cx', point.x.toFixed(1));
      dot.setAttribute('cy', point.y.toFixed(1));
      const fade = Math.min(1, position / 0.12, (1 - position) / 0.12);
      dot.style.opacity = fade.toFixed(2);
    });

    // Constant dash speeds; widths carry the mix.
    flows.carb.style.strokeDashoffset = (-(flowPhase * 24)).toFixed(1);
    flows.fat.style.strokeDashoffset = (-(flowPhase * 8)).toFixed(1);

    carriers.forEach((dot, index) => {
      const position = (flowPhase * 0.8 + index / carriers.length) % 1;
      const point = carrierPath.getPointAtLength(position * carrierLength);
      dot.setAttribute('cx', point.x.toFixed(1));
      dot.setAttribute('cy', point.y.toFixed(1));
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

    if (demandPulseT < 1) {
      demandPulseT = Math.min(1, demandPulseT + delta / 1200);
      const u = 1 - demandPulseT;
      const point = demandPipe.getPointAtLength(u * demandLength);
      demandPulseEl.setAttribute('cx', point.x.toFixed(1));
      demandPulseEl.setAttribute('cy', point.y.toFixed(1));
      demandPulseEl.style.opacity = Math.sin(Math.PI * demandPulseT).toFixed(2);
    } else {
      demandPulseEl.style.opacity = '0';
    }

    const frozen = sim.status === 'crashed'
      || sim.status === 'finished'
      || sim.status === 'timeout';
    if (!frozen) {
      stepLactate(delta / 1000);
      emission.clock += delta;
      while (emission.clock >= EMISSION_UNIT_MS) {
        emission.clock -= EMISSION_UNIT_MS;
        stepEmission();
      }
      updatePackets(delta);
      const strideSpeed = sim.status === 'ready' ? model.task.targetSpeed : sim.actualSpeed;
      if (strideSpeed > 0) {
        state.phase = (state.phase + delta / loopMs()) % 1;
      }
      state.flowPhase = (state.flowPhase + delta / 2600) % 1;
    }
    render(state.phase, state.flowPhase);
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

  const SIMPLE_CAPTION = 'Carbohydrate and fat enter from the top and feed the mitochondrion; oxygen enters from the top too. Every time unit, the sources emit labelled ATP packets. The ATP/ADP pool sends ATP down to the runner, and the brain/pacing control sets demand.';
  const DETAILED_CAPTION = 'Carbohydrate and fat enter from the top; glycolysis and beta oxidation feed the same mitochondrion. Glycolysis also contributes 2 ATP net per glucose directly to the pool, plus 2 NADH. Pyruvate can become lactate reversibly; lactate is reusable and can leave the muscle. The TCA cycle loads electron carriers that pass electrons to oxygen, making water. Blue markers show oxygen entering and water leaving. Every time unit, the sources emit labelled packets with the ATP they made during that unit. The ATP/ADP pool sends ATP down to the runner, and the brain/pacing control sets demand. The bar beside the pool shows how much ATP comes from glycolysis versus the mitochondrion.';
  const SIMPLE_DESC = 'Carbohydrate and fat enter at the top. Every time unit, the sources emit labelled ATP packets. Oxygen enters from the top and water leaves; ATP travels down to a running stick figure; a brain/pacing control sets the demand. Other intermediate pathway steps are hidden.';
  const DETAILED_DESC = 'Carbohydrate is broken down through glycolysis to pyruvate; pyruvate can reversibly become lactate outside the mitochondrion, and lactate can leave the muscle and be reused. Fatty acids are broken down by beta oxidation. Both pyruvate and fatty acids feed the TCA cycle inside the mitochondrion, which loads electron carriers that pass electrons to oxygen, forming water. Blue markers show oxygen entering and water leaving. Glycolysis also feeds the ATP/ADP pool directly with 2 ATP net per glucose, plus 2 NADH. Every time unit, the sources emit labelled packets with the ATP they made during that unit. The pool supplies a demand set by the brain/pacing control and powers the running stick figure. A bar beside the pool shows the glycolysis versus mitochondrial share of ATP. Next to the lactate branch, the same graph shows the lactate shuttle and a relative blood-lactate balance driven by production versus clearance.';

  const EXPLANATIONS = {
    glycolysis: {
      title: 'Glycolysis',
      body: 'In the cytosol, one glucose is split into two pyruvate molecules. This step needs no oxygen and makes a net 2 ATP directly, plus 2 NADH that carry electrons to the mitochondrion. It is fast, but on its own it yields little ATP.',
    },
    pyruvate: {
      title: 'Pyruvate: the branch point',
      body: 'With enough oxygen and mitochondrial capacity, pyruvate enters the mitochondrion and is converted to acetyl-CoA, feeding the TCA cycle. When pyruvate production outruns mitochondrial use, some is converted to lactate, which can be reused elsewhere rather than simply wasted.',
    },
    lactate: {
      title: 'Pyruvate ⇄ lactate',
      body: 'Lactate dehydrogenase converts pyruvate to lactate and back. The reaction regenerates NAD⁺ when NADH accumulates, letting glycolysis continue. Lactate is not automatically waste: it can leave the muscle and be oxidised by the heart or oxidative fibres, or recycled to glucose in the liver. The lactate dynamics zone lower in the graph shows this reuse. The arrow is reversible because the reaction is an equilibrium, not a one-way switch.',
    },
    beta: {
      title: 'Beta oxidation',
      body: 'Fatty acids are shortened two carbons at a time inside the mitochondrion. Each round produces acetyl-CoA for the TCA cycle and electron carriers. The acetyl-CoA then enters the same shared machinery as carbohydrate.',
    },
    tca: {
      title: 'TCA cycle',
      body: 'The TCA cycle, also called the citric acid cycle, accepts acetyl-CoA from both carbohydrate and fat and oxidises it, releasing CO₂. It makes a small amount of ATP/GTP directly and loads NADH and FADH₂, the electron carriers that drive the next step.',
    },
    carriers: {
      title: 'Electron carriers',
      body: 'NADH and FADH₂ carry electrons from glycolysis, beta oxidation, and the TCA cycle to the electron transport chain. They are not ATP themselves; they deliver the electrons that the chain uses to pump protons.',
    },
    oxphos: {
      title: 'Oxidative phosphorylation',
      body: 'This is the mitochondrion’s main ATP-making stage. The electron transport chain uses electrons from carriers to pump protons across the membrane, creating a gradient. Oxygen accepts electrons at the end and becomes water. ATP synthase lets protons flow back and uses that gradient to make most of the cell’s ATP.',
    },
    atp: {
      title: 'ATP / ADP pool',
      body: 'The pool is a fast energy buffer, not a fuel tank. Green is ATP, orange is ADP + Pi; their total is roughly constant, while the green share — the ATP/ADP ratio — changes with demand. The displayed share is illustrative; real cells keep the ratio tightly buffered and compartmentalised.',
    },
  };

  function openExplanation(node) {
    const entry = EXPLANATIONS[node.dataset.explain];
    if (!entry) return;
    if (activeExplainNode && activeExplainNode !== node) {
      activeExplainNode.classList.remove('is-active');
      activeExplainNode.setAttribute('aria-expanded', 'false');
    }
    nodeExplainTitle.textContent = entry.title;
    nodeExplainBody.textContent = entry.body;
    nodeExplain.hidden = false;
    node.classList.add('is-active');
    node.setAttribute('aria-expanded', 'true');
    activeExplainNode = node;
    nodeExplainClose.focus({ preventScroll: true });
  }

  function closeExplanation({ restoreFocus = true } = {}) {
    if (nodeExplain.hidden) return;
    nodeExplain.hidden = true;
    if (activeExplainNode) {
      activeExplainNode.classList.remove('is-active');
      activeExplainNode.setAttribute('aria-expanded', 'false');
      if (restoreFocus) activeExplainNode.focus({ preventScroll: true });
      activeExplainNode = null;
    }
  }

  function setExplainTabindex(layer, shown) {
    const nodes = [];
    if (layer.matches('[data-explain]')) nodes.push(layer);
    layer.querySelectorAll('[data-explain]').forEach((node) => nodes.push(node));
    nodes.forEach((node) => node.setAttribute('tabindex', shown ? '0' : '-1'));
  }

  function setDetails(shown) {
    detailsShown = shown;
    detailsToggle.setAttribute('aria-pressed', String(shown));
    detailsToggle.textContent = shown ? 'Hide details' : 'Show details';
    storyCaption.textContent = shown ? DETAILED_CAPTION : SIMPLE_CAPTION;
    sceneDesc.textContent = shown ? DETAILED_DESC : SIMPLE_DESC;
    scene.dataset.details = shown ? 'on' : 'off';
    scene.querySelectorAll('[data-detail]').forEach((layer) => {
      layer.classList.toggle('is-hidden', !shown);
      layer.setAttribute('aria-hidden', shown ? 'false' : 'true');
      setExplainTabindex(layer, shown);
    });
    if (!shown && activeExplainNode) closeExplanation({ restoreFocus: false });
  }

  function setView(mode) {
    viewMode = mode;
    storyPanel.dataset.view = mode;
    viewSteadyBtn.setAttribute('aria-pressed', String(mode === 'steady'));
    viewTimeBtn.setAttribute('aria-pressed', String(mode === 'time'));
    viewNote.textContent = mode === 'steady'
      ? "Steady state: storage and fatigue are held constant. The runner's ATP demand sets the flux; oxygen and fuel supply meet it within their capacities."
      : 'Over time: stores deplete, fatigue accumulates, and protective pacing can slow the runner.';
    if (mode === 'steady' && sim.status !== 'ready') {
      resetRun();
    }
    updateModel();
  }

  const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  function applyMotionPreference() {
    state.reduced = reduceQuery.matches;
    if (state.reduced) {
      stop();
      clearPackets();
      state.playing = false;
      state.phase = 0.12;
      lactate.level = lactateEquilibrium(derive(model));
      updateLactateUI(model.derived);
      render(state.phase, state.flowPhase);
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

  detailsToggle.addEventListener('click', () => setDetails(!detailsShown));
  viewSteadyBtn.addEventListener('click', () => setView('steady'));
  viewTimeBtn.addEventListener('click', () => setView('time'));
  pauseBtn.addEventListener('click', () => setPlaying(!state.playing));
  paceInput.addEventListener('input', updateModel);
  paceInput.addEventListener('input', () => { demandPulseT = 0; });
  goalDistanceInput.addEventListener('input', updateModel);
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

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else if (state.playing) start();
  });

  reduceQuery.addEventListener('change', applyMotionPreference);

  const explainNodes = Array.from(scene.querySelectorAll('[data-explain]'));
  explainNodes.forEach((node) => {
    node.setAttribute('aria-controls', 'node-explain');
    node.setAttribute('aria-expanded', 'false');
    node.addEventListener('click', () => {
      if (activeExplainNode === node && !nodeExplain.hidden) closeExplanation();
      else openExplanation(node);
    });
    node.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        if (activeExplainNode === node && !nodeExplain.hidden) closeExplanation();
        else openExplanation(node);
      }
    });
  });
  nodeExplainClose.addEventListener('click', () => closeExplanation());
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeExplanation();
  });

  setDetails(true);
  setView('steady');
  updateRunNote();
  resetRunState();
  updateRunUI();
  syncRunButtons();
  render(state.phase, state.flowPhase);
  applyMotionPreference();
})();
