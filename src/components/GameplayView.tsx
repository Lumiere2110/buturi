import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DIFFICULTIES } from '../data/catalog';
import { getStageById } from '../data/stages';
import { evaluateExperiment } from '../engine/evaluator';
import { evaluatePlayerFormula } from '../engine/formulaEvaluator';
import { createInitialAnswer, getEffectivePhysicsParams } from '../engine/simulation';
import type {
  DifficultyId,
  EvaluationResult,
  ForceVector,
  PlayerAnswer,
  StageId,
  VectorPaletteItem,
} from '../types/physics';
import { PhysicsCanvas } from './PhysicsCanvas';
import { AdvancedFormulaPanel } from './answers/AdvancedFormulaPanel';
import { BeginnerChoicePanel } from './answers/BeginnerChoicePanel';
import { ChallengeParamsPanel } from './answers/ChallengeParamsPanel';
import { IntermediateVectorPanel } from './answers/IntermediateVectorPanel';

interface GameplayViewProps {
  stageId: StageId;
  difficultyId: DifficultyId;
  clearedKeys: Set<string>;
  onChangeDifficulty: (diff: DifficultyId) => void;
  onMarkCleared: (stageId: StageId, diff: DifficultyId) => void;
  onBackToStages: () => void;
}

export const GameplayView: React.FC<GameplayViewProps> = ({
  stageId,
  difficultyId,
  clearedKeys,
  onChangeDifficulty,
  onMarkCleared,
  onBackToStages,
}) => {
  const stage = useMemo(() => getStageById(stageId), [stageId]);
  const task = stage.tasks[difficultyId];

  const [answer, setAnswer] = useState<PlayerAnswer>(() => createInitialAnswer(task));
  const [selectedVectorId, setSelectedVectorId] = useState<string | null>(null);
  const [simTime, setSimTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasSimulated, setHasSimulated] = useState(false);
  const [slowMotion, setSlowMotion] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [showReferenceVectors, setShowReferenceVectors] = useState(false);
  const [evaluation, setEvaluation] = useState<EvaluationResult | null>(null);

  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number | null>(null);

  // Compute max duration dynamically (for projectile height changes in Challenge mode)
  const maxTime = useMemo(() => {
    if (stageId === 'projectile-motion') {
      const p = getEffectivePhysicsParams(task, answer);
      const tFall = Math.sqrt((2 * p.launchHeight) / p.gravity);
      return Math.max(task.physics.durationSec, Number((tFall + 0.14).toFixed(2)));
    }
    return task.physics.durationSec;
  }, [stageId, task, answer]);

  // Reset state whenever stage or difficulty changes
  useEffect(() => {
    setAnswer(createInitialAnswer(task));
    setSelectedVectorId(null);
    setSimTime(0);
    setIsPlaying(false);
    setHasSimulated(false);
    setShowHint(false);
    setShowReferenceVectors(false);
    setEvaluation(null);
  }, [stageId, difficultyId, task]);

  // Smooth requestAnimationFrame simulation loop
  useEffect(() => {
    if (!isPlaying) {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      lastFrameRef.current = null;
      return;
    }

    const tick = (now: number) => {
      if (lastFrameRef.current === null) {
        lastFrameRef.current = now;
      }
      const dtSec = Math.min(0.05, (now - lastFrameRef.current) / 1000);
      lastFrameRef.current = now;
      const rate = slowMotion ? 0.25 : 1.0;

      setSimTime((prev) => {
        const next = prev + dtSec * rate;
        if (next >= maxTime) {
          setIsPlaying(false);
          const result = evaluateExperiment(stageId, task, answer);
          setEvaluation(result);
          if (result.status === 'correct') {
            onMarkCleared(stageId, difficultyId);
          }
          return maxTime;
        }
        return next;
      });

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [isPlaying, slowMotion, maxTime, stageId, task, answer, difficultyId, onMarkCleared]);

  // Check if player can press "Simulate"
  const canSimulate = useMemo(() => {
    if (task.config.mode === 'beginner') {
      return Boolean(answer.selectedOptionId);
    }
    if (task.config.mode === 'intermediate') {
      return answer.vectors.length > 0;
    }
    if (task.config.mode === 'advanced') {
      return evaluatePlayerFormula(answer.formulaTokenIds, task.config).valid;
    }
    return true;
  }, [task, answer]);

  const handleRunSimulation = () => {
    setEvaluation(null);
    setHasSimulated(true);
    setSimTime(0);
    setIsPlaying(true);
  };

  const handleReExperiment = () => {
    // Keep player's current setup so they can tweak and re-test immediately!
    setIsPlaying(false);
    setSimTime(0);
    setHasSimulated(false);
    setEvaluation(null);
    setShowReferenceVectors(false);
  };

  const handleTogglePlay = () => {
    if (!hasSimulated) {
      if (canSimulate) {
        handleRunSimulation();
      }
      return;
    }
    if (simTime >= maxTime - 0.01) {
      setSimTime(0);
      setIsPlaying(true);
    } else {
      setIsPlaying((prev) => !prev);
    }
  };

  // Answer mutation helpers (automatically reset playback to t = 0 if edited)
  const mutateAnswer = (updater: (prev: PlayerAnswer) => PlayerAnswer) => {
    if (isPlaying || hasSimulated) {
      setIsPlaying(false);
      setSimTime(0);
      setHasSimulated(false);
      setEvaluation(null);
      setShowReferenceVectors(false);
    }
    setAnswer(updater);
  };

  const handleTogglePaletteItem = (item: VectorPaletteItem) => {
    mutateAnswer((prev) => {
      const exists = prev.vectors.find((v) => v.kind === item.kind);
      if (exists) {
        setSelectedVectorId(null);
        return { ...prev, vectors: prev.vectors.filter((v) => v.kind !== item.kind) };
      }
      const created: ForceVector = {
        id: `vec-${item.kind}`,
        kind: item.kind,
        label: item.label,
        symbol: item.symbol,
        color: item.color,
        angleDeg: item.defaultAngleDeg,
        magnitude: item.defaultMagnitude,
      };
      setSelectedVectorId(created.id);
      return { ...prev, vectors: [...prev.vectors, created] };
    });
  };

  const handleUpdateVector = (
    id: string,
    patch: Partial<Pick<ForceVector, 'angleDeg' | 'magnitude'>>,
  ) => {
    mutateAnswer((prev) => ({
      ...prev,
      vectors: prev.vectors.map((v) => (v.id === id ? { ...v, ...patch } : v)),
    }));
  };

  const handleRemoveVector = (id: string) => {
    mutateAnswer((prev) => ({
      ...prev,
      vectors: prev.vectors.filter((v) => v.id !== id),
    }));
    if (selectedVectorId === id) setSelectedVectorId(null);
  };

  const currentDiffIndex = DIFFICULTIES.findIndex((d) => d.id === difficultyId);
  const nextDifficulty =
    currentDiffIndex >= 0 && currentDiffIndex < DIFFICULTIES.length - 1
      ? DIFFICULTIES[currentDiffIndex + 1]
      : null;

  return (
    <main className="gameplay-shell">
      <div className="gameplay-topbar">
        <div className="stage-heading">
          <button type="button" className="back-btn compact" onClick={onBackToStages}>
            ← ステージ一覧
          </button>
          <h1>{stage.title}</h1>
        </div>

        <div className="difficulty-tabs" role="tablist" aria-label="難易度切り替え">
          {DIFFICULTIES.map((diff) => {
            const active = diff.id === difficultyId;
            const cleared = clearedKeys.has(`${stageId}:${diff.id}`);
            return (
              <button
                key={diff.id}
                type="button"
                id={`tab-diff-${diff.id}`}
                role="tab"
                aria-selected={active}
                className={`diff-tab ${active ? 'active' : ''}`}
                onClick={() => onChangeDifficulty(diff.id)}
              >
                <span>{diff.label}</span>
                <small>{diff.shortLabel}</small>
                {cleared && <span className="tab-check" aria-label="クリア済">✓</span>}
              </button>
            );
          })}
        </div>
      </div>

      <div className="gameplay-grid">
        <div className="canvas-column">
          <PhysicsCanvas
            stageId={stageId}
            task={task}
            answer={answer}
            simTime={simTime}
            maxTime={maxTime}
            isPlaying={isPlaying}
            hasSimulated={hasSimulated}
            slowMotion={slowMotion}
            showReferenceVectors={showReferenceVectors}
            selectedVectorId={selectedVectorId}
            onSelectVector={setSelectedVectorId}
            onUpdateVector={handleUpdateVector}
            onTogglePlay={handleTogglePlay}
            onResetPlayback={() => {
              setIsPlaying(false);
              setSimTime(0);
            }}
            onToggleSlowMotion={() => setSlowMotion((s) => !s)}
            onScrubTime={(t) => {
              setIsPlaying(false);
              setSimTime(t);
              if (t > 0 && !hasSimulated) setHasSimulated(true);
            }}
            onToggleReferenceVectors={() => setShowReferenceVectors((v) => !v)}
          />
        </div>

        <aside className="control-column" aria-label="課題と実験パネル">
          <section className="task-card">
            <div className="task-card-header">
              <span
                className="diff-pill"
                style={{
                  backgroundColor: DIFFICULTIES.find((d) => d.id === difficultyId)?.accentColor,
                }}
              >
                {DIFFICULTIES.find((d) => d.id === difficultyId)?.label}
              </span>
              <h2>{task.title}</h2>
            </div>

            <p className="task-prompt">{task.prompt}</p>

            <div className="conditions-strip">
              {task.conditionsSummary.map((cond) => (
                <span key={cond} className="condition-chip">
                  {cond}
                </span>
              ))}
            </div>

            <div className="hint-row">
              <button
                type="button"
                id="btn-toggle-hint"
                className="hint-toggle"
                onClick={() => setShowHint((h) => !h)}
              >
                {showHint ? 'ヒントを閉じる ▲' : '考え方のヒントを見る ▼'}
              </button>
              {showHint && <div className="hint-box">{task.hint}</div>}
            </div>
          </section>

          <section className="answer-card">
            {task.config.mode === 'beginner' && (
              <BeginnerChoicePanel
                config={task.config}
                selectedOptionId={answer.selectedOptionId}
                disabled={isPlaying}
                onSelect={(optId) =>
                  mutateAnswer((prev) => ({ ...prev, selectedOptionId: optId }))
                }
              />
            )}

            {task.config.mode === 'intermediate' && (
              <IntermediateVectorPanel
                stageId={stageId}
                config={task.config}
                vectors={answer.vectors}
                selectedVectorId={selectedVectorId}
                disabled={isPlaying}
                onTogglePaletteItem={handleTogglePaletteItem}
                onSelectVector={setSelectedVectorId}
                onUpdateVector={handleUpdateVector}
                onRemoveVector={handleRemoveVector}
              />
            )}

            {task.config.mode === 'advanced' && (
              <AdvancedFormulaPanel
                config={task.config}
                tokenIds={answer.formulaTokenIds}
                disabled={isPlaying}
                onAddToken={(tokId) =>
                  mutateAnswer((prev) => ({
                    ...prev,
                    formulaTokenIds: [...prev.formulaTokenIds, tokId],
                  }))
                }
                onRemoveAt={(index) =>
                  mutateAnswer((prev) => ({
                    ...prev,
                    formulaTokenIds: prev.formulaTokenIds.filter((_, i) => i !== index),
                  }))
                }
                onClear={() =>
                  mutateAnswer((prev) => ({ ...prev, formulaTokenIds: [] }))
                }
                onResetPreset={() =>
                  mutateAnswer((prev) => ({
                    ...prev,
                    formulaTokenIds:
                      task.config.mode === 'advanced' && task.config.presetTokens
                        ? [...task.config.presetTokens]
                        : [],
                  }))
                }
              />
            )}

            {task.config.mode === 'challenge' && (
              <ChallengeParamsPanel
                config={task.config}
                params={answer.params}
                frictionEnabled={answer.frictionEnabled}
                predictionOptionId={answer.predictionOptionId}
                disabled={isPlaying}
                onChangeParam={(key, value) =>
                  mutateAnswer((prev) => ({
                    ...prev,
                    params: { ...prev.params, [key]: value },
                  }))
                }
                onToggleFriction={(enabled) =>
                  mutateAnswer((prev) => ({ ...prev, frictionEnabled: enabled }))
                }
                onSelectPrediction={(optId) =>
                  mutateAnswer((prev) => ({ ...prev, predictionOptionId: optId }))
                }
              />
            )}

            <div className="action-bar">
              <button
                type="button"
                id="btn-run-simulation"
                className="primary-sim-btn"
                disabled={!canSimulate || isPlaying}
                onClick={handleRunSimulation}
              >
                {isPlaying ? '実験シミュレーション実行中…' : '▶ 実験する（Simulate）'}
              </button>

              {hasSimulated && !isPlaying && (
                <button
                  type="button"
                  id="btn-re-experiment"
                  className="secondary-btn"
                  onClick={handleReExperiment}
                >
                  ↺ 条件を変えて再実験
                </button>
              )}
            </div>
          </section>

          {evaluation && (
            <section
              id="evaluation-result-panel"
              className={`result-card status-${evaluation.status}`}
              aria-live="polite"
            >
              <div className="result-header">
                <span className={`result-badge ${evaluation.status}`}>
                  {evaluation.status === 'correct'
                    ? '✓ クリア'
                    : evaluation.status === 'partial'
                      ? '△ あと一歩'
                      : '✕ ズレを観察しよう'}
                </span>
                <h3>{evaluation.headline}</h3>
              </div>

              <p className="result-summary">{evaluation.summary}</p>

              <ul className="check-list">
                {evaluation.checks.map((chk) => (
                  <li key={chk.label} className={chk.passed ? 'pass' : 'fail'}>
                    <span className="chk-mark">{chk.passed ? '✓' : '✕'}</span>
                    <span>
                      <strong>{chk.label}：</strong>
                      {chk.detail}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="explanation-box">
                <div className="exp-rule">
                  <span>物理モデル・期待される関係：</span>
                  <code>{evaluation.expectedFormulaOrRule}</code>
                </div>
                <p>{evaluation.reason}</p>
                <div className="takeaway-line">ポイント：{evaluation.takeaway}</div>
              </div>

              <div className="result-footer">
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={handleReExperiment}
                >
                  ↺ 条件を変えて再実験
                </button>
                {nextDifficulty ? (
                  <button
                    type="button"
                    id="btn-next-difficulty"
                    className="next-btn"
                    onClick={() => onChangeDifficulty(nextDifficulty.id)}
                  >
                    次の難易度（{nextDifficulty.label}）へ →
                  </button>
                ) : (
                  <button
                    type="button"
                    id="btn-return-stages"
                    className="next-btn"
                    onClick={onBackToStages}
                  >
                    別のステージに挑戦 →
                  </button>
                )}
              </div>
            </section>
          )}
        </aside>
      </div>
    </main>
  );
};
