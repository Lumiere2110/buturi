import type { Direction8, RenderedForceVector, Vec2 } from '../types/physics';

export function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function radToDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}

/** Normalize angle into (-180, 180] */
export function normalizeAngleDeg(deg: number): number {
  if (!Number.isFinite(deg)) return 0;
  let a = (((deg + 180) % 360) + 360) % 360 - 180;
  if (a === -180) a = 180;
  return a;
}

/** Safe clamp that guards against NaN and Infinity */
export function safeClamp(value: number, min: number, max: number, fallback = min): number {
  if (!Number.isFinite(value)) {
    return Math.min(max, Math.max(min, fallback));
  }
  return Math.min(max, Math.max(min, value));
}

export function polarToVec(magnitude: number, angleDeg: number): Vec2 {
  const safeMag = Number.isFinite(magnitude) ? magnitude : 0;
  const r = degToRad(Number.isFinite(angleDeg) ? angleDeg : 0);
  return {
    x: safeMag * Math.cos(r),
    y: safeMag * Math.sin(r),
  };
}

export function vecToPolar(x: number, y: number): { magnitude: number; angleDeg: number } {
  const sx = Number.isFinite(x) ? x : 0;
  const sy = Number.isFinite(y) ? y : 0;
  const magnitude = Math.hypot(sx, sy);
  const angleDeg = magnitude < 1e-6 ? 0 : normalizeAngleDeg(radToDeg(Math.atan2(sy, sx)));
  return { magnitude, angleDeg };
}

export function sumRenderedForces(vectors: RenderedForceVector[]): {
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
 * Converts one of the 8 compass directions to exact math degrees.
 * When `useSlopeAligned` is true on an inclined plane of angle `rampAngleDeg`
 * (sloping down to the right), the 4 diagonals align cleanly with the ramp axes:
 * - up-right   => 90 - rampAngleDeg (normal out of slope)
 * - up-left    => 180 - rampAngleDeg (along slope upward)
 * - down-right => -rampAngleDeg (along slope downward)
 * - down-left  => -90 - rampAngleDeg (into slope)
 */
export function directionToAngleDeg(
  dir: Direction8,
  rampAngleDeg = 30,
  useSlopeAligned = false,
): number | null {
  if (dir === 'none') return null;
  const theta = safeClamp(rampAngleDeg, 5, 80, 30);

  switch (dir) {
    case 'up':
      return 90;
    case 'right':
      return 0;
    case 'down':
      return -90;
    case 'left':
      return 180;
    case 'up-right':
      return useSlopeAligned ? 90 - theta : 45;
    case 'down-right':
      return useSlopeAligned ? -theta : -45;
    case 'down-left':
      return useSlopeAligned ? -90 - theta : -135;
    case 'up-left':
      return useSlopeAligned ? 180 - theta : 135;
  }
}
