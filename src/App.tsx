import React, { useCallback, useState } from 'react';
import { DIFFICULTIES } from './data/catalog';
import { STAGES } from './data/stages';
import { GameplayView } from './components/GameplayView';
import { HeaderNav, type ScreenStep } from './components/HeaderNav';
import { SelectionFlow } from './components/SelectionFlow';
import type { DifficultyId, FieldId, LevelId, StageId } from './types/physics';

const STORAGE_KEY = 'buturi-lab-cleared-v1';

function loadClearedKeys(): Set<string> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return new Set(parsed.filter((x): x is string => typeof x === 'string'));
    }
  } catch {
    // ignore storage errors
  }
  return new Set();
}

export const App: React.FC = () => {
  const [step, setStep] = useState<ScreenStep>('level');
  const [levelId, setLevelId] = useState<LevelId | null>(null);
  const [fieldId, setFieldId] = useState<FieldId | null>(null);
  const [stageId, setStageId] = useState<StageId | null>(null);
  const [difficultyId, setDifficultyId] = useState<DifficultyId | null>(null);
  const [clearedKeys, setClearedKeys] = useState<Set<string>>(() => loadClearedKeys());

  const totalCount = STAGES.length * DIFFICULTIES.length;

  const handleMarkCleared = useCallback((stId: StageId, diffId: DifficultyId) => {
    const key = `${stId}:${diffId}`;
    setClearedKeys((prev) => {
      if (prev.has(key)) return prev;
      const next = new Set(prev);
      next.add(key);
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify([...next]));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  const handleNavigate = (target: ScreenStep) => {
    if (target === 'level') {
      setStep('level');
      setLevelId(null);
      setFieldId(null);
      setStageId(null);
      setDifficultyId(null);
    } else if (target === 'field' && levelId) {
      setStep('field');
      setFieldId(null);
      setStageId(null);
      setDifficultyId(null);
    } else if (target === 'stage' && levelId && fieldId) {
      setStep('stage');
      setStageId(null);
      setDifficultyId(null);
    } else if (target === 'difficulty' && levelId && fieldId && stageId) {
      setStep('difficulty');
      setDifficultyId(null);
    }
  };

  const handleBack = () => {
    if (step === 'field') handleNavigate('level');
    else if (step === 'stage') handleNavigate('field');
    else if (step === 'difficulty') handleNavigate('stage');
  };

  return (
    <div className="app-root">
      <HeaderNav
        step={step}
        levelId={levelId}
        fieldId={fieldId}
        stageId={stageId}
        difficultyId={difficultyId}
        clearedCount={clearedKeys.size}
        totalCount={totalCount}
        onNavigate={handleNavigate}
      />

      {step !== 'play' ? (
        <SelectionFlow
          step={step}
          levelId={levelId}
          fieldId={fieldId}
          stageId={stageId}
          clearedKeys={clearedKeys}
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
            setStep('difficulty');
          }}
          onSelectDifficulty={(id) => {
            setDifficultyId(id);
            setStep('play');
          }}
          onBack={handleBack}
        />
      ) : (
        stageId &&
        difficultyId && (
          <GameplayView
            stageId={stageId}
            difficultyId={difficultyId}
            clearedKeys={clearedKeys}
            onChangeDifficulty={(diff) => setDifficultyId(diff)}
            onMarkCleared={handleMarkCleared}
            onBackToStages={() => handleNavigate('stage')}
          />
        )
      )}
    </div>
  );
};
