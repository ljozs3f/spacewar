import { describe, expect, it } from 'vitest';
import { SCORING } from '../../src/config/game';
import { ENEMIES } from '../../src/data/enemies';
import {
  bossScore,
  extraLivesEarned,
  killScore,
  levelClearBonus,
  nextExtraLifeAt,
} from '../../src/logic/scoring';

const rule = { extraLifeThresholds: [20000, 60000], extraLifeEvery: 60000 };

describe('scoring', () => {
  it('doubles points for attacking enemies', () => {
    for (const def of Object.values(ENEMIES)) {
      expect(killScore(def, true)).toBe(def.scoreAttacking);
      expect(killScore(def, false)).toBe(def.scoreFormation);
      expect(def.scoreAttacking).toBeGreaterThan(def.scoreFormation);
    }
  });

  it('computes the level clear bonus', () => {
    expect(levelClearBonus(1, SCORING)).toBe(600);
    expect(levelClearBonus(10, SCORING)).toBe(1500);
  });

  it('scales the boss score per encounter', () => {
    expect(bossScore(5000, 1)).toBe(5000);
    expect(bossScore(5000, 3)).toBe(15000);
    expect(bossScore(5000, 0)).toBe(5000);
  });

  it('awards extra lives at thresholds and then periodically', () => {
    expect(extraLivesEarned(0, 19999, rule)).toBe(0);
    expect(extraLivesEarned(19999, 20000, rule)).toBe(1);
    expect(extraLivesEarned(20000, 20100, rule)).toBe(0);
    expect(extraLivesEarned(0, 60000, rule)).toBe(2);
    expect(extraLivesEarned(60000, 119999, rule)).toBe(0);
    expect(extraLivesEarned(119999, 120000, rule)).toBe(1);
    expect(extraLivesEarned(0, 240000, rule)).toBe(5);
    expect(extraLivesEarned(500, 100, rule)).toBe(0);
  });

  it('awards each threshold once across many small increments', () => {
    let lives = 0;
    for (let s = 0; s < 300000; s += 50) lives += extraLivesEarned(s, s + 50, rule);
    expect(lives).toBe(extraLivesEarned(0, 300000, rule));
  });

  it('reports the next extra life score', () => {
    expect(nextExtraLifeAt(0, rule)).toBe(20000);
    expect(nextExtraLifeAt(20000, rule)).toBe(60000);
    expect(nextExtraLifeAt(60000, rule)).toBe(120000);
    expect(nextExtraLifeAt(130000, rule)).toBe(180000);
    expect(nextExtraLifeAt(30000, { extraLifeThresholds: [20000], extraLifeEvery: 0 })).toBeNull();
  });
});
