import { describe, expect, it } from 'vitest';
import { POWERUP_RULES } from '../../src/data/powerups';
import { allowedWeights, pickDrop, rollDrop, type DropContext } from '../../src/logic/drops';
import { Rng } from '../../src/logic/rng';

const ctx: DropContext = { lifeDropsThisLevel: 0, maxLifeDropsPerLevel: 1, lives: 3, maxLives: 9 };
const weights = POWERUP_RULES.dropWeights;

describe('drops', () => {
  it('never drops with chance 0 and always with chance 1', () => {
    const rng = new Rng(1);
    for (let i = 0; i < 100; i++) expect(rollDrop(rng, 0, weights, ctx)).toBeNull();
    for (let i = 0; i < 100; i++) expect(rollDrop(rng, 1, weights, ctx)).not.toBeNull();
  });

  it('drops at roughly the given rate', () => {
    const rng = new Rng(2);
    let drops = 0;
    for (let i = 0; i < 20000; i++) if (rollDrop(rng, 0.1, weights, ctx)) drops++;
    expect(drops / 20000).toBeGreaterThan(0.09);
    expect(drops / 20000).toBeLessThan(0.11);
  });

  it('excludes extra lives once the per-level cap is reached', () => {
    const capped = { ...ctx, lifeDropsThisLevel: 1 };
    expect(allowedWeights(weights, capped).life).toBeUndefined();
    const rng = new Rng(3);
    for (let i = 0; i < 500; i++) expect(pickDrop(rng, weights, capped)).not.toBe('life');
  });

  it('excludes extra lives at max lives', () => {
    expect(allowedWeights(weights, { ...ctx, lives: 9 }).life).toBeUndefined();
  });

  it('is reproducible', () => {
    const a = Array.from({ length: 50 }, (_, i) => rollDrop(new Rng(i), 0.5, weights, ctx));
    const b = Array.from({ length: 50 }, (_, i) => rollDrop(new Rng(i), 0.5, weights, ctx));
    expect(a).toEqual(b);
  });
});
