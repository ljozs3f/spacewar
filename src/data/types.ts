import type { AssetKey } from '../config/assets';

export type EnemyTypeId = 'drone' | 'fighter' | 'heavy';
export type WeaponId = 'blaster' | 'spread';
export type PowerUpId = 'weapon' | 'shield' | 'life';
export type BossId = 'boss_1';
export type EntryPathId = 'loop' | 'side' | 'cross' | 'dropS' | 'rise' | 'hook';

/** `swoop`: dive through the bottom of the screen and wrap around. `uturn`: dive and turn back up. */
export type DiveKind = 'swoop' | 'uturn';

export type EnemyShotPattern = 'straight' | 'aimed' | 'spread';

export interface EnemyDef {
  readonly id: EnemyTypeId;
  readonly name: string;
  readonly texture: AssetKey;
  readonly hp: number;
  /** Score when hit while sitting in formation. */
  readonly scoreFormation: number;
  /** Score when hit while entering or diving. */
  readonly scoreAttacking: number;
  /** Speed multiplier for entry and dive paths. */
  readonly speed: number;
  /** Hit circle radius as a fraction of the sprite width. */
  readonly hitScale: number;
  readonly diveKind: DiveKind;
  /** Can take wingmen along on a dive. */
  readonly canLead: boolean;
  /** Chance to drop a power-up when destroyed. */
  readonly dropChance: number;
  readonly shot: {
    readonly pattern: EnemyShotPattern;
    /** Bullets per shot (spread only). */
    readonly count: number;
    readonly spreadDeg: number;
    /** Shots fired per dive at fire rate 1, [min, max]. */
    readonly perDive: readonly [number, number];
    /** Average shots per second while sitting in formation, at fire rate 1. */
    readonly formationPerSec: number;
  };
  /** Explosion particle colour. */
  readonly color: number;
}

export interface ShotSpec {
  /** Horizontal offset from the ship's center, px. */
  readonly offsetX: number;
  /** 0 = straight up, positive = to the right. */
  readonly angleDeg: number;
}

export interface WeaponLevelDef {
  readonly fireIntervalMs: number;
  readonly shots: readonly ShotSpec[];
}

export interface WeaponDef {
  readonly id: WeaponId;
  readonly name: string;
  /** Bullet and power-up tint. */
  readonly color: number;
  readonly bulletSpeed: number;
  readonly damage: number;
  readonly levels: readonly WeaponLevelDef[];
}

export interface PowerUpDef {
  readonly id: PowerUpId;
  readonly name: string;
  readonly texture: AssetKey;
  /** Fall speed, px/s. */
  readonly fallSpeed: number;
  /** Pickup radius, px. */
  readonly radius: number;
  readonly color: number;
}

export type Side = 'left' | 'right' | 'all';

export interface WaveDef {
  /** Formation rows filled by this wave (0 = top row). */
  readonly rows: readonly number[];
  /** Restrict to the left or right half of the columns. Default: all. */
  readonly side?: Side;
  readonly path: EntryPathId;
  /** Mirror the entry path horizontally (enter from the right). */
  readonly mirror?: boolean;
  /** Enemies enter in pairs, one on the path and one on its mirror image. */
  readonly alternate?: boolean;
  /** Pause after the previous wave's last enemy (or the level start), ms. */
  readonly delayMs: number;
  /** Time between consecutive enemies (or pairs) of this wave, ms. Default 150. */
  readonly intervalMs?: number;
}

export interface LevelDef {
  readonly name: string;
  /** Formation rows; `D` drone, `F` fighter, `H` heavy, `.` empty. All rows have the same length. */
  readonly layout: readonly string[];
  readonly waves: readonly WaveDef[];
}

export type BossAttackPattern = 'fan' | 'aimed' | 'ring' | 'spiral';

export interface BossAttackDef {
  readonly pattern: BossAttackPattern;
  /** Time between attacks, ms. */
  readonly everyMs: number;
  /** Bullets per attack (fan, ring), shots per burst (aimed), or bullets per spiral. */
  readonly count: number;
  readonly speed: number;
  /** Total fan angle, degrees (fan). */
  readonly spreadDeg?: number;
  /** Time between bullets in a burst or spiral, ms. */
  readonly intervalMs?: number;
  /** Rotation per bullet, degrees (spiral). */
  readonly stepDeg?: number;
  /** Number of spiral arms (spiral). */
  readonly arms?: number;
}

export interface BossPhaseDef {
  /** The phase starts when the HP fraction drops to this value or below (first phase: 1). */
  readonly fromHp: number;
  /** Horizontal weave speed, radians of the sine per second. */
  readonly moveSpeed: number;
  readonly attacks: readonly BossAttackDef[];
  readonly minions?: { readonly type: EnemyTypeId; readonly count: number; readonly everyMs: number };
}

export interface BossDef {
  readonly id: BossId;
  readonly name: string;
  readonly texture: AssetKey;
  readonly baseHp: number;
  /** HP multiplier added per previous boss encounter (0.5 = +50 % each time). */
  readonly hpGrowth: number;
  /** Score = scorePerEncounter x encounter number. */
  readonly scorePerEncounter: number;
  /** Hit circles relative to the sprite center, as fractions of the sprite size. */
  readonly hitCircles: readonly { readonly x: number; readonly y: number; readonly r: number }[];
  /** Bullet origins relative to the sprite center, as fractions of the sprite size. */
  readonly muzzles: readonly { readonly x: number; readonly y: number }[];
  /** Resting y position of the center. */
  readonly homeY: number;
  /** Horizontal weave amplitude, px. */
  readonly weaveX: number;
  /** Power-ups dropped on death. */
  readonly drops: number;
  readonly color: number;
  readonly phases: readonly BossPhaseDef[];
}
