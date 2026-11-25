import Phaser from 'phaser';
import { getAssetDef } from '../config/assets';
import { DEPTH, GAME_WIDTH, PLAYER } from '../config/game';
import { POWERUP_RULES } from '../data/powerups';
import { clamp } from '../logic/math';
import { FX, fitToAsset } from './textures';

export interface PlayerInput {
  readonly left: boolean;
  readonly right: boolean;
  readonly up: boolean;
  readonly down: boolean;
}

/** Hit circle radius as a fraction of the sprite width (smaller than the ship: fair hits). */
const HIT_SCALE = 0.19;

export class Player {
  readonly sprite: Phaser.GameObjects.Image;
  readonly radius: number;
  alive = true;
  invulnerableMs = 0;
  shieldMs = 0;
  fireCooldownMs = 0;

  private readonly flame: Phaser.GameObjects.Image;
  private readonly shield: Phaser.GameObjects.Image;
  private time = 0;

  constructor(scene: Phaser.Scene) {
    const asset = getAssetDef('player');
    this.sprite = scene.add.image(GAME_WIDTH / 2, PLAYER.startY, 'player').setDepth(DEPTH.player);
    fitToAsset(this.sprite, asset);
    this.radius = asset.width * HIT_SCALE;
    this.flame = scene.add
      .image(this.sprite.x, this.sprite.y, FX.glow)
      .setDepth(DEPTH.player - 1)
      .setTint(0xff9a3d)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(0.45, 0.6);
    this.shield = scene.add
      .image(this.sprite.x, this.sprite.y, FX.shield)
      .setDepth(DEPTH.player + 1)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDisplaySize(asset.width * 1.45, asset.height * 1.45)
      .setVisible(false);
  }

  get x(): number {
    return this.sprite.x;
  }

  get y(): number {
    return this.sprite.y;
  }

  get hasShield(): boolean {
    return this.shieldMs > 0;
  }

  /** Invulnerable after respawn (the shield is handled separately). */
  get isInvulnerable(): boolean {
    return this.invulnerableMs > 0;
  }

  reset(): void {
    this.sprite.setPosition(GAME_WIDTH / 2, PLAYER.startY);
    this.alive = true;
    this.invulnerableMs = 0;
    this.shieldMs = 0;
    this.fireCooldownMs = 0;
    this.sprite.setVisible(true).setAlpha(1);
  }

  giveShield(ms: number = POWERUP_RULES.shieldDurationMs): void {
    this.shieldMs = Math.max(this.shieldMs, ms);
  }

  die(): void {
    this.alive = false;
    this.shieldMs = 0;
    this.sprite.setVisible(false);
  }

  respawn(): void {
    this.sprite.setPosition(GAME_WIDTH / 2, PLAYER.startY);
    this.alive = true;
    this.invulnerableMs = PLAYER.respawnInvulnerableMs;
    this.fireCooldownMs = 0;
    this.sprite.setVisible(true);
  }

  update(deltaMs: number, input: PlayerInput): void {
    const dt = deltaMs / 1000;
    this.time += deltaMs;
    this.fireCooldownMs = Math.max(0, this.fireCooldownMs - deltaMs);
    this.invulnerableMs = Math.max(0, this.invulnerableMs - deltaMs);
    this.shieldMs = Math.max(0, this.shieldMs - deltaMs);

    if (this.alive) {
      const dx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      this.sprite.x = clamp(
        this.sprite.x + dx * PLAYER.speed * dt,
        PLAYER.marginX,
        GAME_WIDTH - PLAYER.marginX,
      );
      if (PLAYER.allowVerticalMovement) {
        const dy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
        this.sprite.y = clamp(this.sprite.y + dy * PLAYER.speed * dt, PLAYER.minY, PLAYER.maxY);
      }
      // Slight bank when moving.
      this.sprite.setRotation(dx * 0.12);
      // Blink while invulnerable.
      this.sprite.setAlpha(this.invulnerableMs > 0 && Math.floor(this.time / 90) % 2 === 0 ? 0.25 : 1);
    }

    const h = this.sprite.displayHeight;
    this.flame
      .setPosition(this.sprite.x, this.sprite.y + h * 0.42)
      .setVisible(this.alive)
      .setAlpha(0.6 + Math.random() * 0.4);

    const shieldVisible = this.alive && this.shieldMs > 0;
    const warning = this.shieldMs < POWERUP_RULES.shieldWarningMs && Math.floor(this.time / 120) % 2 === 0;
    this.shield
      .setPosition(this.sprite.x, this.sprite.y)
      .setVisible(shieldVisible && !warning)
      .setRotation(this.time / 900)
      .setAlpha(0.75 + Math.sin(this.time / 120) * 0.2);
  }
}
