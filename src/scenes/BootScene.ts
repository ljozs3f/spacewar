import Phaser from 'phaser';
import { getServices } from '../services';
import { SCENES } from './keys';

/** Loads settings, then hands over to the preloader. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super(SCENES.boot);
  }

  create(): void {
    const services = getServices();
    services.settingsRepo
      .load()
      .then((settings) => {
        services.settings = settings;
        services.sfx.setMuted(settings.muted);
        services.sfx.setVolume(settings.volume);
      })
      .catch((error: unknown) => console.warn('Could not load settings', error))
      .finally(() => this.scene.start(SCENES.preload));
  }
}
