import { describe, expect, it } from 'vitest';
import { getCourseById, getStageById, STAGES } from '../../data/stages';
import { evaluateProblem } from '../evaluator';
import { evaluatePlayerFormula } from '../formulaEvaluator';
import {
  createEmptyProgress,
  isCourseUnlocked,
  markCourseCleared,
} from '../progress';
import { computeSimulationSnapshot, createInitialAnswer } from '../simulation';
import { safeClamp } from '../vectorMath';

describe('Safety guards & clamping', () => {
  it('clamps NaN, Infinity, and out-of-range values safely', () => {
    expect(safeClamp(Number.NaN, 0, 10, 2)).toBe(2);
    expect(safeClamp(Number.POSITIVE_INFINITY, 0, 10, 2)).toBe(2);
    expect(safeClamp(Number.NEGATIVE_INFINITY, 0, 10, 2)).toBe(2);
    expect(safeClamp(-999, 0.2, 6.0, 1.0)).toBe(0.2);
    expect(safeClamp(999, 0.2, 6.0, 1.0)).toBe(6.0);
  });

  it('never produces NaN telemetry when given NaN/Infinity numeric inputs', () => {
    const course = getCourseById('inclined-plane', '1-3');
    const problem = course.problems[0];
    const answer = {
      ...createInitialAnswer(problem),
      numericValue: Number.NaN,
      numericRawText: 'NaN',
    };
    const snap = computeSimulationSnapshot('inclined-plane', problem, answer, 1.0);
    expect(Number.isFinite(snap.x)).toBe(true);
    expect(Number.isFinite(snap.y)).toBe(true);
    expect(Number.isFinite(snap.speed)).toBe(true);
    expect(snap.clampedInputValue).toBe(1.0);
  });
});

describe('Mario-style course unlock progression', () => {
  it('unlocks Course 1-1 initially and unlocks 1-2 only after 1-1 is cleared', () => {
    const stage = getStageById('inclined-plane');
    let progress = createEmptyProgress();

    expect(isCourseUnlocked(stage, '1-1', progress)).toBe(true);
    expect(isCourseUnlocked(stage, '1-2', progress)).toBe(false);
    expect(isCourseUnlocked(stage, '1-3', progress)).toBe(false);
    expect(isCourseUnlocked(stage, '1-4', progress)).toBe(false);

    progress = markCourseCleared(progress, '1-1');
    expect(isCourseUnlocked(stage, '1-2', progress)).toBe(true);
    expect(isCourseUnlocked(stage, '1-3', progress)).toBe(false);

    const debugOn = { ...progress, unlockAllDebug: true };
    expect(isCourseUnlocked(stage, '1-4', debugOn)).toBe(true);
  });
});

describe('Vector-directions physics & misconception simulation', () => {
  it('detects sinking when N_force is omitted and accelerates faster when f_k is reversed', () => {
    const problem = getCourseById('inclined-plane', '1-2').problems[0];

    // Correct directions: F_g down, N_force up-right, f_k up-left, F_ext none
    const correctAns = {
      ...createInitialAnswer(problem),
      vectorDirections: {
        F_g: 'down' as const,
        N_force: 'up-right' as const,
        f_k: 'up-left' as const,
        F_ext: 'none' as const,
      },
    };
    const correctSnap = computeSimulationSnapshot('inclined-plane', problem, correctAns, 1.2);
    expect(correctSnap.sankThroughSurface).toBe(false);
    expect(evaluateProblem('inclined-plane', problem, correctAns).status).toBe('correct');

    // Wrong: f_k pointing down-right (accelerates faster than correct!)
    const reversedFrictionAns = {
      ...correctAns,
      vectorDirections: {
        ...correctAns.vectorDirections,
        f_k: 'down-right' as const,
      },
    };
    const reversedSnap = computeSimulationSnapshot('inclined-plane', problem, reversedFrictionAns, 1.2);
    expect((reversedSnap.s ?? 0)).toBeGreaterThan(correctSnap.s ?? 0);
    expect(evaluateProblem('inclined-plane', problem, reversedFrictionAns).status).not.toBe('correct');

    // Wrong: N_force omitted -> sinks through ramp
    const noNormalAns = {
      ...correctAns,
      vectorDirections: {
        ...correctAns.vectorDirections,
        N_force: 'none' as const,
      },
    };
    const sinkSnap = computeSimulationSnapshot('inclined-plane', problem, noNormalAns, 1.0);
    expect(sinkSnap.sankThroughSurface).toBe(true);
  });
});

describe('Numeric simulation & tolerance grading', () => {
  it('evaluates ramp-pulley equilibrium mass m2 with ±5% tolerance', () => {
    const problem = getCourseById('inclined-plane', '1-3').problems[0];

    const exact = { ...createInitialAnswer(problem), numericValue: 2.0, numericRawText: '2.0' };
    expect(evaluateProblem('inclined-plane', problem, exact).status).toBe('correct');

    const within5Pct = { ...createInitialAnswer(problem), numericValue: 2.08, numericRawText: '2.08' };
    expect(evaluateProblem('inclined-plane', problem, within5Pct).status).toBe('correct');

    const tooLight = { ...createInitialAnswer(problem), numericValue: 1.0, numericRawText: '1.0' };
    const lightEval = evaluateProblem('inclined-plane', problem, tooLight);
    expect(lightEval.status).toBe('incorrect');
    expect(lightEval.summary).toContain('軽すぎる');
  });

  it('evaluates target-range mu adjustment on Course 1-4 Q3', () => {
    const problem = getCourseById('inclined-plane', '1-4').problems[2];

    const goodMu = { ...createInitialAnswer(problem), numericValue: 0.3, numericRawText: '0.3' };
    const goodSnap = computeSimulationSnapshot('inclined-plane', problem, goodMu, 1.5);
    expect(goodSnap.finalMetricValue).toBeGreaterThanOrEqual(3.2);
    expect(goodSnap.finalMetricValue).toBeLessThanOrEqual(4.2);
    expect(evaluateProblem('inclined-plane', problem, goodMu).status).toBe('correct');

    const slipperyMu = { ...createInitialAnswer(problem), numericValue: 0.02, numericRawText: '0.02' };
    expect(evaluateProblem('inclined-plane', problem, slipperyMu).status).toBe('incorrect');
  });

  it('evaluates projectile v0 and pulley equilibrium m2 accurately', () => {
    const projProb = getCourseById('projectile-motion', '2-1').problems[2];
    const goodV0 = { ...createInitialAnswer(projProb), numericValue: 5.0, numericRawText: '5.0' };
    expect(evaluateProblem('projectile-motion', projProb, goodV0).status).toBe('correct');

    const pulleyProb = getCourseById('pulley-tension', '3-1').problems[2];
    const eqM2 = { ...createInitialAnswer(pulleyProb), numericValue: 3.0, numericRawText: '3.0' };
    const snap = computeSimulationSnapshot('pulley-tension', pulleyProb, eqM2, 1.0);
    expect(snap.ay).toBeCloseTo(0, 5);
    expect(evaluateProblem('pulley-tension', pulleyProb, eqM2).status).toBe('correct');
  });
});

describe('Formula build & condition-predict grading', () => {
  it('evaluates valid and physically wrong formulas safely', () => {
    const prob = getCourseById('inclined-plane', '1-4').problems[0];
    if (prob.config.type !== 'formula-build') throw new Error('expected formula-build');

    const okOut = evaluatePlayerFormula(['m', 'mul', 'a', 'eq', 'F_g_para', 'minus', 'f_k'], prob.config);
    expect(okOut.valid).toBe(true);
    expect(okOut.value).toBeCloseTo(3.0, 2);

    const wrongPlus = evaluatePlayerFormula(['m', 'mul', 'a', 'eq', 'F_g_para', 'plus', 'f_k'], prob.config);
    expect(wrongPlus.valid).toBe(true);
    expect(wrongPlus.value).toBeCloseTo(7.0, 2);

    const wrongEval = evaluateProblem('inclined-plane', prob, {
      ...createInitialAnswer(prob),
      formulaTokenIds: ['m', 'mul', 'a', 'eq', 'F_g_para', 'plus', 'f_k'],
    });
    expect(wrongEval.status).not.toBe('correct');
  });

  it('requires both condition switch and correct prediction in condition-predict', () => {
    const prob = getCourseById('inclined-plane', '1-3').problems[1];

    // Prediction right but forgot to switch condition from 20° to 45°
    const notSwitched = {
      ...createInitialAnswer(prob),
      conditionValue: 20,
      conditionPredictionId: 'starts_sliding',
    };
    expect(evaluateProblem('inclined-plane', prob, notSwitched).status).toBe('partial');

    // Switched to 45° and predicted starts_sliding
    const complete = {
      ...createInitialAnswer(prob),
      conditionValue: 45,
      conditionPredictionId: 'starts_sliding',
    };
    expect(evaluateProblem('inclined-plane', prob, complete).status).toBe('correct');
  });
});

describe('Course content integrity', () => {
  it('contains no LaTeX delimiters and never repeats identical problem types consecutively', () => {
    for (const stage of STAGES) {
      for (const course of stage.courses) {
        for (let i = 0; i < course.problems.length; i++) {
          const p = course.problems[i];
          const textBlob = [
            p.title,
            p.prompt,
            p.hint,
            p.expectedRuleDisplay,
            p.correctExplanation,
            p.keyTakeaway,
            ...p.conditionsSummary,
          ].join(' ');
          expect(textBlob).not.toMatch(/\$|\\frac|\\theta|\\mu/);
          if (i > 0) {
            expect(p.type).not.toBe(course.problems[i - 1].type);
          }
        }
      }
    }
  });
});
