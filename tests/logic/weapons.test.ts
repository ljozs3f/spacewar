import { describe, expect, it } from 'vitest';
import { WEAPON_ORDER, WEAPONS } from '../../src/data/weapons';
import {
  applyWeaponPickup,
  cycledWeapon,
  fireInterval,
  fireWeapon,
  maxLevel,
  weaponAfterDeath,
} from '../../src/logic/weapons';

describe('weapons', () => {
  it('has two weapon types with three levels each', () => {
    expect(Object.keys(WEAPONS)).toHaveLength(2);
    for (const def of Object.values(WEAPONS)) expect(maxLevel(def)).toBe(3);
  });

  it('fires more bullets at higher levels', () => {
    for (const def of Object.values(WEAPONS)) {
      const counts = [1, 2, 3].map((lvl) => fireWeapon(def, lvl, 400, 500).length);
      expect(counts[0]).toBeLessThan(counts[1]!);
      expect(counts[1]).toBeLessThan(counts[2]!);
    }
  });

  it('fires upward, symmetric around the ship', () => {
    const shots = fireWeapon(WEAPONS.spread, 3, 400, 500);
    for (const s of shots) {
      expect(s.vy).toBeLessThan(0);
      expect(Math.hypot(s.vx, s.vy)).toBeCloseTo(WEAPONS.spread.bulletSpeed);
    }
    const sumVx = shots.reduce((sum, s) => sum + s.vx, 0);
    expect(sumVx).toBeCloseTo(0);
  });

  it('clamps out-of-range levels', () => {
    expect(fireWeapon(WEAPONS.blaster, 0, 0, 0)).toHaveLength(1);
    expect(fireWeapon(WEAPONS.blaster, 99, 0, 0)).toHaveLength(3);
    expect(fireInterval(WEAPONS.blaster, 99)).toBe(WEAPONS.blaster.levels[2]!.fireIntervalMs);
  });

  it('same-type pickups upgrade, other types switch and keep the level', () => {
    expect(applyWeaponPickup({ type: 'blaster', level: 1 }, 'blaster', 3)).toEqual({
      state: { type: 'blaster', level: 2 },
      maxed: false,
    });
    expect(applyWeaponPickup({ type: 'blaster', level: 2 }, 'spread', 3)).toEqual({
      state: { type: 'spread', level: 2 },
      maxed: false,
    });
    expect(applyWeaponPickup({ type: 'spread', level: 3 }, 'spread', 3)).toEqual({
      state: { type: 'spread', level: 3 },
      maxed: true,
    });
  });

  it('loses a level on death but never drops below 1', () => {
    expect(weaponAfterDeath({ type: 'spread', level: 3 })).toEqual({ type: 'spread', level: 2 });
    expect(weaponAfterDeath({ type: 'spread', level: 1 })).toEqual({ type: 'spread', level: 1 });
    expect(weaponAfterDeath({ type: 'blaster', level: 3 }, 5)).toEqual({ type: 'blaster', level: 1 });
  });

  it('cycles the weapon power-up type over time', () => {
    expect(cycledWeapon(WEAPON_ORDER, 0, 0, 1000)).toBe('blaster');
    expect(cycledWeapon(WEAPON_ORDER, 0, 999, 1000)).toBe('blaster');
    expect(cycledWeapon(WEAPON_ORDER, 0, 1000, 1000)).toBe('spread');
    expect(cycledWeapon(WEAPON_ORDER, 0, 2000, 1000)).toBe('blaster');
    expect(cycledWeapon(WEAPON_ORDER, 1, 0, 1000)).toBe('spread');
  });
});
