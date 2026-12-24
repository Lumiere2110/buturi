import React, { useCallback, useEffect, useState } from 'react';
import { getStageById, getTotalCourseCount } from './data/stages';
import {
  createEmptyProgress,
  loadProgress,
  markCourseCleared,
  markProblemCleared,
  saveProgress,
} from './engine/progress';
import { CourseMapView } from './components/CourseMapView';
import { GameplayView } from './components/GameplayView';
import { HeaderNav, type ScreenStep } from './components/HeaderNav';
import { SelectionFlow } from './components/SelectionFlow';
import type { CourseProgressState, FieldId, LevelId, StageId } from './types/physics';

export const App: React.FC = () => {
  const [step, setStep] = useState<ScreenStep>('level');
  const [levelId, setLevelId] = useState<LevelId | null>(null);
  const [fieldId, setFieldId] = useState<FieldId | null>(null);
  const [stageId, setStageId] = useState<StageId | null>(null);
  const [courseId, setCourseId] = useState<string | null>(null);
  const [progress, setProgress] = useState<CourseProgressState>(() => loadProgress());

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  const totalCourseCount = getTotalCourseCount();

  const handleMarkProblemCleared = useCallback((problemId: string) => {
    setProgress((prev) => markProblemCleared(prev, problemId));
  }, []);

  const handleMarkCourseCleared = useCallback((clearedCourseId: string) => {
    setProgress((prev) => markCourseCleared(prev, clearedCourseId));
  }, []);

  const handleToggleUnlockAll = useCallback(() => {
    setProgress((prev) => ({ ...prev, unlockAllDebug: !prev.unlockAllDebug }));
  }, []);

  const handleResetProgress = useCallback(() => {
    setProgress(createEmptyProgress());
  }, []);

  const handleNavigate = (target: ScreenStep) => {
    if (target === 'level') {
      setStep('level');
      setLevelId(null);
      setFieldId(null);
      setStageId(null);
      setCourseId(null);
    } else if (target === 'field' && levelId) {
      setStep('field');
      setFieldId(null);
      setStageId(null);
      setCourseId(null);
    } else if (target === 'stage' && levelId && fieldId) {
      setStep('stage');
      setStageId(null);
      setCourseId(null);
    } else if (target === 'course-map' && levelId && fieldId && stageId) {
      setStep('course-map');
      setCourseId(null);
    }
  };

  const handleBack = () => {
    if (step === 'field') handleNavigate('level');
    else if (step === 'stage') handleNavigate('field');
    else if (step === 'course-map') handleNavigate('stage');
  };

  return (
    <div className="app-root">
      <HeaderNav
        step={step}
        levelId={levelId}
        fieldId={fieldId}
        stageId={stageId}
        courseId={courseId}
        clearedCourseCount={progress.clearedCourseIds.length}
        totalCourseCount={totalCourseCount}
        unlockAllDebug={progress.unlockAllDebug}
        onNavigate={handleNavigate}
      />

      {(step === 'level' || step === 'field' || step === 'stage') && (
        <SelectionFlow
          step={step}
          levelId={levelId}
          fieldId={fieldId}
          progress={progress}
          onSelectLevel={(id) => {
            setLevelId(id);
            setStep('field');
          }}
          onSelectField={(id) => {
            setFieldId(id);
            setStep('stage');
          }}
          onSelectStage={(id) => {
            setStageId(id);
            setStep('course-map');
          }}
          onToggleUnlockAll={handleToggleUnlockAll}
          onResetProgress={handleResetProgress}
          onBack={handleBack}
        />
      )}

      {step === 'course-map' && stageId && (
        <CourseMapView
          stage={getStageById(stageId)}
          progress={progress}
          onSelectCourse={(cId) => {
            setCourseId(cId);
            setStep('play');
          }}
          onBackToStages={() => handleNavigate('stage')}
          onToggleUnlockAll={handleToggleUnlockAll}
          onResetProgress={handleResetProgress}
        />
      )}

      {step === 'play' && stageId && courseId && (
        <GameplayView
          stageId={stageId}
          courseId={courseId}
          progress={progress}
          onMarkProblemCleared={handleMarkProblemCleared}
          onMarkCourseCleared={handleMarkCourseCleared}
          onGoToCourse={(nextId) => setCourseId(nextId)}
          onBackToMap={() => handleNavigate('course-map')}
        />
      )}
    </div>
  );
};
