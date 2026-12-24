export type LevelId = 'elementary' | 'middle' | 'high' | 'university';

export type FieldId =
  | 'mechanics'
  | 'thermodynamics'
  | 'waves'
  | 'electromagnetism'
  | 'optics'
  | 'atomic'
  | 'other';

export type StageId = 'inclined-plane' | 'projectile-motion' | 'pulley-tension';

export type ProblemType =
  | 'choice'
  | 'numeric-sim'
  | 'vector-directions'
  | 'formula-build'
  | 'condition-predict';

export type Direction8 =
  | 'up'
  | 'up-right'
  | 'right'
  | 'down-right'
  | 'down'
  | 'down-left'
  | 'left'
  | 'up-left'
  | 'none';

export type ForceKind = 'F_g' | 'N_force' | 'f_k' | 'F_ext' | 'T';

export interface LevelInfo {
  id: LevelId;
  label: string;
  subtitle: string;
  description: string;
  available: boolean;
}

export interface FieldInfo {
  id: FieldId;
  label: string;
  enLabel: string;
  description: string;
  available: boolean;
  icon: string;
}

export interface ProblemTypeMeta {
  type: ProblemType;
  label: string;
  shortLabel: string;
  accentColor: string;
}

export interface Vec2 {
  x: number;
  y: number;
}

export interface RenderedForceVector {
  id: string;
  kind: ForceKind;
  label: string;
  symbol: string;
  color: string;
  angleDeg: number;
  magnitude: number;
}

export interface ScenePhysicsBase {
  sceneVariant?: 'default' | 'ramp-pulley' | 'push-up-ramp';
  gravity: number; // 10 m/s^2 for mental arithmetic clarity
  mass: number;
  mass2?: number; // counterweight mass for pulley scenes
  rampAngleDeg?: number;
  rampLength?: number;
  frictionMu?: number;
  frictionEnabled?: boolean;
  externalForce?: number; // applied force magnitude (N)
  launchHeight?: number;
  launchSpeed?: number;
  targetMin?: number;
  targetMax?: number;
  durationSec: number;
}

// ============================================================================
// 5 Problem Type Configs (Discriminated Union)
// ============================================================================

export interface ChoiceOption {
  id: string;
  label: string;
  sublabel: string;
  isCorrect: boolean;
  ghostBehavior: string;
  wrongExplanation: string;
}

export interface ChoiceProblemConfig {
  type: 'choice';
  options: ChoiceOption[];
}

export interface NumericSimProblemConfig {
  type: 'numeric-sim';
  inputKey: 'm2' | 'mu' | 'v0' | 'm' | 'F_ext';
  inputLabel: string;
  symbol: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
  evaluationMode: 'tolerance-percent' | 'target-range';
  expectedValue?: number;
  tolerancePercent?: number; // e.g., 5 => ±5%
  targetRangeMin?: number;
  targetRangeMax?: number;
  targetMetricLabel: string;
  lowHint: string;
  highHint: string;
}

export interface ForceDirectionSlot {
  kind: ForceKind;
  label: string;
  symbol: string;
  color: string;
  magnitude: number; // simulated force magnitude when player assigns a direction
  expectedDirection: Direction8;
  reason: string;
  wrongHint: string;
}

export interface VectorDirectionsProblemConfig {
  type: 'vector-directions';
  slots: ForceDirectionSlot[];
  useSlopeAlignedDiagonals?: boolean;
  expectEquilibrium?: boolean;
}

export interface FormulaToken {
  id: string;
  label: string;
  category: 'variable' | 'operator' | 'number';
  valueKey?: string;
}

export interface FormulaBuildProblemConfig {
  type: 'formula-build';
  targetVariable: 'a' | 'x';
  positiveDirectionLabel: string;
  tokenBank: FormulaToken[];
  presetTokens?: string[];
  variableValues: Record<string, number>;
  canonicalDisplay: string;
  expectedResult: number;
  resultUnit: string;
  tolerance: number;
  acceptedPatterns: string[];
  commonMistakes: {
    description: string;
    check: (tokens: string[], evaluated: number | null) => boolean;
    hint: string;
  }[];
}

export interface ConditionControlOption {
  label: string;
  value: number | boolean;
}

export interface ConditionControl {
  key: 'frictionEnabled' | 'rampAngleDeg' | 'mass' | 'mass2';
  label: string;
  symbol: string;
  baselineValue: number | boolean;
  targetTestValue: number | boolean;
  options: ConditionControlOption[];
}

export interface ConditionPredictOption {
  id: string;
  label: string;
  isCorrect: boolean;
  wrongExplanation: string;
}

export interface ConditionPredictProblemConfig {
  type: 'condition-predict';
  control: ConditionControl;
  predictionQuestion: string;
  options: ConditionPredictOption[];
}

export type ProblemConfig =
  | ChoiceProblemConfig
  | NumericSimProblemConfig
  | VectorDirectionsProblemConfig
  | FormulaBuildProblemConfig
  | ConditionPredictProblemConfig;

// ============================================================================
// Problem -> Course -> Stage Hierarchy
// ============================================================================

export interface ProblemDefinition {
  id: string;
  type: ProblemType;
  title: string;
  prompt: string;
  hint: string;
  conditionsSummary: string[];
  physics: ScenePhysicsBase;
  config: ProblemConfig;
  expectedRuleDisplay: string;
  correctExplanation: string;
  keyTakeaway: string;
}

export interface CourseDefinition {
  id: string; // e.g., "1-1", "1-2", "2-1"
  code: string; // e.g., "Course 1-1"
  stageId: StageId;
  order: number;
  title: string;
  subtitle: string;
  mapPos: { x: number; y: number }; // 0..100 normalized node coordinates on course map
  problems: ProblemDefinition[];
}

export interface StageDefinition {
  id: StageId;
  fieldId: FieldId;
  levels: LevelId[];
  worldNumber: number;
  title: string;
  subtitle: string;
  summary: string;
  tags: string[];
  accentColor: string;
  courses: CourseDefinition[];
}

// ============================================================================
// Runtime Player Answer, Simulation Snapshot & Evaluation
// ============================================================================

export interface PlayerAnswer {
  selectedOptionId: string | null;
  numericValue: number;
  numericRawText: string;
  vectorDirections: Partial<Record<ForceKind, Direction8>>;
  formulaTokenIds: string[];
  conditionValue: number | boolean | null;
  conditionPredictionId: string | null;
}

export interface SimSamplePoint {
  t: number;
  x: number;
  y: number;
  s?: number;
}

export interface SimTelemetry {
  t: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  speed: number;
  ax: number;
  ay: number;
  netFx: number;
  netFy: number;
  s?: number; // along-ramp position (m)
  pulleyDelta?: number; // right weight downward displacement (m)
  pulleyAngleRad?: number;
  slipped?: boolean;
  sankThroughSurface?: boolean;
  liftedOffSurface?: boolean;
  evaluatedFormulaValue?: number | null;
  formulaError?: string | null;
  clampedInputValue?: number;
  finalMetricValue?: number;
  activeForces: RenderedForceVector[];
  trueForces: RenderedForceVector[];
  ghostX: number;
  ghostY: number;
  ghostPulleyDelta?: number;
  trail: SimSamplePoint[];
  ghostTrail: SimSamplePoint[];
}

export interface EvaluationCheckItem {
  label: string;
  passed: boolean;
  detail: string;
}

export interface EvaluationResult {
  status: 'correct' | 'partial' | 'incorrect';
  headline: string;
  summary: string;
  checks: EvaluationCheckItem[];
  expectedRule: string;
  reason: string;
  takeaway: string;
}

export interface CourseProgressState {
  clearedCourseIds: string[];
  clearedProblemIds: string[];
  unlockAllDebug: boolean;
}
