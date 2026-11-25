import { degToRad } from './math';

/** A bullet to fire: direction in radians (0 = right, PI/2 = down), speed in px/s, delay in ms. */
export interface BulletShot {
  readonly angle: number;
  readonly speed: number;
  readonly delayMs: number;
}

const DOWN = Math.PI / 2;

/** `count` bullets spread evenly over `spreadDeg`, centered on `aimAngle`. */
export function fanPattern(aimAngle: number, count: number, spreadDeg: number, speed: number): BulletShot[] {
  if (count <= 0) return [];
  if (count === 1) return [{ angle: aimAngle, speed, delayMs: 0 }];
  const spread = degToRad(spreadDeg);
  const step = spread / (count - 1);
  const shots: BulletShot[] = [];
  for (let i = 0; i < count; i++) {
    shots.push({ angle: aimAngle - spread / 2 + step * i, speed, delayMs: 0 });
  }
  return shots;
}

/** `count` bullets evenly around a full circle, rotated by `offsetRad`. */
export function ringPattern(count: number, speed: number, offsetRad = 0): BulletShot[] {
  const shots: BulletShot[] = [];
  for (let i = 0; i < count; i++) {
    shots.push({ angle: offsetRad + (Math.PI * 2 * i) / count, speed, delayMs: 0 });
  }
  return shots;
}

/** `count` bullets along the same aim, `intervalMs` apart. */
export function aimedBurst(aimAngle: number, count: number, intervalMs: number, speed: number): BulletShot[] {
  const shots: BulletShot[] = [];
  for (let i = 0; i < count; i++) shots.push({ angle: aimAngle, speed, delayMs: i * intervalMs });
  return shots;
}

/**
 * A rotating stream: `count` bullets per arm, each `stepDeg` further around and `intervalMs` later.
 * Arms are spread evenly around the circle.
 */
export function spiralPattern(
  startAngle: number,
  count: number,
  stepDeg: number,
  intervalMs: number,
  speed: number,
  arms = 1,
): BulletShot[] {
  const shots: BulletShot[] = [];
  const step = degToRad(stepDeg);
  for (let i = 0; i < count; i++) {
    for (let a = 0; a < arms; a++) {
      shots.push({
        angle: startAngle + step * i + (Math.PI * 2 * a) / arms,
        speed,
        delayMs: i * intervalMs,
      });
    }
  }
  return shots;
}

/** Bullets for an enemy shot: straight down, aimed, or an aimed spread. */
export function enemyShot(
  pattern: 'straight' | 'aimed' | 'spread',
  aimAngle: number,
  count: number,
  spreadDeg: number,
  speed: number,
): BulletShot[] {
  switch (pattern) {
    case 'straight':
      return [{ angle: DOWN, speed, delayMs: 0 }];
    case 'aimed':
      return [{ angle: aimAngle, speed, delayMs: 0 }];
    case 'spread':
      return fanPattern(aimAngle, count, spreadDeg, speed);
  }
}

/**
 * Limits an aim angle to a cone around straight down, so enemies never shoot sideways or upward
 * at a player who is beside them.
 */
export function clampAimDown(angle: number, maxDeviationDeg: number): number {
  const max = degToRad(maxDeviationDeg);
  let a = angle;
  // Normalize to (-PI, PI].
  while (a > Math.PI) a -= Math.PI * 2;
  while (a <= -Math.PI) a += Math.PI * 2;
  if (a < 0) a = a < -DOWN ? Math.PI : 0; // Upward aims snap to the nearest horizontal first.
  return Math.min(DOWN + max, Math.max(DOWN - max, a));
}
