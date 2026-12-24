import React, { useEffect, useMemo, useRef, useState } from 'react';
import { PROBLEM_TYPE_META } from '../data/catalog';
import { getCourseById, getStageById } from '../data/stages';
import { evaluateProblem } from '../engine/evaluator';
import { evaluatePlayerFormula } from '../engine/formulaEvaluator';
import { getNextCourse } from '../engine/progress';
import { createInitialAnswer } from '../engine/simulation';
import type {
  CourseProgressState,
  Direction8,
  EvaluationResult,
  ForceKind,
  PlayerAnswer,
  StageId,
} from '../types/physics';
import { PhysicsCanvas } from './PhysicsCanvas';
import { ChoicePanel } from './answers/ChoicePanel';
import { ConditionPredictPanel } from './answers/ConditionPredictPanel';
import { FormulaBuildPanel } from './answers/FormulaBuildPanel';
import { NumericSimPanel } from './answers/NumericSimPanel';
import { VectorDirectionsPanel } from './answers/VectorDirectionsPanel';

interface GameplayViewProps {
  stageId: StageId;
  courseId: string;
  progress: CourseProgressState;
  onMarkProblemCleared: (problemId: string) => void;
  onMarkCourseCleared: (courseId: string) => void;
  onGoToCourse: (courseId: string) => void;
  onBackToMap: () => void;
}

export const GameplayView: React.FC<GameplayViewProps> = ({
  stageId,
  courseId,
  progress,
  onMarkProblemCleared,
  onMarkCourseCleared,
  onGoToCourse,
  onBackToMap,
}) => {
  const stage = useMemo(() => getStageById(stageId), [stageId]);
  const course = useMemo(() => getCourseById(stageId, courseId), [stageId, courseId]);
  const nextCourse = useMemo(() => getNextCourse(stage, courseId), [stage, courseId]);

  const [problemIdx, setProblemIdx] = useState(0);
  const [solvedInRun, setSolvedInRun] = useState<Set<string>>(() => new Set());
  const [courseClearedBanner, setCourseClearedBanner] = useState(false);

  const problem = course.problems[problemIdx] ?? course.problems[0];

  const [answer, setAnswer] = useState<PlayerAnswer>(() => createInitialAnswer(problem));
  const [simTime, setSimTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasSimulated, setHasSimulated] = useState(false);
  const [slowMotion, setSlowMotion] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [showReferenceVectors, setShowReferenceVectors] = useState(false);
  const [evaluation, setEvaluation] = useState<EvaluationResult | null>(null);

  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number | null>(null);

  // Reset course-level state when switching courses
  useEffect(() => {
    setProblemIdx(0);
    setSolvedInRun(new Set());
    setCourseClearedBanner(false);
  }, [stageId, courseId]);

  // Reset per-problem state when problem changes
  useEffect(() => {
    setAnswer(createInitialAnswer(problem));
    setSimTime(0);
    setIsPlaying(false);
    setHasSimulated(false);
    setShowHint(false);
    setShowReferenceVectors(false);
    setEvaluation(null);
  }, [problem]);

  const maxTime = problem.physics.durationSec;

  // Smooth requestAnimationFrame simulation loop
  useEffect(() => {
    if (!isPlaying) {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      lastFrameRef.current = null;
      return;
    }

    const tick = (now: number) => {
      if (lastFrameRef.current === null) lastFrameRef.current = now;
      const dtSec = Math.min(0.05, (now - lastFrameRef.current) / 1000);
      lastFrameRef.current = now;
      const rate = slowMotion ? 0.25 : 1.0;

      setSimTime((prev) => {
        const next = prev + dtSec * rate;
        if (next >= maxTime) {
          setIsPlaying(false);
          const result = evaluateProblem(stageId, problem, answer);
          setEvaluation(result);
          if (result.status === 'correct') {
            onMarkProblemCleared(problem.id);
            setSolvedInRun((oldSet) => {
              const updated = new Set(oldSet);
              updated.add(problem.id);
              const allDone = course.problems.every(
                (p) => updated.has(p.id) || progress.clearedProblemIds.includes(p.id),
              );
              if (allDone) {
                onMarkCourseCleared(course.id);
                setCourseClearedBanner(true);
              }
              return updated;
            });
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
  }, [
    isPlaying,
    slowMotion,
    maxTime,
    stageId,
    problem,
    answer,
    course,
    progress.clearedProblemIds,
    onMarkProblemCleared,
    onMarkCourseCleared,
  ]);

  const canSimulate = useMemo(() => {
    switch (problem.config.type) {
      case 'choice':
        return Boolean(answer.selectedOptionId);
      case 'numeric-sim':
        return answer.numericRawText.trim() !== '' && Number.isFinite(answer.numericValue);
      case 'vector-directions':
        return problem.config.slots.every((s) => Boolean(answer.vectorDirections[s.kind]));
      case 'formula-build':
        return evaluatePlayerFormula(answer.formulaTokenIds, problem.config).valid;
      case 'condition-predict':
        return Boolean(answer.conditionPredictionId);
    }
  }, [problem, answer]);

  const handleRunSimulation = () => {
    setEvaluation(null);
    setHasSimulated(true);
    setSimTime(0);
    setIsPlaying(true);
  };

  const handleReExperiment = () => {
    setIsPlaying(false);
    setSimTime(0);
    setHasSimulated(false);
    setEvaluation(null);
    setShowReferenceVectors(false);
  };

  const handleTogglePlay = () => {
    if (!hasSimulated) {
      if (canSimulate) handleRunSimulation();
      return;
    }
    if (simTime >= maxTime - 0.01) {
      setSimTime(0);
      setIsPlaying(true);
    } else {
      setIsPlaying((p) => !p);
    }
  };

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

  const typeMeta = PROBLEM_TYPE_META[problem.type];
  const hasNextProblem = problemIdx < course.problems.length - 1;

  return (
    <main className="gameplay-shell">
      <div className="gameplay-topbar">
        <div className="stage-heading">
          <button type="button" className="back-btn compact" onClick={onBackToMap}>
            ← コースマップ
          </button>
          <h1>
            {course.code}: {course.title}
          </h1>
        </div>

        <div className="difficulty-tabs" role="tablist" aria-label="コース内の問題ステップ">
          {course.problems.map((p, idx) => {
            const active = idx === problemIdx;
            const cleared =
              solvedInRun.has(p.id) || progress.clearedProblemIds.includes(p.id);
            const pMeta = PROBLEM_TYPE_META[p.type];
            return (
              <button
                key={p.id}
                type="button"
                id={`tab-problem-${idx}`}
                role="tab"
                aria-selected={active}
                className={`diff-tab ${active ? 'active' : ''}`}
                onClick={() => setProblemIdx(idx)}
              >
                <span>Q{idx + 1}</span>
                <small>{pMeta.shortLabel}</small>
                {cleared && (
                  <span className="tab-check" aria-label="クリア済">
                    ✓
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Course Clear Celebration Banner */}
      {courseClearedBanner && (
        <section id="course-clear-banner" className="course-clear-banner" aria-live="polite">
          <div className="clear-banner-text">
            <span className="clear-star">★ COURSE CLEAR!</span>
            <h2>
              {course.code}「{course.title}」をクリアしました！
            </h2>
            <p>
              {nextCourse
                ? `${nextCourse.code}「${nextCourse.title}」が解放されました！`
                : `ステージ「${stage.title}」の全コースを完全制覇しました！`}
            </p>
          </div>
          <div className="clear-banner-actions">
            {nextCourse ? (
              <button
                type="button"
                id="btn-go-next-course"
                className="next-btn"
                onClick={() => onGoToCourse(nextCourse.id)}
              >
                次のコース（{nextCourse.code}）へ進む →
              </button>
            ) : (
              <button
                type="button"
                id="btn-finish-world"
                className="next-btn"
                onClick={onBackToMap}
              >
                コースマップで達成を見る →
              </button>
            )}
          </div>
        </section>
      )}

      <div className="gameplay-grid">
        <div className="canvas-column">
          <PhysicsCanvas
            stageId={stageId}
            problem={problem}
            answer={answer}
            simTime={simTime}
            maxTime={maxTime}
            isPlaying={isPlaying}
            hasSimulated={hasSimulated}
            slowMotion={slowMotion}
            showReferenceVectors={showReferenceVectors}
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
              <span className="diff-pill" style={{ backgroundColor: typeMeta.accentColor }}>
                Q{problemIdx + 1} / {typeMeta.label}
              </span>
              <h2>{problem.title}</h2>
            </div>

            <p className="task-prompt">{problem.prompt}</p>

            <div className="conditions-strip">
              {problem.conditionsSummary.map((cond) => (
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
              {showHint && <div className="hint-box">{problem.hint}</div>}
            </div>
          </section>

          <section className="answer-card">
            {problem.config.type === 'choice' && (
              <ChoicePanel
                config={problem.config}
                selectedOptionId={answer.selectedOptionId}
                disabled={isPlaying}
                onSelect={(optId) =>
                  mutateAnswer((prev) => ({ ...prev, selectedOptionId: optId }))
                }
              />
            )}

            {problem.config.type === 'numeric-sim' && (
              <NumericSimPanel
                config={problem.config}
                value={answer.numericValue}
                rawText={answer.numericRawText}
                disabled={isPlaying}
                onChangeValue={(val, rawText) =>
                  mutateAnswer((prev) => ({
                    ...prev,
                    numericValue: val,
                    numericRawText: rawText,
                  }))
                }
              />
            )}

            {problem.config.type === 'vector-directions' && (
              <VectorDirectionsPanel
                config={problem.config}
                directions={answer.vectorDirections}
                disabled={isPlaying}
                onSetDirection={(kind: ForceKind, dir: Direction8) =>
                  mutateAnswer((prev) => ({
                    ...prev,
                    vectorDirections: { ...prev.vectorDirections, [kind]: dir },
                  }))
                }
              />
            )}

            {problem.config.type === 'formula-build' && (
              <FormulaBuildPanel
                config={problem.config}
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
                onClear={() => mutateAnswer((prev) => ({ ...prev, formulaTokenIds: [] }))}
                onResetPreset={() =>
                  mutateAnswer((prev) => ({
                    ...prev,
                    formulaTokenIds:
                      problem.config.type === 'formula-build' && problem.config.presetTokens
                        ? [...problem.config.presetTokens]
                        : [],
                  }))
                }
              />
            )}

            {problem.config.type === 'condition-predict' && (
              <ConditionPredictPanel
                config={problem.config}
                conditionValue={answer.conditionValue}
                predictionId={answer.conditionPredictionId}
                disabled={isPlaying}
                onChangeCondition={(val) =>
                  mutateAnswer((prev) => ({ ...prev, conditionValue: val }))
                }
                onSelectPrediction={(id) =>
                  mutateAnswer((prev) => ({ ...prev, conditionPredictionId: id }))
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
                  <span>物理法則・期待される関係：</span>
                  <code>{evaluation.expectedRule}</code>
                </div>
                <p>{evaluation.reason}</p>
                <div className="takeaway-line">ポイント：{evaluation.takeaway}</div>
              </div>

              <div className="result-footer">
                <button type="button" className="secondary-btn" onClick={handleReExperiment}>
                  ↺ 条件を変えて再実験
                </button>
                {hasNextProblem ? (
                  <button
                    type="button"
                    id="btn-next-problem"
                    className="next-btn"
                    onClick={() => setProblemIdx((i) => i + 1)}
                  >
                    次の問題（Q{problemIdx + 2}）へ →
                  </button>
                ) : nextCourse && courseClearedBanner ? (
                  <button
                    type="button"
                    id="btn-next-course-inline"
                    className="next-btn"
                    onClick={() => onGoToCourse(nextCourse.id)}
                  >
                    次のコース（{nextCourse.code}）へ →
                  </button>
                ) : (
                  <button type="button" className="next-btn" onClick={onBackToMap}>
                    コースマップへ戻る →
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
