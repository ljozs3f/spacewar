import type { PowerUpDef, PowerUpId } from './types';

export const POWERUPS: Readonly<Record<PowerUpId, PowerUpDef>> = {
  weapon: {
    id: 'weapon',
    name: 'Weapon',
    texture: 'powerup_weapon',
    fallSpeed: 85,
    radius: 18,
    color: 0xffffff,
  },
  shield: {
    id: 'shield',
    name: 'Shield',
    texture: 'powerup_shield',
    fallSpeed: 85,
    radius: 18,
    color: 0x6fe8ff,
  },
  life: {
    id: 'life',
    name: 'Extra Life',
    texture: 'powerup_life',
    fallSpeed: 75,
    radius: 18,
    color: 0xff5f8f,
  },
};

export const POWERUP_RULES = {
  /** Relative chance of each item when an enemy drops something. */
  dropWeights: { weapon: 55, shield: 30, life: 15 } as Readonly<Record<PowerUpId, number>>,
  /** The weapon power-up switches between weapon types this often while falling, ms. */
  weaponCycleMs: 1200,
  shieldDurationMs: 8000,
  /** Shield starts blinking this long before it runs out, ms. */
  shieldWarningMs: 1800,
  maxLifeDropsPerLevel: 1,
  /** Horizontal wobble while falling. */
  wobbleAmplitude: 14,
  wobblePeriodMs: 1600,
  /** Size of the power-up pool. */
  poolSize: 16,
} as const;
