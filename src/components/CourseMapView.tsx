import React from 'react';
import { PROBLEM_TYPE_META } from '../data/catalog';
import { isCourseCleared, isCourseUnlocked } from '../engine/progress';
import type { CourseProgressState, StageDefinition } from '../types/physics';

interface CourseMapViewProps {
  stage: StageDefinition;
  progress: CourseProgressState;
  onSelectCourse: (courseId: string) => void;
  onBackToStages: () => void;
  onToggleUnlockAll: () => void;
  onResetProgress: () => void;
}

export const CourseMapView: React.FC<CourseMapViewProps> = ({
  stage,
  progress,
  onSelectCourse,
  onBackToStages,
  onToggleUnlockAll,
  onResetProgress,
}) => {
  const courses = [...stage.courses].sort((a, b) => a.order - b.order);

  return (
    <main className="flow-container">
      <div className="flow-header">
        <button type="button" className="back-btn" onClick={onBackToStages}>
          ← ステージ一覧へ戻る
        </button>
        <div className="step-kicker">
          WORLD {stage.worldNumber} — コースマップ（クリアで次コース解放）
        </div>
        <h1>{stage.title}</h1>
        <p className="hero-lead">{stage.summary}</p>
      </div>

      {/* Visual Mario-style SVG Node Map */}
      <section className="world-map-board" aria-label="コース進行マップ">
        <svg
          viewBox="0 0 1000 280"
          className="world-map-svg"
          role="img"
          aria-label={`${stage.title}のコース接続マップ`}
        >
          {/* Decorative route contour */}
          {courses.map((course, idx) => {
            if (idx === courses.length - 1) return null;
            const next = courses[idx + 1];
            const x1 = course.mapPos.x * 10;
            const y1 = course.mapPos.y * 2.8;
            const x2 = next.mapPos.x * 10;
            const y2 = next.mapPos.y * 2.8;
            const mx = (x1 + x2) / 2;
            const unlockedNext = isCourseUnlocked(stage, next.id, progress);
            const clearedCurrent = isCourseCleared(course.id, progress);

            return (
              <path
                key={`path-${course.id}-${next.id}`}
                d={`M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`}
                fill="none"
                stroke={clearedCurrent ? '#059669' : unlockedNext ? '#2563EB' : '#CBD5E1'}
                strokeWidth={clearedCurrent ? 7 : 5}
                strokeDasharray={unlockedNext ? undefined : '12 10'}
                strokeLinecap="round"
              />
            );
          })}
        </svg>

        {/* Interactive Node Buttons positioned over SVG coordinates */}
        <div className="map-nodes-layer">
          {courses.map((course) => {
            const cleared = isCourseCleared(course.id, progress);
            const unlocked = isCourseUnlocked(stage, course.id, progress);
            const stateClass = cleared ? 'cleared' : unlocked ? 'unlocked' : 'locked';

            return (
              <button
                key={course.id}
                type="button"
                id={`map-node-${course.id}`}
                disabled={!unlocked}
                className={`map-node ${stateClass}`}
                style={{
                  left: `${course.mapPos.x}%`,
                  top: `${course.mapPos.y}%`,
                }}
                onClick={() => unlocked && onSelectCourse(course.id)}
              >
                <span className="node-circle">
                  {cleared ? '✓' : unlocked ? course.id : '🔒'}
                </span>
                <span className="node-caption">
                  <strong>{course.code}</strong>
                  <small>{course.title}</small>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Detailed Course List */}
      <section className="card-grid cols-2" aria-label="コース詳細一覧">
        {courses.map((course, idx) => {
          const cleared = isCourseCleared(course.id, progress);
          const unlocked = isCourseUnlocked(stage, course.id, progress);
          const prevCourse = idx > 0 ? courses[idx - 1] : null;
          const clearedProblems = course.problems.filter((p) =>
            progress.clearedProblemIds.includes(p.id),
          ).length;

          return (
            <button
              key={course.id}
              type="button"
              id={`select-course-${course.id}`}
              disabled={!unlocked}
              className={`select-card course-card ${unlocked ? 'available' : 'locked'}`}
              onClick={() => unlocked && onSelectCourse(course.id)}
            >
              <div className="card-top-row">
                <div className="diff-title-group">
                  <span
                    className="diff-pill"
                    style={{
                      backgroundColor: cleared
                        ? '#059669'
                        : unlocked
                          ? stage.accentColor
                          : '#94A3B8',
                    }}
                  >
                    {course.code}
                  </span>
                  <span className="stage-progress-badge">
                    {clearedProblems} / {course.problems.length} 問
                  </span>
                </div>
                {cleared ? (
                  <span className="status-tag cleared">クリア済 ✓</span>
                ) : unlocked ? (
                  <span className="status-tag active">挑戦可能</span>
                ) : (
                  <span className="status-tag soon">🔒 ロック中</span>
                )}
              </div>

              <h2>{course.title}</h2>
              <p className="card-desc">{course.subtitle}</p>

              <div className="tag-row">
                {course.problems.map((p, pIdx) => {
                  const meta = PROBLEM_TYPE_META[p.type];
                  return (
                    <span
                      key={p.id}
                      className="problem-type-chip"
                      style={{ borderColor: meta.accentColor, color: meta.accentColor }}
                    >
                      Q{pIdx + 1}: {meta.shortLabel}
                    </span>
                  );
                })}
              </div>

              {unlocked ? (
                <span className="card-cta">
                  {cleared ? 'もう一度挑戦する →' : 'コースを開始する →'}
                </span>
              ) : (
                <span className="lock-hint">
                  {prevCourse ? `${prevCourse.code} をクリアすると解放されます` : 'ロック中'}
                </span>
              )}
            </button>
          );
        })}
      </section>

      {/* Debug / QA Bar */}
      <section className="debug-panel" aria-label="開発・確認用ツール">
        <div className="debug-info">
          <strong>開発・確認用デバッグ領域</strong>
          <span>ロック中コースの動作確認や進捗初期化を行えます（localStorage 保存）</span>
        </div>
        <div className="debug-actions">
          <button
            type="button"
            id="btn-debug-unlock-all"
            className={`ctrl-btn ${progress.unlockAllDebug ? 'active' : ''}`}
            aria-pressed={progress.unlockAllDebug}
            onClick={onToggleUnlockAll}
          >
            {progress.unlockAllDebug ? '✓ 全コース解放: ON' : '全コース解放: OFF'}
          </button>
          <button
            type="button"
            id="btn-debug-reset-progress"
            className="ctrl-btn danger"
            onClick={onResetProgress}
          >
            ↺ 進捗リセット
          </button>
        </div>
      </section>
    </main>
  );
};
