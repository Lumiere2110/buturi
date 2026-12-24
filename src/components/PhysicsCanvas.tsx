import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FORCE_COLORS } from '../data/catalog';
import {
  buildExpectedVectors,
  computeSimulationSnapshot,
  getSanitizedNumericInput,
  rampToWorld,
} from '../engine/simulation';
import { degToRad, polarToVec, sumRenderedForces } from '../engine/vectorMath';
import type { PlayerAnswer, ProblemDefinition, StageId } from '../types/physics';

interface PhysicsCanvasProps {
  stageId: StageId;
  problem: ProblemDefinition;
  answer: PlayerAnswer;
  simTime: number;
  maxTime: number;
  isPlaying: boolean;
  hasSimulated: boolean;
  slowMotion: boolean;
  showReferenceVectors: boolean;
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
    const worldW = 7.8;
    const worldH = 5.4;
    const ppm = Math.min((width - 72) / worldW, (height - 72) / worldH);
    const originX = 48;
    const originY = height - 48;
    return {
      pixelsPerMeter: ppm,
      pixelsPerNewton: Math.max(3.3, Math.min(4.8, ppm * 0.052)),
      worldToScreen: (wx, wy) => ({
        sx: originX + wx * ppm,
        sy: originY - wy * ppm,
      }),
    };
  }
  if (stageId === 'projectile-motion') {
    const worldW = 8.4;
    const worldH = 5.8;
    const ppm = Math.min((width - 84) / worldW, (height - 72) / worldH);
    const originX = 82;
    const originY = height - 52;
    return {
      pixelsPerMeter: ppm,
      pixelsPerNewton: Math.max(5.2, Math.min(7.5, ppm * 0.085)),
      worldToScreen: (wx, wy) => ({
        sx: originX + wx * ppm,
        sy: originY - wy * ppm,
      }),
    };
  }
  // pulley-tension
  const worldW = 6.4;
  const worldH = 5.4;
  const ppm = Math.min((width - 70) / worldW, (height - 60) / worldH);
  const originX = width / 2;
  const originY = height - 44;
  return {
    pixelsPerMeter: ppm,
    pixelsPerNewton: Math.max(2.1, Math.min(3.1, ppm * 0.036)),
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
  },
) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 4) return;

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
  if (options?.dashed) ctx.setLineDash([6, 4]);

  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2 - Math.cos(angle) * (headLen * 0.65), y2 - Math.sin(angle) * (headLen * 0.65));
  ctx.stroke();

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

  if (options?.label) {
    ctx.font = '700 11.5px "IBM Plex Mono", "Noto Sans JP", sans-serif';
    const textW = ctx.measureText(options.label).width;
    const pillW = textW + 12;
    const pillH = 20;
    const rawLx = x2 + Math.cos(angle) * 18;
    const rawLy = y2 + Math.sin(angle) * 18;
    const dpr = window.devicePixelRatio || 1;
    const maxW = ctx.canvas.width / dpr;
    const maxH = ctx.canvas.height / dpr;
    const lx = Math.max(pillW / 2 + 8, Math.min(maxW - pillW / 2 - 8, rawLx));
    const ly = Math.max(pillH / 2 + 8, Math.min(maxH - pillH / 2 - 8, rawLy));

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

function drawPulleyWheel(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  angleRad: number,
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angleRad);

  ctx.fillStyle = '#E2E8F0';
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Spokes so rotation is unmistakable
  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 1.8;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * (radius - 3), Math.sin(a) * (radius - 3));
    ctx.lineTo(-Math.cos(a) * (radius - 3), -Math.sin(a) * (radius - 3));
    ctx.stroke();
  }

  ctx.fillStyle = '#1E293B';
  ctx.beginPath();
  ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export const PhysicsCanvas: React.FC<PhysicsCanvasProps> = ({
  stageId,
  problem,
  answer,
  simTime,
  maxTime,
  isPlaying,
  hasSimulated,
  slowMotion,
  showReferenceVectors,
  onTogglePlay,
  onResetPlayback,
  onToggleSlowMotion,
  onScrubTime,
  onToggleReferenceVectors,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [size, setSize] = useState({ width: 700, height: 430 });

  const snapshot = useMemo(
    () => computeSimulationSnapshot(stageId, problem, answer, simTime, true),
    [stageId, problem, answer, simTime],
  );

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      const w = Math.max(320, Math.floor(rect.width));
      const h = Math.max(340, Math.min(450, Math.floor(w * 0.62)));
      setSize({ width: w, height: h });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Derive active display parameters for labels & geometry
  const displayRampAngle =
    problem.config.type === 'condition-predict' && problem.config.control.key === 'rampAngleDeg'
      ? Number(answer.conditionValue ?? problem.config.control.baselineValue)
      : (problem.physics.rampAngleDeg ?? 30);

  const displayFrictionOn =
    problem.config.type === 'condition-predict' && problem.config.control.key === 'frictionEnabled'
      ? Boolean(answer.conditionValue ?? problem.config.control.baselineValue)
      : problem.config.type === 'numeric-sim' && problem.config.inputKey === 'mu'
        ? getSanitizedNumericInput(problem, answer) > 0
        : (problem.physics.frictionEnabled ?? (problem.physics.frictionMu ?? 0) > 0);

  const displayMass1 =
    problem.config.type === 'condition-predict' && problem.config.control.key === 'mass'
      ? Number(answer.conditionValue ?? problem.physics.mass)
      : problem.physics.mass;

  const displayMass2 =
    problem.config.type === 'numeric-sim' && problem.config.inputKey === 'm2'
      ? getSanitizedNumericInput(problem, answer)
      : problem.config.type === 'condition-predict' && problem.config.control.key === 'mass2'
        ? Number(answer.conditionValue ?? problem.physics.mass2 ?? 4.0)
        : (problem.physics.mass2 ?? 5.0);

  const displayV0 =
    problem.config.type === 'numeric-sim' && problem.config.inputKey === 'v0'
      ? getSanitizedNumericInput(problem, answer)
      : (problem.physics.launchSpeed ?? 5.0);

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

    ctx.fillStyle = '#FCFBF8';
    ctx.fillRect(0, 0, width, height);

    const floorY = vp.worldToScreen(0, 0).sy;
    ctx.fillStyle = '#F2EFE9';
    ctx.fillRect(0, floorY, width, height - floorY);
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, floorY);
    ctx.lineTo(width, floorY);
    ctx.stroke();

    let vectorOrigin = { sx: width / 2, sy: height / 2 };

    // =========================================================================
    // STAGE 1: INCLINED PLANE (default / ramp-pulley / push-up-ramp)
    // =========================================================================
    if (stageId === 'inclined-plane') {
      const theta = displayRampAngle;
      const rampLen = problem.physics.rampLength ?? 6.0;
      const topPt = rampToWorld(0, 0, theta, rampLen);
      const botPt = rampToWorld(rampLen, 0, theta, rampLen);
      const sTop = vp.worldToScreen(topPt.x, topPt.y);
      const sBot = vp.worldToScreen(botPt.x, botPt.y);
      const sCorner = vp.worldToScreen(topPt.x, botPt.y);

      // Ramp body
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(sTop.sx, sTop.sy);
      ctx.lineTo(sBot.sx, sBot.sy);
      ctx.lineTo(sCorner.sx, sCorner.sy);
      ctx.closePath();
      ctx.fillStyle = displayFrictionOn ? '#E7E3DA' : '#E0F2FE';
      ctx.fill();
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Surface friction indicator
      ctx.beginPath();
      ctx.moveTo(sTop.sx, sTop.sy);
      ctx.lineTo(sBot.sx, sBot.sy);
      ctx.strokeStyle = displayFrictionOn ? '#B45309' : '#0284C7';
      ctx.lineWidth = displayFrictionOn ? 4 : 3;
      if (displayFrictionOn) ctx.setLineDash([5, 5]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Target zone along ramp (if defined, e.g., Course 1-4 Q3)
      if (problem.physics.targetMin !== undefined && problem.physics.targetMax !== undefined) {
        const tz1 = rampToWorld(problem.physics.targetMin, 0, theta, rampLen);
        const tz2 = rampToWorld(problem.physics.targetMax, 0, theta, rampLen);
        const tz1u = rampToWorld(problem.physics.targetMin, 0.55, theta, rampLen);
        const tz2u = rampToWorld(problem.physics.targetMax, 0.55, theta, rampLen);
        const p1 = vp.worldToScreen(tz1.x, tz1.y);
        const p2 = vp.worldToScreen(tz2.x, tz2.y);
        const p1u = vp.worldToScreen(tz1u.x, tz1u.y);
        const p2u = vp.worldToScreen(tz2u.x, tz2u.y);

        ctx.beginPath();
        ctx.moveTo(p1.sx, p1.sy);
        ctx.lineTo(p2.sx, p2.sy);
        ctx.lineTo(p2u.sx, p2u.sy);
        ctx.lineTo(p1u.sx, p1u.sy);
        ctx.closePath();
        ctx.fillStyle = 'rgba(5, 150, 105, 0.18)';
        ctx.fill();
        ctx.strokeStyle = '#059669';
        ctx.lineWidth = 2;
        ctx.stroke();

        const mid = vp.worldToScreen((tz1u.x + tz2u.x) / 2, (tz1u.y + tz2u.y) / 2 + 0.18);
        ctx.fillStyle = '#047857';
        ctx.font = '700 11px "Noto Sans JP", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('目標ゾーン', mid.sx, mid.sy);
      }

      // Angle arc
      const arcR = 40;
      ctx.beginPath();
      ctx.arc(sBot.sx, sBot.sy, arcR, Math.PI, Math.PI + degToRad(theta), false);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = '#1E293B';
      ctx.font = '700 12px "IBM Plex Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`angle=${theta}°`, sBot.sx - arcR - 6, sBot.sy - 8);

      // Meter ticks along ramp
      for (let m = 1; m <= 5; m++) {
        const pt = rampToWorld(m, -0.16, theta, rampLen);
        const sp = vp.worldToScreen(pt.x, pt.y);
        ctx.fillStyle = '#64748B';
        ctx.font = '600 10px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`${m}m`, sp.sx, sp.sy);
      }
      ctx.restore();

      const blockWorldCenter = {
        x: snapshot.x + 0.24 * Math.sin(degToRad(theta)),
        y: snapshot.y + 0.24 * Math.cos(degToRad(theta)),
      };
      const blockScreen = vp.worldToScreen(blockWorldCenter.x, blockWorldCenter.y);
      vectorOrigin = blockScreen;

      // Ramp-pulley variant: draw top apex pulley wheel, rope, and hanging counterweight m2!
      if (problem.physics.sceneVariant === 'ramp-pulley') {
        const wheelWorld = { x: topPt.x - 0.16, y: topPt.y + 0.26 };
        const wheelScreen = vp.worldToScreen(wheelWorld.x, wheelWorld.y);
        const wheelR = 14;
        const delta = snapshot.pulleyDelta ?? 0;
        const hangYWorld = Math.max(0.45, Math.min(wheelWorld.y - 0.55, wheelWorld.y - 1.55 - delta));
        const hangScreen = vp.worldToScreen(wheelWorld.x - 0.16, hangYWorld);

        // Rope from block to pulley & down to hanging weight
        ctx.save();
        ctx.strokeStyle = '#92400E';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(blockScreen.sx, blockScreen.sy);
        ctx.lineTo(wheelScreen.sx + 4, wheelScreen.sy - wheelR + 2);
        ctx.moveTo(wheelScreen.sx - wheelR + 2, wheelScreen.sy);
        ctx.lineTo(hangScreen.sx, hangScreen.sy - 16);
        ctx.stroke();

        // Pulley bracket
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(sTop.sx, sTop.sy);
        ctx.lineTo(wheelScreen.sx, wheelScreen.sy);
        ctx.stroke();

        drawPulleyWheel(ctx, wheelScreen.sx, wheelScreen.sy, wheelR, -(snapshot.pulleyAngleRad ?? 0));

        // Hanging counterweight m2
        ctx.fillStyle = '#0891B2';
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(hangScreen.sx - 22, hangScreen.sy - 16, 44, 34, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 10.5px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`m2`, hangScreen.sx, hangScreen.sy - 5);
        ctx.fillText(`${displayMass2.toFixed(1)}kg`, hangScreen.sx, hangScreen.sy + 8);
        ctx.restore();
      }

      // Ghost block (expected/baseline/prediction)
      if (hasSimulated || simTime > 0) {
        const gTheta =
          problem.config.type === 'condition-predict' && problem.config.control.key === 'rampAngleDeg'
            ? Number(problem.config.control.baselineValue)
            : theta;
        const gc = vp.worldToScreen(
          snapshot.ghostX + 0.24 * Math.sin(degToRad(gTheta)),
          snapshot.ghostY + 0.24 * Math.cos(degToRad(gTheta)),
        );
        ctx.save();
        ctx.translate(gc.sx, gc.sy);
        ctx.rotate(degToRad(gTheta));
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
          problem.config.type === 'choice'
            ? '予想'
            : problem.config.type === 'condition-predict'
              ? '基準'
              : '目標',
          0,
          -24,
        );
        ctx.restore();
      }

      // Active block
      ctx.save();
      ctx.translate(blockScreen.sx, blockScreen.sy);
      ctx.rotate(degToRad(theta));
      if (snapshot.sankThroughSurface && simTime > 0.05) {
        ctx.fillStyle = 'rgba(217, 72, 59, 0.2)';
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
      ctx.fillText(`${displayMass1.toFixed(1)}kg`, 0, 0);
      ctx.restore();
    }

    // =========================================================================
    // STAGE 2: PROJECTILE MOTION
    // =========================================================================
    if (stageId === 'projectile-motion') {
      const h = problem.physics.launchHeight ?? 3.2;
      const platTop = vp.worldToScreen(0, h);
      const platFloor = vp.worldToScreen(0, 0);

      ctx.fillStyle = '#CBD5E1';
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 2;
      ctx.fillRect(14, platTop.sy, platTop.sx - 14, platFloor.sy - platTop.sy);
      ctx.strokeRect(14, platTop.sy, platTop.sx - 14, platFloor.sy - platTop.sy);

      ctx.fillStyle = '#334155';
      ctx.font = '700 12px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`h=${h.toFixed(1)}m`, (14 + platTop.sx) / 2, (platTop.sy + platFloor.sy) / 2);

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

      // Target basket
      const tMin = problem.physics.targetMin ?? 3.6;
      const tMax = problem.physics.targetMax ?? 4.4;
      const zl = vp.worldToScreen(tMin, 0);
      const zr = vp.worldToScreen(tMax, 0);
      ctx.fillStyle = 'rgba(5, 150, 105, 0.22)';
      ctx.strokeStyle = '#059669';
      ctx.lineWidth = 2;
      ctx.fillRect(zl.sx, zl.sy - 12, zr.sx - zl.sx, 12);
      ctx.strokeRect(zl.sx, zl.sy - 12, zr.sx - zl.sx, 12);
      ctx.fillStyle = '#047857';
      ctx.font = '700 11px "Noto Sans JP", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('目標ターゲット', (zl.sx + zr.sx) / 2, zl.sy - 18);

      // Ghost trail
      if (hasSimulated || simTime > 0) {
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
        ctx.fillStyle = 'rgba(100, 116, 139, 0.2)';
        ctx.strokeStyle = '#475569';
        ctx.beginPath();
        ctx.arc(gc.sx, gc.sy, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Active strobe trail
      if (snapshot.trail.length > 1) {
        ctx.save();
        ctx.strokeStyle = 'rgba(2, 132, 199, 0.5)';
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

      const bc = vp.worldToScreen(snapshot.x, snapshot.y + 0.16);
      vectorOrigin = bc;

      if (simTime < 0.04) {
        drawArrow(ctx, bc.sx, bc.sy, bc.sx + displayV0 * 10, bc.sy, FORCE_COLORS.velocity, {
          dashed: true,
          lineWidth: 2.4,
          label: `v0=${displayV0.toFixed(1)}m/s`,
        });
      }

      ctx.save();
      ctx.fillStyle = '#0284C7';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(bc.sx, bc.sy, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 9.5px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${displayMass1.toFixed(1)}`, bc.sx, bc.sy + 0.5);
      ctx.restore();
    }

    // =========================================================================
    // STAGE 3: PULLEY & TENSION
    // =========================================================================
    if (stageId === 'pulley-tension') {
      const wheelCenter = vp.worldToScreen(0, 4.35);
      const wheelR = 26;
      const leftX = wheelCenter.sx - wheelR;
      const rightX = wheelCenter.sx + wheelR;

      // Ceiling beam & support rod
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(wheelCenter.sx - 120, 12, 240, 14);
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 2;
      ctx.strokeRect(wheelCenter.sx - 120, 12, 240, 14);

      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(wheelCenter.sx, 26);
      ctx.lineTo(wheelCenter.sx, wheelCenter.sy);
      ctx.stroke();

      const delta = snapshot.pulleyDelta ?? 0;
      const leftWorldY = Math.max(0.55, Math.min(3.85, 2.2 + delta));
      const rightWorldY = Math.max(0.55, Math.min(3.85, 2.2 - delta));
      const leftPos = vp.worldToScreen(0, leftWorldY);
      const rightPos = vp.worldToScreen(0, rightWorldY);

      // Height reference line (y = 2.2m start height)
      const startY = vp.worldToScreen(0, 2.2).sy;
      ctx.save();
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(leftX - 75, startY);
      ctx.lineTo(rightX + 75, startY);
      ctx.stroke();
      ctx.restore();

      // Ghost height indicators
      if (hasSimulated || simTime > 0) {
        const gDelta = snapshot.ghostPulleyDelta ?? 0;
        const gLeftY = vp.worldToScreen(0, Math.max(0.55, Math.min(3.85, 2.2 + gDelta))).sy;
        const gRightY = vp.worldToScreen(0, Math.max(0.55, Math.min(3.85, 2.2 - gDelta))).sy;
        ctx.save();
        ctx.strokeStyle = '#64748B';
        ctx.fillStyle = 'rgba(100, 116, 139, 0.14)';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.roundRect(leftX - 28, gLeftY - 20, 56, 40, 6);
        ctx.roundRect(rightX - 28, gRightY - 20, 56, 40, 6);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Rope over pulley
      ctx.save();
      ctx.strokeStyle = '#92400E';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(leftX, leftPos.sy - 20);
      ctx.lineTo(leftX, wheelCenter.sy);
      ctx.arc(wheelCenter.sx, wheelCenter.sy, wheelR, Math.PI, 0, false);
      ctx.lineTo(rightX, rightPos.sy - 20);
      ctx.stroke();
      ctx.restore();

      // Rotating pulley wheel
      drawPulleyWheel(ctx, wheelCenter.sx, wheelCenter.sy, wheelR, snapshot.pulleyAngleRad ?? 0);

      // Left weight m1
      ctx.save();
      ctx.fillStyle = '#1E293B';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(leftX - 28, leftPos.sy - 20, 56, 40, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 11px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('m1', leftX, leftPos.sy - 6);
      ctx.fillText(`${displayMass1.toFixed(1)}kg`, leftX, leftPos.sy + 8);

      // Right weight m2
      ctx.fillStyle = '#0891B2';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(rightX - 28, rightPos.sy - 20, 56, 40, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText('m2', rightX, rightPos.sy - 6);
      ctx.fillText(`${displayMass2.toFixed(1)}kg`, rightX, rightPos.sy + 8);
      ctx.restore();

      // Force vectors attach to left weight m1
      vectorOrigin = { sx: leftX, sy: leftPos.sy };
    }

    // =========================================================================
    // FORCE VECTORS OVERLAY
    // =========================================================================
    const showVectors =
      problem.config.type === 'vector-directions' || hasSimulated || simTime > 0;

    if (showVectors) {
      if (showReferenceVectors && hasSimulated && problem.config.type === 'vector-directions') {
        const expectedVecs = buildExpectedVectors(problem, displayRampAngle);
        for (const rv of expectedVecs) {
          const d = polarToVec(rv.magnitude * vp.pixelsPerNewton, rv.angleDeg);
          drawArrow(ctx, vectorOrigin.sx, vectorOrigin.sy, vectorOrigin.sx + d.x, vectorOrigin.sy - d.y, rv.color, {
            lineWidth: 2.5,
            dashed: true,
            alpha: 0.55,
            label: `正解 ${rv.symbol}`,
          });
        }
      }

      for (const vec of snapshot.activeForces) {
        const d = polarToVec(vec.magnitude * vp.pixelsPerNewton, vec.angleDeg);
        drawArrow(ctx, vectorOrigin.sx, vectorOrigin.sy, vectorOrigin.sx + d.x, vectorOrigin.sy - d.y, vec.color, {
          lineWidth: 3.2,
          label: `${vec.symbol} ${vec.magnitude.toFixed(0)}N`,
        });
      }

      // Net force preview
      const net = sumRenderedForces(snapshot.activeForces);
      if (net.magnitude > 0.6 && (problem.config.type === 'vector-directions' || hasSimulated)) {
        const nd = polarToVec(net.magnitude * vp.pixelsPerNewton, net.angleDeg);
        drawArrow(
          ctx,
          vectorOrigin.sx,
          vectorOrigin.sy,
          vectorOrigin.sx + nd.x,
          vectorOrigin.sy - nd.y,
          FORCE_COLORS.net,
          {
            lineWidth: 3.4,
            dashed: true,
            alpha: 0.9,
            label: `F_net ${net.magnitude.toFixed(1)}N`,
          },
        );
      }
    }

    // Unphysical event warning overlay
    if (simTime > 0.08 && (snapshot.sankThroughSurface || snapshot.liftedOffSurface)) {
      const msg = snapshot.sankThroughSurface
        ? '斜面にめり込んでいます！（N_force が不足・向き違い）'
        : '面から浮き上がっています！（上向きの力が過大）';
      ctx.save();
      ctx.fillStyle = 'rgba(217, 72, 59, 0.94)';
      ctx.beginPath();
      ctx.roundRect(14, 14, 330, 32, 8);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 12px "Noto Sans JP", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(msg, 24, 30);
      ctx.restore();
    }
  }, [
    size,
    stageId,
    problem,
    answer,
    snapshot,
    simTime,
    hasSimulated,
    showReferenceVectors,
    displayRampAngle,
    displayFrictionOn,
    displayMass1,
    displayMass2,
    displayV0,
  ]);

  const netMag = Math.hypot(snapshot.netFx, snapshot.netFy);

  return (
    <section className="canvas-panel" aria-label="2D物理シミュレーションキャンバス">
      <div className="canvas-header">
        <div className="canvas-legend">
          <span className="legend-item">
            <span className="legend-dot solid" />
            {problem.config.type === 'choice' ? '実際の物理現象' : '実験結果（入力を反映）'}
          </span>
          <span className="legend-item">
            <span className="legend-dot dashed" />
            {problem.config.type === 'choice'
              ? 'あなたの予想'
              : problem.config.type === 'condition-predict'
                ? '基準条件ゴースト'
                : '目標・正解ゴースト'}
          </span>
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

      <div ref={containerRef} className="canvas-stage-wrap">
        <canvas
          ref={canvasRef}
          id="physics-simulation-canvas"
          style={{ width: size.width, height: size.height }}
        />
      </div>

      <div className="canvas-controls">
        <div className="playback-buttons">
          <button
            type="button"
            id="btn-canvas-play-pause"
            className="ctrl-btn"
            onClick={onTogglePlay}
          >
            {isPlaying ? '⏸ 一時停止' : '▶ 再生'}
          </button>
          <button
            type="button"
            id="btn-canvas-reset"
            className="ctrl-btn"
            onClick={onResetPlayback}
          >
            ↺ リセット
          </button>
          <button
            type="button"
            id="btn-canvas-slow"
            className={`ctrl-btn ${slowMotion ? 'active' : ''}`}
            onClick={onToggleSlowMotion}
            aria-pressed={slowMotion}
          >
            🐢 0.25xスロー {slowMotion ? 'ON' : 'OFF'}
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

        {hasSimulated && problem.config.type === 'vector-directions' && (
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
