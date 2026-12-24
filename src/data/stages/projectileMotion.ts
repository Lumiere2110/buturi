import { FORCE_COLORS } from '../catalog';
import type { StageDefinition } from '../../types/physics';

export const projectileMotionStage: StageDefinition = {
  id: 'projectile-motion',
  fieldId: 'mechanics',
  levels: ['high'],
  title: '水平投射・放物運動',
  subtitle: '水平の等速運動と鉛直の落下運動',
  summary:
    '台から水平に飛び出したボールの軌道と、空中でボールにはたらく力の正体をストロボ軌跡で検証します。',
  tags: ['放物線', '重力', '慣性', '水平投射'],
  accentColor: '#0284C7',
  tasks: {
    beginner: {
      difficulty: 'beginner',
      title: '予想しよう：飛び出したボールの軌道',
      prompt:
        '高さ 3.2 m の台から、ボールが水平向き 5.0 m/s で勢いよく飛び出しました。床に着くまでの軌道はどの形になるでしょう？',
      hint: '水平方向には一定の速さで進み続けながら、同時に鉛直方向にはだんだん速く落下します。',
      conditionsSummary: ['台の高さ h = 3.2 m', '初速度 v₀ = 5.0 m/s（水平）', '空気抵抗なし', 'g = 10 m/s²'],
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
        mode: 'beginner',
        options: [
          {
            id: 'parabola',
            label: 'なめらかに下へ曲がる放物線を描く',
            sublabel: '水平等速＋鉛直自由落下の組み合わせ',
            isCorrect: true,
            ghostBehavior: 'parabola',
            wrongExplanation: '',
          },
          {
            id: 'horizontal_then_drop',
            label: 'しばらく水平に進んでから急に真下に落ちる',
            sublabel: '勢いが尽きたところで落下が始まる',
            isCorrect: false,
            ghostBehavior: 'horizontal_then_drop',
            wrongExplanation:
              'ボールは台を離れた「瞬間」から重力を受け続けるため、水平に保ったまま飛ぶことはなく、飛び出した直後から下向きに曲がります。',
          },
          {
            id: 'straight_diagonal',
            label: '台の端から着地点までまっすぐ斜めに落ちる',
            sublabel: '一定の傾きで直線的に落下する',
            isCorrect: false,
            ghostBehavior: 'straight_diagonal',
            wrongExplanation:
              '鉛直方向の速さは時間とともにどんどん増えるため、直線ではなく下向きにカーブする放物線になります。',
          },
          {
            id: 'straight_down',
            label: '台の端からそのまま真下に落ちる',
            sublabel: '支えがなくなると横の動きが止まる',
            isCorrect: false,
            ghostBehavior: 'straight_down',
            wrongExplanation:
              '水平方向には止める力（空気抵抗など）が働かないため、慣性によって初速度 5.0 m/s を保ったまま前へ進み続けます。',
          },
        ],
      },
      correctExplanation:
        '水平方向は等速直線運動（v₀ = 5.0 m/s）、鉛直方向は自由落下（g = 10 m/s²）が同時に起きるため、ストロボ写真はきれいな放物線を描きます。',
      keyTakeaway: '空中のボールは「水平はそのまま、縦だけ加速」が同時に進みます。',
    },

    intermediate: {
      difficulty: 'intermediate',
      title: '作図しよう：空中のボールにはたらく力',
      prompt:
        '台を飛び出した直後の「空中にあるボール」にはたらく力だけを配置しよう（空気抵抗は無視）。※余計な力を置くとそのまま軌道が変わります！',
      hint: '台から離れた瞬間に、台からの支えや前に押す手はもう触れていません。触れずに働く力はどれでしょう？',
      conditionsSummary: ['初速度 v₀ = 5.0 m/s（設定済み）', '質量 m = 1.0 kg', '着地目標：x = 4.0 m 付近', 'g = 10 m/s²'],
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
        mode: 'intermediate',
        palette: [
          {
            kind: 'gravity',
            label: '重力',
            symbol: 'mg',
            color: FORCE_COLORS.gravity,
            defaultAngleDeg: -90,
            defaultMagnitude: 10,
            maxMagnitude: 20,
            description: '地球がボールを真下に引く力（10 N）',
          },
          {
            kind: 'push_distractor',
            label: '前進する力？',
            symbol: 'F_前',
            color: FORCE_COLORS.distractor,
            defaultAngleDeg: 0,
            defaultMagnitude: 8,
            maxMagnitude: 20,
            isDistractor: true,
            description: '空中で前向きに押し続ける力があるなら配置',
          },
          {
            kind: 'normal',
            label: '垂直抗力？',
            symbol: 'N',
            color: FORCE_COLORS.normal,
            defaultAngleDeg: 90,
            defaultMagnitude: 10,
            maxMagnitude: 20,
            isDistractor: true,
            description: '台からの上向きの支えが残っているなら配置',
          },
        ],
        fixedVectors: [],
        expectedRules: [
          {
            kind: 'gravity',
            label: '重力',
            symbol: 'mg',
            color: FORCE_COLORS.gravity,
            required: true,
            expectedAngleDeg: -90,
            angleToleranceDeg: 16,
            expectedMagnitude: 10,
            magnitudeToleranceRatio: 0.35,
            missingHint: '重力が配置されていません。重力がないとボールは落下せず水平に飛び去ってしまいます。',
            wrongDirectionHint: '重力は常に鉛直下向き（-90°）に働きます。',
          },
          {
            kind: 'push_distractor',
            label: '前進する力',
            symbol: 'F_前',
            color: FORCE_COLORS.distractor,
            required: false,
            distractorHint:
              '空中で前に押す力はありません！前に進み続けるのは「慣性（初速度）」のおかげです。前進力を置くと水平に加速してターゲットを通り過ぎてしまいます。',
          },
          {
            kind: 'normal',
            label: '垂直抗力',
            symbol: 'N',
            color: FORCE_COLORS.normal,
            required: false,
            distractorHint:
              'ボールはすでに台から離れているため、台からの垂直抗力ははたらきません。',
          },
        ],
        referenceVectors: [
          {
            id: 'ref-proj-g',
            kind: 'gravity',
            label: '重力',
            symbol: 'mg',
            color: FORCE_COLORS.gravity,
            angleDeg: -90,
            magnitude: 10,
          },
        ],
        netForceExpectedAngleDeg: -90,
      },
      correctExplanation:
        '空中のボールにはたらく力は「真下の重力 mg のみ」です。水平に飛び続けるのに力は不要（慣性の法則）であり、余計な推進力を置かないことで正確な放物線を描きます。',
      keyTakeaway: '「動いている向きに必ず力が働いている」わけではない（慣性）ことが力学の核心です。',
    },

    advanced: {
      difficulty: 'advanced',
      title: '式を組もう：着地までの水平距離',
      prompt:
        '空中で水平方向に力がはたらかないとき、着地するまでの水平距離 x を求める関係式を組み立てよう。式の値どおりの飛距離でシミュレーションが動きます。',
      hint: '水平方向は一定の速さ v₀ で時間 t だけ進みます。「距離 = 速さ × 時間」を文字式にしましょう。',
      conditionsSummary: [
        '水平初速度 v₀ = 5.0 m/s',
        '着地までの落下時間 t = 0.8 s',
        '質量 m = 1.0 kg / g = 10 m/s²',
        '目標着地点：x = 4.0 m',
      ],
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
        mode: 'advanced',
        targetVariable: 'x',
        positiveDirectionLabel: '右向き（水平飛距離）が正',
        tokenBank: [
          { id: 'x', label: 'x', type: 'variable', valueKey: 'x' },
          { id: 'v0', label: 'v₀', type: 'variable', valueKey: 'v0' },
          { id: 't', label: 't', type: 'variable', valueKey: 't' },
          { id: 'm', label: 'm', type: 'variable', valueKey: 'm' },
          { id: 'g', label: 'g', type: 'variable', valueKey: 'g' },
          { id: 'eq', label: '=', type: 'operator' },
          { id: 'mul', label: '×', type: 'operator' },
          { id: 'plus', label: '+', type: 'operator' },
          { id: 'minus', label: '-', type: 'operator' },
          { id: 'div', label: '÷', type: 'operator' },
        ],
        presetTokens: ['x', 'eq'],
        variableValues: {
          v0: 5.0,
          t: 0.8,
          m: 1.0,
          g: 10.0,
        },
        canonicalDisplay: 'x = v₀ × t',
        expectedResult: 4.0,
        resultUnit: 'm',
        tolerance: 0.25,
        acceptedPatterns: ['x=v0*t', 'x=t*v0', 'v0*t=x', 't*v0=x'],
        commonMistakes: [
          {
            description: '重力加速度 g を掛けている',
            check: (tokens) => tokens.includes('g'),
            hint: '重力加速度 g は「鉛直方向（下向き）」の運動に関わります。水平距離 x は水平の速さ v₀ と落下時間 t の積です。',
          },
          {
            description: '足し算・割り算を使っている',
            check: (tokens) => tokens.includes('plus') || tokens.includes('div'),
            hint: '速さ（m/s）と時間（s）を掛けると距離（m）になります。',
          },
        ],
      },
      correctExplanation:
        '水平方向は等速直線運動なので x = v₀ × t となります。v₀ = 5.0 m/s、t = 0.8 s を代入すると x = 4.0 m となり、ちょうどターゲットに着地します。',
      keyTakeaway: '水平投射では「水平距離 = 初速度 × 落下時間」とシンプルに分解して考えられます。',
    },

    challenge: {
      difficulty: 'challenge',
      title: '条件探索：ターゲットに着弾させよう',
      prompt:
        '初速度 v₀ と台の高さ h を調整して、x = 4.6 m 〜 5.4 m の緑のターゲットにボールを着弾させよう！また、質量 m を変えたときの着地点の変化も実験して予想しよう。',
      hint: '初速度 v₀ を上げると遠くへ飛び、高さ h を上げると滞空時間が伸びて遠くへ飛びます。質量 m を変えて再実験すると…？',
      conditionsSummary: [
        '目標①：ターゲット（x = 4.6 m 〜 5.4 m）に着弾',
        '目標②：質量 m を2倍にしたときの飛距離変化を予想',
        '初期条件（v₀ = 3.0 m/s, h = 3.2 m）では手前に落ちます',
      ],
      physics: {
        gravity: 10,
        mass: 1.0,
        launchHeight: 3.2,
        launchSpeed: 3.0,
        targetMin: 4.6,
        targetMax: 5.4,
        durationSec: 1.2,
      },
      config: {
        mode: 'challenge',
        controls: [
          {
            key: 'launchSpeed',
            label: '水平初速度',
            symbol: 'v₀',
            unit: 'm/s',
            min: 2.0,
            max: 9.0,
            step: 0.5,
            defaultValue: 3.0,
          },
          {
            key: 'launchHeight',
            label: '台の高さ',
            symbol: 'h',
            unit: 'm',
            min: 1.8,
            max: 5.0,
            step: 0.2,
            defaultValue: 3.2,
          },
          {
            key: 'mass',
            label: 'ボールの質量',
            symbol: 'm',
            unit: 'kg',
            min: 0.5,
            max: 4.0,
            step: 0.5,
            defaultValue: 1.0,
          },
        ],
        goalDescription: 'ボールを緑のターゲットゾーン（x = 4.6 m 〜 5.4 m）に着弾させる',
        predictionQuestion: '同じ初速度・高さでボールの質量 m を 2倍にすると、着地点までの距離は？',
        predictionOptions: [
          { id: 'unchanged', label: '変わらない（空気抵抗がなければ質量に無関係）', isCorrect: true },
          { id: 'shorter', label: '重くなるので手前に落ちる', isCorrect: false },
          { id: 'longer', label: '勢いが増してより遠くへ飛ぶ', isCorrect: false },
        ],
      },
      correctExplanation:
        '空気抵抗を無視すれば、落下加速度は質量によらず常に g = 10 m/s² です。したがって滞空時間も水平距離も質量 m に関係なく v₀ と h だけで決まります。',
      keyTakeaway: '重力による落下運動は、重い物体も軽い物体も同じ加速度で落ちます。',
    },
  },
};
