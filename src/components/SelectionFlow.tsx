import React from 'react';
import { FIELDS, LEVELS } from '../data/catalog';
import { getStagesBySelection } from '../data/stages';
import { isCourseCleared } from '../engine/progress';
import type { CourseProgressState, FieldId, LevelId, StageId } from '../types/physics';
import type { ScreenStep } from './HeaderNav';

interface SelectionFlowProps {
  step: Extract<ScreenStep, 'level' | 'field' | 'stage'>;
  levelId: LevelId | null;
  fieldId: FieldId | null;
  progress: CourseProgressState;
  onSelectLevel: (id: LevelId) => void;
  onSelectField: (id: FieldId) => void;
  onSelectStage: (id: StageId) => void;
  onToggleUnlockAll: () => void;
  onResetProgress: () => void;
  onBack: () => void;
}

function StageDiagram({ stageId }: { stageId: StageId }) {
  if (stageId === 'inclined-plane') {
    return (
      <svg viewBox="0 0 180 96" className="stage-thumb" aria-hidden="true">
        <line x1="12" y1="82" x2="168" y2="82" stroke="#94A3B8" strokeWidth="2" />
        <polygon points="28,22 152,82 28,82" fill="#E7E3DA" stroke="#475569" strokeWidth="2" />
        <g transform="translate(82, 41) rotate(26)">
          <rect x="-15" y="-11" width="30" height="22" rx="3" fill="#1E293B" />
        </g>
        <line x1="82" y1="41" x2="82" y2="76" stroke="#D9483B" strokeWidth="2.5" />
        <line x1="82" y1="41" x2="96" y2="14" stroke="#2563EB" strokeWidth="2.5" />
        <line x1="82" y1="41" x2="58" y2="29" stroke="#D97706" strokeWidth="2.5" />
      </svg>
    );
  }
  if (stageId === 'projectile-motion') {
    return (
      <svg viewBox="0 0 180 96" className="stage-thumb" aria-hidden="true">
        <line x1="12" y1="82" x2="168" y2="82" stroke="#94A3B8" strokeWidth="2" />
        <rect x="14" y="30" width="32" height="52" fill="#CBD5E1" stroke="#475569" strokeWidth="2" />
        <path
          d="M 46 24 Q 108 24 142 78"
          fill="none"
          stroke="#0284C7"
          strokeWidth="2.4"
          strokeDasharray="5 4"
        />
        <circle cx="46" cy="24" r="6" fill="#0284C7" stroke="#0F172A" strokeWidth="1.5" />
        <circle cx="98" cy="36" r="4" fill="#0284C7" opacity="0.55" />
        <rect x="130" y="75" width="26" height="7" fill="rgba(5,150,105,0.28)" stroke="#059669" strokeWidth="1.5" />
      </svg>
    );
  }
  // pulley-tension
  return (
    <svg viewBox="0 0 180 96" className="stage-thumb" aria-hidden="true">
      <rect x="52" y="8" width="76" height="7" fill="#CBD5E1" stroke="#475569" strokeWidth="1.5" />
      <line x1="90" y1="15" x2="90" y2="28" stroke="#334155" strokeWidth="2.5" />
      <line x1="74" y1="28" x2="74" y2="54" stroke="#92400E" strokeWidth="2" />
      <line x1="106" y1="28" x2="106" y2="66" stroke="#92400E" strokeWidth="2" />
      <circle cx="90" cy="28" r="16" fill="#E2E8F0" stroke="#334155" strokeWidth="2" />
      <circle cx="90" cy="28" r="3" fill="#1E293B" />
      <rect x="61" y="54" width="26" height="20" rx="3" fill="#1E293B" />
      <rect x="93" y="66" width="26" height="20" rx="3" fill="#0891B2" />
    </svg>
  );
}

export const SelectionFlow: React.FC<SelectionFlowProps> = ({
  step,
  levelId,
  fieldId,
  progress,
  onSelectLevel,
  onSelectField,
  onSelectStage,
  onToggleUnlockAll,
  onResetProgress,
  onBack,
}) => {
  if (step === 'level') {
    return (
      <main className="flow-container">
        <section className="hero-intro">
          <div className="step-kicker">STEP 1 / 4 — 学習レベル選択</div>
          <h1>高校物理・力学を2D実験コースで攻略しよう</h1>
          <p className="hero-lead">
            選択・数値入力・力の向き全指定・関係式構築・条件検証の5形式で、<strong>プレイヤーの入力をそのまま2Dシミュレーションへ反映</strong>します。
            コースをクリアして次のコースを解放しましょう。
          </p>
        </section>

        <section className="card-grid cols-2" aria-label="学習レベル一覧">
          {LEVELS.map((lv) => (
            <button
              key={lv.id}
              type="button"
              id={`select-level-${lv.id}`}
              disabled={!lv.available}
              className={`select-card ${lv.available ? 'available' : 'locked'}`}
              onClick={() => lv.available && onSelectLevel(lv.id)}
            >
              <div className="card-top-row">
                <h2>{lv.label}</h2>
                {lv.available ? (
                  <span className="status-tag active">MVP対象</span>
                ) : (
                  <span className="status-tag soon">準備中（MVP対象外）</span>
                )}
              </div>
              <div className="card-subtitle">{lv.subtitle}</div>
              <p className="card-desc">{lv.description}</p>
              {lv.available && <span className="card-cta">このレベルで進む →</span>}
            </button>
          ))}
        </section>
      </main>
    );
  }

  if (step === 'field') {
    const levelLabel = LEVELS.find((l) => l.id === levelId)?.label ?? '';
    return (
      <main className="flow-container">
        <div className="flow-header">
          <button type="button" className="back-btn" onClick={onBack}>
            ← レベル選択へ戻る
          </button>
          <div className="step-kicker">STEP 2 / 4 — 分野選択（{levelLabel}）</div>
          <h1>実験する物理分野を選ぼう</h1>
          <p className="hero-lead">
            MVPでは高校物理の「力学」3ステージ（全8コース）を実装しています。他分野は準備中です。
          </p>
        </div>

        <section className="card-grid cols-3" aria-label="物理分野一覧">
          {FIELDS.map((field) => (
            <button
              key={field.id}
              type="button"
              id={`select-field-${field.id}`}
              disabled={!field.available}
              className={`select-card field-card ${field.available ? 'available' : 'locked'}`}
              onClick={() => field.available && onSelectField(field.id)}
            >
              <div className="card-top-row">
                <span className="field-icon" aria-hidden="true">
                  {field.icon}
                </span>
                {field.available ? (
                  <span className="status-tag active">MVP実装</span>
                ) : (
                  <span className="status-tag soon">準備中（MVP対象外）</span>
                )}
              </div>
              <h2>{field.label}</h2>
              <div className="card-subtitle mono">{field.enLabel}</div>
              <p className="card-desc">{field.description}</p>
              {field.available && <span className="card-cta">力学ステージを見る →</span>}
            </button>
          ))}
        </section>
      </main>
    );
  }

  if (step === 'stage' && levelId && fieldId) {
    const stages = getStagesBySelection(levelId, fieldId);
    return (
      <main className="flow-container">
        <div className="flow-header">
          <button type="button" className="back-btn" onClick={onBack}>
            ← 分野選択へ戻る
          </button>
          <div className="step-kicker">STEP 3 / 4 — ステージ選択（力学）</div>
          <h1>挑戦するステージを選ぼう</h1>
          <p className="hero-lead">
            各ステージにコース進行マップがあります。Course 1 から順にクリアして次のコースを解放しましょう。
          </p>
        </div>

        <section className="card-grid cols-3" aria-label="力学ステージ一覧">
          {stages.map((st) => {
            const clearedCourses = st.courses.filter((c) => isCourseCleared(c.id, progress)).length;
            return (
              <button
                key={st.id}
                type="button"
                id={`select-stage-${st.id}`}
                className="select-card stage-card available"
                onClick={() => onSelectStage(st.id)}
              >
                <div className="stage-thumb-wrap">
                  <StageDiagram stageId={st.id} />
                </div>
                <div className="card-top-row">
                  <h2>
                    W{st.worldNumber}. {st.title}
                  </h2>
                  <span className="stage-progress-badge">
                    {clearedCourses} / {st.courses.length} クリア
                  </span>
                </div>
                <div className="card-subtitle">{st.subtitle}</div>
                <p className="card-desc">{st.summary}</p>
                <div className="tag-row">
                  {st.tags.map((tag) => (
                    <span key={tag} className="mini-tag">
                      {tag}
                    </span>
                  ))}
                </div>
                <span className="card-cta">コースマップを開く →</span>
              </button>
            );
          })}
        </section>

        <section className="debug-panel" aria-label="開発・確認用ツール">
          <div className="debug-info">
            <strong>開発・確認用デバッグ領域</strong>
            <span>全コース解放の切り替えや保存進捗のリセットができます</span>
          </div>
          <div className="debug-actions">
            <button
              type="button"
              id="btn-debug-unlock-all-stage"
              className={`ctrl-btn ${progress.unlockAllDebug ? 'active' : ''}`}
              onClick={onToggleUnlockAll}
            >
              {progress.unlockAllDebug ? '✓ 全コース解放: ON' : '全コース解放: OFF'}
            </button>
            <button
              type="button"
              id="btn-debug-reset-stage"
              className="ctrl-btn danger"
              onClick={onResetProgress}
            >
              ↺ 進捗リセット
            </button>
          </div>
        </section>
      </main>
    );
  }

  return null;
};
