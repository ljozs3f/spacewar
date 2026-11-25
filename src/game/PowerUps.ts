import Phaser from 'phaser';
import { getAssetDef } from '../config/assets';
import { DEPTH, GAME_HEIGHT, GAME_WIDTH } from '../config/game';
import { POWERUP_RULES, POWERUPS } from '../data/powerups';
import type { PowerUpDef, PowerUpId, WeaponId } from '../data/types';
import { WEAPON_ORDER, WEAPONS } from '../data/weapons';
import { clamp } from '../logic/math';
import { cycledWeapon } from '../logic/weapons';
import { FX, fitToAsset } from './textures';

export interface PowerUp {
  readonly sprite: Phaser.GameObjects.Image;
  readonly glow: Phaser.GameObjects.Image;
  def: PowerUpDef;
  active: boolean;
  age: number;
  baseX: number;
  /** Weapon power-ups start the type cycle at this index of WEAPON_ORDER. */
  weaponStart: number;
}

/** Falling pickups (pooled). The weapon pickup alternates between weapon types while it falls. */
export class PowerUpManager {
  readonly items: PowerUp[] = [];

  constructor(scene: Phaser.Scene) {
    for (let i = 0; i < POWERUP_RULES.poolSize; i++) {
      const glow = scene.add
        .image(-100, -100, FX.glow)
        .setDepth(DEPTH.powerups - 1)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setVisible(false);
      const sprite = scene.add.image(-100, -100, 'powerup_weapon').setDepth(DEPTH.powerups).setVisible(false);
      this.items.push({
        sprite,
        glow,
        def: POWERUPS.weapon,
        active: false,
        age: 0,
        baseX: 0,
        weaponStart: 0,
      });
    }
  }

  get count(): number {
    return this.items.filter((p) => p.active).length;
  }

  spawn(id: PowerUpId, x: number, y: number, weaponStart = 0): void {
    const p = this.items.find((item) => !item.active);
    if (!p) return;
    const def = POWERUPS[id];
    p.def = def;
    p.active = true;
    p.age = 0;
    p.weaponStart = weaponStart;
    p.baseX = clamp(x, 30, GAME_WIDTH - 30);
    p.sprite.setTexture(def.texture).clearTint().setPosition(p.baseX, y).setVisible(true);
    fitToAsset(p.sprite, getAssetDef(def.texture));
    p.glow.setPosition(p.baseX, y).setVisible(true).setTint(def.color);
  }

  /** The weapon type a weapon pickup currently offers. */
  weaponOf(p: PowerUp): WeaponId {
    return cycledWeapon(WEAPON_ORDER, p.weaponStart, p.age, POWERUP_RULES.weaponCycleMs);
  }

  kill(p: PowerUp): void {
    p.active = false;
    p.sprite.setVisible(false);
    p.glow.setVisible(false);
  }

  clear(): void {
    for (const p of this.items) this.kill(p);
  }

  update(deltaMs: number): void {
    const dt = deltaMs / 1000;
    for (const p of this.items) {
      if (!p.active) continue;
      p.age += deltaMs;
      const y = p.sprite.y + p.def.fallSpeed * dt;
      const x =
        p.baseX +
        Math.sin((p.age / POWERUP_RULES.wobblePeriodMs) * Math.PI * 2) * POWERUP_RULES.wobbleAmplitude;
      p.sprite.setPosition(x, y);
      const pulse = 0.55 + Math.sin(p.age / 140) * 0.15;
      p.glow.setPosition(x, y).setAlpha(pulse).setScale(0.75);
      if (p.def.id === 'weapon') {
        const color = WEAPONS[this.weaponOf(p)].color;
        p.sprite.setTint(color);
        p.glow.setTint(color);
      }
      if (y > GAME_HEIGHT + 30) this.kill(p);
    }
  }
}
