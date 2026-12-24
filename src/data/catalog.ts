import type {
  Direction8,
  FieldInfo,
  ForceKind,
  LevelInfo,
  ProblemType,
  ProblemTypeMeta,
} from '../types/physics';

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
    subtitle: '高校物理・力学コース（MVP対象）',
    description: '斜面・放物運動・張力と滑車を、選択・数値実験・力の向き指定・関係式・条件検証で進めます。',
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
    description: 'コース進行形式で、斜面・放物運動・張力と滑車の法則を2D実験で攻略します。',
    available: true,
    icon: 'F=ma',
  },
  {
    id: 'thermodynamics',
    label: '熱力学',
    enLabel: 'Thermodynamics',
    description: '気体の状態変化や熱エネルギーの移動をピストン実験で観察します。',
    available: false,
    icon: 'PV',
  },
  {
    id: 'waves',
    label: '波動',
    enLabel: 'Waves',
    description: '波の重ね合わせ・定常波・ドップラー効果をリアルタイム波形で検証します。',
    available: false,
    icon: 'v=fL',
  },
  {
    id: 'electromagnetism',
    label: '電磁気学',
    enLabel: 'Electromagnetism',
    description: '電場・磁場中の荷電粒子の運動や電磁誘導を可視化します。',
    available: false,
    icon: 'E/B',
  },
  {
    id: 'optics',
    label: '光学',
    enLabel: 'Optics',
    description: '光の反射・屈折・レンズの結像を光線追跡で実験します。',
    available: false,
    icon: 'n1/n2',
  },
  {
    id: 'atomic',
    label: '原子物理',
    enLabel: 'Atomic Physics',
    description: '光電効果やエネルギー準位の遷移をモデル実験で確認します。',
    available: false,
    icon: 'hf',
  },
  {
    id: 'other',
    label: 'その他',
    enLabel: 'Other',
    description: '流体・天体運動など複合テーマの実験コースを順次追加予定です。',
    available: false,
    icon: '++',
  },
];

export const PROBLEM_TYPE_META: Record<ProblemType, ProblemTypeMeta> = {
  choice: {
    type: 'choice',
    label: '選択・予測',
    shortLabel: '選択',
    accentColor: '#0E7490',
  },
  'numeric-sim': {
    type: 'numeric-sim',
    label: '数値シミュレーション',
    shortLabel: '数値実験',
    accentColor: '#7C3AED',
  },
  'vector-directions': {
    type: 'vector-directions',
    label: '力の向き全指定',
    shortLabel: '向き指定',
    accentColor: '#2563EB',
  },
  'formula-build': {
    type: 'formula-build',
    label: '関係式組み立て',
    shortLabel: '関係式',
    accentColor: '#C2410C',
  },
  'condition-predict': {
    type: 'condition-predict',
    label: '条件変更・考察',
    shortLabel: '条件検証',
    accentColor: '#047857',
  },
};

export const FORCE_COLORS: Record<ForceKind | 'net' | 'velocity', string> = {
  F_g: '#D9483B',
  N_force: '#2563EB',
  f_k: '#D97706',
  F_ext: '#0D9488',
  T: '#0891B2',
  net: '#059669',
  velocity: '#0284C7',
};

export const DIRECTION_LABELS: Record<Direction8, { label: string; arrow: string; slopeLabel?: string }> = {
  up: { label: '上', arrow: '↑' },
  'up-right': { label: '右上', arrow: '↗', slopeLabel: '右上(斜面垂直)' },
  right: { label: '右', arrow: '→' },
  'down-right': { label: '右下', arrow: '↘', slopeLabel: '右下(斜面下向き)' },
  down: { label: '下', arrow: '↓' },
  'down-left': { label: '左下', arrow: '↙', slopeLabel: '左下(斜面押し込み)' },
  left: { label: '左', arrow: '←' },
  'up-left': { label: '左上', arrow: '↖', slopeLabel: '左上(斜面上向き)' },
  none: { label: 'なし', arrow: '×' },
};
