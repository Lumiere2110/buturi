import { DIRECTION_LABELS } from '../data/catalog';
import type {
  EvaluationCheckItem,
  EvaluationResult,
  PlayerAnswer,
  ProblemDefinition,
  StageId,
} from '../types/physics';
import { evaluatePlayerFormula } from './formulaEvaluator';
import { computeSimulationSnapshot, getSanitizedNumericInput } from './simulation';

function evaluateChoice(problem: ProblemDefinition, answer: PlayerAnswer): EvaluationResult {
  if (problem.config.type !== 'choice') throw new Error('Expected choice config');
  const chosen = problem.config.options.find((o) => o.id === answer.selectedOptionId);
  const correctOpt = problem.config.options.find((o) => o.isCorrect)!;

  if (!chosen) {
    return {
      status: 'incorrect',
      headline: '予想を選択してから実験しましょう',
      summary: '選択肢から動きの予想を選んで「実験する」を押してください。',
      checks: [{ label: '予想の選択', passed: false, detail: '未選択' }],
      expectedRule: problem.expectedRuleDisplay,
      reason: problem.correctExplanation,
      takeaway: problem.keyTakeaway,
    };
  }

  if (chosen.isCorrect) {
    return {
      status: 'correct',
      headline: '正解！予想とシミュレーションが一致しました',
      summary: `「${chosen.label}」と実際の物理現象がぴったり一致しました。`,
      checks: [
        { label: '運動の予想', passed: true, detail: chosen.label },
        { label: 'シミュレーション検証', passed: true, detail: '実体と予想ゴーストが一致' },
      ],
      expectedRule: problem.expectedRuleDisplay,
      reason: problem.correctExplanation,
      takeaway: problem.keyTakeaway,
    };
  }

  return {
    status: 'incorrect',
    headline: '予想と実際の動きにズレが出ました',
    summary: chosen.wrongExplanation || '実体と点線ゴーストの違いを観察して再挑戦してみましょう。',
    checks: [
      { label: 'あなたの予想', passed: false, detail: chosen.label },
      { label: '実際の現象', passed: true, detail: correctOpt.label },
    ],
    expectedRule: problem.expectedRuleDisplay,
    reason: problem.correctExplanation,
    takeaway: problem.keyTakeaway,
  };
}

function evaluateNumericSim(
  stageId: StageId,
  problem: ProblemDefinition,
  answer: PlayerAnswer,
): EvaluationResult {
  if (problem.config.type !== 'numeric-sim') throw new Error('Expected numeric-sim config');
  const cfg = problem.config;
  const val = getSanitizedNumericInput(problem, answer);
  const snapEnd = computeSimulationSnapshot(stageId, problem, answer, problem.physics.durationSec, false);

  let passed = false;
  let detail = '';
  let hint = '';

  if (cfg.evaluationMode === 'tolerance-percent' && cfg.expectedValue !== undefined) {
    const tolPct = cfg.tolerancePercent ?? 5;
    const tolAbs = Math.max(0.05, Math.abs(cfg.expectedValue) * (tolPct / 100));
    const diff = val - cfg.expectedValue;
    passed = Math.abs(diff) <= tolAbs + 1e-9;
    const minOk = (cfg.expectedValue - tolAbs).toFixed(2);
    const maxOk = (cfg.expectedValue + tolAbs).toFixed(2);

    detail = `入力 ${cfg.symbol} = ${val.toFixed(2)} ${cfg.unit}（許容範囲 ${minOk} 〜 ${maxOk} ${cfg.unit}）`;
    if (!passed) {
      hint = diff < 0 ? cfg.lowHint : cfg.highHint;
    }
  } else {
    const metric = snapEnd.finalMetricValue ?? 0;
    const minR = cfg.targetRangeMin ?? 0;
    const maxR = cfg.targetRangeMax ?? 0;
    passed = metric >= minR && metric <= maxR;
    detail = `${cfg.targetMetricLabel}: ${metric.toFixed(2)}（目標範囲 ${minR.toFixed(1)} 〜 ${maxR.toFixed(1)}）`;
    if (!passed) {
      hint = metric < minR ? cfg.lowHint : cfg.highHint;
    }
  }

  return {
    status: passed ? 'correct' : 'incorrect',
    headline: passed
      ? '数値実験クリア！目標どおりの現象を再現しました'
      : '狙った状態からズレました。数値を微調整して再実験しよう',
    summary: passed
      ? `入力した ${cfg.symbol} = ${val.toFixed(2)} ${cfg.unit} によって、物理法則どおり目標条件を満たしました。`
      : hint,
    checks: [
      {
        label: cfg.targetMetricLabel,
        passed,
        detail,
      },
    ],
    expectedRule: problem.expectedRuleDisplay,
    reason: problem.correctExplanation,
    takeaway: problem.keyTakeaway,
  };
}

function evaluateVectorDirections(
  stageId: StageId,
  problem: ProblemDefinition,
  answer: PlayerAnswer,
): EvaluationResult {
  if (problem.config.type !== 'vector-directions') {
    throw new Error('Expected vector-directions config');
  }

  const cfg = problem.config;
  const checks: EvaluationCheckItem[] = [];
  const wrongHints: string[] = [];

  for (const slot of cfg.slots) {
    const chosen = answer.vectorDirections[slot.kind];
    const expMeta = DIRECTION_LABELS[slot.expectedDirection];
    const expLabel =
      cfg.useSlopeAlignedDiagonals && expMeta.slopeLabel ? expMeta.slopeLabel : expMeta.label;

    if (!chosen) {
      checks.push({
        label: `${slot.label} (${slot.symbol})`,
        passed: false,
        detail: `未指定（正解: ${expLabel} — ${slot.reason}）`,
      });
      wrongHints.push(`${slot.label} (${slot.symbol}) の向きを指定してください。`);
      continue;
    }

    const chosenMeta = DIRECTION_LABELS[chosen];
    const chosenLabel =
      cfg.useSlopeAlignedDiagonals && chosenMeta.slopeLabel
        ? chosenMeta.slopeLabel
        : chosenMeta.label;

    const ok = chosen === slot.expectedDirection;
    if (ok) {
      checks.push({
        label: `${slot.label} (${slot.symbol})`,
        passed: true,
        detail: `${chosenLabel}（正解 — ${slot.reason}）`,
      });
    } else {
      checks.push({
        label: `${slot.label} (${slot.symbol})`,
        passed: false,
        detail: `指定: ${chosenLabel} → 正解: ${expLabel}（${slot.reason}）`,
      });
      wrongHints.push(slot.wrongHint);
    }
  }

  const snapEnd = computeSimulationSnapshot(stageId, problem, answer, problem.physics.durationSec, false);
  if (snapEnd.sankThroughSurface) {
    wrongHints.unshift('垂直抗力が不足または向きが違うため、ブロックが斜面にめり込みました。');
  } else if (snapEnd.liftedOffSurface) {
    wrongHints.unshift('上向きの力が強すぎるため、ブロックが面から浮き上がりました。');
  }

  const passedCount = checks.filter((c) => c.passed).length;
  const status: EvaluationResult['status'] =
    passedCount === checks.length
      ? 'correct'
      : passedCount >= Math.ceil(checks.length / 2)
        ? 'partial'
        : 'incorrect';

  return {
    status,
    headline:
      status === 'correct'
        ? '力の向き全問一致！正しい合力で動きました'
        : status === 'partial'
          ? 'あと少し！一部の力の向きを見直そう'
          : '指定した向きによる動きのズレを確認しよう',
    summary:
      status === 'correct'
        ? 'すべての力の向きを正しく見抜き、正解ゴーストと一致する運動を再現できました。'
        : wrongHints[0] ?? '実体と点線ゴーストのズレから、各力の向きを見直してみましょう。',
    checks,
    expectedRule: problem.expectedRuleDisplay,
    reason: problem.correctExplanation,
    takeaway: problem.keyTakeaway,
  };
}

function evaluateFormulaBuild(
  problem: ProblemDefinition,
  answer: PlayerAnswer,
): EvaluationResult {
  if (problem.config.type !== 'formula-build') throw new Error('Expected formula-build config');
  const cfg = problem.config;
  const evalOut = evaluatePlayerFormula(answer.formulaTokenIds, cfg);

  if (!evalOut.valid || evalOut.value === null) {
    return {
      status: 'incorrect',
      headline: '式の形を完成させましょう',
      summary: evalOut.error ?? '文字式パーツの並びを確認してください。',
      checks: [{ label: '式の構文', passed: false, detail: evalOut.error ?? '未完成' }],
      expectedRule: problem.expectedRuleDisplay,
      reason: problem.correctExplanation,
      takeaway: problem.keyTakeaway,
    };
  }

  const signOk =
    Math.sign(cfg.expectedResult) === Math.sign(evalOut.value) ||
    (Math.abs(cfg.expectedResult) < 0.05 && Math.abs(evalOut.value) < 0.05);
  const valueOk = Math.abs(evalOut.value - cfg.expectedResult) <= cfg.tolerance;
  const patternOk = cfg.acceptedPatterns.includes(evalOut.normalized);

  const checks: EvaluationCheckItem[] = [
    {
      label: '式の計算結果',
      passed: valueOk,
      detail: `${cfg.targetVariable} = ${evalOut.value.toFixed(2)} ${cfg.resultUnit}（期待値 ${cfg.expectedResult.toFixed(2)} ${cfg.resultUnit}）`,
    },
    {
      label: '向き（符号）の一致',
      passed: signOk,
      detail: signOk ? '正の向きと一致' : '符号が逆のため反対方向へ動きました',
    },
    {
      label: '式の構造',
      passed: patternOk || valueOk,
      detail: `入力式: ${evalOut.displayText}`,
    },
  ];

  const mistake = cfg.commonMistakes.find((m) => m.check(answer.formulaTokenIds, evalOut.value));

  if (valueOk && signOk) {
    return {
      status: 'correct',
      headline: '関係式クリア！シミュレーションが一致しました',
      summary: `組み立てた式「${evalOut.displayText}」により ${cfg.targetVariable} = ${evalOut.value.toFixed(2)} ${cfg.resultUnit} となり、正しい運動を再現しました。`,
      checks,
      expectedRule: problem.expectedRuleDisplay,
      reason: problem.correctExplanation,
      takeaway: problem.keyTakeaway,
    };
  }

  return {
    status: signOk ? 'partial' : 'incorrect',
    headline: signOk ? '向きは正解ですが大きさがズレています' : '符号の違いで逆向きに動きました',
    summary:
      mistake?.hint ??
      `あなたの式では ${cfg.targetVariable} = ${evalOut.value.toFixed(2)} ${cfg.resultUnit} となり、期待値 ${cfg.expectedResult.toFixed(2)} ${cfg.resultUnit} とズレました。`,
    checks,
    expectedRule: problem.expectedRuleDisplay,
    reason: problem.correctExplanation,
    takeaway: problem.keyTakeaway,
  };
}

function evaluateConditionPredict(
  problem: ProblemDefinition,
  answer: PlayerAnswer,
): EvaluationResult {
  if (problem.config.type !== 'condition-predict') {
    throw new Error('Expected condition-predict config');
  }
  const cfg = problem.config;
  const currentCond = answer.conditionValue ?? cfg.control.baselineValue;
  const testedTarget = currentCond === cfg.control.targetTestValue;

  const chosenPred = cfg.options.find((o) => o.id === answer.conditionPredictionId);
  const predOk = Boolean(chosenPred?.isCorrect);

  const targetOptLabel =
    cfg.control.options.find((o) => o.value === cfg.control.targetTestValue)?.label ??
    String(cfg.control.targetTestValue);

  const checks: EvaluationCheckItem[] = [
    {
      label: '実験条件の切り替え',
      passed: testedTarget,
      detail: testedTarget
        ? `「${targetOptLabel}」へ切り替えて実験完了`
        : `まず条件を「${targetOptLabel}」へ切り替えてシミュレーションを実行しましょう`,
    },
    {
      label: '現象変化の考察',
      passed: predOk,
      detail: chosenPred
        ? predOk
          ? `正解：「${chosenPred.label}」`
          : `選択：「${chosenPred.label}」`
        : '考察の選択肢を選んでください',
    },
  ];

  const status: EvaluationResult['status'] =
    testedTarget && predOk ? 'correct' : testedTarget || predOk ? 'partial' : 'incorrect';

  return {
    status,
    headline:
      status === 'correct'
        ? '条件検証クリア！変化の理由を正しく捉えました'
        : !testedTarget
          ? '条件を切り替えて比較実験を動かしてみよう'
          : '実験結果（実体と基準ゴーストの差）を見直そう',
    summary:
      status === 'correct'
        ? '条件変更後のシミュレーション結果と予想が一致しました。'
        : !testedTarget
          ? `条件ボタンで「${targetOptLabel}」を選び、基準ゴーストとの違いを観察しましょう。`
          : chosenPred?.wrongExplanation || '基準ゴーストとの動きの差に注目してもう一度予想してみましょう。',
    checks,
    expectedRule: problem.expectedRuleDisplay,
    reason: problem.correctExplanation,
    takeaway: problem.keyTakeaway,
  };
}

export function evaluateProblem(
  stageId: StageId,
  problem: ProblemDefinition,
  answer: PlayerAnswer,
): EvaluationResult {
  switch (problem.config.type) {
    case 'choice':
      return evaluateChoice(problem, answer);
    case 'numeric-sim':
      return evaluateNumericSim(stageId, problem, answer);
    case 'vector-directions':
      return evaluateVectorDirections(stageId, problem, answer);
    case 'formula-build':
      return evaluateFormulaBuild(problem, answer);
    case 'condition-predict':
      return evaluateConditionPredict(problem, answer);
  }
}
