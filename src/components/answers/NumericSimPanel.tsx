import React from 'react';
import { safeClamp } from '../../engine/vectorMath';
import type { NumericSimProblemConfig } from '../../types/physics';

interface NumericSimPanelProps {
  config: NumericSimProblemConfig;
  value: number;
  rawText: string;
  disabled: boolean;
  onChangeValue: (val: number, rawText: string) => void;
}

export const NumericSimPanel: React.FC<NumericSimPanelProps> = ({
  config,
  value,
  rawText,
  disabled,
  onChangeValue,
}) => {
  const safeVal = safeClamp(value, config.min, config.max, config.defaultValue);

  const handleStep = (delta: number) => {
    const next = safeClamp(
      Number((safeVal + delta).toFixed(3)),
      config.min,
      config.max,
      config.defaultValue,
    );
    onChangeValue(next, String(next));
  };

  const handleTextChange = (txt: string) => {
    const parsed = Number(txt);
    if (txt.trim() === '' || Number.isNaN(parsed)) {
      onChangeValue(safeVal, txt);
      return;
    }
    const clamped = safeClamp(parsed, config.min, config.max, config.defaultValue);
    onChangeValue(clamped, txt);
  };

  const handleBlur = () => {
    onChangeValue(safeVal, String(safeVal));
  };

  return (
    <div className="answer-section">
      <div className="section-label">
        数値を入力してシミュレーションへ反映（{config.inputLabel} {config.symbol}）
      </div>

      <div className="numeric-input-box">
        <button
          type="button"
          id="btn-num-dec"
          className="num-step-btn"
          disabled={disabled || safeVal <= config.min}
          onClick={() => handleStep(-config.step)}
          aria-label="値を減らす"
        >
          −
        </button>

        <div className="num-field-wrap">
          <span className="num-symbol mono">{config.symbol} =</span>
          <input
            id="input-numeric-sim"
            type="number"
            inputMode="decimal"
            step={config.step}
            min={config.min}
            max={config.max}
            disabled={disabled}
            value={rawText}
            onChange={(e) => handleTextChange(e.target.value)}
            onBlur={handleBlur}
          />
          {config.unit && <span className="num-unit mono">{config.unit}</span>}
        </div>

        <button
          type="button"
          id="btn-num-inc"
          className="num-step-btn"
          disabled={disabled || safeVal >= config.max}
          onClick={() => handleStep(config.step)}
          aria-label="値を増やす"
        >
          ＋
        </button>
      </div>

      <div className="slider-row" style={{ marginTop: 12 }}>
        <label htmlFor="slider-numeric-sim">
          <span>スライダーでも微調整可能</span>
          <span className="mono-val">
            {safeVal.toFixed(config.step < 0.1 ? 2 : 1)} {config.unit}
          </span>
        </label>
        <input
          id="slider-numeric-sim"
          type="range"
          min={config.min}
          max={config.max}
          step={config.step}
          disabled={disabled}
          value={safeVal}
          onChange={(e) => {
            const v = Number(e.target.value);
            onChangeValue(v, String(v));
          }}
        />
      </div>

      <div className="bounds-note">
        安全範囲: {config.min} 〜 {config.max} {config.unit}（範囲外・無効値は自動で安全範囲にクランプされます）
      </div>
    </div>
  );
};
