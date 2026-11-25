import type { Vec2 } from './math';

export interface FormationParams {
  readonly centerX: number;
  readonly topY: number;
  readonly spacingX: number;
  readonly spacingY: number;
  readonly swayAmplitude: number;
  readonly swayPeriodMs: number;
  /** Maximum extra spacing as a fraction of the base spacing (0.1 = up to 10 % wider). */
  readonly breatheAmount: number;
  readonly breathePeriodMs: number;
}

export interface FormationGrid {
  readonly rows: number;
  readonly cols: number;
}

/** Horizontal sway offset at a given time, px. */
export function swayOffset(timeMs: number, p: FormationParams): number {
  if (p.swayPeriodMs <= 0) return 0;
  return p.swayAmplitude * Math.sin((timeMs / p.swayPeriodMs) * Math.PI * 2);
}

/** Breathing factor in [0, breatheAmount]: 0 = base spacing. */
export function breatheFactor(timeMs: number, p: FormationParams): number {
  if (p.breathePeriodMs <= 0) return 0;
  return p.breatheAmount * (0.5 - 0.5 * Math.cos((timeMs / p.breathePeriodMs) * Math.PI * 2));
}

/** Position of a slot without sway or breathing. */
export function slotBase(
  grid: FormationGrid,
  row: number,
  col: number,
  p: FormationParams,
  out?: Vec2,
): Vec2 {
  return slotPosition(grid, row, col, Number.NaN, p, out);
}

/**
 * Position of a formation slot at a given time. The grid is centered on `centerX`, sways horizontally and
 * "breathes" (spacing expands and contracts around the center column and the top row).
 * Pass NaN as `timeMs` for the resting position.
 */
export function slotPosition(
  grid: FormationGrid,
  row: number,
  col: number,
  timeMs: number,
  p: FormationParams,
  out: Vec2 = { x: 0, y: 0 },
): Vec2 {
  const resting = Number.isNaN(timeMs);
  const sway = resting ? 0 : swayOffset(timeMs, p);
  const breathe = resting ? 0 : breatheFactor(timeMs, p);
  const colOffset = col - (grid.cols - 1) / 2;
  out.x = p.centerX + sway + colOffset * p.spacingX * (1 + breathe);
  out.y = p.topY + row * p.spacingY * (1 + breathe * 0.5);
  return out;
}

/** Total width the formation can occupy including sway and breathing, px. */
export function maxFormationWidth(grid: FormationGrid, p: FormationParams): number {
  return Math.max(0, grid.cols - 1) * p.spacingX * (1 + p.breatheAmount) + 2 * p.swayAmplitude;
}
