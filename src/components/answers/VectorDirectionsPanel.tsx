import React, { useEffect, useState } from 'react';
import { DIRECTION_LABELS } from '../../data/catalog';
import type {
  Direction8,
  ForceKind,
  VectorDirectionsProblemConfig,
} from '../../types/physics';

interface VectorDirectionsPanelProps {
  config: VectorDirectionsProblemConfig;
  directions: Partial<Record<ForceKind, Direction8>>;
  disabled: boolean;
  onSetDirection: (kind: ForceKind, dir: Direction8) => void;
}

const COMPASS_GRID: Direction8[] = [
  'up-left',
  'up',
  'up-right',
  'left',
  'none',
  'right',
  'down-left',
  'down',
  'down-right',
];

export const VectorDirectionsPanel: React.FC<VectorDirectionsPanelProps> = ({
  config,
  directions,
  disabled,
  onSetDirection,
}) => {
  const [activeKind, setActiveKind] = useState<ForceKind>(config.slots[0].kind);

  useEffect(() => {
    if (!config.slots.some((s) => s.kind === activeKind)) {
      setActiveKind(config.slots[0].kind);
    }
  }, [config.slots, activeKind]);

  const activeSlot = config.slots.find((s) => s.kind === activeKind) ?? config.slots[0];
  const currentDir = directions[activeSlot.kind];

  const getDirText = (dir: Direction8 | undefined) => {
    if (!dir) return '未指定';
    const meta = DIRECTION_LABELS[dir];
    if (config.useSlopeAlignedDiagonals && meta.slopeLabel) {
      return `${meta.arrow} ${meta.slopeLabel}`;
    }
    return `${meta.arrow} ${meta.label}`;
  };

  const handleChooseDir = (dir: Direction8) => {
    onSetDirection(activeSlot.kind, dir);
    // Auto-advance to the next unassigned force for smooth UX
    const nextUnassigned = config.slots.find(
      (s) => s.kind !== activeSlot.kind && !directions[s.kind],
    );
    if (nextUnassigned) {
      setActiveKind(nextUnassigned.kind);
    }
  };

  return (
    <div className="answer-section">
      <div className="section-label">1. 向きを指定する力を選択（すべて指定してください）</div>
      <div className="force-slot-list">
        {config.slots.map((slot) => {
          const isSelected = slot.kind === activeSlot.kind;
          const assigned = directions[slot.kind];
          return (
            <button
              key={slot.kind}
              type="button"
              id={`force-slot-${slot.kind}`}
              disabled={disabled}
              className={`force-slot-btn ${isSelected ? 'active' : ''} ${assigned ? 'assigned' : ''}`}
              onClick={() => setActiveKind(slot.kind)}
            >
              <span className="palette-swatch" style={{ backgroundColor: slot.color }} />
              <span className="slot-name">
                <strong>
                  {slot.label} <span className="mono">({slot.symbol})</span>
                </strong>
              </span>
              <span className={`slot-dir-pill ${assigned ? 'set' : ''}`}>
                {getDirText(assigned)}
              </span>
            </button>
          );
        })}
      </div>

      <div className="compass-panel">
        <div className="section-label">
          2. 「<span style={{ color: activeSlot.color }}>{activeSlot.label} ({activeSlot.symbol})</span>」の向きを選択
        </div>

        <div className="compass-grid" role="group" aria-label={`${activeSlot.label}の方向選択`}>
          {COMPASS_GRID.map((dir) => {
            const meta = DIRECTION_LABELS[dir];
            const isSelected = currentDir === dir;
            const sub =
              config.useSlopeAlignedDiagonals && dir === 'up-right'
                ? '斜面垂直'
                : config.useSlopeAlignedDiagonals && dir === 'up-left'
                  ? '斜面上'
                  : config.useSlopeAlignedDiagonals && dir === 'down-right'
                    ? '斜面下'
                    : meta.label;
            return (
              <button
                key={dir}
                type="button"
                id={`dir-btn-${dir}`}
                disabled={disabled}
                className={`compass-btn ${dir === 'none' ? 'none-btn' : ''} ${
                  isSelected ? 'selected' : ''
                }`}
                style={
                  isSelected
                    ? {
                        borderColor: activeSlot.color,
                        backgroundColor: dir === 'none' ? '#334155' : activeSlot.color,
                        color: '#ffffff',
                      }
                    : undefined
                }
                onClick={() => handleChooseDir(dir)}
              >
                <span className="compass-arrow">{meta.arrow}</span>
                <span className="compass-label">{sub}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
