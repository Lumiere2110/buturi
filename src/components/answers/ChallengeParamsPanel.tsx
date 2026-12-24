import React from 'react';
import type { ChallengeConfig } from '../../types/physics';

interface ChallengeParamsPanelProps {
  config: ChallengeConfig;
  params: Record<string, number>;
  frictionEnabled: boolean;
  predictionOptionId: string | null;
  disabled: boolean;
  onChangeParam: (key: string, value: number) => void;
  onToggleFriction: (enabled: boolean) => void;
  onSelectPrediction: (optionId: string) => void;
}

export const ChallengeParamsPanel: React.FC<ChallengeParamsPanelProps> = ({
  config,
  params,
  frictionEnabled,
  predictionOptionId,
  disabled,
  onChangeParam,
  onToggleFriction,
  onSelectPrediction,
}) => {
  return (
    <div className="answer-section">
      <div className="section-label">1. 実験条件を設定</div>

      {config.hasFrictionToggle && (
        <div className="toggle-row">
          <span>斜面の摩擦</span>
          <button
            type="button"
            id="btn-toggle-friction"
            disabled={disabled}
            className={`pill-toggle ${frictionEnabled ? 'on' : 'off'}`}
            onClick={() => onToggleFriction(!frictionEnabled)}
          >
            {frictionEnabled ? '摩擦あり (ON)' : '摩擦なし (OFF)'}
          </button>
        </div>
      )}

      <div className="param-sliders">
        {config.controls.map((ctrl) => {
          const val = params[ctrl.key] ?? ctrl.defaultValue;
          const isMuted = ctrl.key === 'frictionMu' && config.hasFrictionToggle && !frictionEnabled;
          return (
            <div key={ctrl.key} className={`slider-row ${isMuted ? 'muted' : ''}`}>
              <label htmlFor={`param-${ctrl.key}`}>
                <span>
                  {ctrl.label} <span className="mono">({ctrl.symbol})</span>
                </span>
                <span className="mono-val">
                  {ctrl.step < 0.1 ? val.toFixed(2) : ctrl.step < 1 ? val.toFixed(1) : val}
                  {ctrl.unit ? ` ${ctrl.unit}` : ''}
                </span>
              </label>
              <input
                id={`param-${ctrl.key}`}
                type="range"
                min={ctrl.min}
                max={ctrl.max}
                step={ctrl.step}
                disabled={disabled || isMuted}
                value={val}
                onChange={(e) => onChangeParam(ctrl.key, Number(e.target.value))}
              />
            </div>
          );
        })}
      </div>

      <div className="prediction-block">
        <div className="section-label">2. 考察：{config.predictionQuestion}</div>
        <div className="choice-list compact" role="radiogroup" aria-label={config.predictionQuestion}>
          {config.predictionOptions.map((opt) => {
            const isSelected = predictionOptionId === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                id={`pred-opt-${opt.id}`}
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
