import type { CourseDefinition, CourseProgressState, StageDefinition } from '../types/physics';

export const PROGRESS_STORAGE_KEY = 'buturi-course-progress-v2';

export function createEmptyProgress(): CourseProgressState {
  return {
    clearedCourseIds: [],
    clearedProblemIds: [],
    unlockAllDebug: false,
  };
}

export function loadProgress(): CourseProgressState {
  if (typeof window === 'undefined') return createEmptyProgress();
  try {
    const raw = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return createEmptyProgress();
    const parsed = JSON.parse(raw) as Partial<CourseProgressState>;
    return {
      clearedCourseIds: Array.isArray(parsed.clearedCourseIds)
        ? parsed.clearedCourseIds.filter((x): x is string => typeof x === 'string')
        : [],
      clearedProblemIds: Array.isArray(parsed.clearedProblemIds)
        ? parsed.clearedProblemIds.filter((x): x is string => typeof x === 'string')
        : [],
      unlockAllDebug: Boolean(parsed.unlockAllDebug),
    };
  } catch {
    return createEmptyProgress();
  }
}

export function saveProgress(state: CourseProgressState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

/**
 * Mario-style unlock rule:
 * - Course #1 of each stage (order === 1) is always unlocked.
 * - Course #N is unlocked once Course #(N-1) in the same stage is cleared.
 * - If debug `unlockAllDebug` is enabled, all courses are unlocked.
 */
export function isCourseUnlocked(
  stage: StageDefinition,
  courseId: string,
  progress: CourseProgressState,
): boolean {
  if (progress.unlockAllDebug) return true;
  const sorted = [...stage.courses].sort((a, b) => a.order - b.order);
  const idx = sorted.findIndex((c) => c.id === courseId);
  if (idx < 0) return false;
  if (idx === 0) return true;
  const prevCourse = sorted[idx - 1];
  return progress.clearedCourseIds.includes(prevCourse.id);
}

export function isCourseCleared(courseId: string, progress: CourseProgressState): boolean {
  return progress.clearedCourseIds.includes(courseId);
}

export function getNextCourse(
  stage: StageDefinition,
  currentCourseId: string,
): CourseDefinition | null {
  const sorted = [...stage.courses].sort((a, b) => a.order - b.order);
  const idx = sorted.findIndex((c) => c.id === currentCourseId);
  if (idx < 0 || idx >= sorted.length - 1) return null;
  return sorted[idx + 1];
}

export function markProblemCleared(
  progress: CourseProgressState,
  problemId: string,
): CourseProgressState {
  if (progress.clearedProblemIds.includes(problemId)) return progress;
  return {
    ...progress,
    clearedProblemIds: [...progress.clearedProblemIds, problemId],
  };
}

export function markCourseCleared(
  progress: CourseProgressState,
  courseId: string,
): CourseProgressState {
  if (progress.clearedCourseIds.includes(courseId)) return progress;
  return {
    ...progress,
    clearedCourseIds: [...progress.clearedCourseIds, courseId],
  };
}
