import type { FieldId, LevelId, StageDefinition, StageId } from '../../types/physics';
import { inclinedPlaneStage } from './inclinedPlane';
import { projectileMotionStage } from './projectileMotion';
import { tugOfWarStage } from './tugOfWar';

/**
 * ステージレジストリ。
 * 他分野（熱力学・波動・電磁気学など）や新ステージを追加する際は、
 * src/data/stages/ に定義ファイルを作成してこの配列へ登録するだけで画面フローへ反映されます。
 */
export const STAGES: StageDefinition[] = [
  inclinedPlaneStage,
  projectileMotionStage,
  tugOfWarStage,
];

export function getStagesBySelection(levelId: LevelId, fieldId: FieldId): StageDefinition[] {
  return STAGES.filter(
    (stage) => stage.fieldId === fieldId && stage.levels.includes(levelId),
  );
}

export function getStageById(stageId: StageId): StageDefinition {
  const found = STAGES.find((stage) => stage.id === stageId);
  if (!found) {
    throw new Error(`Unknown stageId: ${stageId}`);
  }
  return found;
}
