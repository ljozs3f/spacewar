import Phaser from 'phaser';
import { getAssetDef } from '../config/assets';
import { DEPTH, GAME_WIDTH } from '../config/game';
import type { BossAttackDef, BossDef, EnemyTypeId } from '../data/types';
import { bossMaxHp, bossPhaseIndex } from '../logic/boss';
import { angleTo, degToRad } from '../logic/math';
import { aimedBurst, clampAimDown, fanPattern, ringPattern, spiralPattern } from '../logic/patterns';
import type { Rng } from '../logic/rng';
import { fitToAsset } from './textures';

export interface BossCallbacks {
  fire(x: number, y: number, angle: number, speed: number): void;
  spawnMinion(type: EnemyTypeId, x: number, y: number): void;
  phaseChanged(phase: number): void;
  /** Called repeatedly while the boss is blowing up. */
  explosion(x: number, y: number, big: boolean): void;
  /** The death sequence finished. */
  defeated(x: number, y: number): void;
}

interface PendingShot {
  atMs: number;
  muzzle: number;
  angle: number;
  speed: number;
}

export type BossState = 'inactive' | 'entering' | 'fighting' | 'dying';

const ENTRY_MS = 2600;
const DYING_MS = 1800;

/** A large enemy with an HP bar, movement and phase-based attack patterns (all from `src/data/bosses.ts`). */
export class Boss {
  readonly sprite: Phaser.GameObjects.Image;
  state: BossState = 'inactive';
  def: BossDef | null = null;
  hp = 0;
  maxHp = 0;
  encounter = 1;
  phase = 0;

  private readonly callbacks: BossCallbacks;
  private rng: Rng | null = null;
  private time = 0;
  private stateTime = 0;
  private weave = 0;
  private attackTimers: number[] = [];
  private minionTimer = 0;
  private pending: PendingShot[] = [];
  private flashMs = 0;
  private nextExplosionMs = 0;
  private size = 256;

  constructor(scene: Phaser.Scene, callbacks: BossCallbacks) {
    this.callbacks = callbacks;
    this.sprite = scene.add
      .image(GAME_WIDTH / 2, -200, 'boss_1')
      .setDepth(DEPTH.boss)
      .setVisible(false);
  }

  get active(): boolean {
    return this.state !== 'inactive';
  }

  /** Bullets only hurt the boss once it has finished entering. */
  get hittable(): boolean {
    return this.state === 'fighting';
  }

  get hpFraction(): number {
    return this.maxHp > 0 ? Math.max(0, this.hp) / this.maxHp : 0;
  }

  start(def: BossDef, encounter: number, rng: Rng): void {
    const asset = getAssetDef(def.texture);
    this.def = def;
    this.rng = rng;
    this.encounter = encounter;
    this.maxHp = bossMaxHp(def.baseHp, def.hpGrowth, encounter);
    this.hp = this.maxHp;
    this.size = asset.width;
    this.phase = 0;
    this.time = 0;
    this.stateTime = 0;
    this.weave = 0;
    this.pending = [];
    this.state = 'entering';
    this.sprite.setTexture(def.texture).clearTint().setVisible(true).setAlpha(1);
    fitToAsset(this.sprite, asset);
    this.sprite.setPosition(GAME_WIDTH / 2, -asset.height / 2);
    this.resetTimers();
  }

  deactivate(): void {
    this.state = 'inactive';
    this.pending = [];
    this.sprite.setVisible(false);
  }

  /** Calls `fn` with each hit circle in world coordinates. */
  forEachHitCircle(fn: (x: number, y: number, r: number) => void): void {
    if (!this.def) return;
    for (const c of this.def.hitCircles) {
      fn(this.sprite.x + c.x * this.size, this.sprite.y + c.y * this.size, c.r * this.size);
    }
  }

  /** True if a circle overlaps any of the boss's hit circles. */
  hitTest(x: number, y: number, r: number): boolean {
    if (!this.def) return false;
    for (const c of this.def.hitCircles) {
      const cx = this.sprite.x + c.x * this.size;
      const cy = this.sprite.y + c.y * this.size;
      const rr = c.r * this.size + r;
      if ((cx - x) * (cx - x) + (cy - y) * (cy - y) <= rr * rr) return true;
    }
    return false;
  }

  /** Applies damage; returns true when this hit destroyed the boss. */
  damage(amount: number): boolean {
    if (!this.def || this.state !== 'fighting') return false;
    this.hp -= amount;
    this.flashMs = 60;
    this.sprite.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    if (this.hp <= 0) {
      this.hp = 0;
      this.state = 'dying';
      this.stateTime = 0;
      this.pending = [];
      return true;
    }
    const phase = bossPhaseIndex(this.hpFraction, this.def.phases);
    if (phase !== this.phase) {
      this.phase = phase;
      this.resetTimers();
      this.callbacks.phaseChanged(phase);
    }
    return false;
  }

  update(deltaMs: number, playerX: number, playerY: number): void {
    const def = this.def;
    const rng = this.rng;
    if (!def || !rng || this.state === 'inactive') return;
    const dt = deltaMs / 1000;
    this.time += deltaMs;
    this.stateTime += deltaMs;

    if (this.flashMs > 0) {
      this.flashMs -= deltaMs;
      if (this.flashMs <= 0) this.sprite.clearTint();
    }

    if (this.state === 'entering') {
      const t = Math.min(1, this.stateTime / ENTRY_MS);
      const eased = 1 - Math.pow(1 - t, 3);
      this.sprite.y = -this.size / 2 + (def.homeY + this.size / 2) * eased;
      if (t >= 1) {
        this.state = 'fighting';
        this.stateTime = 0;
      }
      return;
    }

    if (this.state === 'dying') {
      this.sprite.x += Math.sin(this.time / 30) * 1.5;
      this.nextExplosionMs -= deltaMs;
      if (this.nextExplosionMs <= 0) {
        this.nextExplosionMs = 110;
        const x = this.sprite.x + rng.range(-0.4, 0.4) * this.size;
        const y = this.sprite.y + rng.range(-0.35, 0.35) * this.size;
        this.callbacks.explosion(x, y, false);
      }
      this.sprite.setAlpha(1 - (this.stateTime / DYING_MS) * 0.5);
      if (this.stateTime >= DYING_MS) {
        this.callbacks.explosion(this.sprite.x, this.sprite.y, true);
        this.callbacks.defeated(this.sprite.x, this.sprite.y);
        this.deactivate();
      }
      return;
    }

    // Fighting: weave left and right, bob up and down.
    const phase = def.phases[this.phase] ?? def.phases[0];
    if (!phase) return;
    this.weave += phase.moveSpeed * dt;
    this.sprite.x = GAME_WIDTH / 2 + Math.sin(this.weave) * def.weaveX;
    this.sprite.y = def.homeY + Math.sin(this.time / 700) * 12;

    phase.attacks.forEach((attack, i) => {
      const left = (this.attackTimers[i] ?? attack.everyMs) - deltaMs;
      if (left <= 0) {
        this.attack(attack, i, playerX, playerY);
        this.attackTimers[i] = attack.everyMs * rng.range(0.85, 1.15);
      } else {
        this.attackTimers[i] = left;
      }
    });

    if (phase.minions) {
      this.minionTimer -= deltaMs;
      if (this.minionTimer <= 0) {
        this.minionTimer = phase.minions.everyMs;
        for (let i = 0; i < phase.minions.count; i++) {
          const side = i % 2 === 0 ? -1 : 1;
          this.callbacks.spawnMinion(
            phase.minions.type,
            this.sprite.x + side * this.size * 0.3,
            this.sprite.y + this.size * 0.15,
          );
        }
      }
    }

    // Fire queued bullets (bursts and spirals are spread over time).
    for (let i = this.pending.length - 1; i >= 0; i--) {
      const shot = this.pending[i] as PendingShot;
      if (shot.atMs > this.time) continue;
      const m = this.muzzle(shot.muzzle);
      this.callbacks.fire(m.x, m.y, shot.angle, shot.speed);
      this.pending.splice(i, 1);
    }
  }

  private resetTimers(): void {
    const phase = this.def?.phases[this.phase];
    // Stagger attacks so they do not all start at once.
    this.attackTimers = phase ? phase.attacks.map((a, i) => a.everyMs * (0.4 + 0.3 * i)) : [];
    this.minionTimer = phase?.minions ? phase.minions.everyMs * 0.5 : 0;
  }

  private muzzle(index: number): { x: number; y: number } {
    const m = this.def?.muzzles[index] ?? { x: 0, y: 0.3 };
    return { x: this.sprite.x + m.x * this.size, y: this.sprite.y + m.y * this.size };
  }

  private attack(attack: BossAttackDef, index: number, playerX: number, playerY: number): void {
    const muzzleCount = this.def?.muzzles.length ?? 1;
    const queue = (
      muzzle: number,
      shots: readonly { angle: number; speed: number; delayMs: number }[],
    ): void => {
      for (const s of shots)
        this.pending.push({ atMs: this.time + s.delayMs, muzzle, angle: s.angle, speed: s.speed });
    };
    const aimFrom = (muzzle: number): number => {
      const m = this.muzzle(muzzle);
      return clampAimDown(angleTo(m.x, m.y, playerX, playerY), 70);
    };

    switch (attack.pattern) {
      case 'fan':
        queue(0, fanPattern(aimFrom(0), attack.count, attack.spreadDeg ?? 60, attack.speed));
        break;
      case 'aimed': {
        // Alternate between the side muzzles.
        const muzzle = muzzleCount > 1 ? 1 + ((index + Math.floor(this.time / 1000)) % (muzzleCount - 1)) : 0;
        queue(muzzle, aimedBurst(aimFrom(muzzle), attack.count, attack.intervalMs ?? 120, attack.speed));
        break;
      }
      case 'ring':
        queue(0, ringPattern(attack.count, attack.speed, degToRad(this.time / 20)));
        break;
      case 'spiral':
        queue(
          0,
          spiralPattern(
            degToRad(this.time / 10),
            attack.count,
            attack.stepDeg ?? 15,
            attack.intervalMs ?? 60,
            attack.speed,
            attack.arms ?? 1,
          ),
        );
        break;
    }
  }
}
