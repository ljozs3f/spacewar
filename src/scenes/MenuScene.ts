import Phaser from 'phaser';
import { getAssetDef } from '../config/assets';
import { LAUNCH } from '../config/debug';
import { GAME_HEIGHT, GAME_TITLE, GAME_VERSION, GAME_WIDTH } from '../config/game';
import { Controls } from '../game/Controls';
import { Starfield } from '../game/Starfield';
import { fitToAsset } from '../game/textures';
import { getServices, updateSettings } from '../services';
import { COLORS, formatScore, monoStyle, textStyle } from '../ui/style';
import { SCENES, type GameSceneData } from './keys';
import { onKeyDown } from '../game/keyEvents';

export class MenuScene extends Phaser.Scene {
  private starfield!: Starfield;
  private controls!: Controls;
  private muteLabel!: Phaser.GameObjects.Text;

  constructor() {
    super(SCENES.menu);
  }

  create(): void {
    this.starfield = new Starfield(this);
    this.controls = new Controls(this, ['confirm', 'mute']);
    const cx = GAME_WIDTH / 2;

    // Title: the logo image if there is one, otherwise text.
    if (this.textures.exists('logo')) {
      const logo = this.add.image(cx, 130, 'logo');
      fitToAsset(logo, getAssetDef('logo'));
    } else {
      this.add
        .text(cx, 125, GAME_TITLE.toUpperCase(), {
          ...textStyle(76, '#e8f8ff'),
          fontStyle: 'bold',
          stroke: '#1a6fb0',
          strokeThickness: 10,
          shadow: { offsetX: 0, offsetY: 0, color: '#5fd4ff', blur: 24, fill: true, stroke: true },
          // Room for the glow, so it is not clipped at the text's edges.
          padding: { x: 32, y: 32 },
        })
        .setOrigin(0.5);
    }

    const prompt = this.add
      .text(cx, 265, 'PRESS ENTER OR SPACE TO START', textStyle(22, COLORS.warn))
      .setOrigin(0.5);
    this.tweens.add({ targets: prompt, alpha: 0.25, duration: 650, yoyo: true, repeat: -1 });

    const help = [
      'MOVE      ← →  or  A D',
      'FIRE      SPACE (hold)',
      'BOMB      B  or  SHIFT',
      'PAUSE     P  or  ESC',
      'SOUND     M',
      'SCORES    H',
    ];
    this.add.text(cx - 190, 320, help, monoStyle(15, COLORS.dim, { lineSpacing: 6 })).setOrigin(0, 0);

    const scores = this.add.text(cx + 120, 320, '', monoStyle(15, COLORS.text, { lineSpacing: 6 }));
    void getServices()
      .highScores.list()
      .then((table) => {
        if (!this.sys.isActive()) return;
        const top = table.slice(0, 5).map((e, i) => `${i + 1}. ${e.name.padEnd(10)} ${formatScore(e.score)}`);
        scores.setText(['TOP PILOTS', ...(top.length > 0 ? top : ['(no scores yet)'])]);
      });

    this.muteLabel = this.add
      .text(GAME_WIDTH - 12, GAME_HEIGHT - 26, '', monoStyle(13, COLORS.dim))
      .setOrigin(1, 0);
    this.refreshMute();
    const footer = `v${GAME_VERSION}${LAUNCH.debug ? '   DEBUG MODE' : ''}`;
    this.add.text(12, GAME_HEIGHT - 26, footer, monoStyle(13, LAUNCH.debug ? COLORS.good : COLORS.dim));

    onKeyDown(this, 'H', () => this.scene.start(SCENES.highScores));
  }

  override update(_time: number, delta: number): void {
    this.starfield.update(delta);
    if (this.controls.justDown('mute')) {
      const sfx = getServices().sfx;
      sfx.setMuted(!sfx.isMuted());
      updateSettings({ muted: sfx.isMuted() });
      this.refreshMute();
    }
    if (this.controls.justDown('confirm')) {
      getServices().sfx.play('menuSelect');
      const data: GameSceneData = {
        startLevel: LAUNCH.startLevel,
        ...(LAUNCH.seed !== null ? { seed: LAUNCH.seed } : {}),
      };
      this.scene.start(SCENES.game, data);
    }
  }

  private refreshMute(): void {
    this.muteLabel.setText(getServices().sfx.isMuted() ? 'SOUND OFF (M)' : 'SOUND ON (M)');
  }
}
