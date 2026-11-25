import { describe, expect, it } from 'vitest';
import { BOSSES } from '../../src/data/bosses';
import { bossMaxHp, bossPhaseIndex } from '../../src/logic/boss';

const phases = BOSSES.boss_1.phases;

describe('boss', () => {
  it('selects phases by remaining HP', () => {
    expect(bossPhaseIndex(1, phases)).toBe(0);
    expect(bossPhaseIndex(0.8, phases)).toBe(0);
    expect(bossPhaseIndex(0.66, phases)).toBe(1);
    expect(bossPhaseIndex(0.5, phases)).toBe(1);
    expect(bossPhaseIndex(0.33, phases)).toBe(2);
    expect(bossPhaseIndex(0, phases)).toBe(2);
  });

  it('has three phases with attacks, ordered by HP', () => {
    expect(phases).toHaveLength(3);
    expect(phases[0]!.fromHp).toBe(1);
    for (let i = 1; i < phases.length; i++) expect(phases[i]!.fromHp).toBeLessThan(phases[i - 1]!.fromHp);
    for (const p of phases) expect(p.attacks.length).toBeGreaterThan(0);
  });

  it('grows HP by 50 % per encounter', () => {
    expect(bossMaxHp(160, 0.5, 1)).toBe(160);
    expect(bossMaxHp(160, 0.5, 2)).toBe(240);
    expect(bossMaxHp(160, 0.5, 3)).toBe(320);
  });
});
