import type { BossDef, BossId } from './types';

export const BOSSES: Readonly<Record<BossId, BossDef>> = {
  boss_1: {
    id: 'boss_1',
    name: 'Hive Carrier',
    texture: 'boss_1',
    baseHp: 160,
    hpGrowth: 0.5,
    scorePerEncounter: 5000,
    hitCircles: [
      { x: 0, y: -0.05, r: 0.3 },
      { x: -0.3, y: 0.05, r: 0.15 },
      { x: 0.3, y: 0.05, r: 0.15 },
    ],
    muzzles: [
      { x: 0, y: 0.32 },
      { x: -0.3, y: 0.22 },
      { x: 0.3, y: 0.22 },
    ],
    homeY: 172,
    weaveX: 230,
    drops: 3,
    color: 0xff4fd8,
    phases: [
      {
        fromHp: 1,
        moveSpeed: 0.55,
        attacks: [
          { pattern: 'fan', everyMs: 1700, count: 7, spreadDeg: 60, speed: 200 },
          { pattern: 'aimed', everyMs: 2300, count: 3, intervalMs: 120, speed: 260 },
        ],
      },
      {
        fromHp: 0.66,
        moveSpeed: 0.7,
        attacks: [
          { pattern: 'fan', everyMs: 1900, count: 9, spreadDeg: 80, speed: 210 },
          { pattern: 'ring', everyMs: 2900, count: 16, speed: 170 },
          { pattern: 'aimed', everyMs: 2600, count: 4, intervalMs: 110, speed: 270 },
        ],
        minions: { type: 'drone', count: 2, everyMs: 6000 },
      },
      {
        fromHp: 0.33,
        moveSpeed: 1,
        attacks: [
          { pattern: 'spiral', everyMs: 3600, count: 36, intervalMs: 55, stepDeg: 17, arms: 2, speed: 190 },
          { pattern: 'fan', everyMs: 1400, count: 9, spreadDeg: 90, speed: 230 },
          { pattern: 'aimed', everyMs: 2000, count: 5, intervalMs: 90, speed: 290 },
        ],
        minions: { type: 'fighter', count: 2, everyMs: 7000 },
      },
    ],
  },
};
