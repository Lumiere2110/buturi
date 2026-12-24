import { FORCE_COLORS } from '../catalog';
import type { StageDefinition } from '../../types/physics';

export const projectileMotionStage: StageDefinition = {
  id: 'projectile-motion',
  fieldId: 'mechanics',
  levels: ['high'],
  worldNumber: 2,
  title: '放物運動',
  subtitle: '水平投射の軌道・慣性・ターゲット着弾実験',
  summary:
    '台から水平に飛び出したボールのストロボ軌跡を通して、水平等速運動と鉛直自由落下の独立性を2コースで学びます。',
  tags: ['v0', 'F_g', '慣性', '数値実験', '2コース'],
  accentColor: '#0284C7',
  courses: [
    // =========================================================================
    // Course 2-1: 水平投射の基本 (choice -> vector-directions -> numeric-sim)
    // =========================================================================
    {
      id: '2-1',
      code: 'Course 2-1',
      stageId: 'projectile-motion',
      order: 1,
      title: '水平投射の基本',
      subtitle: '軌道・空中の力・初速度 v0 の数値実験',
      mapPos: { x: 26, y: 52 },
      problems: [
        {
          id: '2-1-q1',
          type: 'choice',
          title: '飛び出したボールの軌道は？',
          prompt:
            '高さ h = 3.2 m の台から、ボールが水平向き v0 = 5.0 m/s で飛び出しました。床に着くまでの軌道はどの形になるでしょう？',
          hint: '水平方向は一定の速さで進み続け、同時に鉛直方向は下向きに加速します。',
          conditionsSummary: ['高さ h = 3.2 m', 'v0 = 5.0 m/s', '空気抵抗なし', 'g = 10 m/s^2'],
          physics: {
            gravity: 10,
            mass: 1.0,
            launchHeight: 3.2,
            launchSpeed: 5.0,
            targetMin: 3.6,
            targetMax: 4.4,
            durationSec: 0.9,
          },
          config: {
            type: 'choice',
            options: [
              {
                id: 'parabola',
                label: 'なめらかに下へ曲がる放物線を描く',
                sublabel: '水平等速＋鉛直加速の組み合わせ',
                isCorrect: true,
                ghostBehavior: 'parabola',
                wrongExplanation: '',
              },
              {
                id: 'horizontal_then_drop',
                label: 'しばらく水平に進んでから急に真下に落ちる',
                sublabel: '勢いが切れたところで落下が始まる',
                isCorrect: false,
                ghostBehavior: 'horizontal_then_drop',
                wrongExplanation:
                  '台を離れた瞬間から重力 F_g が下向きに働くため、飛び出した直後から下へ曲がり始めます。',
              },
              {
                id: 'straight_diagonal',
                label: '台の端から着地点まで斜めの直線で落ちる',
                sublabel: '一定の角度でまっすぐ進む',
                isCorrect: false,
                ghostBehavior: 'straight_diagonal',
                wrongExplanation:
                  '鉛直方向の速さは時間とともに増え続けるため、直線ではなく下向きにカーブする放物線になります。',
              },
              {
                id: 'straight_down',
                label: '台の端で勢いが消えて真下に落ちる',
                sublabel: '支えがなくなると横の動きが止まる',
                isCorrect: false,
                ghostBehavior: 'straight_down',
                wrongExplanation:
                  '水平方向には止める力が働かないため、慣性により初速度 v0 = 5.0 m/s のまま前へ進み続けます。',
              },
            ],
          },
          expectedRuleDisplay: '水平：等速 (v0 = 5.0 m/s) ／ 鉛直：自由落下 (g = 10 m/s^2)',
          correctExplanation:
            '水平方向は等速直線運動、鉛直方向は自由落下が同時に進むため、ストロボ軌跡はきれいな放物線を描きます。',
          keyTakeaway: '横の動きと縦の落下は互いに独立して同時に進行します。',
        },
        {
          id: '2-1-q2',
          type: 'vector-directions',
          title: '空中のボールに働く力の向きを全指定しよう',
          prompt:
            '台から飛び出した直後の「空中にあるボール」に働く力（F_g, F_ext, N_force）の向きを指定しよう（空気抵抗なし）。※余計な力を指定すると軌道が変わります！',
          hint: '空中にいるボールに触れているものは何もありません。離れていても働く力は重力だけです。',
          conditionsSummary: ['初速度 v0 = 5.0 m/s (設定済)', 'm = 1.0 kg', '目標着地点 x = 4.0 m'],
          physics: {
            gravity: 10,
            mass: 1.0,
            launchHeight: 3.2,
            launchSpeed: 5.0,
            targetMin: 3.6,
            targetMax: 4.4,
            durationSec: 0.9,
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
                magnitude: 10,
                expectedDirection: 'down',
                reason: '空中でも地球からの重力は常に鉛直下向き（下）に働きます。',
                wrongHint: '重力 F_g は「下」向きに指定しましょう。',
              },
              {
                kind: 'F_ext',
                label: '前進する力？',
                symbol: 'F_ext',
                color: FORCE_COLORS.F_ext,
                magnitude: 8,
                expectedDirection: 'none',
                reason: '空中で前へ押し続ける力はありません（「なし」）。前に進むのは慣性によるものです。',
                wrongHint: '前進力を指定すると水平に加速してターゲットを飛び越してしまいます！「なし」を選びましょう。',
              },
              {
                kind: 'N_force',
                label: '垂直抗力？',
                symbol: 'N_force',
                color: FORCE_COLORS.N_force,
                magnitude: 10,
                expectedDirection: 'none',
                reason: 'ボールはすでに台から離れているため、台からの垂直抗力は働きません（「なし」）。',
                wrongHint: '台に触れていないので垂直抗力 N_force は「なし」です。',
              },
            ],
          },
          expectedRuleDisplay: 'F_g = 下 / F_ext = なし / N_force = なし',
          correctExplanation:
            '空中のボールに働く力は下向きの重力 F_g だけです。余計な前進力や抗力を置かないことで、正確な放物線を描いて x = 4.0 m へ着弾します。',
          keyTakeaway: '動いている向きに必ず力が働いているわけではありません（慣性の法則）。',
        },
        {
          id: '2-1-q3',
          type: 'numeric-sim',
          title: '数値実験：ターゲットに命中する初速度 v0 は？',
          prompt:
            '高さ h = 3.2 m（落下時間 t = 0.8 s）の台からボールを飛ばし、x = 4.0 m にある緑のターゲットに命中させよう！必要な水平初速度 v0 (m/s) を入力して実験しよう。',
          hint: '水平方向は等速なので「距離 x = v0 × t」です。4.0 m ÷ 0.8 s を計算してみましょう。',
          conditionsSummary: [
            '高さ h = 3.2 m (落下時間 t = 0.8 s)',
            'ターゲット中心 x = 4.0 m (許容誤差 ±5%)',
            'g = 10 m/s^2',
          ],
          physics: {
            gravity: 10,
            mass: 1.0,
            launchHeight: 3.2,
            launchSpeed: 3.0,
            targetMin: 3.8,
            targetMax: 4.2,
            durationSec: 0.9,
          },
          config: {
            type: 'numeric-sim',
            inputKey: 'v0',
            inputLabel: '水平初速度',
            symbol: 'v0',
            unit: 'm/s',
            min: 0.5,
            max: 12.0,
            step: 0.2,
            defaultValue: 3.0,
            evaluationMode: 'tolerance-percent',
            expectedValue: 5.0,
            tolerancePercent: 5,
            targetMetricLabel: '水平初速度 v0',
            lowHint: 'v0 が小さいため、ターゲット（4.0 m）より手前に落ちてしまいました。',
            highHint: 'v0 が大きすぎるため、ターゲット（4.0 m）を飛び越してしまいました。',
          },
          expectedRuleDisplay: 'x = v0 × t より v0 = 4.0 / 0.8 = 5.0 m/s',
          correctExplanation:
            '落下時間 t = 0.8 s のあいだに水平へ 4.0 m 進むには、v0 = 4.0 / 0.8 = 5.0 m/s が必要です。',
          keyTakeaway: '水平投射の飛距離は初速度 v0 に比例します。',
        },
      ],
    },

    // =========================================================================
    // Course 2-2: 飛距離の法則 (formula-build -> condition-predict)
    // =========================================================================
    {
      id: '2-2',
      code: 'Course 2-2',
      stageId: 'projectile-motion',
      order: 2,
      title: '飛距離の法則',
      subtitle: '水平距離の式と質量依存性を検証しよう',
      mapPos: { x: 74, y: 52 },
      problems: [
        {
          id: '2-2-q1',
          type: 'formula-build',
          title: '水平距離 x の関係式を組み立てよう',
          prompt:
            '空中で水平方向に力が働かないとき、着地までの水平距離 x を求める式をパーツで組み立てよう。式の値どおりの飛距離でボールが飛びます。',
          hint: '水平方向は一定の速さ v0 で時間 t だけ進みます。「距離 = 速さ × 時間」の形です。',
          conditionsSummary: ['v0 = 5.0 m/s', '落下時間 t = 0.8 s', 'm = 1.0 kg / g = 10 m/s^2'],
          physics: {
            gravity: 10,
            mass: 1.0,
            launchHeight: 3.2,
            launchSpeed: 5.0,
            targetMin: 3.6,
            targetMax: 4.4,
            durationSec: 0.9,
          },
          config: {
            type: 'formula-build',
            targetVariable: 'x',
            positiveDirectionLabel: '右向き（水平飛距離）が正',
            tokenBank: [
              { id: 'x', label: 'x', category: 'variable', valueKey: 'x' },
              { id: 'v0', label: 'v0', category: 'variable', valueKey: 'v0' },
              { id: 't', label: 't', category: 'variable', valueKey: 't' },
              { id: 'm', label: 'm', category: 'variable', valueKey: 'm' },
              { id: 'g', label: 'g', category: 'variable', valueKey: 'g' },
              { id: 'eq', label: '=', category: 'operator' },
              { id: 'mul', label: '×', category: 'operator' },
              { id: 'plus', label: '+', category: 'operator' },
              { id: 'minus', label: '-', category: 'operator' },
            ],
            presetTokens: ['x', 'eq'],
            variableValues: {
              v0: 5.0,
              t: 0.8,
              m: 1.0,
              g: 10.0,
            },
            canonicalDisplay: 'x = v0 × t',
            expectedResult: 4.0,
            resultUnit: 'm',
            tolerance: 0.25,
            acceptedPatterns: ['x=v0*t', 'x=t*v0', 'v0*t=x'],
            commonMistakes: [
              {
                description: '重力加速度 g を使っている',
                check: (tokens) => tokens.includes('g'),
                hint: '重力加速度 g は鉛直方向（下向き）の運動に作用します。水平距離 x は v0 と t の積です。',
              },
              {
                description: '足し算を使っている',
                check: (tokens) => tokens.includes('plus'),
                hint: '速さ (m/s) × 時間 (s) = 距離 (m) なので掛け算「×」を使います。',
              },
            ],
          },
          expectedRuleDisplay: 'x = v0 × t = 5.0 × 0.8 = 4.0 m',
          correctExplanation:
            '水平方向は等速直線運動なので x = v0 × t が成り立ち、x = 4.0 m のターゲットへぴったり着地します。',
          keyTakeaway: '複雑な放物運動も、水平方向だけ見ればシンプルな x = v0 × t です。',
        },
        {
          id: '2-2-q2',
          type: 'condition-predict',
          title: '条件変更：質量 m を 3倍にすると飛距離は？',
          prompt:
            '同じ高さ h = 3.2 m・同じ初速度 v0 = 5.0 m/s のまま、ボールの質量を「1.0 kg」から「3.0 kg」へ増やそう。着地点までの距離はどう変わるか予想して実験しよう！',
          hint: '重力は3倍になりますが、動かしにくさ（質量）も3倍になるため落下加速度 g は…？',
          conditionsSummary: ['h = 3.2 m / v0 = 5.0 m/s', '空気抵抗なし', '基準ゴースト：m = 1.0 kg'],
          physics: {
            gravity: 10,
            mass: 1.0,
            launchHeight: 3.2,
            launchSpeed: 5.0,
            targetMin: 3.6,
            targetMax: 4.4,
            durationSec: 0.9,
          },
          config: {
            type: 'condition-predict',
            control: {
              key: 'mass',
              label: 'ボールの質量',
              symbol: 'm',
              baselineValue: 1.0,
              targetTestValue: 3.0,
              options: [
                { label: 'm = 1.0 kg（基準）', value: 1.0 },
                { label: 'm = 3.0 kg（3倍の重さ）', value: 3.0 },
              ],
            },
            predictionQuestion: '質量 m を 1.0 kg から 3.0 kg にすると、着地点までの水平距離は？',
            options: [
              {
                id: 'unchanged',
                label: '変わらない（基準ゴーストと同じ地点に着地する）',
                isCorrect: true,
                wrongExplanation: '',
              },
              {
                id: 'shorter',
                label: '重くなって早く落ちるため、手前に着地する',
                isCorrect: false,
                wrongExplanation:
                  '空気抵抗がなければ重い物体も軽い物体も同じ加速度 g = 10 m/s^2 で落下するため、滞空時間も飛距離も変わりません。',
              },
              {
                id: 'longer',
                label: '勢いが増してより遠くへ飛ぶ',
                isCorrect: false,
                wrongExplanation:
                  '初速度 v0 = 5.0 m/s が同じなら、質量が増えても水平に進む速さは変わりません。',
              },
            ],
          },
          expectedRuleDisplay: '落下加速度 a_y = (m × g) / m = g（質量に無関係）',
          correctExplanation:
            '質量が3倍になっても重力加速度 g = 10 m/s^2 は一定なので、落下時間も飛距離（4.0 m）も基準ゴーストと完全に一致します。',
          keyTakeaway: '空気抵抗がないとき、放物運動の軌道は物体の質量に依存しません。',
        },
      ],
    },
  ],
};
