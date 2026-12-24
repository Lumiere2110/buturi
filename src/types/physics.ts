export type LevelId = 'elementary' | 'middle' | 'high' | 'university';

export type FieldId =
  | 'mechanics'
  | 'thermodynamics'
  | 'waves'
  | 'electromagnetism'
  | 'optics'
  | 'atomic'
  | 'other';

export type DifficultyId = 'beginner' | 'intermediate' | 'advanced' | 'challenge';

export type StageId = 'inclined-plane' | 'projectile-motion' | 'tug-of-war';

export type VectorKind =
  | 'gravity'
  | 'normal'
  | 'friction'
  | 'applied_left'
  | 'applied_right'
  | 'push_distractor'
  | 'velocity';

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

export interface DifficultyInfo {
  id: DifficultyId;
  label: string;
  shortLabel: string;
  modeName: string;
  description: string;
  accentColor: string;
}

export interface Vec2 {
  x: number;
  y: number;
}

/**
 * Vector placed by the player (or fixed by the stage) in math degrees:
 * 0° = right (+x), 90° = up (+y), 180° = left (-x), -90° (270°) = down (-y)
 */
export interface ForceVector {
  id: string;
  kind: VectorKind;
  label: string;
  symbol: string;
  color: string;
  angleDeg: number;
  magnitude: number; // in Newtons (or m/s if velocity)
  fixed?: boolean;
}

export interface VectorPaletteItem {
  kind: VectorKind;
  label: string;
  symbol: string;
  color: string;
  defaultAngleDeg: number;
  defaultMagnitude: number;
  maxMagnitude: number;
  isDistractor?: boolean;
  description: string;
}

export interface ExpectedVectorRule {
  kind: VectorKind;
  label: string;
  symbol: string;
  color: string;
  required: boolean; // false => distractor (should NOT be placed)
  expectedAngleDeg?: number;
  angleToleranceDeg?: number;
  expectedMagnitude?: number;
  magnitudeToleranceRatio?: number; // e.g., 0.35 => within ±35%
  wrongDirectionHint?: string;
  missingHint?: string;
  distractorHint?: string;
}

export interface BeginnerOption {
  id: string;
  label: string;
  sublabel: string;
  isCorrect: boolean;
  ghostBehavior: string;
  wrongExplanation: string;
}

export interface FormulaToken {
  id: string;
  label: string;
  type: 'variable' | 'operator' | 'number';
  valueKey?: string;
}

export interface ParameterControl {
  key: string;
  label: string;
  symbol: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
}

export interface ChallengePredictionOption {
  id: string;
  label: string;
  isCorrect: boolean;
}

export interface BeginnerConfig {
  mode: 'beginner';
  options: BeginnerOption[];
}

export interface IntermediateConfig {
  mode: 'intermediate';
  palette: VectorPaletteItem[];
  fixedVectors: ForceVector[];
  expectedRules: ExpectedVectorRule[];
  referenceVectors: ForceVector[];
  netForceExpectedAngleDeg?: number;
  expectEquilibrium?: boolean;
}

export interface AdvancedConfig {
  mode: 'advanced';
  targetVariable: 'a' | 'x';
  positiveDirectionLabel: string;
  tokenBank: FormulaToken[];
  presetTokens?: string[];
  variableValues: Record<string, number>;
  canonicalDisplay: string;
  expectedResult: number;
  resultUnit: string;
  tolerance: number;
  acceptedPatterns: string[]; // normalized expression keys or evaluated rules
  commonMistakes: {
    description: string;
    check: (tokens: string[], evaluated: number | null) => boolean;
    hint: string;
  }[];
}

export interface ChallengeConfig {
  mode: 'challenge';
  controls: ParameterControl[];
  hasFrictionToggle?: boolean;
  defaultFrictionEnabled?: boolean;
  goalDescription: string;
  predictionQuestion: string;
  predictionOptions: ChallengePredictionOption[];
}

export type DifficultyTaskConfig =
  | BeginnerConfig
  | IntermediateConfig
  | AdvancedConfig
  | ChallengeConfig;

export interface StagePhysicsBase {
  gravity: number; // 10 m/s^2 for intuitive mental arithmetic
  mass: number;
  rampAngleDeg?: number;
  rampLength?: number;
  frictionMu?: number;
  launchHeight?: number;
  launchSpeed?: number;
  leftForce?: number;
  rightForce?: number;
  targetMin?: number;
  targetMax?: number;
  durationSec: number;
}

export interface StageTask {
  difficulty: DifficultyId;
  title: string;
  prompt: string;
  hint: string;
  conditionsSummary: string[];
  physics: StagePhysicsBase;
  config: DifficultyTaskConfig;
  correctExplanation: string;
  keyTakeaway: string;
}

export interface StageDefinition {
  id: StageId;
  fieldId: FieldId;
  levels: LevelId[];
  title: string;
  subtitle: string;
  summary: string;
  tags: string[];
  accentColor: string;
  tasks: Record<DifficultyId, StageTask>;
}

export interface PlayerAnswer {
  selectedOptionId: string | null;
  vectors: ForceVector[];
  formulaTokenIds: string[];
  params: Record<string, number>;
  frictionEnabled: boolean;
  predictionOptionId: string | null;
}

export interface SimSamplePoint {
  t: number;
  x: number; // world meters
  y: number; // world meters
  vx: number;
  vy: number;
  s?: number; // along-slope coordinate
  angleDeg?: number;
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
  s?: number;
  slipped?: boolean;
  hitTarget?: boolean;
  sankThroughSurface?: boolean;
  liftedOffSurface?: boolean;
  evaluatedFormulaValue?: number | null;
  formulaError?: string | null;
  activeForces: ForceVector[];
  trueForces: ForceVector[];
  ghostX: number;
  ghostY: number;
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
  expectedFormulaOrRule: string;
  reason: string;
  takeaway: string;
}
