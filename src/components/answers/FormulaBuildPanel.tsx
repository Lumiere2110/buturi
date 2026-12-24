import React, { useMemo } from 'react';
import { evaluatePlayerFormula } from '../../engine/formulaEvaluator';
import type { FormulaBuildProblemConfig } from '../../types/physics';

interface FormulaBuildPanelProps {
  config: FormulaBuildProblemConfig;
  tokenIds: string[];
  disabled: boolean;
  onAddToken: (tokenId: string) => void;
  onRemoveAt: (index: number) => void;
  onClear: () => void;
  onResetPreset: () => void;
}

export const FormulaBuildPanel: React.FC<FormulaBuildPanelProps> = ({
  config,
  tokenIds,
  disabled,
  onAddToken,
  onRemoveAt,
  onClear,
  onResetPreset,
}) => {
  const tokenMap = useMemo(
    () => new Map(config.tokenBank.map((t) => [t.id, t])),
    [config.tokenBank],
  );

  const preview = useMemo(
    () => evaluatePlayerFormula(tokenIds, config),
    [tokenIds, config],
  );

  const variableTokens = config.tokenBank.filter((t) => t.category !== 'operator');
  const operatorTokens = config.tokenBank.filter((t) => t.category === 'operator');

  return (
    <div className="answer-section">
      <div className="section-label-row">
        <span className="section-label">関係式をパーツで構築（{config.positiveDirectionLabel}）</span>
        <div className="formula-mini-actions">
          <button type="button" className="mini-link-btn" disabled={disabled} onClick={onResetPreset}>
            初期形に戻す
          </button>
          <button type="button" className="mini-link-btn" disabled={disabled} onClick={onClear}>
            全消去
          </button>
        </div>
      </div>

      <div className="formula-tray" aria-label="組み立てた関係式">
        {tokenIds.length === 0 ? (
          <span className="formula-placeholder">下のパーツをクリックして式を並べてください</span>
        ) : (
          tokenIds.map((id, idx) => {
            const tok = tokenMap.get(id);
            if (!tok) return null;
            return (
              <button
                key={`${id}-${idx}`}
                type="button"
                disabled={disabled}
                className={`formula-chip placed ${tok.category}`}
                title="クリックして削除"
                onClick={() => onRemoveAt(idx)}
              >
                {tok.label}
                <span className="chip-x" aria-hidden="true">
                  ×
                </span>
              </button>
            );
          })
        )}
      </div>

      <div className={`formula-status ${preview.valid ? 'ok' : 'warn'}`}>
        {preview.valid && preview.value !== null ? (
          <>
            式の計算結果：<strong>{config.targetVariable} = {preview.value.toFixed(2)} {config.resultUnit}</strong>（この値で実験します）
          </>
        ) : (
          <span>{preview.error}</span>
        )}
      </div>

      <div className="token-bank-group">
        <div className="bank-caption">物理量・数値パーツ</div>
        <div className="token-bank">
          {variableTokens.map((tok) => (
            <button
              key={tok.id}
              type="button"
              id={`token-btn-${tok.id}`}
              disabled={disabled}
              className={`formula-chip bank ${tok.category}`}
              onClick={() => onAddToken(tok.id)}
            >
              {tok.label}
            </button>
          ))}
        </div>

        <div className="bank-caption">演算子パーツ</div>
        <div className="token-bank">
          {operatorTokens.map((tok) => (
            <button
              key={tok.id}
              type="button"
              id={`token-btn-${tok.id}`}
              disabled={disabled}
              className={`formula-chip bank ${tok.category}`}
              onClick={() => onAddToken(tok.id)}
            >
              {tok.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
