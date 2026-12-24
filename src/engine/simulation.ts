import { FORCE_COLORS } from '../data/catalog';
import type {
  PlayerAnswer,
  ProblemDefinition,
  RenderedForceVector,
  SimSamplePoint,
  SimTelemetry,
  StageId,
} from '../types/physics';
import { evaluatePlayerFormula } from './formulaEvaluator';
import {
  degToRad,
  directionToAngleDeg,
  safeClamp,
  sumRenderedForces,
} from './vectorMath';

/**
 * Convert ramp-local coordinates (`s` meters from top-left along ramp,
 * `perp` meters perpendicular out of ramp) into world meters `(x, y)`.
 */
export function rampToWorld(
  s: number,
  perp: number,
  rampAngleDeg: number,
  rampLength: number,
): { x: number; y: number } {
  const theta = safeClamp(rampAngleDeg, 5, 75, 30);
  const rad = degToRad(theta);
  const topX = 0.85;
  const topY = rampLength * Math.sin(rad) + 0.35;
  return {
    x: topX + s * Math.cos(rad) + perp * Math.sin(rad),
    y: topY - s * Math.sin(rad) + perp * Math.cos(rad),
  };
}

export function getSanitizedNumericInput(
  problem: ProblemDefinition,
  answer: PlayerAnswer,
): number {
  if (problem.config.type !== 'numeric-sim') return 0;
  const cfg = problem.config;
  return safeClamp(answer.numericValue, cfg.min, cfg.max, cfg.defaultValue);
}

export function buildVectorsFromDirections(
  problem: ProblemDefinition,
  answer: PlayerAnswer,
  rampAngleDeg = 30,
): RenderedForceVector[] {
  if (problem.config.type !== 'vector-directions') return [];
  const cfg = problem.config;
  const list: RenderedForceVector[] = [];

  for (const slot of cfg.slots) {
    const chosen = answer.vectorDirections[slot.kind];
    if (!chosen || chosen === 'none') continue;
    const angleDeg = directionToAngleDeg(
      chosen,
      rampAngleDeg,
      Boolean(cfg.useSlopeAlignedDiagonals),
    );
    if (angleDeg === null) continue;
    list.push({
      id: `player-${slot.kind}`,
      kind: slot.kind,
      label: slot.label,
      symbol: slot.symbol,
      color: slot.color,
      angleDeg,
      magnitude: safeClamp(slot.magnitude, 0, 100, 10),
    });
  }
  return list;
}

export function buildExpectedVectors(
  problem: ProblemDefinition,
  rampAngleDeg = 30,
): RenderedForceVector[] {
  if (problem.config.type !== 'vector-directions') return [];
  const cfg = problem.config;
  const list: RenderedForceVector[] = [];
  for (const slot of cfg.slots) {
    if (slot.expectedDirection === 'none') continue;
    const angleDeg = directionToAngleDeg(
      slot.expectedDirection,
      rampAngleDeg,
      Boolean(cfg.useSlopeAlignedDiagonals),
    );
    if (angleDeg === null) continue;
    list.push({
      id: `expected-${slot.kind}`,
      kind: slot.kind,
      label: slot.label,
      symbol: slot.symbol,
      color: slot.color,
      angleDeg,
      magnitude: slot.magnitude,
    });
  }
  return list;
}

function computeTrueInclinedModel(
  mass: number,
  g: number,
  rampAngleDeg: number,
  mu: number,
  frictionEnabled: boolean,
  sceneVariant: 'default' | 'ramp-pulley' | 'push-up-ramp' = 'default',
  mass2 = 0,
  externalForce = 0,
) {
  const safeM = safeClamp(mass, 0.2, 50, 2);
  const safeM2 = safeClamp(mass2, 0.05, 50, 1);
  const safeMu = safeClamp(mu, 0, 2, 0);
  const theta = safeClamp(rampAngleDeg, 5, 75, 30);
  const rad = degToRad(theta);

  const mg = safeM * g;
  const mgSin = mg * Math.sin(rad);
  const normal = mg * Math.cos(rad);
  const maxFric = frictionEnabled ? safeMu * normal : 0;

  if (sceneVariant === 'ramp-pulley') {
    // Down-slope is +s; hanging weight m2 pulls UP-slope (-s)
    const netDrive = mgSin - safeM2 * g;
    const aAlong = netDrive / (safeM + safeM2);
    const tension = safeM2 * (g + aAlong); // when aAlong > 0, m2 accelerates UP
    const forces: RenderedForceVector[] = [
      { id: 't-fg', kind: 'F_g', label: '重力', symbol: 'F_g', color: FORCE_COLORS.F_g, angleDeg: -90, magnitude: mg },
      { id: 't-n', kind: 'N_force', label: '垂直抗力', symbol: 'N_force', color: FORCE_COLORS.N_force, angleDeg: 90 - theta, magnitude: normal },
      { id: 't-t', kind: 'T', label: '張力', symbol: 'T', color: FORCE_COLORS.T, angleDeg: 180 - theta, magnitude: Math.max(0, tension) },
    ];
    return { forces, aAlong, slipped: Math.abs(aAlong) > 0.03, mgSin, maxFric };
  }

  if (sceneVariant === 'push-up-ramp') {
    // External force pushes UP slope (-s), gravity and kinetic friction oppose (+s)
    const netDown = mgSin + maxFric - externalForce;
    const aAlong = netDown / safeM; // negative => moves UP slope!
    const forces: RenderedForceVector[] = [
      { id: 't-fg', kind: 'F_g', label: '重力', symbol: 'F_g', color: FORCE_COLORS.F_g, angleDeg: -90, magnitude: mg },
      { id: 't-n', kind: 'N_force', label: '垂直抗力', symbol: 'N_force', color: FORCE_COLORS.N_force, angleDeg: 90 - theta, magnitude: normal },
      { id: 't-f', kind: 'f_k', label: '動摩擦力', symbol: 'f_k', color: FORCE_COLORS.f_k, angleDeg: -theta, magnitude: maxFric },
      { id: 't-ext', kind: 'F_ext', label: '外力', symbol: 'F_ext', color: FORCE_COLORS.F_ext, angleDeg: 180 - theta, magnitude: externalForce },
    ];
    return { forces, aAlong, slipped: true, mgSin, maxFric };
  }

  let slipped = true;
  let appliedF = maxFric;
  let aAlong = 0;

  if (frictionEnabled && mgSin <= maxFric + 1e-6) {
    slipped = false;
    appliedF = mgSin;
    aAlong = 0;
  } else {
    slipped = true;
    appliedF = frictionEnabled ? maxFric : 0;
    aAlong = (mgSin - appliedF) / safeM;
  }

  const forces: RenderedForceVector[] = [
    { id: 't-fg', kind: 'F_g', label: '重力', symbol: 'F_g', color: FORCE_COLORS.F_g, angleDeg: -90, magnitude: mg },
    { id: 't-n', kind: 'N_force', label: '垂直抗力', symbol: 'N_force', color: FORCE_COLORS.N_force, angleDeg: 90 - theta, magnitude: normal },
  ];
  if (appliedF > 0.05) {
    forces.push({
      id: 't-fk',
      kind: 'f_k',
      label: '動摩擦力',
      symbol: 'f_k',
      color: FORCE_COLORS.f_k,
      angleDeg: 180 - theta,
      magnitude: appliedF,
    });
  }
  return { forces, aAlong, slipped, mgSin, maxFric };
}

function computeInclinedSnapshot(
  problem: ProblemDefinition,
  answer: PlayerAnswer,
  tInput: number,
  includeTrails: boolean,
): SimTelemetry {
  const base = problem.physics;
  const g = base.gravity;
  const rampLen = base.rampLength ?? 6.0;
  const variant = base.sceneVariant ?? 'default';

  let mass = base.mass;
  let mass2 = base.mass2 ?? 1.0;
  let rampAngleDeg = base.rampAngleDeg ?? 30;
  let mu = base.frictionMu ?? 0;
  let frictionEnabled = base.frictionEnabled ?? mu > 0;
  let clampedInputValue: number | undefined;

  if (problem.config.type === 'numeric-sim') {
    clampedInputValue = getSanitizedNumericInput(problem, answer);
    if (problem.config.inputKey === 'm2') mass2 = clampedInputValue;
    if (problem.config.inputKey === 'mu') {
      mu = clampedInputValue;
      frictionEnabled = mu > 0;
    }
    if (problem.config.inputKey === 'm') mass = clampedInputValue;
  } else if (problem.config.type === 'condition-predict') {
    const val = answer.conditionValue ?? problem.config.control.baselineValue;
    if (problem.config.control.key === 'frictionEnabled') {
      frictionEnabled = Boolean(val);
    } else if (problem.config.control.key === 'rampAngleDeg') {
      rampAngleDeg = safeClamp(Number(val), 10, 60, 30);
    } else if (problem.config.control.key === 'mass') {
      mass = safeClamp(Number(val), 0.5, 20, 2);
    }
  }

  const t = safeClamp(tInput, 0, base.durationSec, 0);
  const s0 = variant === 'push-up-ramp' ? 4.3 : variant === 'ramp-pulley' ? 2.6 : 1.0;
  const rad = degToRad(rampAngleDeg);
  const downUnit = { x: Math.cos(rad), y: -Math.sin(rad) };
  const normalUnit = { x: Math.sin(rad), y: Math.cos(rad) };

  const activeModel = computeTrueInclinedModel(
    mass,
    g,
    rampAngleDeg,
    mu,
    frictionEnabled,
    variant,
    mass2,
    base.externalForce ?? 0,
  );

  // Baseline/reference model for ghost
  const refAngle =
    problem.config.type === 'condition-predict' && problem.config.control.key === 'rampAngleDeg'
      ? Number(problem.config.control.baselineValue)
      : rampAngleDeg;
  const refFrictionEnabled =
    problem.config.type === 'condition-predict' && problem.config.control.key === 'frictionEnabled'
      ? Boolean(problem.config.control.baselineValue)
      : base.frictionEnabled ?? (base.frictionMu ?? 0) > 0;
  const refMass2 =
    problem.config.type === 'numeric-sim' && problem.config.inputKey === 'm2'
      ? (problem.config.expectedValue ?? 2.0)
      : mass2;

  const refModel = computeTrueInclinedModel(
    base.mass,
    g,
    refAngle,
    base.frictionMu ?? 0,
    refFrictionEnabled,
    variant,
    refMass2,
    base.externalForce ?? 0,
  );

  const calcS = (a: number, time: number) =>
    safeClamp(s0 + 0.5 * a * time * time, 0.25, rampLen - 0.35, s0);

  let currentS = calcS(activeModel.aAlong, t);
  let pos = rampToWorld(currentS, 0, rampAngleDeg, rampLen);
  let vx = activeModel.aAlong * t * downUnit.x;
  let vy = activeModel.aAlong * t * downUnit.y;
  let ax = activeModel.aAlong * downUnit.x;
  let ay = activeModel.aAlong * downUnit.y;
  let netFx = mass * ax;
  let netFy = mass * ay;
  let sankThroughSurface = false;
  let liftedOffSurface = false;
  let evaluatedFormulaValue: number | null = null;
  let formulaError: string | null = null;
  let activeForces: RenderedForceVector[] = activeModel.forces;
  let ghostPos = rampToWorld(calcS(refModel.aAlong, t), 0, refAngle, rampLen);

  if (problem.config.type === 'choice') {
    const opt = problem.config.options.find((o) => o.id === answer.selectedOptionId);
    const behavior = opt?.ghostBehavior ?? 'none';
    if (behavior === 'down_slope') {
      ghostPos = rampToWorld(calcS(activeModel.aAlong, t), 0, rampAngleDeg, rampLen);
    } else if (behavior === 'stay') {
      ghostPos = rampToWorld(s0, 0, rampAngleDeg, rampLen);
    } else if (behavior === 'up_slope') {
      ghostPos = rampToWorld(calcS(-2.6, t), 0, rampAngleDeg, rampLen);
    } else if (behavior === 'vertical_drop') {
      const start = rampToWorld(s0, 0, rampAngleDeg, rampLen);
      ghostPos = { x: start.x, y: Math.max(0.2, start.y - 0.5 * 4.5 * t * t) };
    }
  } else if (problem.config.type === 'vector-directions') {
    activeForces = buildVectorsFromDirections(problem, answer, rampAngleDeg);
    const sum = sumRenderedForces(activeForces);
    netFx = sum.x;
    netFy = sum.y;

    const fAlong = netFx * downUnit.x + netFy * downUnit.y;
    const fPerp = netFx * normalUnit.x + netFy * normalUnit.y;
    const aAlongPlayer = safeClamp(fAlong / mass, -18, 18, 0);
    const aPerpPlayer = Math.abs(fPerp) > 2.2 ? safeClamp(fPerp / mass, -10, 10, 0) : 0;

    if (fPerp < -2.2) sankThroughSurface = true;
    if (fPerp > 2.2) liftedOffSurface = true;

    currentS = calcS(aAlongPlayer, t);
    const perpOffset = safeClamp(0.5 * aPerpPlayer * t * t, -0.75, 1.8, 0);
    pos = rampToWorld(currentS, perpOffset, rampAngleDeg, rampLen);
    ax = aAlongPlayer * downUnit.x + aPerpPlayer * normalUnit.x;
    ay = aAlongPlayer * downUnit.y + aPerpPlayer * normalUnit.y;
    vx = ax * t;
    vy = ay * t;
    ghostPos = rampToWorld(calcS(activeModel.aAlong, t), 0, rampAngleDeg, rampLen);
  } else if (problem.config.type === 'formula-build') {
    const evalOut = evaluatePlayerFormula(answer.formulaTokenIds, problem.config);
    evaluatedFormulaValue = evalOut.value;
    formulaError = evalOut.error;
    const aPlayer = evalOut.valid && evalOut.value !== null ? safeClamp(evalOut.value, -15, 15, 0) : 0;
    currentS = calcS(aPlayer, t);
    pos = rampToWorld(currentS, 0, rampAngleDeg, rampLen);
    ax = aPlayer * downUnit.x;
    ay = aPlayer * downUnit.y;
    vx = ax * t;
    vy = ay * t;
    netFx = mass * ax;
    netFy = mass * ay;
    ghostPos = rampToWorld(calcS(problem.config.expectedResult, t), 0, rampAngleDeg, rampLen);
  } else if (problem.config.type === 'numeric-sim') {
    if (variant === 'ramp-pulley') {
      ghostPos = rampToWorld(s0, 0, rampAngleDeg, rampLen); // equilibrium target ghost
    } else {
      ghostPos = rampToWorld(currentS, 0, rampAngleDeg, rampLen);
    }
  }

  const finalS = calcS(activeModel.aAlong, base.durationSec);
  const pulleyDelta = variant === 'ramp-pulley' ? -(currentS - s0) : 0;

  const trail: SimSamplePoint[] = [];
  const ghostTrail: SimSamplePoint[] = [];
  if (includeTrails && t > 0) {
    const steps = Math.max(2, Math.floor(t / 0.08));
    for (let i = 0; i <= steps; i++) {
      const st = (t * i) / steps;
      const snap = computeInclinedSnapshot(problem, answer, st, false);
      trail.push({ t: st, x: snap.x, y: snap.y, s: snap.s });
      ghostTrail.push({ t: st, x: snap.ghostX, y: snap.ghostY });
    }
  }

  return {
    t,
    x: pos.x,
    y: pos.y,
    vx,
    vy,
    speed: Math.hypot(vx, vy),
    ax,
    ay,
    netFx,
    netFy,
    s: currentS,
    pulleyDelta,
    pulleyAngleRad: pulleyDelta * 3.0,
    slipped: activeModel.slipped,
    sankThroughSurface,
    liftedOffSurface,
    evaluatedFormulaValue,
    formulaError,
    clampedInputValue,
    finalMetricValue: finalS,
    activeForces,
    trueForces: activeModel.forces,
    ghostX: ghostPos.x,
    ghostY: ghostPos.y,
    trail,
    ghostTrail,
  };
}

function computeProjectileSnapshot(
  problem: ProblemDefinition,
  answer: PlayerAnswer,
  tInput: number,
  includeTrails: boolean,
): SimTelemetry {
  const base = problem.physics;
  const g = base.gravity;
  const h = safeClamp(base.launchHeight ?? 3.2, 0.8, 6.0, 3.2);
  let v0 = safeClamp(base.launchSpeed ?? 5.0, 0.5, 14.0, 5.0);
  let mass = safeClamp(base.mass, 0.2, 20.0, 1.0);
  let clampedInputValue: number | undefined;

  if (problem.config.type === 'numeric-sim' && problem.config.inputKey === 'v0') {
    clampedInputValue = getSanitizedNumericInput(problem, answer);
    v0 = clampedInputValue;
  } else if (problem.config.type === 'condition-predict' && problem.config.control.key === 'mass') {
    mass = safeClamp(Number(answer.conditionValue ?? base.mass), 0.2, 20.0, 1.0);
  }

  const tFallTrue = Math.sqrt((2 * h) / g);
  const maxDur = Math.max(base.durationSec, tFallTrue + 0.1);
  const t = safeClamp(tInput, 0, maxDur, 0);
  const tClamped = Math.min(t, tFallTrue);

  const trueX = safeClamp(v0 * tClamped, -1.0, 9.2, 0);
  const trueY = Math.max(0, h - 0.5 * g * tClamped * tClamped);

  const refV0 = base.launchSpeed ?? 5.0;
  const refX = (problem.config.type === 'numeric-sim' ? (problem.config.expectedValue ?? 5.0) : refV0) * tClamped;

  const trueForces: RenderedForceVector[] = [
    {
      id: 'proj-fg',
      kind: 'F_g',
      label: '重力',
      symbol: 'F_g',
      color: FORCE_COLORS.F_g,
      angleDeg: -90,
      magnitude: mass * g,
    },
  ];

  let x = trueX;
  let y = trueY;
  let vx = t <= tFallTrue ? v0 : 0;
  let vy = t <= tFallTrue ? -g * t : 0;
  let ax = 0;
  let ay = -g;
  let netFx = 0;
  let netFy = -mass * g;
  let ghostX = refX;
  let ghostY = trueY;
  let activeForces = trueForces;
  let evaluatedFormulaValue: number | null = null;
  let formulaError: string | null = null;
  let finalLandingX = v0 * tFallTrue;

  if (problem.config.type === 'choice') {
    const opt = problem.config.options.find((o) => o.id === answer.selectedOptionId);
    const behavior = opt?.ghostBehavior ?? 'none';
    const progress = safeClamp(t / tFallTrue, 0, 1, 0);
    if (behavior === 'parabola') {
      ghostX = trueX;
      ghostY = trueY;
    } else if (behavior === 'horizontal_then_drop') {
      if (progress < 0.55) {
        ghostX = v0 * tFallTrue * 0.65 * (progress / 0.55);
        ghostY = h;
      } else {
        ghostX = v0 * tFallTrue * 0.65;
        ghostY = h * (1 - (progress - 0.55) / 0.45);
      }
    } else if (behavior === 'straight_diagonal') {
      ghostX = v0 * tFallTrue * progress;
      ghostY = h * (1 - progress);
    } else if (behavior === 'straight_down') {
      ghostX = 0;
      ghostY = trueY;
    }
  } else if (problem.config.type === 'vector-directions') {
    activeForces = buildVectorsFromDirections(problem, answer, 0);
    const sum = sumRenderedForces(activeForces);
    netFx = sum.x;
    netFy = sum.y;
    ax = safeClamp(netFx / mass, -25, 25, 0);
    ay = safeClamp(netFy / mass, -25, 25, 0);
    let tHit = maxDur;
    if (ay < -0.1) {
      tHit = Math.sqrt((2 * h) / -ay);
    }
    const tEff = Math.min(t, tHit);
    x = safeClamp(v0 * tEff + 0.5 * ax * tEff * tEff, -1.0, 9.2, 0);
    y = safeClamp(h + 0.5 * ay * tEff * tEff, 0, 6.2, h);
    vx = t <= tHit ? v0 + ax * tEff : 0;
    vy = t <= tHit ? ay * tEff : 0;
    finalLandingX = ay < -0.1 ? v0 * tHit + 0.5 * ax * tHit * tHit : 9.2;
    ghostX = v0 * tClamped;
    ghostY = trueY;
  } else if (problem.config.type === 'formula-build') {
    const evalOut = evaluatePlayerFormula(answer.formulaTokenIds, problem.config);
    evaluatedFormulaValue = evalOut.value;
    formulaError = evalOut.error;
    const dist = evalOut.valid && evalOut.value !== null ? safeClamp(evalOut.value, -1.5, 9.0, 0) : 0;
    const vEff = dist / tFallTrue;
    x = safeClamp(vEff * tClamped, -1.5, 9.2, 0);
    y = trueY;
    vx = t <= tFallTrue ? vEff : 0;
    vy = t <= tFallTrue ? -g * tClamped : 0;
    finalLandingX = dist;
    ghostX = v0 * tClamped;
    ghostY = trueY;
  }

  const trail: SimSamplePoint[] = [];
  const ghostTrail: SimSamplePoint[] = [];
  if (includeTrails && t > 0) {
    for (let st = 0; st <= t + 1e-6; st += 0.08) {
      const clampedT = Math.min(st, t);
      const snap = computeProjectileSnapshot(problem, answer, clampedT, false);
      trail.push({ t: clampedT, x: snap.x, y: snap.y });
      ghostTrail.push({ t: clampedT, x: snap.ghostX, y: snap.ghostY });
    }
  }

  return {
    t,
    x,
    y,
    vx,
    vy,
    speed: Math.hypot(vx, vy),
    ax,
    ay,
    netFx,
    netFy,
    evaluatedFormulaValue,
    formulaError,
    clampedInputValue,
    finalMetricValue: finalLandingX,
    activeForces,
    trueForces,
    ghostX,
    ghostY,
    trail,
    ghostTrail,
  };
}

function computePulleySnapshot(
  problem: ProblemDefinition,
  answer: PlayerAnswer,
  tInput: number,
  includeTrails: boolean,
): SimTelemetry {
  const base = problem.physics;
  const g = base.gravity;
  const m1 = safeClamp(base.mass, 0.5, 20.0, 3.0);
  let m2 = safeClamp(base.mass2 ?? 5.0, 0.5, 20.0, 5.0);
  let clampedInputValue: number | undefined;

  if (problem.config.type === 'numeric-sim' && problem.config.inputKey === 'm2') {
    clampedInputValue = getSanitizedNumericInput(problem, answer);
    m2 = clampedInputValue;
  } else if (problem.config.type === 'condition-predict' && problem.config.control.key === 'mass2') {
    m2 = safeClamp(Number(answer.conditionValue ?? m2), 0.5, 20.0, m2);
  }

  const t = safeClamp(tInput, 0, base.durationSec, 0);

  // Positive pulleyDelta => right weight m2 moves DOWN, left weight m1 moves UP
  const trueA = ((m2 - m1) * g) / (m1 + m2);
  const tension = (2 * m1 * m2 * g) / (m1 + m2);

  const refM2 =
    problem.config.type === 'condition-predict' && problem.config.control.key === 'mass2'
      ? Number(problem.config.control.baselineValue)
      : problem.config.type === 'numeric-sim'
        ? (problem.config.expectedValue ?? m1)
        : m2;
  const refA = ((refM2 - m1) * g) / (m1 + refM2);

  const trueForces: RenderedForceVector[] = [
    { id: 'p-fg', kind: 'F_g', label: '重力', symbol: 'F_g', color: FORCE_COLORS.F_g, angleDeg: -90, magnitude: m1 * g },
    { id: 'p-t', kind: 'T', label: '張力', symbol: 'T', color: FORCE_COLORS.T, angleDeg: 90, magnitude: tension },
  ];

  let activeA = trueA;
  let activeForces = trueForces;
  let ghostDelta = safeClamp(0.5 * refA * t * t, -1.65, 1.65, 0);
  let netFx = 0;
  let netFy = m1 * trueA;
  let evaluatedFormulaValue: number | null = null;
  let formulaError: string | null = null;

  if (problem.config.type === 'choice') {
    const opt = problem.config.options.find((o) => o.id === answer.selectedOptionId);
    const behavior = opt?.ghostBehavior ?? 'none';
    if (behavior === 'right_down_accel') {
      ghostDelta = safeClamp(0.5 * trueA * t * t, -1.65, 1.65, 0);
    } else if (behavior === 'right_down_const') {
      ghostDelta = safeClamp(1.0 * t, -1.65, 1.65, 0);
    } else if (behavior === 'stay') {
      ghostDelta = 0;
    } else if (behavior === 'left_down_accel') {
      ghostDelta = safeClamp(-0.5 * 2.5 * t * t, -1.65, 1.65, 0);
    }
  } else if (problem.config.type === 'vector-directions') {
    activeForces = buildVectorsFromDirections(problem, answer, 0);
    const sum = sumRenderedForces(activeForces);
    netFx = sum.x;
    netFy = sum.y;
    activeA = safeClamp(netFy / m1, -12, 12, 0);
    ghostDelta = safeClamp(0.5 * trueA * t * t, -1.65, 1.65, 0);
  } else if (problem.config.type === 'formula-build') {
    const evalOut = evaluatePlayerFormula(answer.formulaTokenIds, problem.config);
    evaluatedFormulaValue = evalOut.value;
    formulaError = evalOut.error;
    activeA = evalOut.valid && evalOut.value !== null ? safeClamp(evalOut.value, -12, 12, 0) : 0;
    netFy = m1 * activeA;
    ghostDelta = safeClamp(0.5 * problem.config.expectedResult * t * t, -1.65, 1.65, 0);
  }

  const pulleyDelta = safeClamp(0.5 * activeA * t * t, -1.65, 1.65, 0);
  const v = activeA * t;

  const trail: SimSamplePoint[] = [];
  const ghostTrail: SimSamplePoint[] = [];
  if (includeTrails && t > 0) {
    const steps = Math.max(2, Math.floor(t / 0.1));
    for (let i = 0; i <= steps; i++) {
      const st = (t * i) / steps;
      const snap = computePulleySnapshot(problem, answer, st, false);
      trail.push({ t: st, x: 0, y: snap.pulleyDelta ?? 0 });
      ghostTrail.push({ t: st, x: 0, y: snap.ghostPulleyDelta ?? 0 });
    }
  }

  return {
    t,
    x: 0,
    y: 2.2 + pulleyDelta, // left weight y position
    vx: 0,
    vy: v,
    speed: Math.abs(v),
    ax: 0,
    ay: activeA,
    netFx,
    netFy,
    pulleyDelta,
    pulleyAngleRad: pulleyDelta * 2.8,
    evaluatedFormulaValue,
    formulaError,
    clampedInputValue,
    finalMetricValue: m2,
    activeForces,
    trueForces,
    ghostX: 0,
    ghostY: 2.2 + ghostDelta,
    ghostPulleyDelta: ghostDelta,
    trail,
    ghostTrail,
  };
}

export function computeSimulationSnapshot(
  stageId: StageId,
  problem: ProblemDefinition,
  answer: PlayerAnswer,
  t: number,
  includeTrails = true,
): SimTelemetry {
  switch (stageId) {
    case 'inclined-plane':
      return computeInclinedSnapshot(problem, answer, t, includeTrails);
    case 'projectile-motion':
      return computeProjectileSnapshot(problem, answer, t, includeTrails);
    case 'pulley-tension':
      return computePulleySnapshot(problem, answer, t, includeTrails);
  }
}

export function createInitialAnswer(problem: ProblemDefinition): PlayerAnswer {
  let numericValue = 0;
  let numericRawText = '';
  let formulaTokenIds: string[] = [];
  let conditionValue: number | boolean | null = null;

  if (problem.config.type === 'numeric-sim') {
    numericValue = problem.config.defaultValue;
    numericRawText = String(problem.config.defaultValue);
  } else if (problem.config.type === 'formula-build' && problem.config.presetTokens) {
    formulaTokenIds = [...problem.config.presetTokens];
  } else if (problem.config.type === 'condition-predict') {
    conditionValue = problem.config.control.baselineValue;
  }

  return {
    selectedOptionId: null,
    numericValue,
    numericRawText,
    vectorDirections: {},
    formulaTokenIds,
    conditionValue,
    conditionPredictionId: null,
  };
}
