import { FORCE_COLORS } from '../catalog';
import type { StageDefinition } from '../../types/physics';

export const pulleyTensionStage: StageDefinition = {
  id: 'pulley-tension',
  fieldId: 'mechanics',
  levels: ['high'],
  worldNumber: 3,
  title: '張力・プーリー',
  subtitle: '定滑車・糸の張力 T とおもりの運動方程式',
  summary:
    '天井の定滑車に糸で吊るした2つのおもり（m1, m2）の動きを通して、張力 T の向き・つり合い・加速度の法則を実験で確かめます。',
  tags: ['T', 'F_g', '定滑車', '数値実験', '2コース'],
  accentColor: '#0891B2',
  courses: [
    // =========================================================================
    // Course 3-1: 定滑車とつり合い (choice -> vector-directions -> numeric-sim)
    // =========================================================================
    {
      id: '3-1',
      code: 'Course 3-1',
      stageId: 'pulley-tension',
      order: 1,
      title: '定滑車とつり合い',
      subtitle: '滑車の動き・張力 T・つり合い質量 m2 の実験',
      mapPos: { x: 26, y: 52 },
      problems: [
        {
          id: '3-1-q1',
          type: 'choice',
          title: '重いおもりの側はどう動く？',
          prompt:
            '天井の定滑車に糸をかけ、左に m1 = 3.0 kg、右に m2 = 5.0 kg のおもりを吊るして静かに手を離しました。2つのおもりはどう動くでしょう？',
          hint: '左の重力は 30 N、右の重力は 50 N です。全体としては差の 20 N が動きを生み出します。',
          conditionsSummary: ['左おもり m1 = 3.0 kg', '右おもり m2 = 5.0 kg', '滑車の摩擦なし', 'g = 10 m/s^2'],
          physics: {
            gravity: 10,
            mass: 3.0,
            mass2: 5.0,
            durationSec: 1.2,
          },
          config: {
            type: 'choice',
            options: [
              {
                id: 'right_down_accel',
                label: '右のおもりが下へ、左のおもりが上へ加速する',
                sublabel: '右の重力が勝り、一定の加速度で動く',
                isCorrect: true,
                ghostBehavior: 'right_down_accel',
                wrongExplanation: '',
              },
              {
                id: 'right_down_const',
                label: '右のおもりが一定の速さでゆっくり下がる',
                sublabel: '力の差が一定なので速さも一定',
                isCorrect: false,
                ghostBehavior: 'right_down_const',
                wrongExplanation:
                  '一定の合力（20 N）が働き続けるため、速さは一定ではなくどんどん加速します。',
              },
              {
                id: 'stay',
                label: '糸の張力で支え合って静止する',
                sublabel: '張力が左右で異なる力になる',
                isCorrect: false,
                ghostBehavior: 'stay',
                wrongExplanation:
                  '1本の軽い糸の張力は左右で等しいため、質量が異なるおもりがつり合って静止することはありません。',
              },
              {
                id: 'left_down_accel',
                label: '左のおもりが下へ落ちる',
                sublabel: '軽い方が下へ引かれる',
                isCorrect: false,
                ghostBehavior: 'left_down_accel',
                wrongExplanation:
                  '右のおもり（50 N）の方が左のおもり（30 N）より重いため、右が下がり左が上がります。',
              },
            ],
          },
          expectedRuleDisplay: '加速度 a = (m2 - m1) × g / (m1 + m2) = 20 / 8 = 2.5 m/s^2',
          correctExplanation:
            '右の重力 50 N と左の重力 30 N の差 20 N が合計質量 8.0 kg を動かすため、加速度 2.5 m/s^2 で右が下がり左が上がります。',
          keyTakeaway: '定滑車でつながった2物体は、同じ大きさの加速度で連動して動きます。',
        },
        {
          id: '3-1-q2',
          type: 'vector-directions',
          title: '上昇する左おもり m1 に働く力の向きを指定しよう',
          prompt:
            '右のおもり（m2 = 5.0 kg）に引かれて上昇している左のおもり（m1 = 3.0 kg）に働く力（F_g, T, N_force）の向きを指定して実験しよう。',
          hint: '糸は物体を引く向き（上向き）に張力 T を及ぼします。空中に吊るされているので床からの垂直抗力はありません。',
          conditionsSummary: ['対象：左おもり m1 = 3.0 kg (上昇中)', 'F_g = 30 N / T = 37.5 N'],
          physics: {
            gravity: 10,
            mass: 3.0,
            mass2: 5.0,
            durationSec: 1.2,
          },
          config: {
            type: 'vector-directions',
            useSlopeAlignedDiagonals: false,
            slots: [
              {
                kind: 'F_g',
                label: '重力',
                symbol: 'F_g',
                color: FORCE_COLORS.F_g,
                magnitude: 30,
                expectedDirection: 'down',
                reason: '上昇していても地球からの重力は鉛直下向き（下）に働きます。',
                wrongHint: '重力 F_g は常に「下」向きです。',
              },
              {
                kind: 'T',
                label: '糸の張力',
                symbol: 'T',
                color: FORCE_COLORS.T,
                magnitude: 37.5,
                expectedDirection: 'up',
                reason: '上に張られた糸がおもりを引っ張るため、張力 T は真上（上）に働きます。',
                wrongHint: '糸はおもりを上向きに引くため、張力 T は「上」を選びましょう。',
              },
              {
                kind: 'N_force',
                label: '垂直抗力？',
                symbol: 'N_force',
                color: FORCE_COLORS.N_force,
                magnitude: 20,
                expectedDirection: 'none',
                reason: '空中に吊るされており床や壁に接していないため、垂直抗力は働きません（「なし」）。',
                wrongHint: '床に接していないので垂直抗力 N_force は「なし」です。',
              },
            ],
          },
          expectedRuleDisplay: 'F_g = 下 (30 N) / T = 上 (37.5 N) / N_force = なし',
          correctExplanation:
            '左のおもりには上向きの張力 T = 37.5 N と下向きの重力 F_g = 30 N が働き、差の +7.5 N（上向き）によって加速度 a = 2.5 m/s^2 で上昇します。',
          keyTakeaway: '上昇しているときは「上向きの張力 T > 下向きの重力 F_g」になっています。',
        },
        {
          id: '3-1-q3',
          type: 'numeric-sim',
          title: '数値実験：つり合って静止する質量 m2 を入力しよう',
          prompt:
            '左のおもり m1 = 3.0 kg とつり合って滑車が動かず静止するように、右のおもりの質量 m2 (kg) を入力して実験しよう！',
          hint: '左右の重力 m1 × g と m2 × g が等しいとき、合力が 0 になって静止します。',
          conditionsSummary: ['左おもり m1 = 3.0 kg', '目標：つり合って静止 (許容誤差 ±5%)', 'g = 10 m/s^2'],
          physics: {
            gravity: 10,
            mass: 3.0,
            mass2: 5.0,
            durationSec: 1.2,
          },
          config: {
            type: 'numeric-sim',
            inputKey: 'm2',
            inputLabel: '右おもりの質量',
            symbol: 'm2',
            unit: 'kg',
            min: 0.5,
            max: 8.0,
            step: 0.1,
            defaultValue: 5.0,
            evaluationMode: 'tolerance-percent',
            expectedValue: 3.0,
            tolerancePercent: 5,
            targetMetricLabel: '右おもりの質量 m2',
            lowHint: 'm2 が軽すぎるため、左のおもり（3.0 kg）に引かれて右が持ち上がってしまいました。',
            highHint: 'm2 が重すぎるため、右のおもりが下へ落ちてしまいました。',
          },
          expectedRuleDisplay: 'm2 = m1 = 3.0 kg（張力 T = 30 N でつり合い）',
          correctExplanation:
            '定滑車の左右で重力がつり合うのは m2 = m1 = 3.0 kg のときです。張力 T = 30 N で両側がピタッと静止します。',
          keyTakeaway: '定滑車は力の大きさを変えずに「向きだけを変える」装置です。',
        },
      ],
    },

    // =========================================================================
    // Course 3-2: 張力と運動方程式 (formula-build -> condition-predict)
    // =========================================================================
    {
      id: '3-2',
      code: 'Course 3-2',
      stageId: 'pulley-tension',
      order: 2,
      title: '張力と運動方程式',
      subtitle: '左おもりの運動方程式と質量差の影響を検証',
      mapPos: { x: 74, y: 52 },
      problems: [
        {
          id: '3-2-q1',
          type: 'formula-build',
          title: '上昇する左おもり m1 の運動方程式を組もう',
          prompt:
            '上向きを正（+）として、上昇中の左おもり（m1 = 3.0 kg、張力 T = 37.5 N、重力 F_g1 = 30 N）の加速度 a を求める運動方程式を組み立てよう。',
          hint: '上向きが正なので、上向きの張力 T がプラス、下向きの重力 F_g1 がマイナスになります。',
          conditionsSummary: ['正の向き：上向き (+)', 'm1 = 3.0 kg', 'T = 37.5 N / F_g1 = 30 N'],
          physics: {
            gravity: 10,
            mass: 3.0,
            mass2: 5.0,
            durationSec: 1.2,
          },
          config: {
            type: 'formula-build',
            targetVariable: 'a',
            positiveDirectionLabel: '左おもりの上向きが正 (+)',
            tokenBank: [
              { id: 'm1', label: 'm1', category: 'variable', valueKey: 'm1' },
              { id: 'a', label: 'a', category: 'variable', valueKey: 'a' },
              { id: 'T', label: 'T', category: 'variable', valueKey: 'T' },
              { id: 'F_g1', label: 'F_g1', category: 'variable', valueKey: 'F_g1' },
              { id: 'eq', label: '=', category: 'operator' },
              { id: 'mul', label: '×', category: 'operator' },
              { id: 'plus', label: '+', category: 'operator' },
              { id: 'minus', label: '-', category: 'operator' },
              { id: 'zero', label: '0', category: 'number' },
            ],
            presetTokens: ['m1', 'mul', 'a', 'eq'],
            variableValues: {
              m1: 3.0,
              T: 37.5,
              F_g1: 30.0,
            },
            canonicalDisplay: 'm1 × a = T - F_g1',
            expectedResult: 2.5,
            resultUnit: 'm/s^2',
            tolerance: 0.25,
            acceptedPatterns: ['m1*a=T-F_g1', 'm1*a=-F_g1+T', 'T-F_g1=m1*a'],
            commonMistakes: [
              {
                description: '張力と重力を足している',
                check: (tokens) => tokens.includes('plus'),
                hint: '張力 T（上向き）と重力 F_g1（下向き）は反対向きなので引き算「-」になります。',
              },
              {
                description: '符号が逆（下向きに加速）',
                check: (_tokens, val) => val !== null && val < -0.1,
                hint: '加速度が負になり左おもりが落ちてしまいました。上向きの T をプラス、下向きの F_g1 をマイナスにしましょう。',
              },
            ],
          },
          expectedRuleDisplay: 'm1 × a = T - F_g1  =>  a = (37.5 - 30) / 3.0 = 2.5 m/s^2',
          correctExplanation:
            '上向きを正として m1 × a = T - F_g1 に代入すると a = +2.5 m/s^2 となり、実際の滑車の動きと一致します。',
          keyTakeaway: 'おもり1個だけに注目して働く力を数えれば、運動方程式はシンプルに立てられます。',
        },
        {
          id: '3-2-q2',
          type: 'condition-predict',
          title: '条件変更：右おもり m2 を 7.0 kg に増やすと？',
          prompt:
            '左おもり m1 = 3.0 kg は固定したまま、右おもり m2 を「4.0 kg」から「7.0 kg」へ増やそう。滑車の動き（加速度）はどう変わるか予想して実験しよう！',
          hint: '左右の質量差（m2 - m1）が 1.0 kg から 4.0 kg へ大きく広がります。',
          conditionsSummary: ['左おもり m1 = 3.0 kg (固定)', '基準ゴースト：m2 = 4.0 kg (a = 1.43 m/s^2)'],
          physics: {
            gravity: 10,
            mass: 3.0,
            mass2: 4.0,
            durationSec: 1.0,
          },
          config: {
            type: 'condition-predict',
            control: {
              key: 'mass2',
              label: '右おもりの質量',
              symbol: 'm2',
              baselineValue: 4.0,
              targetTestValue: 7.0,
              options: [
                { label: 'm2 = 4.0 kg（基準）', value: 4.0 },
                { label: 'm2 = 7.0 kg（重くする）', value: 7.0 },
              ],
            },
            predictionQuestion: '右おもり m2 を 4.0 kg から 7.0 kg に増やすと、加速度はどう変わる？',
            options: [
              {
                id: 'increases',
                label: '加速度が大きくなり、右おもりがより速く下がる',
                isCorrect: true,
                wrongExplanation: '',
              },
              {
                id: 'same',
                label: '合計質量も増えるので加速度はまったく変わらない',
                isCorrect: false,
                wrongExplanation:
                  '質量差（駆動力）の増え方が合計質量の増え方を上回るため、加速度は 1.43 から 4.0 m/s^2 へと大きく増えます。',
              },
              {
                id: 'decreases',
                label: '全体が重くなるので加速度はかえって小さくなる',
                isCorrect: false,
                wrongExplanation:
                  'm2 を増やすと駆動力 (m2 - m1) × g が大きく増えるため、加速度は上昇します。',
              },
            ],
          },
          expectedRuleDisplay: 'm2 = 4.0 kg: a = 1.43 m/s^2 -> m2 = 7.0 kg: a = 4.00 m/s^2',
          correctExplanation:
            'm2 = 7.0 kg にすると駆動力が 10 N から 40 N へ4倍になり、加速度も 1.43 から 4.00 m/s^2 へと大幅に増えます。',
          keyTakeaway: '定滑車の加速度は「左右の質量差が大きいほど大きく」なります（最大で g に近づく）。',
        },
      ],
    },
  ],
};
