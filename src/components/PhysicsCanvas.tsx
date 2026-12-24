import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FORCE_COLORS } from '../data/catalog';
import {
  computeSimulationSnapshot,
  getEffectivePhysicsParams,
  rampToWorld,
} from '../engine/simulation';
import {
  clamp,
  degToRad,
  normalizeAngleDeg,
  polarToVec,
  snapAngleDeg,
  sumForceVectors,
  vecToPolar,
} from '../engine/vectorMath';
import type { ForceVector, PlayerAnswer, StageId, StageTask } from '../types/physics';

interface PhysicsCanvasProps {
  stageId: StageId;
  task: StageTask;
  answer: PlayerAnswer;
  simTime: number;
  maxTime: number;
  isPlaying: boolean;
  hasSimulated: boolean;
  slowMotion: boolean;
  showReferenceVectors: boolean;
  selectedVectorId: string | null;
  onSelectVector: (id: string | null) => void;
  onUpdateVector: (id: string, patch: Partial<Pick<ForceVector, 'angleDeg' | 'magnitude'>>) => void;
  onTogglePlay: () => void;
  onResetPlayback: () => void;
  onToggleSlowMotion: () => void;
  onScrubTime: (t: number) => void;
  onToggleReferenceVectors: () => void;
}

interface ViewportTransform {
  worldToScreen: (wx: number, wy: number) => { sx: number; sy: number };
  pixelsPerMeter: number;
  pixelsPerNewton: number;
}

function getViewport(stageId: StageId, width: number, height: number): ViewportTransform {
  if (stageId === 'inclined-plane') {
    const worldW = 7.4;
    const worldH = 5.4;
    const ppm = Math.min((width - 80) / worldW, (height - 80) / worldH);
    const originX = 56;
    const originY = height - 52;
    return {
      pixelsPerMeter: ppm,
      pixelsPerNewton: Math.max(3.6, Math.min(5.2, ppm * 0.055)),
      worldToScreen: (wx, wy) => ({
        sx: originX + wx * ppm,
        sy: originY - wy * ppm,
      }),
    };
  }
  if (stageId === 'projectile-motion') {
    const worldW = 8.4;
    const worldH = 5.8;
    const ppm = Math.min((width - 90) / worldW, (height - 76) / worldH);
    const originX = 86;
    const originY = height - 54;
    return {
      pixelsPerMeter: ppm,
      pixelsPerNewton: Math.max(5.5, Math.min(8.0, ppm * 0.09)),
      worldToScreen: (wx, wy) => ({
        sx: originX + wx * ppm,
        sy: originY - wy * ppm,
      }),
    };
  }
  // tug-of-war: x in [-4.2, 4.2], y in [-0.4, 3.0]
  const worldW = 8.4;
  const worldH = 3.8;
  const ppm = Math.min((width - 70) / worldW, (height - 70) / worldH);
  const originX = width / 2;
  const originY = height - 74;
  return {
    pixelsPerMeter: ppm,
    pixelsPerNewton: Math.max(4.0, Math.min(6.0, ppm * 0.065)),
    worldToScreen: (wx, wy) => ({
      sx: originX + wx * ppm,
      sy: originY - wy * ppm,
    }),
  };
}

function drawArrow(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  options?: {
    lineWidth?: number;
    dashed?: boolean;
    alpha?: number;
    label?: string;
    handle?: boolean;
    selected?: boolean;
  },
) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 3) return;

  const angle = Math.atan2(dy, dx);
  const headLen = Math.min(13, Math.max(8, len * 0.28));
  const lineWidth = options?.lineWidth ?? 3;

  ctx.save();
  ctx.globalAlpha = options?.alpha ?? 1;
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (options?.dashed) {
    ctx.setLineDash([6, 4]);
  }

  // Shaft
  const shaftEndX = x2 - Math.cos(angle) * (headLen * 0.65);
  const shaftEndY = y2 - Math.sin(angle) * (headLen * 0.65);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(shaftEndX, shaftEndY);
  ctx.stroke();

  // Head
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(
    x2 - headLen * Math.cos(angle - Math.PI / 6),
    y2 - headLen * Math.sin(angle - Math.PI / 6),
  );
  ctx.lineTo(
    x2 - headLen * Math.cos(angle + Math.PI / 6),
    y2 - headLen * Math.sin(angle + Math.PI / 6),
  );
  ctx.closePath();
  ctx.fill();

  // Interactive drag handle ring
  if (options?.handle) {
    ctx.beginPath();
    ctx.arc(x2, y2, options.selected ? 11 : 8.5, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = options.selected ? 3 : 2;
    ctx.strokeStyle = color;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(x2, y2, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }

  // Pill label
  if (options?.label) {
    ctx.font = '700 12px "Plus Jakarta Sans", "Noto Sans JP", sans-serif';
    const textW = ctx.measureText(options.label).width;
    const padX = 6;
    const pillW = textW + padX * 2;
    const pillH = 20;
    const offsetDist = options?.handle ? 22 : 16;
    const lx = x2 + Math.cos(angle) * offsetDist;
    const ly = y2 + Math.sin(angle) * offsetDist;

    ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(lx - pillW / 2, ly - pillH / 2, pillW, pillH, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(options.label, lx, ly + 0.5);
  }

  ctx.restore();
}

export const PhysicsCanvas: React.FC<PhysicsCanvasProps> = ({
  stageId,
  task,
  answer,
  simTime,
  maxTime,
  isPlaying,
  hasSimulated,
  slowMotion,
  showReferenceVectors,
  selectedVectorId,
  onSelectVector,
  onUpdateVector,
  onTogglePlay,
  onResetPlayback,
  onToggleSlowMotion,
  onScrubTime,
  onToggleReferenceVectors,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [size, setSize] = useState({ width: 700, height: 430 });
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [hoverId, setHoverId] = useState<string | null>(null);

  const snapshot = useMemo(
    () => computeSimulationSnapshot(stageId, task, answer, simTime, true),
    [stageId, task, answer, simTime],
  );

  const effParams = useMemo(() => getEffectivePhysicsParams(task, answer), [task, answer]);

  const canEditVectors = task.config.mode === 'intermediate' && !isPlaying && simTime < 0.01;

  // Responsive canvas observer
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      const w = Math.max(320, Math.floor(rect.width));
      const h = Math.max(340, Math.min(460, Math.floor(w * 0.62)));
      setSize({ width: w, height: h });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Compute object screen center for pointer vector dragging
  const getObjectScreenCenter = () => {
    const vp = getViewport(stageId, size.width, size.height);
    if (stageId === 'inclined-plane') {
      const rad = degToRad(effParams.rampAngleDeg);
      const lift = 0.24;
      return vp.worldToScreen(
        snapshot.x + lift * Math.sin(rad),
        snapshot.y + lift * Math.cos(rad),
      );
    }
    if (stageId === 'projectile-motion') {
      return vp.worldToScreen(snapshot.x, snapshot.y + 0.16);
    }
    return vp.worldToScreen(snapshot.x, snapshot.y + 0.32);
  };

  // Render Canvas scene
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.floor(size.width * dpr);
    canvas.height = Math.floor(size.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const { width, height } = size;
    const vp = getViewport(stageId, width, height);

    // Warm crisp lab-paper canvas background (no grid-mesh clutter; subtle engineering border & ruler)
    ctx.fillStyle = '#FCFBF8';
    ctx.fillRect(0, 0, width, height);

    // Subtle elevation band at bottom
    const floorScreenY = vp.worldToScreen(0, 0).sy;
    ctx.fillStyle = '#F2EFE9';
    ctx.fillRect(0, floorScreenY, width, height - floorScreenY);

    // Crisp floor line
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, floorScreenY);
    ctx.lineTo(width, floorScreenY);
    ctx.stroke();

    // =========================================================================
    // STAGE 1: INCLINED PLANE
    // =========================================================================
    if (stageId === 'inclined-plane') {
      const theta = effParams.rampAngleDeg;
      const rampLen = effParams.rampLength;
      const topPt = rampToWorld(0, 0, theta, rampLen);
      const botPt = rampToWorld(rampLen, 0, theta, rampLen);

      const sTop = vp.worldToScreen(topPt.x, topPt.y);
      const sBot = vp.worldToScreen(botPt.x, botPt.y);
      const sCorner = vp.worldToScreen(topPt.x, botPt.y);

      // Ramp body fill
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(sTop.sx, sTop.sy);
      ctx.lineTo(sBot.sx, sBot.sy);
      ctx.lineTo(sCorner.sx, sCorner.sy);
      ctx.closePath();
      ctx.fillStyle = effParams.frictionEnabled ? '#E7E3DA' : '#E0F2FE';
      ctx.fill();
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Surface texture line (rough amber dashes for friction, icy cyan sheen for frictionless)
      ctx.beginPath();
      ctx.moveTo(sTop.sx, sTop.sy);
      ctx.lineTo(sBot.sx, sBot.sy);
      ctx.strokeStyle = effParams.frictionEnabled ? '#B45309' : '#0284C7';
      ctx.lineWidth = effParams.frictionEnabled ? 4 : 3;
      if (effParams.frictionEnabled) {
        ctx.setLineDash([5, 5]);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // Angle arc at bottom-right corner
      const arcR = 44;
      ctx.beginPath();
      ctx.arc(sBot.sx, sBot.sy, arcR, Math.PI, Math.PI + degToRad(theta), false);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.fillStyle = '#1E293B';
      ctx.font = '700 13px "IBM Plex Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`θ = ${theta}°`, sBot.sx - arcR - 8, sBot.sy - 8);

      // Meter ticks along ramp
      for (let m = 1; m <= 5; m++) {
        const pt = rampToWorld(m, -0.14, theta, rampLen);
        const sp = vp.worldToScreen(pt.x, pt.y);
        ctx.fillStyle = '#64748B';
        ctx.font = '600 10px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`${m}m`, sp.sx, sp.sy);
      }
      ctx.restore();

      // Positive direction guide for Advanced
      if (task.config.mode === 'advanced') {
        const g1 = vp.worldToScreen(
          rampToWorld(0.6, 0.9, theta, rampLen).x,
          rampToWorld(0.6, 0.9, theta, rampLen).y,
        );
        const g2 = vp.worldToScreen(
          rampToWorld(1.8, 0.9, theta, rampLen).x,
          rampToWorld(1.8, 0.9, theta, rampLen).y,
        );
        drawArrow(ctx, g1.sx, g1.sy, g2.sx, g2.sy, '#475569', {
          lineWidth: 2,
          dashed: true,
          label: '正の向き (+)',
        });
      }

      // Draw ghost trail & ghost block (Beginner: player prediction; Inter/Adv: true reference)
      if (
        (hasSimulated || simTime > 0) &&
        task.config.mode !== 'challenge'
      ) {
        if (snapshot.ghostTrail.length > 1) {
          ctx.save();
          ctx.strokeStyle = '#64748B';
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 5]);
          ctx.beginPath();
          snapshot.ghostTrail.forEach((pt, idx) => {
            const p = vp.worldToScreen(pt.x, pt.y + 0.24);
            if (idx === 0) ctx.moveTo(p.sx, p.sy);
            else ctx.lineTo(p.sx, p.sy);
          });
          ctx.stroke();
          ctx.restore();
        }

        const gCenter = vp.worldToScreen(
          snapshot.ghostX + 0.24 * Math.sin(degToRad(theta)),
          snapshot.ghostY + 0.24 * Math.cos(degToRad(theta)),
        );
        ctx.save();
        ctx.translate(gCenter.sx, gCenter.sy);
        ctx.rotate(degToRad(theta));
        ctx.strokeStyle = '#475569';
        ctx.fillStyle = 'rgba(100, 116, 139, 0.14)';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.roundRect(-24, -18, 48, 36, 6);
        ctx.fill();
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#475569';
        ctx.font = '700 10px "Noto Sans JP", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(
          task.config.mode === 'beginner' ? '予想' : '正解',
          0,
          -24,
        );
        ctx.restore();
      }

      // Beginner pre-simulation prediction preview arrow
      if (task.config.mode === 'beginner' && !hasSimulated && answer.selectedOptionId) {
        const c = getObjectScreenCenter();
        const opt = task.config.options.find((o) => o.id === answer.selectedOptionId);
        if (opt?.ghostBehavior === 'down_slope') {
          const d = polarToVec(74, -theta);
          drawArrow(ctx, c.sx, c.sy, c.sx + d.x, c.sy - d.y, '#0E7490', {
            dashed: true,
            label: 'あなたの予想',
          });
        } else if (opt?.ghostBehavior === 'up_slope') {
          const d = polarToVec(74, 180 - theta);
          drawArrow(ctx, c.sx, c.sy, c.sx + d.x, c.sy - d.y, '#0E7490', {
            dashed: true,
            label: 'あなたの予想',
          });
        } else if (opt?.ghostBehavior === 'vertical_drop') {
          drawArrow(ctx, c.sx, c.sy, c.sx, c.sy + 74, '#0E7490', {
            dashed: true,
            label: 'あなたの予想',
          });
        } else if (opt?.ghostBehavior === 'stay') {
          ctx.save();
          ctx.strokeStyle = '#0E7490';
          ctx.lineWidth = 2;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.arc(c.sx, c.sy, 34, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = '#0E7490';
          ctx.font = '700 11px "Noto Sans JP", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('予想：静止', c.sx, c.sy - 42);
          ctx.restore();
        }
      }

      // Active block
      const blockCenter = getObjectScreenCenter();
      ctx.save();
      ctx.translate(blockCenter.sx, blockCenter.sy);
      ctx.rotate(degToRad(theta));

      if (snapshot.sankThroughSurface && simTime > 0.05) {
        ctx.fillStyle = 'rgba(217, 72, 59, 0.18)';
        ctx.beginPath();
        ctx.arc(0, 0, 38, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = '#1E293B';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-24, -18, 48, 36, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#F8FAFC';
      ctx.font = '700 11px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${effParams.mass.toFixed(1)}kg`, 0, 0);
      ctx.restore();

      // Challenge mode live force balance indicator bar (top-right inside canvas)
      if (task.config.mode === 'challenge') {
        const rad = degToRad(theta);
        const mgSin = effParams.mass * effParams.gravity * Math.sin(rad);
        const maxF = effParams.frictionEnabled
          ? effParams.frictionMu * effParams.mass * effParams.gravity * Math.cos(rad)
          : 0;
        const boxW = 215;
        const boxH = 82;
        const bx = width - boxW - 14;
        const by = 14;

        ctx.save();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(bx, by, boxW, boxH, 10);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#334155';
        ctx.font = '700 11px "Noto Sans JP", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('斜面方向の力の比較', bx + 12, by + 18);

        const maxScale = Math.max(25, mgSin, maxF);
        const barMaxW = 112;

        // mg sinθ bar
        ctx.fillStyle = FORCE_COLORS.gravity;
        ctx.font = '600 10px "IBM Plex Mono", monospace';
        ctx.fillText(`mg sinθ ${mgSin.toFixed(1)}N`, bx + 12, by + 39);
        ctx.fillStyle = '#F1F5F9';
        ctx.fillRect(bx + 92, by + 31, barMaxW, 10);
        ctx.fillStyle = FORCE_COLORS.gravity;
        ctx.fillRect(bx + 92, by + 31, (mgSin / maxScale) * barMaxW, 10);

        // μN bar
        ctx.fillStyle = FORCE_COLORS.friction;
        ctx.fillText(`最大摩擦 ${maxF.toFixed(1)}N`, bx + 12, by + 58);
        ctx.fillStyle = '#F1F5F9';
        ctx.fillRect(bx + 92, by + 50, barMaxW, 10);
        ctx.fillStyle = FORCE_COLORS.friction;
        ctx.fillRect(bx + 92, by + 50, (maxF / maxScale) * barMaxW, 10);

        const stays = mgSin <= maxF + 1e-6;
        ctx.fillStyle = stays ? '#059669' : '#D9483B';
        ctx.font = '700 10px "Noto Sans JP", sans-serif';
        ctx.fillText(stays ? '判定状態：静止（つり合い）' : '判定状態：滑り出す', bx + 12, by + 74);
        ctx.restore();
      }
    }

    // =========================================================================
    // STAGE 2: PROJECTILE MOTION
    // =========================================================================
    if (stageId === 'projectile-motion') {
      const h = effParams.launchHeight;
      const v0 = effParams.launchSpeed;
      const platTop = vp.worldToScreen(0, h);
      const platFloor = vp.worldToScreen(0, 0);

      // Launch table
      ctx.fillStyle = '#CBD5E1';
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 2;
      ctx.fillRect(14, platTop.sy, platTop.sx - 14, platFloor.sy - platTop.sy);
      ctx.strokeRect(14, platTop.sy, platTop.sx - 14, platFloor.sy - platTop.sy);

      // Height dimension label
      ctx.fillStyle = '#334155';
      ctx.font = '700 12px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`h = ${h.toFixed(1)}m`, (14 + platTop.sx) / 2, (platTop.sy + platFloor.sy) / 2);

      // Distance scale ticks
      for (let m = 0; m <= 7; m++) {
        const pt = vp.worldToScreen(m, 0);
        ctx.strokeStyle = '#94A3B8';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(pt.sx, pt.sy);
        ctx.lineTo(pt.sx, pt.sy + 7);
        ctx.stroke();

        ctx.fillStyle = '#475569';
        ctx.font = '600 11px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`${m}m`, pt.sx, pt.sy + 21);
      }

      // Target landing zone
      const tMin = task.physics.targetMin ?? 3.6;
      const tMax = task.physics.targetMax ?? 4.4;
      const tzLeft = vp.worldToScreen(tMin, 0);
      const tzRight = vp.worldToScreen(tMax, 0);
      ctx.save();
      ctx.fillStyle = 'rgba(5, 150, 105, 0.2)';
      ctx.strokeStyle = '#059669';
      ctx.lineWidth = 2;
      ctx.fillRect(tzLeft.sx, tzLeft.sy - 12, tzRight.sx - tzLeft.sx, 12);
      ctx.strokeRect(tzLeft.sx, tzLeft.sy - 12, tzRight.sx - tzLeft.sx, 12);
      ctx.fillStyle = '#047857';
      ctx.font = '700 11px "Noto Sans JP", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('目標ターゲット', (tzLeft.sx + tzRight.sx) / 2, tzLeft.sy - 18);
      ctx.restore();

      // Ghost trail (strobe dots)
      if ((hasSimulated || simTime > 0) && task.config.mode !== 'challenge') {
        ctx.save();
        ctx.strokeStyle = '#64748B';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        snapshot.ghostTrail.forEach((pt, idx) => {
          const sp = vp.worldToScreen(pt.x, pt.y + 0.16);
          if (idx === 0) ctx.moveTo(sp.sx, sp.sy);
          else ctx.lineTo(sp.sx, sp.sy);
        });
        ctx.stroke();
        ctx.setLineDash([]);

        const gc = vp.worldToScreen(snapshot.ghostX, snapshot.ghostY + 0.16);
        ctx.fillStyle = 'rgba(100, 116, 139, 0.22)';
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(gc.sx, gc.sy, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#475569';
        ctx.font = '700 10px "Noto Sans JP", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(task.config.mode === 'beginner' ? '予想' : '正解', gc.sx, gc.sy - 16);
        ctx.restore();
      }

      // Active ball strobe trail
      if (snapshot.trail.length > 1) {
        ctx.save();
        ctx.strokeStyle = 'rgba(2, 132, 199, 0.45)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        snapshot.trail.forEach((pt, idx) => {
          const sp = vp.worldToScreen(pt.x, pt.y + 0.16);
          if (idx === 0) ctx.moveTo(sp.sx, sp.sy);
          else ctx.lineTo(sp.sx, sp.sy);
        });
        ctx.stroke();

        snapshot.trail.forEach((pt, idx) => {
          if (idx === snapshot.trail.length - 1) return;
          const sp = vp.worldToScreen(pt.x, pt.y + 0.16);
          ctx.fillStyle = 'rgba(2, 132, 199, 0.35)';
          ctx.beginPath();
          ctx.arc(sp.sx, sp.sy, 4, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.restore();
      }

      // Initial velocity indicator arrow at t = 0
      if (simTime < 0.05) {
        const c = getObjectScreenCenter();
        drawArrow(ctx, c.sx, c.sy, c.sx + v0 * 11, c.sy, FORCE_COLORS.velocity, {
          dashed: true,
          lineWidth: 2.5,
          label: `初速度 v₀=${v0.toFixed(1)}m/s`,
        });
      }

      // Active ball
      const bc = getObjectScreenCenter();
      ctx.save();
      ctx.fillStyle = '#0284C7';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(bc.sx, bc.sy, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 9px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${effParams.mass.toFixed(1)}`, bc.sx, bc.sy + 0.5);
      ctx.restore();
    }

    // =========================================================================
    // STAGE 3: TUG OF WAR
    // =========================================================================
    if (stageId === 'tug-of-war') {
      // Scale ticks -3m to +3m
      for (let m = -3; m <= 3; m++) {
        const pt = vp.worldToScreen(m, 0);
        ctx.strokeStyle = m === 0 ? '#334155' : '#94A3B8';
        ctx.lineWidth = m === 0 ? 2 : 1.3;
        ctx.beginPath();
        ctx.moveTo(pt.sx, pt.sy - (m === 0 ? 8 : 0));
        ctx.lineTo(pt.sx, pt.sy + 8);
        ctx.stroke();

        ctx.fillStyle = '#475569';
        ctx.font = '600 11px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`${m > 0 ? `+${m}` : m}m`, pt.sx, pt.sy + 23);
      }

      // Target zone (for Intermediate, Advanced, Challenge)
      if (task.physics.targetMin !== undefined && task.physics.targetMax !== undefined) {
        const zl = vp.worldToScreen(task.physics.targetMin, 0);
        const zr = vp.worldToScreen(task.physics.targetMax, 0);
        ctx.save();
        ctx.fillStyle = 'rgba(5, 150, 105, 0.16)';
        ctx.strokeStyle = '#059669';
        ctx.lineWidth = 2;
        ctx.fillRect(zl.sx, zl.sy - 68, zr.sx - zl.sx, 68);
        ctx.strokeRect(zl.sx, zl.sy - 68, zr.sx - zl.sx, 68);
        ctx.fillStyle = '#047857';
        ctx.font = '700 11px "Noto Sans JP", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('目標ゾーン', (zl.sx + zr.sx) / 2, zl.sy - 76);
        ctx.restore();
      }

      // Ghost cart
      if ((hasSimulated || simTime > 0) && task.config.mode !== 'challenge') {
        const gc = vp.worldToScreen(snapshot.ghostX, snapshot.ghostY + 0.32);
        ctx.save();
        ctx.strokeStyle = '#475569';
        ctx.fillStyle = 'rgba(100, 116, 139, 0.15)';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.roundRect(gc.sx - 34, gc.sy - 20, 68, 36, 7);
        ctx.fill();
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#475569';
        ctx.font = '700 10px "Noto Sans JP", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(task.config.mode === 'beginner' ? '予想' : '正解', gc.sx, gc.sy - 28);
        ctx.restore();
      }

      // Active cart + ropes
      const cc = getObjectScreenCenter();
      // Left & right ropes
      ctx.save();
      ctx.strokeStyle = '#A16207';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(22, cc.sy);
      ctx.lineTo(cc.sx - 34, cc.sy);
      ctx.moveTo(cc.sx + 34, cc.sy);
      ctx.lineTo(width - 22, cc.sy);
      ctx.stroke();

      // Cart body
      ctx.fillStyle = '#1E293B';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(cc.sx - 34, cc.sy - 20, 68, 36, 7);
      ctx.fill();
      ctx.stroke();

      // Wheels
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.arc(cc.sx - 20, cc.sy + 20, 7, 0, Math.PI * 2);
      ctx.arc(cc.sx + 20, cc.sy + 20, 7, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#F8FAFC';
      ctx.font = '700 12px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${effParams.mass.toFixed(1)} kg`, cc.sx, cc.sy - 1);
      ctx.restore();

      // Velocity arrow above cart while moving
      if (Math.abs(snapshot.vx) > 0.15) {
        drawArrow(ctx, cc.sx, cc.sy - 36, cc.sx + snapshot.vx * 18, cc.sy - 36, FORCE_COLORS.velocity, {
          lineWidth: 2.5,
          label: `v = ${snapshot.vx.toFixed(1)} m/s`,
        });
      }
    }

    // =========================================================================
    // FORCE VECTORS OVERLAY
    // =========================================================================
    const center = getObjectScreenCenter();
    const shouldShowVectors =
      task.config.mode === 'intermediate' ||
      hasSimulated ||
      simTime > 0 ||
      task.config.mode === 'challenge';

    if (shouldShowVectors) {
      // Optional reference overlay (after simulation in Intermediate mode)
      if (
        showReferenceVectors &&
        hasSimulated &&
        task.config.mode === 'intermediate'
      ) {
        for (const rv of task.config.referenceVectors) {
          const d = polarToVec(rv.magnitude * vp.pixelsPerNewton, rv.angleDeg);
          drawArrow(ctx, center.sx, center.sy, center.sx + d.x, center.sy - d.y, rv.color, {
            lineWidth: 2.5,
            dashed: true,
            alpha: 0.55,
            label: `正解 ${rv.symbol}`,
          });
        }
      }

      // Draw active vectors
      const vectorsToDraw =
        task.config.mode === 'intermediate'
          ? [...task.config.fixedVectors, ...answer.vectors]
          : snapshot.activeForces;

      for (const vec of vectorsToDraw) {
        const d = polarToVec(vec.magnitude * vp.pixelsPerNewton, vec.angleDeg);
        const isEditable = canEditVectors && !vec.fixed;
        const isSelected = vec.id === selectedVectorId || vec.id === draggingId || vec.id === hoverId;
        drawArrow(ctx, center.sx, center.sy, center.sx + d.x, center.sy - d.y, vec.color, {
          lineWidth: isSelected ? 4 : 3,
          handle: isEditable,
          selected: isSelected,
          label: `${vec.symbol} ${vec.magnitude.toFixed(0)}N`,
        });
      }

      // Draw Net Force vector when meaningful
      const net = sumForceVectors(vectorsToDraw);
      if (net.magnitude > 0.6 && (task.config.mode === 'intermediate' || hasSimulated)) {
        const nd = polarToVec(net.magnitude * vp.pixelsPerNewton, net.angleDeg);
        drawArrow(ctx, center.sx, center.sy, center.sx + nd.x, center.sy - nd.y, FORCE_COLORS.netForce, {
          lineWidth: 3.5,
          dashed: true,
          alpha: 0.92,
          label: `合力 ${net.magnitude.toFixed(1)}N`,
        });
      }
    }

    // Visual warning badge on canvas when wrong hypothesis causes unphysical event
    if (simTime > 0.08 && (snapshot.sankThroughSurface || snapshot.liftedOffSurface)) {
      const msg = snapshot.sankThroughSurface
        ? '斜面にめり込んでいます！（垂直抗力が不足）'
        : '面から浮き上がっています！（上向きの力が過大）';
      ctx.save();
      ctx.fillStyle = 'rgba(217, 72, 59, 0.94)';
      ctx.beginPath();
      ctx.roundRect(14, 14, 300, 32, 8);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 12px "Noto Sans JP", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(msg, 26, 30);
      ctx.restore();
    }
  }, [
    size,
    stageId,
    task,
    answer,
    snapshot,
    effParams,
    simTime,
    hasSimulated,
    canEditVectors,
    showReferenceVectors,
    selectedVectorId,
    draggingId,
    hoverId,
  ]);

  // Pointer handlers for interactive vector arrowhead dragging
  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      px: e.clientX - rect.left,
      py: e.clientY - rect.top,
    };
  };

  const findHitVector = (px: number, py: number): ForceVector | null => {
    if (!canEditVectors) return null;
    const vp = getViewport(stageId, size.width, size.height);
    const center = getObjectScreenCenter();
    let best: ForceVector | null = null;
    let bestDist = 30;
    for (const vec of answer.vectors) {
      if (vec.fixed) continue;
      const d = polarToVec(vec.magnitude * vp.pixelsPerNewton, vec.angleDeg);
      const tipX = center.sx + d.x;
      const tipY = center.sy - d.y;
      const dist = Math.hypot(px - tipX, py - tipY);
      if (dist < bestDist) {
        bestDist = dist;
        best = vec;
      }
    }
    return best;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!canEditVectors) return;
    const { px, py } = getCanvasPoint(e);
    const hit = findHitVector(px, py);
    if (hit) {
      e.currentTarget.setPointerCapture(e.pointerId);
      setDraggingId(hit.id);
      onSelectVector(hit.id);
    } else {
      onSelectVector(null);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!canEditVectors) return;
    const { px, py } = getCanvasPoint(e);

    if (!draggingId) {
      const hit = findHitVector(px, py);
      setHoverId(hit ? hit.id : null);
      return;
    }

    const vp = getViewport(stageId, size.width, size.height);
    const center = getObjectScreenCenter();
    const dx = px - center.sx;
    const dy = -(py - center.sy); // math +y is up

    const { magnitude: rawPx, angleDeg: rawAngle } = vecToPolar(dx, dy);
    const theta = effParams.rampAngleDeg;
    const snapAngles =
      stageId === 'inclined-plane'
        ? [0, 90, 180, -90, -theta, 90 - theta, 180 - theta, -90 - theta]
        : [0, 90, 180, -90, 45, 135, -45, -135];

    const snappedAngle = snapAngleDeg(normalizeAngleDeg(rawAngle), snapAngles, 7);
    const maxMag =
      task.config.mode === 'intermediate'
        ? (task.config.palette.find((p) =>
            answer.vectors.find((v) => v.id === draggingId)?.kind === p.kind,
          )?.maxMagnitude ?? 30)
        : 30;
    const newMag = clamp(Math.round((rawPx / vp.pixelsPerNewton) * 2) / 2, 1, maxMag);

    onUpdateVector(draggingId, {
      angleDeg: snappedAngle,
      magnitude: newMag,
    });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (draggingId) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore if pointer already released
      }
      setDraggingId(null);
    }
  };

  const netMag = Math.hypot(snapshot.netFx, snapshot.netFy);

  return (
    <section className="canvas-panel" aria-label="2D物理シミュレーションキャンバス">
      <div className="canvas-header">
        <div className="canvas-legend">
          <span className="legend-item">
            <span className="legend-dot solid" />
            {task.config.mode === 'beginner' ? '実際の動き' : '実験結果（あなたのモデル）'}
          </span>
          {task.config.mode !== 'challenge' && (
            <span className="legend-item">
              <span className="legend-dot dashed" />
              {task.config.mode === 'beginner' ? 'あなたの予想' : '正しい物理軌道'}
            </span>
          )}
        </div>

        <div className="telemetry-strip" aria-live="polite">
          <span className="telemetry-chip">
            <em>t</em> {snapshot.t.toFixed(2)} s
          </span>
          <span className="telemetry-chip">
            <em>v</em> {snapshot.speed.toFixed(1)} m/s
          </span>
          <span className="telemetry-chip">
            <em>F_net</em> {netMag.toFixed(1)} N
          </span>
        </div>
      </div>

      <div
        ref={containerRef}
        className={`canvas-stage-wrap ${canEditVectors ? 'editable' : ''} ${
          hoverId || draggingId ? 'grabbing-ready' : ''
        }`}
      >
        <canvas
          ref={canvasRef}
          id="physics-simulation-canvas"
          style={{ width: size.width, height: size.height }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        />

        {canEditVectors && answer.vectors.length > 0 && (
          <div className="canvas-tip-pill">
            矢印の丸ハンドルをドラッグして向きと大きさを調整できます
          </div>
        )}
      </div>

      <div className="canvas-controls">
        <div className="playback-buttons">
          <button
            type="button"
            id="btn-canvas-play-pause"
            className="ctrl-btn"
            onClick={onTogglePlay}
            title={isPlaying ? '一時停止' : '再生'}
          >
            {isPlaying ? '⏸ 一時停止' : '▶ 再生'}
          </button>
          <button
            type="button"
            id="btn-canvas-reset"
            className="ctrl-btn"
            onClick={onResetPlayback}
            title="t = 0 に戻す"
          >
            ↺ 最初へ
          </button>
          <button
            type="button"
            id="btn-canvas-slow"
            className={`ctrl-btn ${slowMotion ? 'active' : ''}`}
            onClick={onToggleSlowMotion}
            aria-pressed={slowMotion}
          >
            🐢 スロー {slowMotion ? 'ON (0.25x)' : 'OFF'}
          </button>
        </div>

        <div className="scrubber-wrap">
          <input
            type="range"
            id="input-sim-scrubber"
            aria-label="シミュレーション時間"
            min={0}
            max={maxTime}
            step={0.01}
            value={Math.min(simTime, maxTime)}
            onChange={(e) => onScrubTime(Number(e.target.value))}
          />
        </div>

        {hasSimulated && task.config.mode === 'intermediate' && (
          <button
            type="button"
            id="btn-toggle-ref-vectors"
            className={`ctrl-btn ${showReferenceVectors ? 'active' : ''}`}
            onClick={onToggleReferenceVectors}
          >
            {showReferenceVectors ? '✓ 正解ベクトル表示中' : '正解ベクトルを重ねる'}
          </button>
        )}
      </div>
    </section>
  );
};
