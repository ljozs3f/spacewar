import Phaser from 'phaser';
import { DEPTH } from '../config/game';
import { monoStyle } from '../ui/style';
import { FX } from './textures';

export type ExplosionSize = 'small' | 'medium' | 'large';

const SIZES: Record<ExplosionSize, { sparks: number; puffs: number; ring: number; speed: number }> = {
  small: { sparks: 14, puffs: 4, ring: 0.9, speed: 1 },
  medium: { sparks: 24, puffs: 7, ring: 1.4, speed: 1.2 },
  large: { sparks: 60, puffs: 16, ring: 3.2, speed: 1.6 },
};

const RING_POOL = 12;
const TEXT_POOL = 16;

/** Code-drawn visual effects: particle explosions, shock rings, score popups, flash and shake. */
export class Effects {
  private readonly scene: Phaser.Scene;
  private readonly sparks: Phaser.GameObjects.Particles.ParticleEmitter;
  private readonly puffs: Phaser.GameObjects.Particles.ParticleEmitter;
  private readonly rings: Phaser.GameObjects.Image[] = [];
  private readonly texts: Phaser.GameObjects.Text[] = [];

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.sparks = scene.add
      .particles(0, 0, FX.spark, {
        emitting: false,
        speed: { min: 60, max: 260 },
        lifespan: { min: 250, max: 650 },
        scale: { start: 1.2, end: 0 },
        alpha: { start: 1, end: 0 },
        blendMode: Phaser.BlendModes.ADD,
      })
      .setDepth(DEPTH.effects);
    this.puffs = scene.add
      .particles(0, 0, FX.glow, {
        emitting: false,
        speed: { min: 10, max: 70 },
        lifespan: { min: 300, max: 600 },
        scale: { start: 0.55, end: 1.1 },
        alpha: { start: 0.7, end: 0 },
        blendMode: Phaser.BlendModes.ADD,
      })
      .setDepth(DEPTH.effects);

    for (let i = 0; i < RING_POOL; i++) {
      this.rings.push(
        scene.add
          .image(0, 0, FX.ring)
          .setDepth(DEPTH.effects)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setVisible(false),
      );
    }
    for (let i = 0; i < TEXT_POOL; i++) {
      this.texts.push(
        scene.add
          .text(0, 0, '', monoStyle(14))
          .setOrigin(0.5)
          .setDepth(DEPTH.effects + 1)
          .setVisible(false),
      );
    }
  }

  /** Number of live particles (debug overlay). */
  get particleCount(): number {
    return this.sparks.getAliveParticleCount() + this.puffs.getAliveParticleCount();
  }

  explosion(x: number, y: number, color: number, size: ExplosionSize = 'small'): void {
    const s = SIZES[size];
    this.puffs.setParticleTint(color);
    this.puffs.explode(s.puffs, x, y);
    this.sparks.setParticleTint(0xffffff);
    this.sparks.explode(Math.ceil(s.sparks / 3), x, y);
    this.sparks.setParticleTint(color);
    this.sparks.explode(s.sparks, x, y);
    this.ring(x, y, color, s.ring);
  }

  hitSpark(x: number, y: number, color: number): void {
    this.sparks.setParticleTint(color);
    this.sparks.explode(4, x, y);
  }

  ring(x: number, y: number, color: number, scale: number, durationMs = 350): void {
    const ring = this.rings.find((r) => !r.visible);
    if (!ring) return;
    ring.setPosition(x, y).setTint(color).setScale(0.2).setAlpha(1).setVisible(true);
    this.scene.tweens.add({
      targets: ring,
      scale: scale,
      alpha: 0,
      duration: durationMs,
      ease: 'Cubic.easeOut',
      onComplete: () => ring.setVisible(false),
    });
  }

  popup(x: number, y: number, text: string, color = '#ffffff'): void {
    const label = this.texts.find((t) => !t.visible);
    if (!label) return;
    this.scene.tweens.killTweensOf(label);
    label.setText(text).setColor(color).setPosition(x, y).setAlpha(1).setVisible(true);
    this.scene.tweens.add({
      targets: label,
      y: y - 34,
      alpha: 0,
      duration: 800,
      ease: 'Quad.easeOut',
      onComplete: () => label.setVisible(false),
    });
  }

  shake(durationMs: number, intensity: number): void {
    this.scene.cameras.main.shake(durationMs, intensity);
  }

  flash(durationMs: number, r: number, g: number, b: number): void {
    this.scene.cameras.main.flash(durationMs, r, g, b);
  }
}
