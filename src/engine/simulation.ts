import { FORCE_COLORS } from '../data/catalog';
import type {
  ForceVector,
  PlayerAnswer,
  SimSamplePoint,
  SimTelemetry,
  StageId,
  StageTask,
} from '../types/physics';
import { evaluatePlayerFormula } from './formulaEvaluator';
import { clamp, degToRad, polarToVec, sumForceVectors } from './vectorMath';

/**
 * Helper to convert a position along the inclined plane (`s` meters from top-left)
 * and perpendicular offset (`perp` meters out of slope) into world `(x, y)` meters.
 */
export function rampToWorld(
  s: number,
  perp: number,
  rampAngleDeg: number,
  rampLength: number,
): { x: number; y: number } {
  const rad = degToRad(rampAngleDeg);
  const topX = 0.6;
  const topY = rampLength * Math.sin(rad) + 0.3;
  // Down-slope unit: (cos θ, -sin θ), Normal unit: (sin θ, cos θ)
  const x = topX + s * Math.cos(rad) + perp * Math.sin(rad);
  const y = topY - s * Math.sin(rad) + perp * Math.cos(rad);
  return { x, y };
}

function getTrueInclinedForces(
  mass: number,
  g: number,
  rampAngleDeg: number,
  mu: number,
  frictionEnabled: boolean,
): {
  forces: ForceVector[];
  aAlong: number;
  slipped: boolean;
  mgSin: number;
  maxStaticF: number;
  appliedF: number;
} {
  const rad = degToRad(rampAngleDeg);
  const mg = mass * g;
  const mgSin = mg * Math.sin(rad);
  const normal = mg * Math.cos(rad);
  const maxStaticF = frictionEnabled ? mu * normal : 0;

  let slipped = true;
  let appliedF = maxStaticF;
  let aAlong = 0;

  if (frictionEnabled && mgSin <= maxStaticF + 1e-6) {
    slipped = false;
    appliedF = mgSin;
    aAlong = 0;
  } else {
    slipped = true;
    appliedF = frictionEnabled ? maxStaticF : 0;
    aAlong = (mgSin - appliedF) / mass;
  }

  const forces: ForceVector[] = [
    {
      id: 'true-mg',
      kind: 'gravity',
      label: '重力',
      symbol: 'mg',
      color: FORCE_COLORS.gravity,
      angleDeg: -90,
      magnitude: mg,
    },
    {
      id: 'true-n',
      kind: 'normal',
      label: '垂直抗力',
      symbol: 'N',
      color: FORCE_COLORS.normal,
      angleDeg: 90 - rampAngleDeg,
      magnitude: normal,
    },
  ];
  if (appliedF > 0.05) {
    forces.push({
      id: 'true-f',
      kind: 'friction',
      label: '摩擦力',
      symbol: 'f',
      color: FORCE_COLORS.friction,
      angleDeg: 180 - rampAngleDeg,
      magnitude: appliedF,
    });
  }

  return { forces, aAlong, slipped, mgSin, maxStaticF, appliedF };
}

export function getEffectivePhysicsParams(task: StageTask, answer: PlayerAnswer) {
  const base = task.physics;
  if (task.config.mode !== 'challenge') {
    return {
      gravity: base.gravity,
      mass: base.mass,
      rampAngleDeg: base.rampAngleDeg ?? 30,
      rampLength: base.rampLength ?? 6.0,
      frictionMu: base.frictionMu ?? 0.2,
      frictionEnabled: true,
      launchHeight: base.launchHeight ?? 3.2,
      launchSpeed: base.launchSpeed ?? 5.0,
      leftForce: base.leftForce ?? 12,
      rightForce: base.rightForce ?? 18,
    };
  }
  return {
    gravity: base.gravity,
    mass: answer.params.mass ?? base.mass,
    rampAngleDeg: answer.params.rampAngleDeg ?? base.rampAngleDeg ?? 30,
    rampLength: base.rampLength ?? 6.0,
    frictionMu: answer.params.frictionMu ?? base.frictionMu ?? 0.2,
    frictionEnabled: answer.frictionEnabled,
    launchHeight: answer.params.launchHeight ?? base.launchHeight ?? 3.2,
    launchSpeed: answer.params.launchSpeed ?? base.launchSpeed ?? 5.0,
    leftForce: answer.params.leftForce ?? base.leftForce ?? 4,
    rightForce: answer.params.rightForce ?? base.rightForce ?? 24,
  };
}

function computeInclinedSnapshot(
  task: StageTask,
  answer: PlayerAnswer,
  tInput: number,
  includeTrails: boolean,
): SimTelemetry {
  const p = getEffectivePhysicsParams(task, answer);
  const t = clamp(tInput, 0, task.physics.durationSec);
  const s0 = 1.25;
  const rad = degToRad(p.rampAngleDeg);
  const downUnit = { x: Math.cos(rad), y: -Math.sin(rad) };
  const normalUnit = { x: Math.sin(rad), y: Math.cos(rad) };

  const trueCalc = getTrueInclinedForces(
    p.mass,
    p.gravity,
    p.rampAngleDeg,
    p.frictionMu,
    p.frictionEnabled,
  );

  const trueS = (time: number) =>
    clamp(s0 + 0.5 * trueCalc.aAlong * time * time, 0.25, p.rampLength - 0.35);

  let pos = rampToWorld(s0, 0, p.rampAngleDeg, p.rampLength);
  let vx = 0;
  let vy = 0;
  let ax = 0;
  let ay = 0;
  let netFx = 0;
  let netFy = 0;
  let currentS = s0;
  let sankThroughSurface = false;
  let liftedOffSurface = false;
  let evaluatedFormulaValue: number | null = null;
  let formulaError: string | null = null;
  let activeForces: ForceVector[] = trueCalc.forces;

  let ghostPos = rampToWorld(trueS(t), 0, p.rampAngleDeg, p.rampLength);

  if (task.config.mode === 'beginner') {
    // Active body = True Physics; Ghost = Player's predicted motion
    currentS = trueS(t);
    pos = rampToWorld(currentS, 0, p.rampAngleDeg, p.rampLength);
    const speedAlong = trueCalc.aAlong * t;
    vx = speedAlong * downUnit.x;
    vy = speedAlong * downUnit.y;
    ax = trueCalc.aAlong * downUnit.x;
    ay = trueCalc.aAlong * downUnit.y;
    netFx = p.mass * ax;
    netFy = p.mass * ay;

    const opt = task.config.options.find((o) => o.id === answer.selectedOptionId);
    const behavior = opt?.ghostBehavior ?? 'none';
    if (behavior === 'down_slope') {
      ghostPos = rampToWorld(trueS(t), 0, p.rampAngleDeg, p.rampLength);
    } else if (behavior === 'stay') {
      ghostPos = rampToWorld(s0, 0, p.rampAngleDeg, p.rampLength);
    } else if (behavior === 'up_slope') {
      const gs = clamp(s0 - 0.5 * 2.4 * t * t, 0.25, p.rampLength - 0.35);
      ghostPos = rampToWorld(gs, 0, p.rampAngleDeg, p.rampLength);
    } else if (behavior === 'vertical_drop') {
      const start = rampToWorld(s0, 0, p.rampAngleDeg, p.rampLength);
      ghostPos = { x: start.x, y: Math.max(0.2, start.y - 0.5 * 4.5 * t * t) };
    }
  } else if (task.config.mode === 'intermediate') {
    // Active body moves strictly under player's placed vectors!
    const allVectors = [...task.config.fixedVectors, ...answer.vectors];
    activeForces = allVectors;
    const sum = sumForceVectors(allVectors);
    netFx = sum.x;
    netFy = sum.y;

    const fAlong = netFx * downUnit.x + netFy * downUnit.y;
    const fPerp = netFx * normalUnit.x + netFy * normalUnit.y;

    const aAlongPlayer = fAlong / p.mass;
    const aPerpPlayer = Math.abs(fPerp) > 2.2 ? fPerp / p.mass : 0;

    if (fPerp < -2.2) sankThroughSurface = true;
    if (fPerp > 2.2) liftedOffSurface = true;

    const rawS = s0 + 0.5 * aAlongPlayer * t * t;
    currentS = clamp(rawS, 0.15, p.rampLength + 0.4);
    const perpOffset = clamp(0.5 * aPerpPlayer * t * t, -0.75, 1.8);

    pos = rampToWorld(currentS, perpOffset, p.rampAngleDeg, p.rampLength);
    ax = aAlongPlayer * downUnit.x + aPerpPlayer * normalUnit.x;
    ay = aAlongPlayer * downUnit.y + aPerpPlayer * normalUnit.y;
    vx = ax * t;
    vy = ay * t;

    ghostPos = rampToWorld(trueS(t), 0, p.rampAngleDeg, p.rampLength);
  } else if (task.config.mode === 'advanced') {
    const evalOut = evaluatePlayerFormula(answer.formulaTokenIds, task.config);
    evaluatedFormulaValue = evalOut.value;
    formulaError = evalOut.error;

    const aPlayer = evalOut.valid && evalOut.value !== null ? clamp(evalOut.value, -15, 15) : 0;
    const rawS = s0 + 0.5 * aPlayer * t * t;
    currentS = clamp(rawS, 0.15, p.rampLength + 0.35);
    pos = rampToWorld(currentS, 0, p.rampAngleDeg, p.rampLength);
    ax = aPlayer * downUnit.x;
    ay = aPlayer * downUnit.y;
    vx = ax * t;
    vy = ay * t;
    netFx = p.mass * ax;
    netFy = p.mass * ay;
    ghostPos = rampToWorld(trueS(t), 0, p.rampAngleDeg, p.rampLength);
  } else {
    // Challenge mode: real physics using player's chosen θ, μ, m, frictionEnabled
    currentS = trueS(t);
    pos = rampToWorld(currentS, 0, p.rampAngleDeg, p.rampLength);
    const speedAlong = trueCalc.aAlong * t;
    vx = speedAlong * downUnit.x;
    vy = speedAlong * downUnit.y;
    ax = trueCalc.aAlong * downUnit.x;
    ay = trueCalc.aAlong * downUnit.y;
    netFx = p.mass * ax;
    netFy = p.mass * ay;
    ghostPos = pos;
  }

  const trail: SimSamplePoint[] = [];
  const ghostTrail: SimSamplePoint[] = [];
  if (includeTrails && t > 0) {
    const steps = Math.max(2, Math.floor(t / 0.08));
    for (let i = 0; i <= steps; i++) {
      const sampleT = (t * i) / steps;
      const snap = computeInclinedSnapshot(task, answer, sampleT, false);
      trail.push({ t: sampleT, x: snap.x, y: snap.y, vx: snap.vx, vy: snap.vy, s: snap.s });
      ghostTrail.push({ t: sampleT, x: snap.ghostX, y: snap.ghostY, vx: 0, vy: 0 });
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
    slipped: trueCalc.slipped,
    sankThroughSurface,
    liftedOffSurface,
    evaluatedFormulaValue,
    formulaError,
    activeForces,
    trueForces: trueCalc.forces,
    ghostX: ghostPos.x,
    ghostY: ghostPos.y,
    trail,
    ghostTrail,
  };
}

function computeProjectileSnapshot(
  task: StageTask,
  answer: PlayerAnswer,
  tInput: number,
  includeTrails: boolean,
): SimTelemetry {
  const p = getEffectivePhysicsParams(task, answer);
  const h = p.launchHeight;
  const v0 = p.launchSpeed;
  const g = p.gravity;
  const tFallTrue = Math.sqrt((2 * h) / g);
  const maxDur = Math.max(task.physics.durationSec, tFallTrue + 0.12);
  const t = clamp(tInput, 0, maxDur);

  const tTrueClamped = Math.min(t, tFallTrue);
  const trueX = v0 * tTrueClamped;
  const trueY = Math.max(0, h - 0.5 * g * tTrueClamped * tTrueClamped);

  const trueForces: ForceVector[] = [
    {
      id: 'true-proj-mg',
      kind: 'gravity',
      label: '重力',
      symbol: 'mg',
      color: FORCE_COLORS.gravity,
      angleDeg: -90,
      magnitude: p.mass * g,
    },
  ];

  let x = trueX;
  let y = trueY;
  let vx = t <= tFallTrue ? v0 : 0;
  let vy = t <= tFallTrue ? -g * t : 0;
  let ax = 0;
  let ay = -g;
  let netFx = 0;
  let netFy = -p.mass * g;
  let ghostX = trueX;
  let ghostY = trueY;
  let activeForces = trueForces;
  let evaluatedFormulaValue: number | null = null;
  let formulaError: string | null = null;

  if (task.config.mode === 'beginner') {
    const opt = task.config.options.find((o) => o.id === answer.selectedOptionId);
    const behavior = opt?.ghostBehavior ?? 'none';
    const progress = clamp(t / tFallTrue, 0, 1);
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
      ghostY = Math.max(0, h - 0.5 * g * tTrueClamped * tTrueClamped);
    }
  } else if (task.config.mode === 'intermediate') {
    const allVectors = [...task.config.fixedVectors, ...answer.vectors];
    activeForces = allVectors;
    const sum = sumForceVectors(allVectors);
    netFx = sum.x;
    netFy = sum.y;
    ax = netFx / p.mass;
    ay = netFy / p.mass;

    // Solve ground contact time if accelerating downward (ay < -0.1)
    let tHit = maxDur;
    if (ay < -0.1) {
      tHit = Math.sqrt((2 * h) / -ay);
    }
    const tEff = Math.min(t, tHit);
    x = clamp(v0 * tEff + 0.5 * ax * tEff * tEff, -1.0, 9.2);
    y = clamp(h + 0.5 * ay * tEff * tEff, 0, 6.2);
    vx = t <= tHit ? v0 + ax * tEff : 0;
    vy = t <= tHit ? ay * tEff : 0;
    ghostX = trueX;
    ghostY = trueY;
  } else if (task.config.mode === 'advanced') {
    const evalOut = evaluatePlayerFormula(answer.formulaTokenIds, task.config);
    evaluatedFormulaValue = evalOut.value;
    formulaError = evalOut.error;
    const targetDist = evalOut.valid && evalOut.value !== null ? clamp(evalOut.value, -2, 9.0) : 0;
    const vEff = targetDist / tFallTrue;
    x = vEff * tTrueClamped;
    y = trueY;
    vx = t <= tFallTrue ? vEff : 0;
    vy = t <= tFallTrue ? -g * tTrueClamped : 0;
    ghostX = trueX;
    ghostY = trueY;
  } else {
    // Challenge mode: real physics with player's v0, h, m
    ghostX = trueX;
    ghostY = trueY;
  }

  const landingX =
    task.config.mode === 'intermediate'
      ? (() => {
          const sum = sumForceVectors([...task.config.fixedVectors, ...answer.vectors]);
          const ayP = sum.y / p.mass;
          const axP = sum.x / p.mass;
          if (ayP >= -0.1) return 9.2;
          const tHit = Math.sqrt((2 * h) / -ayP);
          return v0 * tHit + 0.5 * axP * tHit * tHit;
        })()
      : task.config.mode === 'advanced'
        ? (evaluatedFormulaValue ?? 0)
        : v0 * tFallTrue;

  const targetMin = task.physics.targetMin ?? 3.6;
  const targetMax = task.physics.targetMax ?? 4.4;
  const hitTarget = landingX >= targetMin && landingX <= targetMax && y <= 0.08;

  const trail: SimSamplePoint[] = [];
  const ghostTrail: SimSamplePoint[] = [];
  if (includeTrails && t > 0) {
    const strobeStep = 0.08;
    for (let sampleT = 0; sampleT <= t + 1e-6; sampleT += strobeStep) {
      const st = Math.min(sampleT, t);
      const snap = computeProjectileSnapshot(task, answer, st, false);
      trail.push({ t: st, x: snap.x, y: snap.y, vx: snap.vx, vy: snap.vy });
      ghostTrail.push({ t: st, x: snap.ghostX, y: snap.ghostY, vx: 0, vy: 0 });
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
    hitTarget,
    evaluatedFormulaValue,
    formulaError,
    activeForces,
    trueForces,
    ghostX,
    ghostY,
    trail,
    ghostTrail,
  };
}

function computeTugOfWarSnapshot(
  task: StageTask,
  answer: PlayerAnswer,
  tInput: number,
  includeTrails: boolean,
): SimTelemetry {
  const p = getEffectivePhysicsParams(task, answer);
  const t = clamp(tInput, 0, task.physics.durationSec);

  const driveF = p.rightForce - p.leftForce;
  const maxFric = p.frictionMu * p.mass * p.gravity;
  let trueNetFx = 0;
  let trueFrictionSigned = 0;
  if (Math.abs(driveF) <= maxFric + 1e-6) {
    trueNetFx = 0;
    trueFrictionSigned = -driveF;
  } else {
    const sign = Math.sign(driveF);
    trueFrictionSigned = -sign * maxFric;
    trueNetFx = driveF + trueFrictionSigned;
  }
  const trueAx = trueNetFx / p.mass;
  const trueX = clamp(0.5 * trueAx * t * t, -3.6, 3.6);

  const trueForces: ForceVector[] = [];
  if (p.rightForce > 0) {
    trueForces.push({
      id: 'true-tug-r',
      kind: 'applied_right',
      label: '右の力',
      symbol: 'F_右',
      color: FORCE_COLORS.appliedRight,
      angleDeg: 0,
      magnitude: p.rightForce,
    });
  }
  if (p.leftForce > 0) {
    trueForces.push({
      id: 'true-tug-l',
      kind: 'applied_left',
      label: '左の力',
      symbol: 'F_左',
      color: FORCE_COLORS.appliedLeft,
      angleDeg: 180,
      magnitude: p.leftForce,
    });
  }
  if (Math.abs(trueFrictionSigned) > 0.05) {
    trueForces.push({
      id: 'true-tug-f',
      kind: 'friction',
      label: '摩擦力',
      symbol: 'f',
      color: FORCE_COLORS.friction,
      angleDeg: trueFrictionSigned > 0 ? 0 : 180,
      magnitude: Math.abs(trueFrictionSigned),
    });
  }

  let x = trueX;
  let y = 0;
  let vx = trueAx * t;
  let vy = 0;
  let ax = trueAx;
  let ay = 0;
  let netFx = trueNetFx;
  let netFy = 0;
  let ghostX = trueX;
  let ghostY = 0;
  let activeForces = trueForces;
  let liftedOffSurface = false;
  let evaluatedFormulaValue: number | null = null;
  let formulaError: string | null = null;

  if (task.config.mode === 'beginner') {
    const opt = task.config.options.find((o) => o.id === answer.selectedOptionId);
    const behavior = opt?.ghostBehavior ?? 'none';
    if (behavior === 'right_accel') {
      ghostX = trueX;
    } else if (behavior === 'right_const') {
      ghostX = clamp(1.6 * t, -3.6, 3.6);
    } else if (behavior === 'stay') {
      ghostX = 0;
    } else if (behavior === 'left_accel') {
      ghostX = clamp(-0.5 * 2.5 * t * t, -3.6, 3.6);
    }
  } else if (task.config.mode === 'intermediate') {
    const allVectors = [...task.config.fixedVectors, ...answer.vectors];
    activeForces = allVectors;
    const sum = sumForceVectors(allVectors);
    netFx = sum.x;
    netFy = sum.y;
    ax = netFx / p.mass;
    ay = sum.y > 2.0 ? sum.y / p.mass : 0;
    if (sum.y > 2.0) liftedOffSurface = true;
    x = clamp(0.5 * ax * t * t, -3.6, 3.6);
    y = clamp(0.5 * ay * t * t, 0, 1.8);
    vx = ax * t;
    vy = ay * t;
    // Equilibrium goal ghost stays at x = 0
    ghostX = 0;
    ghostY = 0;
  } else if (task.config.mode === 'advanced') {
    const evalOut = evaluatePlayerFormula(answer.formulaTokenIds, task.config);
    evaluatedFormulaValue = evalOut.value;
    formulaError = evalOut.error;
    const aPlayer = evalOut.valid && evalOut.value !== null ? clamp(evalOut.value, -15, 15) : 0;
    ax = aPlayer;
    netFx = p.mass * aPlayer;
    x = clamp(0.5 * aPlayer * t * t, -3.6, 3.6);
    vx = aPlayer * t;
    ghostX = trueX;
  } else {
    ghostX = trueX;
  }

  const targetMin = task.physics.targetMin ?? -0.5;
  const targetMax = task.physics.targetMax ?? 0.5;
  const hitTarget = x >= targetMin && x <= targetMax;

  const trail: SimSamplePoint[] = [];
  const ghostTrail: SimSamplePoint[] = [];
  if (includeTrails && t > 0) {
    const steps = Math.max(2, Math.floor(t / 0.08));
    for (let i = 0; i <= steps; i++) {
      const st = (t * i) / steps;
      const snap = computeTugOfWarSnapshot(task, answer, st, false);
      trail.push({ t: st, x: snap.x, y: snap.y, vx: snap.vx, vy: snap.vy });
      ghostTrail.push({ t: st, x: snap.ghostX, y: snap.ghostY, vx: 0, vy: 0 });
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
    hitTarget,
    liftedOffSurface,
    evaluatedFormulaValue,
    formulaError,
    activeForces,
    trueForces,
    ghostX,
    ghostY,
    trail,
    ghostTrail,
  };
}

export function computeSimulationSnapshot(
  stageId: StageId,
  task: StageTask,
  answer: PlayerAnswer,
  t: number,
  includeTrails = true,
): SimTelemetry {
  switch (stageId) {
    case 'inclined-plane':
      return computeInclinedSnapshot(task, answer, t, includeTrails);
    case 'projectile-motion':
      return computeProjectileSnapshot(task, answer, t, includeTrails);
    case 'tug-of-war':
      return computeTugOfWarSnapshot(task, answer, t, includeTrails);
  }
}

export function createInitialAnswer(task: StageTask): PlayerAnswer {
  const params: Record<string, number> = {};
  let frictionEnabled = true;
  let formulaTokenIds: string[] = [];

  if (task.config.mode === 'challenge') {
    for (const ctrl of task.config.controls) {
      params[ctrl.key] = ctrl.defaultValue;
    }
    frictionEnabled = task.config.defaultFrictionEnabled ?? true;
  } else if (task.config.mode === 'advanced' && task.config.presetTokens) {
    formulaTokenIds = [...task.config.presetTokens];
  }

  return {
    selectedOptionId: null,
    vectors: [],
    formulaTokenIds,
    params,
    frictionEnabled,
    predictionOptionId: null,
  };
}

export function getVectorTipPreview(vec: ForceVector): { dx: number; dy: number } {
  const v = polarToVec(vec.magnitude, vec.angleDeg);
  return { dx: v.x, dy: v.y };
}
