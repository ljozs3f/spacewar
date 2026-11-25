import type { EntryPathTemplate } from '../data/paths';
import type { DiveKind } from '../data/types';
import { clamp, type Vec2 } from './math';
import type { Rng } from './rng';

/**
 * Completes an entry path template so it ends in the given formation slot.
 * Returns the control points of a Bezier chain (P0, (C1, C2, P)+).
 */
export function buildEntryPath(
  template: EntryPathTemplate,
  slot: Vec2,
  mirror: boolean,
  screenWidth: number,
): Vec2[] {
  if (template.points.length < 2 || template.points.length % 3 !== 2) {
    throw new Error(`Entry template needs 3n + 2 points, got ${template.points.length}`);
  }
  const head = template.points.map((p) => (mirror ? { x: screenWidth - p.x, y: p.y } : { x: p.x, y: p.y }));
  const ax = mirror ? -template.approach.x : template.approach.x;
  return [...head, { x: slot.x + ax, y: slot.y + template.approach.y }, { x: slot.x, y: slot.y }];
}

export interface DiveArea {
  readonly width: number;
  readonly height: number;
  /** Keep dive targets this far from the screen edges. */
  readonly margin: number;
}

/**
 * Builds a dive path from an enemy's current position toward the player's x position.
 * - `swoop`: a small outward hook, a curve down at the player, then off the bottom of the screen.
 * - `uturn`: hook, curve down to the lower part of the screen, sweep sideways and climb back to `home`.
 */
export function buildDivePath(
  start: Vec2,
  targetX: number,
  kind: DiveKind,
  rng: Rng,
  area: DiveArea,
  home: Vec2 = start,
): Vec2[] {
  const { width, height, margin } = area;
  const out = start.x < width / 2 ? -1 : 1;
  const hookX = start.x + out * rng.range(55, 80);
  const p1: Vec2 = { x: hookX, y: start.y + 20 };
  const points: Vec2[] = [
    { x: start.x, y: start.y },
    { x: start.x + out * 10, y: start.y - 55 },
    { x: hookX, y: start.y - 55 },
    p1,
  ];

  const tx = clamp(targetX + rng.range(-50, 50), margin, width - margin);

  if (kind === 'swoop') {
    const lowY = height * rng.range(0.7, 0.8);
    const c2: Vec2 = { x: clamp(tx + rng.range(-90, 90), margin, width - margin), y: height * 0.5 };
    const p2: Vec2 = { x: tx, y: lowY };
    // Keep the tangent continuous at p2 by continuing in the incoming direction.
    const dx = p2.x - c2.x;
    const dy = p2.y - c2.y;
    const exitSide = rng.sign();
    points.push(
      { x: p1.x, y: p1.y + 110 },
      c2,
      p2,
      { x: p2.x + dx * 0.6, y: p2.y + dy * 0.6 },
      { x: p2.x + exitSide * rng.range(30, 110), y: height + 30 },
      { x: p2.x + exitSide * rng.range(50, 150), y: height + 60 },
    );
    return points;
  }

  // U-turn: sweep horizontally at the bottom of the dive, then climb back home.
  const lowY = height * rng.range(0.62, 0.72);
  const sweep = tx < width / 2 ? 1 : -1;
  const p2: Vec2 = { x: tx, y: lowY };
  points.push(
    { x: p1.x, y: p1.y + 120 },
    { x: tx - sweep * 110, y: lowY },
    p2,
    { x: tx + sweep * 110, y: lowY },
    { x: home.x + sweep * 40, y: home.y + 170 },
    { x: home.x, y: home.y + 30 },
  );
  return points;
}
