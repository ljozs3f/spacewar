import type { WeaponDef, WeaponId } from './types';

export const WEAPONS: Readonly<Record<WeaponId, WeaponDef>> = {
  blaster: {
    id: 'blaster',
    name: 'Blaster',
    color: 0x5fd4ff,
    bulletSpeed: 640,
    damage: 1,
    levels: [
      { fireIntervalMs: 180, shots: [{ offsetX: 0, angleDeg: 0 }] },
      {
        fireIntervalMs: 160,
        shots: [
          { offsetX: -8, angleDeg: 0 },
          { offsetX: 8, angleDeg: 0 },
        ],
      },
      {
        fireIntervalMs: 140,
        shots: [
          { offsetX: -12, angleDeg: -4 },
          { offsetX: 0, angleDeg: 0 },
          { offsetX: 12, angleDeg: 4 },
        ],
      },
    ],
  },
  spread: {
    id: 'spread',
    name: 'Spread',
    color: 0xffa83a,
    bulletSpeed: 560,
    damage: 1,
    levels: [
      {
        fireIntervalMs: 260,
        shots: [
          { offsetX: -4, angleDeg: -10 },
          { offsetX: 0, angleDeg: 0 },
          { offsetX: 4, angleDeg: 10 },
        ],
      },
      {
        fireIntervalMs: 240,
        shots: [
          { offsetX: -8, angleDeg: -20 },
          { offsetX: -4, angleDeg: -10 },
          { offsetX: 0, angleDeg: 0 },
          { offsetX: 4, angleDeg: 10 },
          { offsetX: 8, angleDeg: 20 },
        ],
      },
      {
        fireIntervalMs: 220,
        shots: [
          { offsetX: -12, angleDeg: -30 },
          { offsetX: -8, angleDeg: -20 },
          { offsetX: -4, angleDeg: -10 },
          { offsetX: 0, angleDeg: 0 },
          { offsetX: 4, angleDeg: 10 },
          { offsetX: 8, angleDeg: 20 },
          { offsetX: 12, angleDeg: 30 },
        ],
      },
    ],
  },
};

/** Order the weapon power-up cycles through while falling. */
export const WEAPON_ORDER: readonly WeaponId[] = ['blaster', 'spread'];

export const STARTING_WEAPON: WeaponId = 'blaster';
