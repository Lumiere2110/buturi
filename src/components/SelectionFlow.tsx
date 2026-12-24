import React from 'react';
import { DIFFICULTIES, FIELDS, LEVELS } from '../data/catalog';
import { getStageById, getStagesBySelection } from '../data/stages';
import type { DifficultyId, FieldId, LevelId, StageId } from '../types/physics';
import type { ScreenStep } from './HeaderNav';

interface SelectionFlowProps {
  step: Exclude<ScreenStep, 'play'>;
  levelId: LevelId | null;
  fieldId: FieldId | null;
  stageId: StageId | null;
  clearedKeys: Set<string>;
  onSelectLevel: (id: LevelId) => void;
  onSelectField: (id: FieldId) => void;
  onSelectStage: (id: StageId) => void;
  onSelectDifficulty: (id: DifficultyId) => void;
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
  return (
    <svg viewBox="0 0 180 96" className="stage-thumb" aria-hidden="true">
      <line x1="12" y1="74" x2="168" y2="74" stroke="#94A3B8" strokeWidth="2" />
      <line x1="18" y1="54" x2="162" y2="54" stroke="#A16207" strokeWidth="2.5" />
      <rect x="68" y="40" width="44" height="24" rx="4" fill="#1E293B" />
      <circle cx="78" cy="68" r="5" fill="#475569" />
      <circle cx="102" cy="68" r="5" fill="#475569" />
      <line x1="68" y1="52" x2="36" y2="52" stroke="#0891B2" strokeWidth="3" />
      <line x1="112" y1="52" x2="152" y2="52" stroke="#0D9488" strokeWidth="3" />
    </svg>
  );
}

export const SelectionFlow: React.FC<SelectionFlowProps> = ({
  step,
  levelId,
  fieldId,
  stageId,
  clearedKeys,
  onSelectLevel,
  onSelectField,
  onSelectStage,
  onSelectDifficulty,
  onBack,
}) => {
  if (step === 'level') {
    return (
      <main className="flow-container">
        <section className="hero-intro">
          <div className="step-kicker">STEP 1 / 4 — 学習レベル選択</div>
          <h1>見て、描いて、動かして確かめる物理実験室</h1>
          <p className="hero-lead">
            難しい計算ではなく、矢印の作図や関係式の組み立てを<strong>そのまま2D物理シミュレーションで実行</strong>します。
            誤った仮説でもそのまま動かせるので、「なぜズレたか」を目で見て納得できます。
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
                  <span className="status-tag active">MVP実装済み</span>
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
            MVPでは「力学」の3テーマをフル実装しています。他分野も同一のデータ構造で順次追加できる設計です。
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
          <h1>実験テーマを選ぼう</h1>
          <p className="hero-lead">
            すべてのステージで「初級（予想）→ 中級（作図）→ 上級（式）→ 発展（条件探索）」の4段階に挑戦できます。
          </p>
        </div>

        <section className="card-grid cols-3" aria-label="力学ステージ一覧">
          {stages.map((st) => {
            const clearedInStage = DIFFICULTIES.filter((d) =>
              clearedKeys.has(`${st.id}:${d.id}`),
            ).length;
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
                  <h2>{st.title}</h2>
                  <span className="stage-progress-badge">{clearedInStage} / 4 クリア</span>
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
                <span className="card-cta">難易度を選ぶ →</span>
              </button>
            );
          })}
        </section>
      </main>
    );
  }

  if (step === 'difficulty' && stageId) {
    const stage = getStageById(stageId);
    return (
      <main className="flow-container">
        <div className="flow-header">
          <button type="button" className="back-btn" onClick={onBack}>
            ← ステージ選択へ戻る
          </button>
          <div className="step-kicker">STEP 4 / 4 — 難易度選択（{stage.title}）</div>
          <h1>{stage.title}：挑戦する実験モードを選ぼう</h1>
          <p className="hero-lead">{stage.summary}</p>
        </div>

        <section className="card-grid cols-2" aria-label="難易度一覧">
          {DIFFICULTIES.map((diff) => {
            const task = stage.tasks[diff.id];
            const isCleared = clearedKeys.has(`${stage.id}:${diff.id}`);
            return (
              <button
                key={diff.id}
                type="button"
                id={`select-difficulty-${diff.id}`}
                className="select-card difficulty-card available"
                onClick={() => onSelectDifficulty(diff.id)}
              >
                <div className="card-top-row">
                  <div className="diff-title-group">
                    <span
                      className="diff-pill"
                      style={{ backgroundColor: diff.accentColor }}
                    >
                      {diff.label}
                    </span>
                    <span className="diff-mode">{diff.modeName}</span>
                  </div>
                  {isCleared && <span className="status-tag cleared">クリア済 ✓</span>}
                </div>
                <h2>{task.title}</h2>
                <p className="card-desc">{diff.description}</p>
                <span className="card-cta">実験をはじめる →</span>
              </button>
            );
          })}
        </section>
      </main>
    );
  }

  return null;
};
