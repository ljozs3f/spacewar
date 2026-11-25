import type { PowerUpId } from '../data/types';
import type { Rng } from './rng';

export interface DropContext {
  /** Extra lives already dropped this level. */
  readonly lifeDropsThisLevel: number;
  readonly maxLifeDropsPerLevel: number;
  readonly lives: number;
  readonly maxLives: number;
}

/** Item weights with items that are not allowed right now removed. */
export function allowedWeights(
  weights: Readonly<Record<PowerUpId, number>>,
  ctx: DropContext,
): Partial<Record<PowerUpId, number>> {
  const result: Partial<Record<PowerUpId, number>> = { ...weights };
  if (ctx.lifeDropsThisLevel >= ctx.maxLifeDropsPerLevel || ctx.lives >= ctx.maxLives) {
    delete result.life;
  }
  return result;
}

/** Picks an item without the drop chance roll (e.g. for guaranteed boss drops). */
export function pickDrop(
  rng: Rng,
  weights: Readonly<Record<PowerUpId, number>>,
  ctx: DropContext,
): PowerUpId | null {
  return rng.weighted(allowedWeights(weights, ctx));
}

/** Rolls whether a destroyed enemy drops something, and what. */
export function rollDrop(
  rng: Rng,
  dropChance: number,
  weights: Readonly<Record<PowerUpId, number>>,
  ctx: DropContext,
): PowerUpId | null {
  if (!rng.chance(dropChance)) return null;
  return pickDrop(rng, weights, ctx);
}
