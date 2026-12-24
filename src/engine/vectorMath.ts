import type { ForceVector, Vec2 } from '../types/physics';

export function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function radToDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}

/** Normalize angle into (-180, 180] */
export function normalizeAngleDeg(deg: number): number {
  let a = ((deg + 180) % 360 + 360) % 360 - 180;
  if (a === -180) a = 180;
  return a;
}

/** Shortest unsigned angular distance in [0, 180] */
export function angleDiffDeg(a: number, b: number): number {
  const diff = Math.abs(normalizeAngleDeg(a - b));
  return diff > 180 ? 360 - diff : diff;
}

export function polarToVec(magnitude: number, angleDeg: number): Vec2 {
  const r = degToRad(angleDeg);
  return {
    x: magnitude * Math.cos(r),
    y: magnitude * Math.sin(r),
  };
}

export function vecToPolar(x: number, y: number): { magnitude: number; angleDeg: number } {
  const magnitude = Math.hypot(x, y);
  const angleDeg = magnitude < 1e-6 ? 0 : normalizeAngleDeg(radToDeg(Math.atan2(y, x)));
  return { magnitude, angleDeg };
}

export function sumForceVectors(vectors: ForceVector[]): {
  x: number;
  y: number;
  magnitude: number;
  angleDeg: number;
} {
  let x = 0;
  let y = 0;
  for (const v of vectors) {
    const p = polarToVec(v.magnitude, v.angleDeg);
    x += p.x;
    y += p.y;
  }
  const { magnitude, angleDeg } = vecToPolar(x, y);
  return { x, y, magnitude, angleDeg };
}

/**
 * Snap angle softly to key physical directions (cardinal + slope directions)
 * when within `thresholdDeg` degrees, making canvas arrow dragging feel crisp.
 */
export function snapAngleDeg(
  angleDeg: number,
  keyAngles: number[],
  thresholdDeg = 6,
): number {
  const normalized = normalizeAngleDeg(angleDeg);
  let best = normalized;
  let bestDist = thresholdDeg + 0.001;

  for (const target of keyAngles) {
    const d = angleDiffDeg(normalized, target);
    if (d < bestDist) {
      bestDist = d;
      best = normalizeAngleDeg(target);
    }
  }
  return Math.round(best);
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
