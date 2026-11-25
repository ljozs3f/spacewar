import type Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/game';

export interface Bullet {
  readonly sprite: Phaser.GameObjects.Image;
  vx: number;
  vy: number;
  damage: number;
  radius: number;
  active: boolean;
}

/** Fixed-size pool of bullet images. Nothing is allocated after construction. */
export class BulletPool {
  readonly items: Bullet[] = [];
  private activeCount = 0;

  constructor(
    scene: Phaser.Scene,
    texture: string,
    size: number,
    depth: number,
    radius: number,
    blendMode: Phaser.BlendModes | number,
  ) {
    for (let i = 0; i < size; i++) {
      const sprite = scene.add
        .image(-100, -100, texture)
        .setDepth(depth)
        .setBlendMode(blendMode)
        .setVisible(false)
        .setActive(false);
      this.items.push({ sprite, vx: 0, vy: 0, damage: 0, radius, active: false });
    }
  }

  get count(): number {
    return this.activeCount;
  }

  /** Returns null when the pool is exhausted (the shot is simply dropped). */
  spawn(x: number, y: number, vx: number, vy: number, damage: number, tint: number): Bullet | null {
    for (const b of this.items) {
      if (b.active) continue;
      b.active = true;
      b.vx = vx;
      b.vy = vy;
      b.damage = damage;
      b.sprite
        .setPosition(x, y)
        .setRotation(Math.atan2(vy, vx) + Math.PI / 2)
        .setTint(tint)
        .setVisible(true)
        .setActive(true);
      this.activeCount++;
      return b;
    }
    return null;
  }

  kill(b: Bullet): void {
    if (!b.active) return;
    b.active = false;
    b.sprite.setVisible(false).setActive(false);
    this.activeCount--;
  }

  update(deltaMs: number): void {
    const dt = deltaMs / 1000;
    const margin = 24;
    for (const b of this.items) {
      if (!b.active) continue;
      const s = b.sprite;
      s.x += b.vx * dt;
      s.y += b.vy * dt;
      if (s.y < -margin || s.y > GAME_HEIGHT + margin || s.x < -margin || s.x > GAME_WIDTH + margin) {
        this.kill(b);
      }
    }
  }

  clear(): void {
    for (const b of this.items) this.kill(b);
  }
}
