import { FORCE_COLORS } from '../catalog';
import type { StageDefinition } from '../../types/physics';

export const inclinedPlaneStage: StageDefinition = {
  id: 'inclined-plane',
  fieldId: 'mechanics',
  levels: ['high'],
  worldNumber: 1,
  title: '斜面上の物体',
  subtitle: '力の分解・摩擦・滑車つり合いを4コースで攻略',
  summary:
    '傾いた斜面上のブロックに働く重力 F_g・垂直抗力 N_force・動摩擦力 f_k の向きと関係を、観察→作図→数値実験→総合の4コースで体感します。',
  tags: ['F_g', 'N_force', 'f_k', '数値実験', '4コース'],
  accentColor: '#D9483B',
  courses: [
    // =========================================================================
    // Course 1-1: 現象の観察 (choice -> vector-directions)
    // =========================================================================
    {
      id: '1-1',
      code: 'Course 1-1',
      stageId: 'inclined-plane',
      order: 1,
      title: '現象の観察',
      subtitle: '滑る向きと基本の2力を確かめよう',
      mapPos: { x: 14, y: 66 },
      problems: [
        {
          id: '1-1-q1',
          type: 'choice',
          title: 'どちらにどう動く？',
          prompt:
            '傾き 30° のなめらかな斜面（摩擦なし mu = 0）に質量 m = 2.0 kg のブロックをそっと置きました。手を離すとブロックはどう動くでしょう？',
          hint: '摩擦がないとき、斜面に沿う力は重力の斜面下向き成分 F_g_para = 10 N だけになります。',
          conditionsSummary: ['傾斜角 = 30°', 'm = 2.0 kg', 'mu = 0 (摩擦なし)', 'g = 10 m/s^2'],
          physics: {
            gravity: 10,
            mass: 2.0,
            rampAngleDeg: 30,
            rampLength: 6.0,
            frictionMu: 0,
            frictionEnabled: false,
            durationSec: 1.35,
          },
          config: {
            type: 'choice',
            options: [
              {
                id: 'down_slope',
                label: '斜面に沿って下へ加速しながら滑る',
                sublabel: '斜面下向きの合力が働き続ける',
                isCorrect: true,
                ghostBehavior: 'down_slope',
                wrongExplanation: '',
              },
              {
                id: 'stay',
                label: 'その場に静止し続ける',
                sublabel: '重力と垂直抗力がつり合う',
                isCorrect: false,
                ghostBehavior: 'stay',
                wrongExplanation:
                  '重力は真下、垂直抗力は斜面に垂直なので完全には打ち消し合わず、斜面下向きの成分が残ります。',
              },
              {
                id: 'up_slope',
                label: '垂直抗力に押されて斜面の上へ動く',
                sublabel: '上向きの成分で登り始める',
                isCorrect: false,
                ghostBehavior: 'up_slope',
                wrongExplanation:
                  '垂直抗力 N_force は斜面に垂直な向きにのみ働くため、斜面上向きに押し上げる力にはなりません。',
              },
              {
                id: 'vertical_drop',
                label: '斜面を突き抜けて真下に落ちる',
                sublabel: '重力だけを受けて垂直落下する',
                isCorrect: false,
                ghostBehavior: 'vertical_drop',
                wrongExplanation:
                  '斜面から垂直抗力 N_force が押し返すため、ブロックは斜面に沿って運動します。',
              },
            ],
          },
          expectedRuleDisplay: '斜面下向きに加速度 a = g × sin30° = 5.0 m/s^2 で加速',
          correctExplanation:
            '重力 F_g = 20 N の斜面下向き成分（10 N）を妨げる摩擦がないため、合力は斜面下向きに 10 N となり加速しながら滑り落ちます。',
          keyTakeaway: '摩擦のない斜面では、重力の斜面成分がそのまま加速の原因になります。',
        },
        {
          id: '1-1-q2',
          type: 'vector-directions',
          title: '働く力の向きをすべて指定しよう',
          prompt:
            '摩擦のない斜面（mu = 0）を滑り落ちているブロックに働く力（F_g, N_force, f_k）の向きをすべて指定しよう。設定した向きのままシミュレーションが動きます！',
          hint: '重力は常に真下、垂直抗力は斜面に垂直（右上）、摩擦なしなので f_k は「なし」です。',
          conditionsSummary: ['傾斜角 = 30°', 'm = 2.0 kg', 'mu = 0 (摩擦なし)', 'g = 10 m/s^2'],
          physics: {
            gravity: 10,
            mass: 2.0,
            rampAngleDeg: 30,
            rampLength: 6.0,
            frictionMu: 0,
            frictionEnabled: false,
            durationSec: 1.35,
          },
          config: {
            type: 'vector-directions',
            useSlopeAlignedDiagonals: true,
            slots: [
              {
                kind: 'F_g',
                label: '重力',
                symbol: 'F_g',
                color: FORCE_COLORS.F_g,
                magnitude: 20,
                expectedDirection: 'down',
                reason: '地球が物体を引く重力は、斜面の傾きに関係なく常に鉛直下向き（下）に働きます。',
                wrongHint: '重力 F_g は常に「下」向きです。',
              },
              {
                kind: 'N_force',
                label: '垂直抗力',
                symbol: 'N_force',
                color: FORCE_COLORS.N_force,
                magnitude: 17.3,
                expectedDirection: 'up-right',
                reason: '面が物体を押し返す垂直抗力は、斜面に垂直な方向（右上）へ働きます。',
                wrongHint: '垂直抗力 N_force は真上ではなく、斜面に垂直な「右上」です。',
              },
              {
                kind: 'f_k',
                label: '動摩擦力',
                symbol: 'f_k',
                color: FORCE_COLORS.f_k,
                magnitude: 4.5,
                expectedDirection: 'none',
                reason: 'なめらかな斜面（mu = 0）なので動摩擦力は働きません（「なし」）。',
                wrongHint: '今回は摩擦なし（mu = 0）なので、f_k は「なし」を選びましょう。',
              },
            ],
          },
          expectedRuleDisplay: 'F_g = 下 / N_force = 右上(斜面垂直) / f_k = なし',
          correctExplanation:
            '重力（下）と垂直抗力（斜面垂直）の2力を合成すると、面に垂直な成分が打ち消し合い、斜面下向きの合力 10 N だけが残ります。',
          keyTakeaway: '「働かない力」を正しく「なし」と見抜くことも力学作図の重要な力です。',
        },
      ],
    },

    // =========================================================================
    // Course 1-2: 摩擦と力の分解 (vector-directions -> choice -> condition-predict)
    // =========================================================================
    {
      id: '1-2',
      code: 'Course 1-2',
      stageId: 'inclined-plane',
      order: 2,
      title: '摩擦と力の分解',
      subtitle: '動摩擦力の向きと合力の変化をつかもう',
      mapPos: { x: 38, y: 34 },
      problems: [
        {
          id: '1-2-q1',
          type: 'vector-directions',
          title: '摩擦あり斜面の力を全指定しよう',
          prompt:
            'ざらざらした斜面（mu = 0.25）を滑り落ちているブロックに働く力（F_g, N_force, f_k, F_ext）の向きをすべて指定してシミュレーションを実行しよう。',
          hint: 'ブロックは斜面下向きに滑っているため、動摩擦力 f_k は運動を妨げる「斜面上向き（左上）」に働きます。外力 F_ext は触れている手がないので「なし」です。',
          conditionsSummary: ['傾斜角 = 30°', 'm = 2.0 kg', 'mu = 0.25', 'g = 10 m/s^2'],
          physics: {
            gravity: 10,
            mass: 2.0,
            rampAngleDeg: 30,
            rampLength: 6.0,
            frictionMu: 0.25,
            frictionEnabled: true,
            durationSec: 1.5,
          },
          config: {
            type: 'vector-directions',
            useSlopeAlignedDiagonals: true,
            slots: [
              {
                kind: 'F_g',
                label: '重力',
                symbol: 'F_g',
                color: FORCE_COLORS.F_g,
                magnitude: 20,
                expectedDirection: 'down',
                reason: '重力は常に鉛直下向き（下）に働きます。',
                wrongHint: '重力 F_g は「下」向きに指定しましょう。',
              },
              {
                kind: 'N_force',
                label: '垂直抗力',
                symbol: 'N_force',
                color: FORCE_COLORS.N_force,
                magnitude: 17.3,
                expectedDirection: 'up-right',
                reason: '垂直抗力は斜面に垂直な方向（右上）に押し返します。',
                wrongHint: '垂直抗力 N_force は斜面に垂直な「右上」です。',
              },
              {
                kind: 'f_k',
                label: '動摩擦力',
                symbol: 'f_k',
                color: FORCE_COLORS.f_k,
                magnitude: 4.3,
                expectedDirection: 'up-left',
                reason: '斜面下向きに滑る運動を妨げるため、動摩擦力は斜面上向き（左上）に働きます。',
                wrongHint: 'f_k を右下（斜面下向き）にすると逆に加速してしまいます！妨げる「左上」を選びましょう。',
              },
              {
                kind: 'F_ext',
                label: '外力（押す/引く力）',
                symbol: 'F_ext',
                color: FORCE_COLORS.F_ext,
                magnitude: 8,
                expectedDirection: 'none',
                reason: '手や糸で押したり引いたりしていないため、外力は働きません（「なし」）。',
                wrongHint: '誰も押したり引いたりしていないので、F_ext は「なし」です。',
              },
            ],
          },
          expectedRuleDisplay: 'F_g = 下 / N_force = 右上 / f_k = 左上(斜面上向き) / F_ext = なし',
          correctExplanation:
            '重力（下）・垂直抗力（右上）・動摩擦力（左上）の3力を合成すると、斜面下向きの成分 10 N から動摩擦力 4.3 N が引かれ、合力 5.7 N で滑り落ちます。',
          keyTakeaway: '動摩擦力 f_k は「すべる向きと反対方向」に必ず働きます。',
        },
        {
          id: '1-2-q2',
          type: 'choice',
          title: '3つの力の「合力」はどちら向き？',
          prompt:
            '重力成分 F_g_para = 10 N（斜面下向き）、動摩擦力 f_k = 4.3 N（斜面上向き）のとき、ブロックに働く合力 F_net はどの向きになりますか？',
          hint: '斜面に垂直な方向は N_force と F_g_perp がつり合って 0 になります。斜面方向の大小を比較しましょう。',
          conditionsSummary: ['F_g_para = 10 N', 'f_k = 4.3 N', 'm = 2.0 kg', 'mu = 0.25'],
          physics: {
            gravity: 10,
            mass: 2.0,
            rampAngleDeg: 30,
            rampLength: 6.0,
            frictionMu: 0.25,
            frictionEnabled: true,
            durationSec: 1.5,
          },
          config: {
            type: 'choice',
            options: [
              {
                id: 'down_slope',
                label: '斜面に沿って下向き（約 5.7 N）',
                sublabel: '10 N - 4.3 N = +5.7 N が斜面下向きに残る',
                isCorrect: true,
                ghostBehavior: 'down_slope',
                wrongExplanation: '',
              },
              {
                id: 'stay',
                label: '合力は 0 N（つり合って静止）',
                sublabel: '摩擦があるので止まる',
                isCorrect: false,
                ghostBehavior: 'stay',
                wrongExplanation:
                  '動摩擦力 4.3 N は重力の斜面成分 10 N より小さいため、合力は 0 にならず下向きに残ります。',
              },
              {
                id: 'up_slope',
                label: '斜面に沿って上向き',
                sublabel: '摩擦力が勝って上へ戻る',
                isCorrect: false,
                ghostBehavior: 'up_slope',
                wrongExplanation:
                  '摩擦力は運動を妨げる抵抗力であり、4.3 N < 10 N なので上向きに加速することはありません。',
              },
              {
                id: 'vertical_drop',
                label: '真下向き（重力と同じ向き）',
                sublabel: '垂直抗力を無視した向き',
                isCorrect: false,
                ghostBehavior: 'vertical_drop',
                wrongExplanation:
                  '垂直抗力が重力の斜面垂直成分を打ち消すため、合力は必ず斜面に沿った向きになります。',
              },
            ],
          },
          expectedRuleDisplay: 'F_net = F_g_para - f_k = 10 - 4.3 = 5.7 N（斜面下向き）',
          correctExplanation:
            '斜面に垂直な力はつり合って 0 になり、斜面下向きに 10 - 4.3 = 5.7 N の合力が残るため、加速度 a = 2.85 m/s^2 で下向きに加速します。',
          keyTakeaway: '合力の向き = 加速度の向き になります。',
        },
        {
          id: '1-2-q3',
          type: 'condition-predict',
          title: '条件変更：摩擦を OFF にすると？',
          prompt:
            '実験条件の摩擦を「あり (mu = 0.25)」から「なし (mu = 0)」へ切り替え、滑り落ちる加速度と移動距離がどう変わるか予想して実験で比べよう！',
          hint: '点線ゴーストが「摩擦あり」の動きです。摩擦をなくすと逆向きの抵抗 f_k が消えます。',
          conditionsSummary: ['傾斜角 = 30°', 'm = 2.0 kg', '基準ゴースト：摩擦あり (mu = 0.25)'],
          physics: {
            gravity: 10,
            mass: 2.0,
            rampAngleDeg: 30,
            rampLength: 6.0,
            frictionMu: 0.25,
            frictionEnabled: true,
            durationSec: 1.35,
          },
          config: {
            type: 'condition-predict',
            control: {
              key: 'frictionEnabled',
              label: '斜面の摩擦条件',
              symbol: 'mu',
              baselineValue: true,
              targetTestValue: false,
              options: [
                { label: '摩擦あり (mu = 0.25)', value: true },
                { label: '摩擦なし (mu = 0)', value: false },
              ],
            },
            predictionQuestion: '摩擦を「なし (mu = 0)」にすると、ブロックの動きはどう変わる？',
            options: [
              {
                id: 'faster',
                label: '加速度が大きくなり、より速く遠くまで滑り落ちる',
                isCorrect: true,
                wrongExplanation: '',
              },
              {
                id: 'same',
                label: '質量と角度が同じなので加速度は変わらない',
                isCorrect: false,
                wrongExplanation:
                  '摩擦力が消えることで合力が 5.7 N から 10 N に増えるため、加速度は約 1.75 倍に増えます。',
              },
              {
                id: 'slower',
                label: '摩擦の推進力がなくなり、かえって遅くなる',
                isCorrect: false,
                wrongExplanation:
                  '摩擦は滑り落ちる動きを「妨げる」向きに働いていたため、なくすと速くなります。',
              },
            ],
          },
          expectedRuleDisplay: '摩擦あり a = 2.85 m/s^2 -> 摩擦なし a = 5.00 m/s^2',
          correctExplanation:
            '動摩擦力 f_k = 4.3 N がなくなることで合力が 5.7 N から 10 N へ増加し、点線ゴースト（摩擦あり）を大きく引き離して滑り落ちます。',
          keyTakeaway: '抵抗力（摩擦）を取り除くと、斜面下向きの合力が増えて加速度が大きくなります。',
        },
      ],
    },

    // =========================================================================
    // Course 1-3: 質量・条件の数値実験 (numeric-sim -> condition-predict)
    // =========================================================================
    {
      id: '1-3',
      code: 'Course 1-3',
      stageId: 'inclined-plane',
      order: 3,
      title: '質量・条件の数値実験',
      subtitle: '数値入力でつり合いと滑り出し境界を探ろう',
      mapPos: { x: 64, y: 66 },
      problems: [
        {
          id: '1-3-q1',
          type: 'numeric-sim',
          title: '滑車のおもり質量 m2 を入力して静止させよう',
          prompt:
            '傾き 30° のなめらかな斜面上のブロック（m = 4.0 kg）を、頂上の滑車と吊り下げたおもり（質量 m2）でつないで静止させたい。必要な m2 (kg) を入力して実験しよう！',
          hint: 'ブロックの斜面下向き成分は F_g_para = m × g × sin30° = 4.0 × 10 × 0.5 = 20 N です。これとおもりの重力 m2 × g が等しければつり合います。',
          conditionsSummary: [
            '傾斜角 = 30° (sin30° = 0.5)',
            '斜面上のブロック m = 4.0 kg',
            '摩擦なし mu = 0 / g = 10 m/s^2',
            '目標：つり合って静止（許容誤差 ±5%）',
          ],
          physics: {
            sceneVariant: 'ramp-pulley',
            gravity: 10,
            mass: 4.0,
            mass2: 1.0,
            rampAngleDeg: 30,
            rampLength: 6.0,
            frictionMu: 0,
            frictionEnabled: false,
            durationSec: 1.4,
          },
          config: {
            type: 'numeric-sim',
            inputKey: 'm2',
            inputLabel: '吊り下げおもりの質量',
            symbol: 'm2',
            unit: 'kg',
            min: 0.2,
            max: 6.0,
            step: 0.1,
            defaultValue: 1.0,
            evaluationMode: 'tolerance-percent',
            expectedValue: 2.0,
            tolerancePercent: 5,
            targetMetricLabel: '必要なおもり質量 m2',
            lowHint: 'm2 が軽すぎるため、斜面上のブロック（20 N）に引っ張られて滑り落ちてしまいました。',
            highHint: 'm2 が重すぎるため、ブロックが斜面の上向きへ引き上げられてしまいました。',
          },
          expectedRuleDisplay: 'm2 × g = m × g × sin30° より m2 = 4.0 × 0.5 = 2.0 kg',
          correctExplanation:
            'ブロックの斜面下向き成分 20 N と、おもりの重力 m2 × 10 = 20 N がつり合うとき（m2 = 2.0 kg）、糸の張力 T = 20 N で両方が静止します。',
          keyTakeaway: '傾き 30° の斜面では sin30° = 0.5 なので、半分の質量のおもりでつり合います。',
        },
        {
          id: '1-3-q2',
          type: 'condition-predict',
          title: '角度変更：20° から 45° に傾けると？',
          prompt:
            '摩擦のある斜面（mu = 0.50、m = 2.0 kg）で、傾斜角を「20°（静止中）」から「45°」へ変更しよう。ブロックの挙動はどう変わるか予想して実験で確かめよう！',
          hint: '傾斜角が急になるほど滑ろうとする力 F_g_para は増え、逆に面を押す力 N_force（＝最大静止摩擦力の元）は減ります。',
          conditionsSummary: ['m = 2.0 kg', 'mu = 0.50', '基準：20° では静止 (F_g_para < f_max)'],
          physics: {
            gravity: 10,
            mass: 2.0,
            rampAngleDeg: 20,
            rampLength: 6.0,
            frictionMu: 0.5,
            frictionEnabled: true,
            durationSec: 1.4,
          },
          config: {
            type: 'condition-predict',
            control: {
              key: 'rampAngleDeg',
              label: '斜面の傾斜角',
              symbol: 'angle',
              baselineValue: 20,
              targetTestValue: 45,
              options: [
                { label: '20°（ゆるやか）', value: 20 },
                { label: '45°（急斜面）', value: 45 },
              ],
            },
            predictionQuestion: '傾斜角を 20° から 45° に急にしたとき、ブロックはどうなる？',
            options: [
              {
                id: 'starts_sliding',
                label: '最大静止摩擦力を超えて滑り出す',
                isCorrect: true,
                wrongExplanation: '',
              },
              {
                id: 'still_stays',
                label: '摩擦係数 mu = 0.50 のままなので静止し続ける',
                isCorrect: false,
                wrongExplanation:
                  '45° では F_g_para = 14.1 N に対し最大静止摩擦力は 7.1 N しかなく、支えきれずに滑り出します。',
              },
              {
                id: 'moves_up',
                label: '垂直抗力が強まり上向きへ跳ね上がる',
                isCorrect: false,
                wrongExplanation:
                  '斜面が急になるほど垂直抗力 N_force = m × g × cos(angle) は逆に小さくなります。',
              },
            ],
          },
          expectedRuleDisplay: '20°: F_g_para(6.8N) <= f_max(9.4N) で静止 ／ 45°: F_g_para(14.1N) > f_max(7.1N) で滑落',
          correctExplanation:
            '角度を 45° にすると斜面下向き成分が 14.1 N に増える一方、最大静止摩擦力は 7.1 N に減るため、静止限界（tan(angle) = mu）を超えて滑り出します。',
          keyTakeaway: '傾斜角を上げるほど「滑る力が増え、摩擦が減る」二重の効果で滑り出しやすくなります。',
        },
      ],
    },

    // =========================================================================
    // Course 1-4: 総合コース (formula-build -> vector-directions -> numeric-sim)
    // =========================================================================
    {
      id: '1-4',
      code: 'Course 1-4',
      stageId: 'inclined-plane',
      order: 4,
      title: '総合コース',
      subtitle: '関係式・反転摩擦・目標ゾーン停止を制覇しよう',
      mapPos: { x: 88, y: 34 },
      problems: [
        {
          id: '1-4-q1',
          type: 'formula-build',
          title: '斜面方向の運動方程式を組み立てよう',
          prompt:
            '斜面下向きを正（+）として、摩擦あり斜面を滑るブロックの加速度 a を決める運動方程式をパーツで組み立てよう。式の計算結果どおりの加速度で動きます。',
          hint: '「m × a = 進行方向の力 - 逆向きの力」の形にします。斜面下向き成分は F_g_para、妨げる摩擦は f_k です。',
          conditionsSummary: [
            '正の向き：斜面下向き (+)',
            'm = 2.0 kg / F_g_para = 10 N / f_k = 4.0 N',
            'N_force = 17.3 N',
          ],
          physics: {
            gravity: 10,
            mass: 2.0,
            rampAngleDeg: 30,
            rampLength: 6.0,
            frictionMu: 0.23,
            frictionEnabled: true,
            durationSec: 1.5,
          },
          config: {
            type: 'formula-build',
            targetVariable: 'a',
            positiveDirectionLabel: '斜面下向きが正 (+)',
            tokenBank: [
              { id: 'm', label: 'm', category: 'variable', valueKey: 'm' },
              { id: 'a', label: 'a', category: 'variable', valueKey: 'a' },
              { id: 'F_g_para', label: 'F_g_para', category: 'variable', valueKey: 'F_g_para' },
              { id: 'N_force', label: 'N_force', category: 'variable', valueKey: 'N_force' },
              { id: 'f_k', label: 'f_k', category: 'variable', valueKey: 'f_k' },
              { id: 'eq', label: '=', category: 'operator' },
              { id: 'mul', label: '×', category: 'operator' },
              { id: 'plus', label: '+', category: 'operator' },
              { id: 'minus', label: '-', category: 'operator' },
              { id: 'zero', label: '0', category: 'number' },
            ],
            presetTokens: ['m', 'mul', 'a', 'eq'],
            variableValues: {
              m: 2.0,
              F_g_para: 10.0,
              N_force: 17.3,
              f_k: 4.0,
            },
            canonicalDisplay: 'm × a = F_g_para - f_k',
            expectedResult: 3.0,
            resultUnit: 'm/s^2',
            tolerance: 0.25,
            acceptedPatterns: ['m*a=F_g_para-f_k', 'm*a=-f_k+F_g_para', 'F_g_para-f_k=m*a'],
            commonMistakes: [
              {
                description: '摩擦力を足している',
                check: (tokens) => tokens.includes('plus') && tokens.includes('f_k'),
                hint: '動摩擦力 f_k を足しているため加速度が過大になり、正解ゴーストを大きく追い越しました。妨げる力はマイナスです。',
              },
              {
                description: 'N_force を斜面方向に入れている',
                check: (tokens) => tokens.includes('N_force'),
                hint: 'N_force は斜面に垂直な力なので、斜面方向の運動方程式には入りません。',
              },
              {
                description: '符号が逆で斜面上向きに動く',
                check: (_tokens, val) => val !== null && val < -0.1,
                hint: '加速度が負になり斜面を登ってしまいました。正の向き（斜面下向き）の F_g_para をプラスにしましょう。',
              },
            ],
          },
          expectedRuleDisplay: 'm × a = F_g_para - f_k  =>  a = (10 - 4.0) / 2.0 = 3.0 m/s^2',
          correctExplanation:
            '斜面下向きを正として m × a = F_g_para - f_k に代入すると a = +3.0 m/s^2 となり、実際の滑り落ちる動きと完全に一致します。',
          keyTakeaway: '運動方程式では「進行方向の力 - 妨げる力」の符号構成がそのまま加速度を決めます。',
        },
        {
          id: '1-4-q2',
          type: 'vector-directions',
          title: '応用：斜面上向きに押し上げるときの力の向き',
          prompt:
            '今度は外力 F_ext = 20 N でブロックを「斜面上向き」に押し上げています！上へ滑っているブロックに働く4つの力（F_g, N_force, f_k, F_ext）の向きをすべて指定しよう。',
          hint: '要注意！今回は「斜面上向き」に動いているので、動摩擦力 f_k の向きがこれまでと逆になります。',
          conditionsSummary: ['傾斜角 = 30°', '上向きに押し上げ中', 'F_ext = 20 N', 'mu = 0.25'],
          physics: {
            sceneVariant: 'push-up-ramp',
            gravity: 10,
            mass: 2.0,
            rampAngleDeg: 30,
            rampLength: 6.0,
            frictionMu: 0.25,
            frictionEnabled: true,
            externalForce: 20,
            durationSec: 1.35,
          },
          config: {
            type: 'vector-directions',
            useSlopeAlignedDiagonals: true,
            slots: [
              {
                kind: 'F_g',
                label: '重力',
                symbol: 'F_g',
                color: FORCE_COLORS.F_g,
                magnitude: 20,
                expectedDirection: 'down',
                reason: '物体が上へ動いていても、重力は変わらず鉛直下向き（下）です。',
                wrongHint: '重力 F_g は運動の向きに関係なく常に「下」向きです。',
              },
              {
                kind: 'N_force',
                label: '垂直抗力',
                symbol: 'N_force',
                color: FORCE_COLORS.N_force,
                magnitude: 17.3,
                expectedDirection: 'up-right',
                reason: '垂直抗力は変わらず斜面に垂直な方向（右上）に働きます。',
                wrongHint: '垂直抗力 N_force は斜面に垂直な「右上」です。',
              },
              {
                kind: 'f_k',
                label: '動摩擦力',
                symbol: 'f_k',
                color: FORCE_COLORS.f_k,
                magnitude: 4.3,
                expectedDirection: 'down-right',
                reason: '斜面上向きに動くのを妨げるため、動摩擦力は「斜面下向き（右下）」に反転します！',
                wrongHint: '上へ動いているときは摩擦も反転します！運動を妨げる「右下（斜面下向き）」を選びましょう。',
              },
              {
                kind: 'F_ext',
                label: '押し上げる外力',
                symbol: 'F_ext',
                color: FORCE_COLORS.F_ext,
                magnitude: 20,
                expectedDirection: 'up-left',
                reason: '斜面上向きに押し上げる力なので「左上（斜面上向き）」に働きます。',
                wrongHint: 'ブロックを押し上げる外力 F_ext は「左上（斜面上向き）」です。',
              },
            ],
          },
          expectedRuleDisplay: 'F_g = 下 / N_force = 右上 / f_k = 右下(斜面下向き) / F_ext = 左上',
          correctExplanation:
            '上へ押し上げるとき、動摩擦力 f_k は斜面下向きに反転します。F_ext (20 N) が F_g_para (10 N) + f_k (4.3 N) を上回るため、差の 5.7 N で斜面を登っていきます。',
          keyTakeaway: '動摩擦力の向きは「斜面の形」ではなく「物体の進行方向と逆」で決まります。',
        },
        {
          id: '1-4-q3',
          type: 'numeric-sim',
          title: '仕上げ：目標ゾーンへ到達する摩擦係数 mu を調整しよう',
          prompt:
            '傾き 30°・質量 m = 2.0 kg の斜面で、初期位置 s = 1.0 m から滑り出し、1.5 秒後に緑の目標ゾーン（s = 3.2 m 〜 4.2 m）に入るように動摩擦係数 mu を入力して実験しよう！',
          hint: 'mu が小さすぎると速すぎて通り過ぎ、mu >= 0.58 にすると静止して動きません。mu = 0.25 〜 0.35 付近を試してみましょう。',
          conditionsSummary: [
            '傾斜角 = 30° / m = 2.0 kg',
            '開始位置 s = 1.0 m / 計測時間 t = 1.5 s',
            '目標ゾーン：s = 3.2 m 〜 4.2 m',
          ],
          physics: {
            gravity: 10,
            mass: 2.0,
            rampAngleDeg: 30,
            rampLength: 6.0,
            frictionMu: 0.05,
            frictionEnabled: true,
            targetMin: 3.2,
            targetMax: 4.2,
            durationSec: 1.5,
          },
          config: {
            type: 'numeric-sim',
            inputKey: 'mu',
            inputLabel: '動摩擦係数',
            symbol: 'mu',
            unit: '',
            min: 0,
            max: 0.9,
            step: 0.02,
            defaultValue: 0.05,
            evaluationMode: 'target-range',
            targetRangeMin: 3.2,
            targetRangeMax: 4.2,
            targetMetricLabel: '1.5秒後の位置 s (m)',
            lowHint: '摩擦係数 mu が大きすぎるためブレーキが効きすぎ、目標ゾーンの手前で止まるか届きませんでした。',
            highHint: '摩擦係数 mu が小さすぎるため勢いが強く、目標ゾーンを通り過ぎてしまいました。',
          },
          expectedRuleDisplay: 'mu = 0.22 〜 0.38（例：mu = 0.30 で a = 2.4 m/s^2、s = 3.7 m に到達）',
          correctExplanation:
            'mu = 0.30 のとき動摩擦力は f_k = 0.30 × 17.3 = 5.2 N、加速度 a = (10 - 5.2) / 2 = 2.4 m/s^2 となり、1.5秒後にちょうど s = 3.7 m の目標ゾーンへ到達します。',
          keyTakeaway: '動摩擦係数 mu を調整することで、斜面上の加速度と到達距離を自在に制御できます。',
        },
      ],
    },
  ],
};
