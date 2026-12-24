import React from 'react';
import type { ForceVector, IntermediateConfig, StageId, VectorPaletteItem } from '../../types/physics';

interface IntermediateVectorPanelProps {
  stageId: StageId;
  config: IntermediateConfig;
  vectors: ForceVector[];
  selectedVectorId: string | null;
  disabled: boolean;
  onTogglePaletteItem: (item: VectorPaletteItem) => void;
  onSelectVector: (id: string | null) => void;
  onUpdateVector: (id: string, patch: Partial<Pick<ForceVector, 'angleDeg' | 'magnitude'>>) => void;
  onRemoveVector: (id: string) => void;
}

export const IntermediateVectorPanel: React.FC<IntermediateVectorPanelProps> = ({
  stageId,
  config,
  vectors,
  selectedVectorId,
  disabled,
  onTogglePaletteItem,
  onSelectVector,
  onUpdateVector,
  onRemoveVector,
}) => {
  const activeVector =
    vectors.find((v) => v.id === selectedVectorId) ?? vectors[vectors.length - 1] ?? null;

  const anglePresets =
    stageId === 'inclined-plane'
      ? [
          { label: '真下 -90°', deg: -90 },
          { label: '斜面垂直 60°', deg: 60 },
          { label: '斜面上 150°', deg: 150 },
          { label: '斜面下 -30°', deg: -30 },
          { label: '真上 90°', deg: 90 },
        ]
      : [
          { label: '右 0°', deg: 0 },
          { label: '上 90°', deg: 90 },
          { label: '左 180°', deg: 180 },
          { label: '下 -90°', deg: -90 },
        ];

  const activePaletteMeta = activeVector
    ? config.palette.find((p) => p.kind === activeVector.kind)
    : null;

  return (
    <div className="answer-section">
      <div className="section-label">1. 力の矢印をキャンバスに追加・削除</div>
      <div className="vector-palette">
        {config.palette.map((item) => {
          const placed = vectors.find((v) => v.kind === item.kind);
          return (
            <button
              key={item.kind}
              type="button"
              id={`palette-vec-${item.kind}`}
              disabled={disabled}
              className={`palette-btn ${placed ? 'placed' : ''}`}
              onClick={() => onTogglePaletteItem(item)}
            >
              <span className="palette-swatch" style={{ backgroundColor: item.color }} />
              <span className="palette-text">
                <strong>
                  {item.label} <span className="mono">({item.symbol})</span>
                </strong>
                <small>{item.description}</small>
              </span>
              <span className="palette-action">{placed ? '配置済 ✓' : '＋ 配置'}</span>
            </button>
          );
        })}
      </div>

      {vectors.length > 0 && (
        <div className="vector-inspector">
          <div className="section-label">2. 選択中の矢印を調整（キャンバス直接ドラッグ可）</div>
          <div className="placed-tabs">
            {vectors.map((v) => (
              <button
                key={v.id}
                type="button"
                className={`placed-tab ${activeVector?.id === v.id ? 'active' : ''}`}
                style={{
                  borderColor: activeVector?.id === v.id ? v.color : undefined,
                  color: activeVector?.id === v.id ? v.color : undefined,
                }}
                onClick={() => onSelectVector(v.id)}
              >
                <span className="dot" style={{ backgroundColor: v.color }} />
                {v.label} ({v.symbol})
              </button>
            ))}
          </div>

          {activeVector && (
            <div className="inspector-controls">
              <div className="slider-row">
                <label htmlFor="vec-angle-slider">
                  向き（角度）
                  <span className="mono-val">{Math.round(activeVector.angleDeg)}°</span>
                </label>
                <input
                  id="vec-angle-slider"
                  type="range"
                  min={-180}
                  max={180}
                  step={5}
                  disabled={disabled}
                  value={Math.round(activeVector.angleDeg)}
                  onChange={(e) =>
                    onUpdateVector(activeVector.id, { angleDeg: Number(e.target.value) })
                  }
                />
                <div className="preset-chips">
                  {anglePresets.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      disabled={disabled}
                      className={`preset-chip ${
                        Math.abs(activeVector.angleDeg - preset.deg) < 2 ? 'active' : ''
                      }`}
                      onClick={() => onUpdateVector(activeVector.id, { angleDeg: preset.deg })}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="slider-row">
                <label htmlFor="vec-mag-slider">
                  大きさ
                  <span className="mono-val">{activeVector.magnitude.toFixed(1)} N</span>
                </label>
                <input
                  id="vec-mag-slider"
                  type="range"
                  min={1}
                  max={activePaletteMeta?.maxMagnitude ?? 30}
                  step={0.5}
                  disabled={disabled}
                  value={activeVector.magnitude}
                  onChange={(e) =>
                    onUpdateVector(activeVector.id, { magnitude: Number(e.target.value) })
                  }
                />
              </div>

              <button
                type="button"
                className="text-danger-btn"
                disabled={disabled}
                onClick={() => onRemoveVector(activeVector.id)}
              >
                この矢印を削除
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
