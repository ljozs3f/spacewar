import { describe, expect, it } from 'vitest';
import { DIFFICULTY_CURVE } from '../../src/config/difficulty';
import { difficultyFor } from '../../src/logic/difficulty';

describe('difficultyFor', () => {
  it('starts at the base values on level 1', () => {
    const d = difficultyFor(1);
    expect(d.enemySpeed).toBe(DIFFICULTY_CURVE.enemySpeed.base);
    expect(d.diveIntervalMs).toBe(DIFFICULTY_CURVE.diveIntervalMs.base);
    expect(d.maxDivers).toBe(DIFFICULTY_CURVE.maxDivers.base);
    expect(d.fireRate).toBe(DIFFICULTY_CURVE.fireRate.base);
    expect(d.bulletSpeed).toBe(DIFFICULTY_CURVE.bulletSpeed.base);
    expect(d.upgradeChance).toBe(0);
    expect(d.extraHp).toBe(0);
  });

  it('gets harder monotonically', () => {
    let prev = difficultyFor(1);
    for (let level = 2; level <= 80; level++) {
      const d = difficultyFor(level);
      expect(d.enemySpeed).toBeGreaterThanOrEqual(prev.enemySpeed);
      expect(d.diveIntervalMs).toBeLessThanOrEqual(prev.diveIntervalMs);
      expect(d.maxDivers).toBeGreaterThanOrEqual(prev.maxDivers);
      expect(d.groupDiveChance).toBeGreaterThanOrEqual(prev.groupDiveChance);
      expect(d.fireRate).toBeGreaterThanOrEqual(prev.fireRate);
      expect(d.bulletSpeed).toBeGreaterThanOrEqual(prev.bulletSpeed);
      expect(d.upgradeChance).toBeGreaterThanOrEqual(prev.upgradeChance);
      expect(d.extraHp).toBeGreaterThanOrEqual(prev.extraHp);
      prev = d;
    }
  });

  it('respects the caps', () => {
    const d = difficultyFor(500);
    expect(d.enemySpeed).toBe(DIFFICULTY_CURVE.enemySpeed.max);
    expect(d.diveIntervalMs).toBe(DIFFICULTY_CURVE.diveIntervalMs.min);
    expect(d.maxDivers).toBe(DIFFICULTY_CURVE.maxDivers.max);
    expect(d.groupDiveChance).toBe(DIFFICULTY_CURVE.groupDiveChance.max);
    expect(d.fireRate).toBe(DIFFICULTY_CURVE.fireRate.max);
    expect(d.bulletSpeed).toBe(DIFFICULTY_CURVE.bulletSpeed.max);
    expect(d.upgradeChance).toBe(DIFFICULTY_CURVE.upgradeChance.max);
  });

  it('starts upgrading enemies after the handcrafted set', () => {
    expect(difficultyFor(13).upgradeChance).toBe(0);
    expect(difficultyFor(14).upgradeChance).toBeGreaterThan(0);
  });

  it('adds enemy HP every 20 levels', () => {
    expect(difficultyFor(20).extraHp).toBe(0);
    expect(difficultyFor(21).extraHp).toBe(1);
    expect(difficultyFor(41).extraHp).toBe(2);
  });

  it('treats levels below 1 as level 1', () => {
    expect(difficultyFor(0)).toEqual(difficultyFor(1));
  });
});
