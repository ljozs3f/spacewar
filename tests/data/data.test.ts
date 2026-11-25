import { describe, expect, it } from 'vitest';
import { ASSETS, getAssetDef, outputFileName } from '../../src/config/assets';
import { BOSSES } from '../../src/data/bosses';
import { ENEMIES } from '../../src/data/enemies';
import { POWERUPS, POWERUP_RULES } from '../../src/data/powerups';

const assetKeys = new Set<string>(ASSETS.map((a) => a.key));

describe('asset manifest', () => {
  it('lists every expected asset with its target size', () => {
    const expected: Record<string, [number, number, boolean]> = {
      player: [64, 64, true],
      enemy_drone: [48, 48, true],
      enemy_fighter: [48, 48, true],
      enemy_heavy: [56, 56, true],
      boss_1: [256, 256, true],
      powerup_weapon: [32, 32, true],
      powerup_shield: [32, 32, true],
      powerup_life: [32, 32, true],
      bg_space: [800, 600, false],
      logo: [600, 200, true],
    };
    for (const [key, [w, h, keyed]] of Object.entries(expected)) {
      const def = ASSETS.find((a) => a.key === key);
      expect(def, key).toBeDefined();
      expect([def!.width, def!.height, def!.chromaKey]).toEqual([w, h, keyed]);
    }
  });

  it('has unique keys and source files', () => {
    expect(assetKeys.size).toBe(ASSETS.length);
    expect(new Set(ASSETS.map((a) => a.file)).size).toBe(ASSETS.length);
  });

  it('never keys the background', () => {
    expect(getAssetDef('bg_space').chromaKey).toBe(false);
    expect(getAssetDef('bg_space').fit).toBe('cover');
  });

  it('names outputs after the key', () => {
    expect(outputFileName(getAssetDef('player'))).toBe('player.png');
    expect(outputFileName(getAssetDef('bg_space'))).toBe('bg_space.jpg');
  });
});

describe('game data', () => {
  it('references existing textures', () => {
    for (const e of Object.values(ENEMIES)) expect(assetKeys.has(e.texture), e.id).toBe(true);
    for (const p of Object.values(POWERUPS)) expect(assetKeys.has(p.texture), p.id).toBe(true);
    for (const b of Object.values(BOSSES)) expect(assetKeys.has(b.texture), b.id).toBe(true);
  });

  it('has three enemy types with sane values', () => {
    expect(Object.keys(ENEMIES).sort()).toEqual(['drone', 'fighter', 'heavy']);
    for (const e of Object.values(ENEMIES)) {
      expect(e.hp).toBeGreaterThan(0);
      expect(e.dropChance).toBeGreaterThanOrEqual(0);
      expect(e.dropChance).toBeLessThanOrEqual(1);
      expect(e.shot.perDive[0]).toBeLessThanOrEqual(e.shot.perDive[1]);
    }
  });

  it('has three power-ups, all with drop weights', () => {
    expect(Object.keys(POWERUPS).sort()).toEqual(['life', 'shield', 'weapon']);
    for (const id of Object.keys(POWERUPS)) {
      expect(POWERUP_RULES.dropWeights[id as keyof typeof POWERUPS]).toBeGreaterThan(0);
    }
  });
});
