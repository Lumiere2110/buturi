import type { DifficultyInfo, FieldInfo, LevelInfo } from '../types/physics';

export const LEVELS: LevelInfo[] = [
  {
    id: 'elementary',
    label: '小学生',
    subtitle: '身のまわりの力と動き',
    description: 'ふりこ・てこ・おもりなど、日常のふしぎを観察して予想します。',
    available: false,
  },
  {
    id: 'middle',
    label: '中学生',
    subtitle: '力のはたらきとつり合い',
    description: '重力・垂直抗力・ばねののび・等速直線運動の基礎を実験します。',
    available: false,
  },
  {
    id: 'high',
    label: '高校生',
    subtitle: '力学の基礎と実験検証（MVP）',
    description: '斜面・水平投射・力のつり合いを、予想・作図・関係式・条件変更の4段階で体感します。',
    available: true,
  },
  {
    id: 'university',
    label: '大学生',
    subtitle: '解析力学・剛体運動',
    description: '慣性モーメントや非慣性系などの発展的な力学モデルを扱います。',
    available: false,
  },
];

export const FIELDS: FieldInfo[] = [
  {
    id: 'mechanics',
    label: '力学',
    enLabel: 'Mechanics',
    description: '力と運動の法則を、ベクトル作図と2D物理シミュレーションで実験します。',
    available: true,
    icon: '→',
  },
  {
    id: 'thermodynamics',
    label: '熱力学',
    enLabel: 'Thermodynamics',
    description: '気体の状態変化や熱エネルギーの移動をピストン実験で観察します。',
    available: false,
    icon: 'ΔT',
  },
  {
    id: 'waves',
    label: '波動',
    enLabel: 'Waves',
    description: '波の重ね合わせ・定常波・ドップラー効果をリアルタイム波形で検証します。',
    available: false,
    icon: '∿',
  },
  {
    id: 'electromagnetism',
    label: '電磁気学',
    enLabel: 'Electromagnetism',
    description: '電場・磁場中の荷電粒子の運動や電磁誘導を可視化します。',
    available: false,
    icon: '⚡',
  },
  {
    id: 'optics',
    label: '光学',
    enLabel: 'Optics',
    description: '光の反射・屈折・レンズの結像を光線追跡で実験します。',
    available: false,
    icon: '◈',
  },
  {
    id: 'atomic',
    label: '原子物理',
    enLabel: 'Atomic Physics',
    description: '光電効果やエネルギー準位の遷移をモデル実験で確認します。',
    available: false,
    icon: '◎',
  },
  {
    id: 'other',
    label: 'その他',
    enLabel: 'Other',
    description: '流体・天体運動など複合テーマの実験ステージを順次追加予定です。',
    available: false,
    icon: '＋',
  },
];

export const DIFFICULTIES: DifficultyInfo[] = [
  {
    id: 'beginner',
    label: '初級',
    shortLabel: '観察・予想',
    modeName: '現象の選択',
    description: '動く方向や軌道を予想し、実際のシミュレーションと見比べて直感をつかみます。',
    accentColor: '#0E7490',
  },
  {
    id: 'intermediate',
    label: '中級',
    shortLabel: 'ベクトル作図',
    modeName: '矢印の配置・調整',
    description: '物体にはたらく力の矢印をキャンバス上に配置。誤った向きでもそのまま動きます。',
    accentColor: '#2563EB',
  },
  {
    id: 'advanced',
    label: '上級',
    shortLabel: '式の構築',
    modeName: '文字式パーツ組立',
    description: '文字式パーツを並べて関係式を構築し、その式どおりに物体を動かして検証します。',
    accentColor: '#C2410C',
  },
  {
    id: 'challenge',
    label: '発展',
    shortLabel: '条件探索',
    modeName: 'パラメータ実験',
    description: '質量・角度・摩擦・初速度を変えて、滑り出し限界や着弾条件を探ります。',
    accentColor: '#047857',
  },
];

export const FORCE_COLORS = {
  gravity: '#D9483B',
  normal: '#2563EB',
  friction: '#D97706',
  appliedLeft: '#0891B2',
  appliedRight: '#0D9488',
  distractor: '#9333EA',
  netForce: '#059669',
  velocity: '#0284C7',
} as const;
