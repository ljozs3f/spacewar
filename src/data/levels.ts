import type { BossId, LevelDef } from './types';

/**
 * Handcrafted normal levels, played in order. Every LEVELS.bossEvery-th level is a boss level and does
 * not consume an entry here: levels 1-9 use entries 0-8, level 10 is a boss, levels 11-13 use 9-11.
 * After the last entry the list repeats with the difficulty of the current level number.
 *
 * Layout characters: D drone, F fighter, H heavy, . empty.
 */
export const NORMAL_LEVELS: readonly LevelDef[] = [
  {
    name: 'First Contact',
    layout: ['...FFFF...', '..DDDDDD..', '..DDDDDD..'],
    waves: [
      { rows: [1], side: 'left', path: 'loop', delayMs: 300 },
      { rows: [1], side: 'right', path: 'loop', mirror: true, delayMs: 500 },
      { rows: [0], path: 'side', alternate: true, delayMs: 700 },
      { rows: [2], side: 'left', path: 'hook', delayMs: 700 },
      { rows: [2], side: 'right', path: 'hook', mirror: true, delayMs: 300 },
    ],
  },
  {
    name: 'Twin Wings',
    layout: ['..FF..FF..', '.DDDDDDDD.', '.DDDDDDDD.'],
    waves: [
      { rows: [1], path: 'loop', alternate: true, delayMs: 300 },
      { rows: [0], side: 'left', path: 'cross', delayMs: 600 },
      { rows: [0], side: 'right', path: 'cross', mirror: true, delayMs: 300 },
      { rows: [2], path: 'side', alternate: true, delayMs: 600 },
    ],
  },
  {
    name: 'Heavy Metal',
    layout: ['...HHHH...', '..FFFFFF..', '.DDDDDDDD.', '.DDDDDDDD.'],
    waves: [
      { rows: [2], side: 'left', path: 'loop', delayMs: 300 },
      { rows: [2], side: 'right', path: 'loop', mirror: true, delayMs: 300 },
      { rows: [0, 1], path: 'dropS', alternate: true, delayMs: 600 },
      { rows: [3], path: 'side', alternate: true, delayMs: 600 },
    ],
  },
  {
    name: 'Crossfire',
    layout: ['H..FFFF..H', '.FFDDDDFF.', 'DDDDDDDDDD'],
    waves: [
      { rows: [2], side: 'left', path: 'cross', delayMs: 300 },
      { rows: [2], side: 'right', path: 'cross', mirror: true, delayMs: 300 },
      { rows: [1], path: 'loop', alternate: true, delayMs: 600 },
      { rows: [0], path: 'rise', alternate: true, delayMs: 600 },
    ],
  },
  {
    name: 'Gauntlet',
    layout: ['..HH..HH..', '.FFFFFFFF.', 'DDDDDDDDDD', '.DDDDDDDD.'],
    waves: [
      { rows: [1], side: 'left', path: 'hook', delayMs: 300 },
      { rows: [1], side: 'right', path: 'hook', mirror: true, delayMs: 200 },
      { rows: [2], path: 'loop', alternate: true, delayMs: 600 },
      { rows: [0], path: 'side', alternate: true, delayMs: 500 },
      { rows: [3], side: 'left', path: 'rise', delayMs: 500 },
      { rows: [3], side: 'right', path: 'rise', mirror: true, delayMs: 200 },
    ],
  },
  {
    name: 'Pincer',
    layout: ['HH......HH', 'FFF....FFF', 'DDDDDDDDDD', 'DDDDDDDDDD'],
    waves: [
      { rows: [0, 1], side: 'left', path: 'side', delayMs: 300 },
      { rows: [0, 1], side: 'right', path: 'side', mirror: true, delayMs: 200 },
      { rows: [2], path: 'cross', alternate: true, delayMs: 600 },
      { rows: [3], path: 'dropS', alternate: true, delayMs: 600 },
    ],
  },
  {
    name: 'Arrowhead',
    layout: ['....HH....', '...FFFF...', '..DDDDDD..', '.DDDDDDDD.', 'DDDDDDDDDD'],
    waves: [
      { rows: [4], path: 'loop', alternate: true, delayMs: 300 },
      { rows: [3], path: 'side', alternate: true, delayMs: 500 },
      { rows: [2], side: 'left', path: 'hook', delayMs: 500 },
      { rows: [2], side: 'right', path: 'hook', mirror: true, delayMs: 200 },
      { rows: [0, 1], path: 'dropS', alternate: true, delayMs: 500 },
    ],
  },
  {
    name: 'Fortress',
    layout: ['.HHHHHHHH.', '.FF.FF.FF.', 'DDDDDDDDDD', 'DDDDDDDDDD'],
    waves: [
      { rows: [2], side: 'left', path: 'cross', delayMs: 300 },
      { rows: [2], side: 'right', path: 'cross', mirror: true, delayMs: 200 },
      { rows: [3], path: 'rise', alternate: true, delayMs: 600 },
      { rows: [1], path: 'loop', alternate: true, delayMs: 600 },
      { rows: [0], side: 'left', path: 'hook', delayMs: 500 },
      { rows: [0], side: 'right', path: 'hook', mirror: true, delayMs: 200 },
    ],
  },
  {
    name: 'Storm Front',
    layout: ['HH.HHHH.HH', 'FFFFFFFFFF', 'DDDDDDDDDD', 'DDDDDDDDDD'],
    waves: [
      { rows: [2], path: 'loop', alternate: true, delayMs: 300, intervalMs: 140 },
      { rows: [3], path: 'side', alternate: true, delayMs: 500, intervalMs: 140 },
      { rows: [1], side: 'left', path: 'dropS', delayMs: 500 },
      { rows: [1], side: 'right', path: 'dropS', mirror: true, delayMs: 200 },
      { rows: [0], path: 'cross', alternate: true, delayMs: 500 },
    ],
  },
  {
    name: 'Checkerboard',
    layout: ['H.H.H.H.H.', '.F.F.F.F.F', 'D.D.D.D.D.', '.D.D.D.D.D', 'D.D.D.D.D.'],
    waves: [
      { rows: [2, 3, 4], side: 'left', path: 'loop', delayMs: 300 },
      { rows: [2, 3, 4], side: 'right', path: 'loop', mirror: true, delayMs: 200 },
      { rows: [1], path: 'side', alternate: true, delayMs: 600 },
      { rows: [0], path: 'cross', alternate: true, delayMs: 600 },
    ],
  },
  {
    name: 'Twin Towers',
    layout: ['.HH....HH.', '.FF....FF.', 'DDDD..DDDD', 'DDDD..DDDD', 'DDDD..DDDD'],
    waves: [
      { rows: [2, 3, 4], side: 'left', path: 'side', delayMs: 300, intervalMs: 120 },
      { rows: [2, 3, 4], side: 'right', path: 'side', mirror: true, delayMs: 200, intervalMs: 120 },
      { rows: [0, 1], side: 'left', path: 'rise', delayMs: 600 },
      { rows: [0, 1], side: 'right', path: 'rise', mirror: true, delayMs: 200 },
    ],
  },
  {
    name: 'Last Stand',
    layout: ['HHHHHHHHHH', 'FFFFFFFFFF', 'FDDDDDDDDF', 'DDDDDDDDDD'],
    waves: [
      { rows: [3], path: 'loop', alternate: true, delayMs: 300 },
      { rows: [2], path: 'hook', alternate: true, delayMs: 500 },
      { rows: [1], side: 'left', path: 'cross', delayMs: 500 },
      { rows: [1], side: 'right', path: 'cross', mirror: true, delayMs: 200 },
      { rows: [0], path: 'dropS', alternate: true, delayMs: 500 },
    ],
  },
];

/** Boss levels cycle through this list. */
export const BOSS_ROTATION: readonly BossId[] = ['boss_1'];

/** Default spacing between enemies of a wave, ms. */
export const DEFAULT_WAVE_INTERVAL_MS = 150;
