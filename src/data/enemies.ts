import type { EnemyDef, EnemyTypeId } from './types';

export const ENEMIES: Readonly<Record<EnemyTypeId, EnemyDef>> = {
  drone: {
    id: 'drone',
    name: 'Drone',
    texture: 'enemy_drone',
    hp: 1,
    scoreFormation: 50,
    scoreAttacking: 100,
    speed: 1,
    hitScale: 0.38,
    diveKind: 'swoop',
    canLead: false,
    dropChance: 0.03,
    shot: { pattern: 'straight', count: 1, spreadDeg: 0, perDive: [0, 1], formationPerSec: 0.01 },
    color: 0x7dff7a,
  },
  fighter: {
    id: 'fighter',
    name: 'Fighter',
    texture: 'enemy_fighter',
    hp: 2,
    scoreFormation: 80,
    scoreAttacking: 160,
    speed: 1.15,
    hitScale: 0.38,
    diveKind: 'swoop',
    canLead: true,
    dropChance: 0.06,
    shot: { pattern: 'aimed', count: 1, spreadDeg: 0, perDive: [1, 2], formationPerSec: 0.02 },
    color: 0xff6a4d,
  },
  heavy: {
    id: 'heavy',
    name: 'Heavy',
    texture: 'enemy_heavy',
    hp: 4,
    scoreFormation: 150,
    scoreAttacking: 300,
    speed: 0.85,
    hitScale: 0.42,
    diveKind: 'uturn',
    canLead: true,
    dropChance: 0.15,
    shot: { pattern: 'spread', count: 3, spreadDeg: 26, perDive: [1, 2], formationPerSec: 0.03 },
    color: 0xc77dff,
  },
};

/** Upgrade order used by the enemy mix scaling: drone -> fighter -> heavy. */
export const ENEMY_UPGRADES: Readonly<Partial<Record<EnemyTypeId, EnemyTypeId>>> = {
  drone: 'fighter',
  fighter: 'heavy',
};

/** Characters used in level layouts. */
export const LAYOUT_CHARS: Readonly<Record<string, EnemyTypeId>> = {
  D: 'drone',
  F: 'fighter',
  H: 'heavy',
};
