import type {
  EvaluationCheckItem,
  EvaluationResult,
  PlayerAnswer,
  StageId,
  StageTask,
} from '../types/physics';
import { evaluatePlayerFormula } from './formulaEvaluator';
import { computeSimulationSnapshot, getEffectivePhysicsParams } from './simulation';
import { angleDiffDeg, degToRad, sumForceVectors } from './vectorMath';

function evaluateBeginner(task: StageTask, answer: PlayerAnswer): EvaluationResult {
  if (task.config.mode !== 'beginner') {
    throw new Error('Invalid config mode for beginner evaluator');
  }
  const chosen = task.config.options.find((o) => o.id === answer.selectedOptionId);
  const correctOpt = task.config.options.find((o) => o.isCorrect)!;

  if (!chosen) {
    return {
      status: 'incorrect',
      headline: '予想が選択されていません',
      summary: 'まず選択肢から動きの予想を選んで実験を実行してください。',
      checks: [{ label: '予想の選択', passed: false, detail: '未選択' }],
      expectedFormulaOrRule: correctOpt.label,
      reason: task.correctExplanation,
      takeaway: task.keyTakeaway,
    };
  }

  if (chosen.isCorrect) {
    return {
      status: 'correct',
      headline: '実験一致！予想どおりの現象です',
      summary: `「${chosen.label}」と実際のシミュレーション結果がぴったり一致しました。`,
      checks: [
        { label: '運動の向き・軌道', passed: true, detail: chosen.label },
        { label: '物理法則との整合', passed: true, detail: '予想ゴーストと実体が一致' },
      ],
      expectedFormulaOrRule: correctOpt.label,
      reason: task.correctExplanation,
      takeaway: task.keyTakeaway,
    };
  }

  return {
    status: 'incorrect',
    headline: '予想と実際の動きにズレが出ました',
    summary: chosen.wrongExplanation || '点線の予想ゴーストと、実体の動きの違いを比べてみましょう。',
    checks: [
      { label: 'あなたの予想', passed: false, detail: chosen.label },
      { label: '実際の現象', passed: true, detail: correctOpt.label },
    ],
    expectedFormulaOrRule: correctOpt.label,
    reason: task.correctExplanation,
    takeaway: task.keyTakeaway,
  };
}

function evaluateIntermediate(
  stageId: StageId,
  task: StageTask,
  answer: PlayerAnswer,
): EvaluationResult {
  if (task.config.mode !== 'intermediate') {
    throw new Error('Invalid config mode for intermediate evaluator');
  }

  const checks: EvaluationCheckItem[] = [];
  let allRequiredPassed = true;
  let noDistractors = true;
  const feedbackHints: string[] = [];

  for (const rule of task.config.expectedRules) {
    const placed = answer.vectors.find((v) => v.kind === rule.kind);

    if (!rule.required) {
      if (placed) {
        noDistractors = false;
        checks.push({
          label: `${rule.label} (${rule.symbol})`,
          passed: false,
          detail: '実際には働いていない力です（削除してみましょう）',
        });
        if (rule.distractorHint) feedbackHints.push(rule.distractorHint);
      } else {
        checks.push({
          label: `${rule.label} (${rule.symbol})`,
          passed: true,
          detail: '不要な力を置かずに正しく判断',
        });
      }
      continue;
    }

    if (!placed) {
      allRequiredPassed = false;
      checks.push({
        label: `${rule.label} (${rule.symbol})`,
        passed: false,
        detail: '未配置',
      });
      if (rule.missingHint) feedbackHints.push(rule.missingHint);
      continue;
    }

    const angleTol = rule.angleToleranceDeg ?? 18;
    const angleErr =
      rule.expectedAngleDeg !== undefined
        ? angleDiffDeg(placed.angleDeg, rule.expectedAngleDeg)
        : 0;
    const angleOk = angleErr <= angleTol;

    const magTol = rule.magnitudeToleranceRatio ?? 0.4;
    const magOk =
      rule.expectedMagnitude === undefined
        ? true
        : Math.abs(placed.magnitude - rule.expectedMagnitude) <=
          Math.max(2.0, rule.expectedMagnitude * magTol);

    if (angleOk && magOk) {
      checks.push({
        label: `${rule.label} (${rule.symbol})`,
        passed: true,
        detail: `向き ${Math.round(placed.angleDeg)}° / 大きさ ${placed.magnitude.toFixed(1)} N（OK）`,
      });
    } else if (!angleOk) {
      allRequiredPassed = false;
      checks.push({
        label: `${rule.label} (${rule.symbol})`,
        passed: false,
        detail: `向きがズレています（現在 ${Math.round(placed.angleDeg)}° / 目安 ${rule.expectedAngleDeg}°）`,
      });
      if (rule.wrongDirectionHint) feedbackHints.push(rule.wrongDirectionHint);
    } else {
      allRequiredPassed = false;
      checks.push({
        label: `${rule.label} (${rule.symbol})`,
        passed: false,
        detail: `向きは正解！大きさを調整（現在 ${placed.magnitude.toFixed(1)} N / 目安 ${rule.expectedMagnitude} N）`,
      });
      feedbackHints.push(
        `${rule.label}の向きは合っていますが、大きさが目安（約 ${rule.expectedMagnitude} N）と離れています。`,
      );
    }
  }

  // Net force physical meaning check
  const allVectors = [...task.config.fixedVectors, ...answer.vectors];
  const sum = sumForceVectors(allVectors);
  let netPassed = true;

  if (task.config.expectEquilibrium) {
    netPassed = sum.magnitude <= 2.2;
    checks.push({
      label: '合力のつり合い（F_net ≒ 0）',
      passed: netPassed,
      detail: netPassed
        ? `合力 ${sum.magnitude.toFixed(1)} N（つり合い成立）`
        : `合力 ${sum.magnitude.toFixed(1)} N（まだ力が残って動いてしまいます）`,
    });
    if (!netPassed) {
      feedbackHints.push('すべての力の合計が 0 に近づくように、左向きの力と摩擦力の大きさを調整しましょう。');
    }
  } else if (task.config.netForceExpectedAngleDeg !== undefined) {
    const netAngleErr = angleDiffDeg(sum.angleDeg, task.config.netForceExpectedAngleDeg);
    netPassed = sum.magnitude > 2.0 && netAngleErr <= 22;
    checks.push({
      label: '合力の向き',
      passed: netPassed,
      detail: netPassed
        ? `合力が期待方向（${Math.round(sum.angleDeg)}°）と一致`
        : sum.magnitude <= 2.0
          ? '合力が小さすぎて動きません'
          : `合力が期待と違う向き（${Math.round(sum.angleDeg)}°）を向いています`,
    });
  }

  const snapEnd = computeSimulationSnapshot(stageId, task, answer, task.physics.durationSec, false);
  if (snapEnd.sankThroughSurface) {
    feedbackHints.push('斜面に垂直な支え（垂直抗力）が足りず、ブロックが斜面にめり込みました。');
  } else if (snapEnd.liftedOffSurface) {
    feedbackHints.push('上向きの力が強すぎて、物体が面から浮き上がってしまいました。');
  }

  const passedCount = checks.filter((c) => c.passed).length;
  const isAllGood = allRequiredPassed && noDistractors && netPassed;
  const status: EvaluationResult['status'] = isAllGood
    ? 'correct'
    : passedCount >= Math.ceil(checks.length / 2)
      ? 'partial'
      : 'incorrect';

  const expectedSummary = task.config.referenceVectors
    .map((v) => `${v.label}(${v.symbol}): ${v.angleDeg}°, 約${v.magnitude}N`)
    .join(' ／ ');

  return {
    status,
    headline:
      status === 'correct'
        ? '作図クリア！正しい合力で動きました'
        : status === 'partial'
          ? 'おしい！あと少しで正しい軌道と一致します'
          : '力の向き・種類を見直して再実験しよう',
    summary:
      status === 'correct'
        ? '配置した力ベクトルの合力が実際の物理法則と一致し、ゴーストと同じ軌道を描きました。'
        : feedbackHints[0] ?? '実体と点線ゴーストのズレに注目して、矢印の向きや大きさを調整してみましょう。',
    checks,
    expectedFormulaOrRule: expectedSummary,
    reason: task.correctExplanation,
    takeaway: task.keyTakeaway,
  };
}

function evaluateAdvanced(task: StageTask, answer: PlayerAnswer): EvaluationResult {
  if (task.config.mode !== 'advanced') {
    throw new Error('Invalid config mode for advanced evaluator');
  }

  const cfg = task.config;
  const evalOut = evaluatePlayerFormula(answer.formulaTokenIds, cfg);
  const checks: EvaluationCheckItem[] = [];

  if (!evalOut.valid || evalOut.value === null) {
    return {
      status: 'incorrect',
      headline: '式の形を完成させましょう',
      summary: evalOut.error ?? '文字式パーツの並びを確認してください。',
      checks: [
        { label: '式の構文', passed: false, detail: evalOut.error ?? '未完成' },
      ],
      expectedFormulaOrRule: cfg.canonicalDisplay,
      reason: task.correctExplanation,
      takeaway: task.keyTakeaway,
    };
  }

  const signExpected = Math.sign(cfg.expectedResult);
  const signActual = Math.sign(evalOut.value);
  const signOk = signExpected === signActual || (Math.abs(cfg.expectedResult) < 0.05 && Math.abs(evalOut.value) < 0.05);
  const valueDiff = Math.abs(evalOut.value - cfg.expectedResult);
  const valueOk = valueDiff <= cfg.tolerance;
  const patternMatched = cfg.acceptedPatterns.includes(evalOut.normalized);

  checks.push({
    label: '式の評価結果',
    passed: valueOk,
    detail: `${cfg.targetVariable} = ${evalOut.value.toFixed(2)} ${cfg.resultUnit}（期待値 ${cfg.expectedResult.toFixed(2)} ${cfg.resultUnit}）`,
  });
  checks.push({
    label: '向き（符号）の一致',
    passed: signOk,
    detail: signOk ? '正の向きと一致しています' : '符号が逆のため逆向きに動きました',
  });
  checks.push({
    label: '物理式の構造',
    passed: patternMatched || valueOk,
    detail: patternMatched ? '標準的な物理式と一致' : `入力式：${evalOut.displayText}`,
  });

  const mistakeMatch = cfg.commonMistakes.find((m) =>
    m.check(answer.formulaTokenIds, evalOut.value),
  );

  if (valueOk && signOk) {
    return {
      status: 'correct',
      headline: '関係式クリア！シミュレーションが完全一致しました',
      summary: `組み立てた式「${evalOut.displayText}」から ${cfg.targetVariable} = ${evalOut.value.toFixed(2)} ${cfg.resultUnit} が得られ、正しい運動を再現しました。`,
      checks,
      expectedFormulaOrRule: cfg.canonicalDisplay,
      reason: task.correctExplanation,
      takeaway: task.keyTakeaway,
    };
  }

  return {
    status: signOk ? 'partial' : 'incorrect',
    headline: signOk
      ? '向きは合っていますが、大きさがズレています'
      : '式の符号・構造の違いにより逆向きに動きました',
    summary:
      mistakeMatch?.hint ??
      `あなたの式では ${cfg.targetVariable} = ${evalOut.value.toFixed(2)} ${cfg.resultUnit} となり、正しい挙動（${cfg.expectedResult.toFixed(2)} ${cfg.resultUnit}）とズレました。`,
    checks,
    expectedFormulaOrRule: cfg.canonicalDisplay,
    reason: task.correctExplanation,
    takeaway: task.keyTakeaway,
  };
}

function evaluateChallenge(
  stageId: StageId,
  task: StageTask,
  answer: PlayerAnswer,
): EvaluationResult {
  if (task.config.mode !== 'challenge') {
    throw new Error('Invalid config mode for challenge evaluator');
  }

  const p = getEffectivePhysicsParams(task, answer);
  const snapEnd = computeSimulationSnapshot(stageId, task, answer, task.physics.durationSec, false);

  let experimentPassed = false;
  let experimentDetail = '';
  let experimentHint = '';

  if (stageId === 'inclined-plane') {
    const rad = degToRad(p.rampAngleDeg);
    const mgSin = p.mass * p.gravity * Math.sin(rad);
    const maxF = p.frictionEnabled ? p.frictionMu * p.mass * p.gravity * Math.cos(rad) : 0;
    const angleOk = p.rampAngleDeg >= 25;
    const stayed = !snapEnd.slipped;
    experimentPassed = angleOk && stayed;

    if (experimentPassed) {
      experimentDetail = `θ = ${p.rampAngleDeg}°, μ = ${p.frictionMu.toFixed(2)} で静止成功（mg sinθ = ${mgSin.toFixed(1)} N ≤ μN = ${maxF.toFixed(1)} N）`;
    } else if (!angleOk) {
      experimentDetail = `傾斜角 θ = ${p.rampAngleDeg}°（条件：25°以上で静止させてください）`;
      experimentHint = '傾斜角を 25° 以上にした状態で、摩擦係数 μ を大きくしてみましょう。';
    } else {
      experimentDetail = `滑り出しました（mg sinθ = ${mgSin.toFixed(1)} N > μN = ${maxF.toFixed(1)} N）`;
      experimentHint = p.frictionEnabled
        ? '重力の斜面成分が最大静止摩擦力を上回っています。傾斜角を少し下げるか、摩擦係数 μ を上げてみましょう。'
        : '摩擦がオフになっています！摩擦をオンにして μ を調整してみましょう。';
    }
  } else if (stageId === 'projectile-motion') {
    const tFall = Math.sqrt((2 * p.launchHeight) / p.gravity);
    const landX = p.launchSpeed * tFall;
    const minT = task.physics.targetMin ?? 4.6;
    const maxT = task.physics.targetMax ?? 5.4;
    experimentPassed = landX >= minT && landX <= maxT;
    experimentDetail = `着地点 x = ${landX.toFixed(2)} m（目標 ${minT.toFixed(1)}〜${maxT.toFixed(1)} m）`;
    if (!experimentPassed) {
      experimentHint =
        landX < minT
          ? 'ターゲットより手前に落ちました。初速度 v₀ または台の高さ h を増やしてみましょう。'
          : 'ターゲットを飛び越しました。初速度 v₀ または台の高さ h を少し下げてみましょう。';
    }
  } else {
    // Tug of war
    const minT = task.physics.targetMin ?? 1.6;
    const maxT = task.physics.targetMax ?? 2.4;
    experimentPassed = snapEnd.x >= minT && snapEnd.x <= maxT;
    experimentDetail = `1.2秒後の位置 x = ${snapEnd.x.toFixed(2)} m（目標 ${minT.toFixed(1)}〜${maxT.toFixed(1)} m）`;
    if (!experimentPassed) {
      experimentHint =
        snapEnd.x < minT
          ? 'まだ目標ゾーンに届いていません。右の力を強めるか、左の力・質量・摩擦を小さくしてみましょう。'
          : '目標ゾーンを通り過ぎました。合力を小さくするか、台車の質量 m を大きくして加速を抑えましょう。';
    }
  }

  const chosenPred = task.config.predictionOptions.find(
    (o) => o.id === answer.predictionOptionId,
  );
  const predPassed = Boolean(chosenPred?.isCorrect);

  const checks: EvaluationCheckItem[] = [
    {
      label: '実験条件の達成',
      passed: experimentPassed,
      detail: experimentDetail,
    },
    {
      label: '考察（質量変更の予想）',
      passed: predPassed,
      detail: chosenPred
        ? predPassed
          ? `正解：「${chosenPred.label}」`
          : `選択：「${chosenPred.label}」（質量スライダーを変えて再実験してみよう！）`
        : '考察の選択肢を選んでください',
    },
  ];

  const status: EvaluationResult['status'] =
    experimentPassed && predPassed
      ? 'correct'
      : experimentPassed || predPassed
        ? 'partial'
        : 'incorrect';

  return {
    status,
    headline:
      status === 'correct'
        ? '発展実験クリア！条件探索と考察の両方を達成'
        : status === 'partial'
          ? 'あと一歩！もう片方の目標を確認しよう'
          : '条件を調整してもう一度実験してみよう',
    summary:
      status === 'correct'
        ? 'パラメータ操作で目標条件を達成し、質量変化の物理法則も正しく見抜きました！'
        : !experimentPassed
          ? experimentHint
          : '実験条件は達成できています！今度は質量 m のスライダーだけを変えて再実験し、考察の選択肢を確認してみましょう。',
    checks,
    expectedFormulaOrRule: task.config.goalDescription,
    reason: task.correctExplanation,
    takeaway: task.keyTakeaway,
  };
}

export function evaluateExperiment(
  stageId: StageId,
  task: StageTask,
  answer: PlayerAnswer,
): EvaluationResult {
  switch (task.config.mode) {
    case 'beginner':
      return evaluateBeginner(task, answer);
    case 'intermediate':
      return evaluateIntermediate(stageId, task, answer);
    case 'advanced':
      return evaluateAdvanced(task, answer);
    case 'challenge':
      return evaluateChallenge(stageId, task, answer);
  }
}
