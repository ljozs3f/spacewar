/**
 * Difficulty curve coefficients. See `src/logic/difficulty.ts` for how they are applied and
 * docs/GAME_DESIGN.md for the formulas.
 */
export const DIFFICULTY_CURVE = {
  enemySpeed: { base: 1, perLevel: 0.05, max: 1.8 },
  diveIntervalMs: { base: 3200, factorPerLevel: 0.93, min: 700 },
  maxDivers: { base: 2, levelsPerStep: 2, max: 8 },
  groupDiveChance: { base: 0.15, perLevel: 0.04, max: 0.6 },
  fireRate: { base: 1, perLevel: 0.12, max: 3 },
  bulletSpeed: { base: 190, perLevel: 10, max: 420 },
  /** Chance that an enemy is upgraded one tier (drone to fighter, fighter to heavy). */
  upgradeChance: { startLevel: 14, perLevel: 0.04, max: 0.5 },
  /** Extra HP for every enemy, +1 per `levelsPerHp` levels. */
  extraHp: { levelsPerHp: 20 },
} as const;

export type DifficultyCurve = typeof DIFFICULTY_CURVE;
