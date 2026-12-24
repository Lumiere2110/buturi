import React from 'react';
import type { ConditionPredictProblemConfig } from '../../types/physics';

interface ConditionPredictPanelProps {
  config: ConditionPredictProblemConfig;
  conditionValue: number | boolean | null;
  predictionId: string | null;
  disabled: boolean;
  onChangeCondition: (val: number | boolean) => void;
  onSelectPrediction: (id: string) => void;
}

export const ConditionPredictPanel: React.FC<ConditionPredictPanelProps> = ({
  config,
  conditionValue,
  predictionId,
  disabled,
  onChangeCondition,
  onSelectPrediction,
}) => {
  const activeVal = conditionValue ?? config.control.baselineValue;

  return (
    <div className="answer-section">
      <div className="section-label">
        1. 実験条件を切り替え（{config.control.label} {config.control.symbol}）
      </div>

      <div className="condition-toggle-group" role="group" aria-label={config.control.label}>
        {config.control.options.map((opt, idx) => {
          const isSelected = activeVal === opt.value;
          return (
            <button
              key={opt.label}
              type="button"
              id={`cond-opt-${idx}`}
              disabled={disabled}
              className={`condition-opt-btn ${isSelected ? 'selected' : ''}`}
              onClick={() => onChangeCondition(opt.value)}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      <div className="prediction-block">
        <div className="section-label">2. 予想：{config.predictionQuestion}</div>
        <div className="choice-list compact" role="radiogroup" aria-label={config.predictionQuestion}>
          {config.options.map((opt) => {
            const isSelected = predictionId === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                id={`cond-pred-${opt.id}`}
                role="radio"
                aria-checked={isSelected}
                disabled={disabled}
                className={`choice-card compact ${isSelected ? 'selected' : ''}`}
                onClick={() => onSelectPrediction(opt.id)}
              >
                <span className="radio-dot" aria-hidden="true" />
                <span className="choice-title">{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
