import React from 'react';
import type { ChoiceProblemConfig } from '../../types/physics';

interface ChoicePanelProps {
  config: ChoiceProblemConfig;
  selectedOptionId: string | null;
  disabled: boolean;
  onSelect: (optionId: string) => void;
}

export const ChoicePanel: React.FC<ChoicePanelProps> = ({
  config,
  selectedOptionId,
  disabled,
  onSelect,
}) => {
  return (
    <div className="answer-section">
      <div className="section-label">動きの予想を選択</div>
      <div className="choice-list" role="radiogroup" aria-label="動きの予想">
        {config.options.map((opt, idx) => {
          const isSelected = selectedOptionId === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              id={`choice-opt-${opt.id}`}
              role="radio"
              aria-checked={isSelected}
              disabled={disabled}
              className={`choice-card ${isSelected ? 'selected' : ''}`}
              onClick={() => onSelect(opt.id)}
            >
              <span className="choice-badge">{String.fromCharCode(65 + idx)}</span>
              <span className="choice-body">
                <span className="choice-title">{opt.label}</span>
                <span className="choice-sub">{opt.sublabel}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
