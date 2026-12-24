import React from 'react';
import { DIFFICULTIES, FIELDS, LEVELS } from '../data/catalog';
import { getStageById } from '../data/stages';
import type { DifficultyId, FieldId, LevelId, StageId } from '../types/physics';

export type ScreenStep = 'level' | 'field' | 'stage' | 'difficulty' | 'play';

interface HeaderNavProps {
  step: ScreenStep;
  levelId: LevelId | null;
  fieldId: FieldId | null;
  stageId: StageId | null;
  difficultyId: DifficultyId | null;
  clearedCount: number;
  totalCount: number;
  onNavigate: (target: ScreenStep) => void;
}

export const HeaderNav: React.FC<HeaderNavProps> = ({
  step,
  levelId,
  fieldId,
  stageId,
  difficultyId,
  clearedCount,
  totalCount,
  onNavigate,
}) => {
  const levelLabel = LEVELS.find((l) => l.id === levelId)?.label;
  const fieldLabel = FIELDS.find((f) => f.id === fieldId)?.label;
  const stageLabel = stageId ? getStageById(stageId).title : null;
  const diffLabel = DIFFICULTIES.find((d) => d.id === difficultyId)?.label;

  return (
    <header className="app-header">
      <div className="header-inner">
        <button
          type="button"
          id="btn-brand-home"
          className="brand-button"
          onClick={() => onNavigate('level')}
        >
          <span className="brand-mark" aria-hidden="true">
            <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
              <path d="M3 21L21 21L21 9L3 21Z" fill="#E2E8F0" stroke="#182230" strokeWidth="1.8" />
              <rect
                x="11"
                y="7"
                width="8"
                height="6"
                rx="1.5"
                transform="rotate(-32 11 7)"
                fill="#D9483B"
                stroke="#182230"
                strokeWidth="1.4"
              />
              <path d="M14 10L14 19" stroke="#2563EB" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </span>
          <span className="brand-text">
            <strong>Buturi Lab</strong>
            <span>物理シミュレーション実験</span>
          </span>
        </button>

        <nav className="breadcrumb" aria-label="画面ステップ">
          <button
            type="button"
            className={`crumb ${step === 'level' ? 'current' : ''}`}
            onClick={() => onNavigate('level')}
          >
            {levelLabel ?? '1. レベル'}
          </button>

          {levelId && (
            <>
              <span className="crumb-sep">/</span>
              <button
                type="button"
                className={`crumb ${step === 'field' ? 'current' : ''}`}
                onClick={() => onNavigate('field')}
              >
                {fieldLabel ?? '2. 分野'}
              </button>
            </>
          )}

          {fieldId && (
            <>
              <span className="crumb-sep">/</span>
              <button
                type="button"
                className={`crumb ${step === 'stage' ? 'current' : ''}`}
                onClick={() => onNavigate('stage')}
              >
                {stageLabel ?? '3. ステージ'}
              </button>
            </>
          )}

          {stageId && (
            <>
              <span className="crumb-sep">/</span>
              <button
                type="button"
                className={`crumb ${step === 'difficulty' ? 'current' : ''}`}
                onClick={() => onNavigate('difficulty')}
              >
                {diffLabel ? `4. ${diffLabel}` : '4. 難易度'}
              </button>
            </>
          )}
        </nav>

        <div className="progress-pill" title="クリア済み実験数">
          <span className="progress-label">実験クリア</span>
          <strong>
            {clearedCount} / {totalCount}
          </strong>
        </div>
      </div>
    </header>
  );
};
