import type { CourseDefinition, FieldId, LevelId, StageDefinition, StageId } from '../../types/physics';
import { inclinedPlaneStage } from './inclinedPlane';
import { projectileMotionStage } from './projectileMotion';
import { pulleyTensionStage } from './pulleyTension';

/**
 * ステージレジストリ。
 * 新しいステージやコースを追加する際は src/data/stages/ に StageDefinition を作成し、
 * この配列に追加するだけでコースマップと進行管理へ自動反映されます。
 */
export const STAGES: StageDefinition[] = [
  inclinedPlaneStage,
  projectileMotionStage,
  pulleyTensionStage,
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

export function getCourseById(stageId: StageId, courseId: string): CourseDefinition {
  const stage = getStageById(stageId);
  const course = stage.courses.find((c) => c.id === courseId);
  if (!course) {
    throw new Error(`Unknown courseId: ${courseId} in stage ${stageId}`);
  }
  return course;
}

export function getTotalCourseCount(): number {
  return STAGES.reduce((acc, st) => acc + st.courses.length, 0);
}
