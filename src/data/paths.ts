import type { Vec2 } from '../logic/math';
import type { EntryPathId } from './types';

/**
 * Entry path templates in screen coordinates (800x600), drawn for enemies entering from the left.
 * Mirrored versions are produced at runtime.
 *
 * `points` is a cubic Bezier chain without its last two points: P0, (C1, C2, P)*, C1.
 * The path is completed with C2 = slot + approach and the formation slot as the end point, so every
 * enemy flies into its own slot from the direction given by `approach`.
 */
export interface EntryPathTemplate {
  readonly points: readonly Vec2[];
  readonly approach: Vec2;
}

export const ENTRY_PATHS: Readonly<Record<EntryPathId, EntryPathTemplate>> = {
  /** From the top, swoops down the left side, loops at the bottom and rises into place. */
  loop: {
    points: [
      { x: 300, y: -40 },
      { x: 300, y: 120 },
      { x: 120, y: 260 },
      { x: 180, y: 380 },
      { x: 240, y: 500 },
      { x: 460, y: 470 },
      { x: 420, y: 340 },
      { x: 390, y: 230 },
    ],
    approach: { x: 0, y: 90 },
  },
  /** From the left edge, low, arcing up into the formation. */
  side: {
    points: [
      { x: -40, y: 420 },
      { x: 160, y: 420 },
      { x: 300, y: 330 },
      { x: 330, y: 240 },
      { x: 350, y: 170 },
    ],
    approach: { x: 0, y: 70 },
  },
  /** From the top-left corner, sweeps across to the right, then curls back. */
  cross: {
    points: [
      { x: -40, y: 60 },
      { x: 200, y: 120 },
      { x: 600, y: 260 },
      { x: 640, y: 380 },
      { x: 660, y: 450 },
      { x: 560, y: 500 },
      { x: 500, y: 420 },
      { x: 450, y: 350 },
    ],
    approach: { x: 0, y: 80 },
  },
  /** Straight down from the top, then an S-curve back up. */
  dropS: {
    points: [
      { x: 360, y: -40 },
      { x: 360, y: 100 },
      { x: 180, y: 160 },
      { x: 200, y: 280 },
      { x: 220, y: 400 },
      { x: 520, y: 380 },
      { x: 520, y: 280 },
      { x: 520, y: 200 },
    ],
    approach: { x: 0, y: 60 },
  },
  /** From the lower left edge, rising steeply. */
  rise: {
    points: [
      { x: -40, y: 500 },
      { x: 150, y: 490 },
      { x: 260, y: 420 },
      { x: 300, y: 320 },
      { x: 330, y: 240 },
    ],
    approach: { x: 0, y: 60 },
  },
  /** Down the left side, hooks right and up. */
  hook: {
    points: [
      { x: 100, y: -40 },
      { x: 100, y: 150 },
      { x: 100, y: 330 },
      { x: 220, y: 350 },
      { x: 340, y: 370 },
    ],
    approach: { x: 0, y: 80 },
  },
};
