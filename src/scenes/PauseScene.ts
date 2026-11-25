import Phaser from 'phaser';
import { DEPTH, GAME_HEIGHT, GAME_WIDTH } from '../config/game';
import { Controls } from '../game/Controls';
import { getServices, updateSettings } from '../services';
import { COLORS, monoStyle, textStyle } from '../ui/style';
import { SCENES } from './keys';
import { onKeyDown } from '../game/keyEvents';

/** Overlay shown on top of the paused Game scene. */
export class PauseScene extends Phaser.Scene {
  private controls!: Controls;
  private soundLabel!: Phaser.GameObjects.Text;

  constructor() {
    super(SCENES.pause);
  }

  create(): void {
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;
    this.add.rectangle(cx, cy, GAME_WIDTH, GAME_HEIGHT, 0x000010, 0.6).setDepth(DEPTH.overlay);
    this.add
      .text(cx, cy - 60, 'PAUSED', textStyle(48))
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay);
    this.add
      .text(
        cx,
        cy + 10,
        ['P / ESC   resume', 'Q         quit to menu', 'M         sound on/off'],
        monoStyle(16, COLORS.dim, { lineSpacing: 8 }),
      )
      .setOrigin(0.5, 0)
      .setDepth(DEPTH.overlay);
    this.soundLabel = this.add
      .text(cx, cy + 110, '', monoStyle(14, COLORS.accent))
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay);
    this.refreshSound();
    this.controls = new Controls(this, ['pause', 'mute']);
    onKeyDown(this, 'Q', () => {
      this.scene.stop(SCENES.game);
      this.scene.start(SCENES.menu);
    });
  }

  override update(): void {
    if (this.controls.justDown('pause')) {
      this.scene.resume(SCENES.game);
      this.scene.stop();
      return;
    }
    if (this.controls.justDown('mute')) {
      const sfx = getServices().sfx;
      sfx.setMuted(!sfx.isMuted());
      updateSettings({ muted: sfx.isMuted() });
      this.refreshSound();
    }
  }

  private refreshSound(): void {
    this.soundLabel.setText(getServices().sfx.isMuted() ? 'SOUND OFF' : 'SOUND ON');
  }
}
