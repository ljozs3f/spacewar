import type { WeaponDef, WeaponId } from '../data/types';
import { degToRad } from './math';

export interface WeaponState {
  readonly type: WeaponId;
  /** 1-based level. */
  readonly level: number;
}

export interface PlayerBulletSpawn {
  readonly x: number;
  readonly y: number;
  readonly vx: number;
  readonly vy: number;
  readonly damage: number;
}

export function maxLevel(def: WeaponDef): number {
  return def.levels.length;
}

/** Fire interval for a weapon at a level, ms. */
export function fireInterval(def: WeaponDef, level: number): number {
  const lvl = def.levels[Math.min(Math.max(level, 1), def.levels.length) - 1];
  if (!lvl) throw new Error(`Weapon ${def.id} has no levels`);
  return lvl.fireIntervalMs;
}

/** Bullets fired by one trigger pull from (x, y). Angle 0 is straight up. */
export function fireWeapon(def: WeaponDef, level: number, x: number, y: number): PlayerBulletSpawn[] {
  const lvl = def.levels[Math.min(Math.max(level, 1), def.levels.length) - 1];
  if (!lvl) return [];
  return lvl.shots.map((shot) => {
    const a = degToRad(shot.angleDeg);
    return {
      x: x + shot.offsetX,
      y,
      vx: Math.sin(a) * def.bulletSpeed,
      vy: -Math.cos(a) * def.bulletSpeed,
      damage: def.damage,
    };
  });
}

export interface PickupResult {
  readonly state: WeaponState;
  /** True if the weapon was already at its max level (the game awards bonus points instead). */
  readonly maxed: boolean;
}

/**
 * Weapon power-up rules: the same type raises the level by one (up to the max),
 * a different type switches weapons and keeps the level.
 */
export function applyWeaponPickup(state: WeaponState, picked: WeaponId, maxLevels: number): PickupResult {
  if (picked !== state.type) {
    return { state: { type: picked, level: Math.min(state.level, maxLevels) }, maxed: false };
  }
  if (state.level >= maxLevels) return { state, maxed: true };
  return { state: { type: state.type, level: state.level + 1 }, maxed: false };
}

/** Weapon after the player dies: loses `levelsLost` levels, never below level 1. Type is kept. */
export function weaponAfterDeath(state: WeaponState, levelsLost = 1): WeaponState {
  return { type: state.type, level: Math.max(1, state.level - levelsLost) };
}

/** Which weapon type a falling weapon power-up offers after `elapsedMs`. */
export function cycledWeapon(
  order: readonly WeaponId[],
  startIndex: number,
  elapsedMs: number,
  cycleMs: number,
): WeaponId {
  if (order.length === 0) throw new Error('No weapons to cycle');
  const steps = cycleMs > 0 ? Math.floor(Math.max(0, elapsedMs) / cycleMs) : 0;
  return order[(startIndex + steps) % order.length] as WeaponId;
}
