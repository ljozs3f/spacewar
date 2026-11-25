import Phaser from 'phaser';
import availableAssets from 'virtual:available-assets';
import { ASSET_URL_PATH, ASSETS, outputFileName, type AssetDef } from '../config/assets';
import { GAME_HEIGHT, GAME_TITLE, GAME_WIDTH } from '../config/game';
import { LAUNCH } from '../config/debug';
import { createFxTextures, createPlaceholders } from '../game/textures';
import { COLORS, textStyle } from '../ui/style';
import { SCENES } from './keys';

/**
 * Loads the processed images that exist in public/assets/ (the list comes from a Vite plugin, so missing
 * files are never requested), then draws placeholders for the rest and the code-made textures.
 */
export class PreloadScene extends Phaser.Scene {
  constructor() {
    super(SCENES.preload);
  }

  preload(): void {
    const barWidth = 320;
    const x = (GAME_WIDTH - barWidth) / 2;
    const y = GAME_HEIGHT / 2;
    this.add
      .text(GAME_WIDTH / 2, y - 40, GAME_TITLE.toUpperCase(), textStyle(28, COLORS.accent))
      .setOrigin(0.5);
    const frame = this.add.graphics();
    frame.lineStyle(2, 0x5fd4ff, 0.8).strokeRect(x - 4, y - 4, barWidth + 8, 18);
    const bar = this.add.graphics();
    this.load.on(Phaser.Loader.Events.PROGRESS, (value: number) => {
      bar
        .clear()
        .fillStyle(0x5fd4ff, 1)
        .fillRect(x, y, barWidth * value, 10);
    });
    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, (file: Phaser.Loader.File) => {
      console.warn(`Could not load ${file.src}; a placeholder will be used.`);
    });

    for (const asset of ASSETS as readonly AssetDef[]) {
      const file = outputFileName(asset);
      const version = availableAssets[file];
      if (version !== undefined) this.load.image(asset.key, `${ASSET_URL_PATH}${file}?v=${version}`);
    }
  }

  create(): void {
    const placeholders = createPlaceholders(this);
    createFxTextures(this);
    if (LAUNCH.debug && placeholders.length > 0) {
      console.info(`Placeholders drawn for: ${placeholders.join(', ')}`);
    }
    this.scene.start(SCENES.menu);
  }
}
