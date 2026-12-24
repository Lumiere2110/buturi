import React from 'react';
import { FIELDS, LEVELS } from '../data/catalog';
import { getCourseById, getStageById } from '../data/stages';
import type { FieldId, LevelId, StageId } from '../types/physics';

export type ScreenStep = 'level' | 'field' | 'stage' | 'course-map' | 'play';

interface HeaderNavProps {
  step: ScreenStep;
  levelId: LevelId | null;
  fieldId: FieldId | null;
  stageId: StageId | null;
  courseId: string | null;
  clearedCourseCount: number;
  totalCourseCount: number;
  unlockAllDebug: boolean;
  onNavigate: (target: ScreenStep) => void;
}

export const HeaderNav: React.FC<HeaderNavProps> = ({
  step,
  levelId,
  fieldId,
  stageId,
  courseId,
  clearedCourseCount,
  totalCourseCount,
  unlockAllDebug,
  onNavigate,
}) => {
  const levelLabel = LEVELS.find((l) => l.id === levelId)?.label;
  const fieldLabel = FIELDS.find((f) => f.id === fieldId)?.label;
  const stageLabel = stageId ? getStageById(stageId).title : null;
  const courseCode = stageId && courseId ? getCourseById(stageId, courseId).code : null;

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
            <span>高校力学コース・2D実験室</span>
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
                className={`crumb ${step === 'course-map' ? 'current' : ''}`}
                onClick={() => onNavigate('course-map')}
              >
                {courseCode ? `${courseCode}` : '4. コースマップ'}
              </button>
            </>
          )}
        </nav>

        <div className="header-right-badges">
          {unlockAllDebug && (
            <span className="debug-active-pill" title="デバッグ全解放モード中">
              DEBUG 全解放
            </span>
          )}
          <div className="progress-pill" title="クリア済みコース数">
            <span className="progress-label">コース攻略</span>
            <strong>
              {clearedCourseCount} / {totalCourseCount}
            </strong>
          </div>
        </div>
      </div>
    </header>
  );
};
