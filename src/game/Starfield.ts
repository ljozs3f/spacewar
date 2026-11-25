import Phaser from 'phaser';
import { getAssetDef } from '../config/assets';
import { DEPTH, GAME_HEIGHT, GAME_WIDTH } from '../config/game';
import { FX, fitToAsset } from './textures';

const LAYERS = [
  { key: FX.starsFar, speed: 12, alpha: 0.8 },
  { key: FX.starsMid, speed: 32, alpha: 0.9 },
  { key: FX.starsNear, speed: 70, alpha: 1 },
] as const;

/** Background image plus three code-drawn star layers scrolling at different speeds (parallax). */
export class Starfield {
  private readonly layers: Phaser.GameObjects.TileSprite[] = [];
  private speedFactor = 1;
  private targetSpeedFactor = 1;

  constructor(scene: Phaser.Scene) {
    const bg = scene.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'bg_space').setDepth(DEPTH.background);
    fitToAsset(bg, getAssetDef('bg_space'));
    for (const layer of LAYERS) {
      this.layers.push(
        scene.add
          .tileSprite(0, 0, GAME_WIDTH, GAME_HEIGHT, layer.key)
          .setOrigin(0, 0)
          .setDepth(DEPTH.stars)
          .setAlpha(layer.alpha)
          .setBlendMode(Phaser.BlendModes.ADD),
      );
    }
  }

  /** Temporarily speeds up the stars (e.g. between levels). Eases toward the target. */
  setSpeedFactor(factor: number): void {
    this.targetSpeedFactor = factor;
  }

  update(deltaMs: number): void {
    const dt = deltaMs / 1000;
    this.speedFactor += (this.targetSpeedFactor - this.speedFactor) * Math.min(1, dt * 2.5);
    this.layers.forEach((tile, i) => {
      const layer = LAYERS[i];
      if (layer) tile.tilePositionY -= layer.speed * this.speedFactor * dt;
    });
  }
}
