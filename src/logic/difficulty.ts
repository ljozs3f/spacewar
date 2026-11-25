import { DIFFICULTY_CURVE, type DifficultyCurve } from '../config/difficulty';

export interface Difficulty {
  readonly level: number;
  /** Multiplier for enemy entry and dive speed. */
  readonly enemySpeed: number;
  /** Time between dive launches, ms. */
  readonly diveIntervalMs: number;
  /** Max enemies diving at once. */
  readonly maxDivers: number;
  /** Chance that a dive leader takes wingmen along. */
  readonly groupDiveChance: number;
  /** Multiplier for enemy fire. */
  readonly fireRate: number;
  /** Enemy bullet speed, px/s. */
  readonly bulletSpeed: number;
  /** Chance that an enemy is upgraded one tier. */
  readonly upgradeChance: number;
  /** HP added to every enemy. */
  readonly extraHp: number;
}

const round3 = (v: number): number => Math.round(v * 1000) / 1000;

/** Difficulty parameters for a level (1-based). Every value is monotonic in the level and capped. */
export function difficultyFor(level: number, curve: DifficultyCurve = DIFFICULTY_CURVE): Difficulty {
  const lvl = Math.max(1, Math.floor(level));
  const n = lvl - 1;
  const c = curve;
  return {
    level: lvl,
    enemySpeed: round3(Math.min(c.enemySpeed.max, c.enemySpeed.base + c.enemySpeed.perLevel * n)),
    diveIntervalMs: Math.round(
      Math.max(c.diveIntervalMs.min, c.diveIntervalMs.base * Math.pow(c.diveIntervalMs.factorPerLevel, n)),
    ),
    maxDivers: Math.min(c.maxDivers.max, c.maxDivers.base + Math.floor(n / c.maxDivers.levelsPerStep)),
    groupDiveChance: round3(
      Math.min(c.groupDiveChance.max, c.groupDiveChance.base + c.groupDiveChance.perLevel * n),
    ),
    fireRate: round3(Math.min(c.fireRate.max, c.fireRate.base + c.fireRate.perLevel * n)),
    bulletSpeed: Math.min(c.bulletSpeed.max, c.bulletSpeed.base + c.bulletSpeed.perLevel * n),
    upgradeChance: round3(
      Math.min(
        c.upgradeChance.max,
        Math.max(0, (lvl - c.upgradeChance.startLevel + 1) * c.upgradeChance.perLevel),
      ),
    ),
    extraHp: Math.floor(n / c.extraHp.levelsPerHp),
  };
}
