import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, HIGH_SCORES } from '../config/game';
import { Controls } from '../game/Controls';
import { Starfield } from '../game/Starfield';
import { getServices } from '../services';
import { COLORS, formatScore, monoStyle, textStyle } from '../ui/style';
import { SCENES, type HighScoresData } from './keys';

export class HighScoresScene extends Phaser.Scene {
  private starfield!: Starfield;
  private controls!: Controls;
  private highlight = -1;

  constructor() {
    super(SCENES.highScores);
  }

  init(data: HighScoresData): void {
    this.highlight = data.highlight ?? -1;
  }

  create(): void {
    this.starfield = new Starfield(this);
    this.controls = new Controls(this, ['confirm', 'back']);
    const cx = GAME_WIDTH / 2;
    this.add.text(cx, 70, 'HIGH SCORES', textStyle(44, COLORS.accent)).setOrigin(0.5);
    this.add
      .text(
        cx,
        125,
        `${'#'.padEnd(4)}${'NAME'.padEnd(12)}${'SCORE'.padStart(11)}${'LEVEL'.padStart(8)}`,
        monoStyle(16, COLORS.dim),
      )
      .setOrigin(0.5, 0);

    void getServices()
      .highScores.list()
      .then((table) => {
        if (!this.sys.isActive()) return;
        for (let i = 0; i < HIGH_SCORES.maxEntries; i++) {
          const entry = table[i];
          const line = entry
            ? `${`${i + 1}.`.padEnd(4)}${entry.name.padEnd(12)}${formatScore(entry.score).padStart(11)}${String(entry.level).padStart(8)}`
            : `${`${i + 1}.`.padEnd(4)}${'-'.padEnd(12)}${'-'.padStart(11)}${'-'.padStart(8)}`;
          const color = i === this.highlight ? COLORS.warn : entry ? COLORS.text : COLORS.dim;
          const text = this.add.text(cx, 160 + i * 32, line, monoStyle(20, color)).setOrigin(0.5, 0);
          if (i === this.highlight)
            this.tweens.add({ targets: text, alpha: 0.35, duration: 450, yoyo: true, repeat: -1 });
        }
      });

    const prompt = this.add
      .text(cx, GAME_HEIGHT - 50, 'PRESS ENTER TO CONTINUE', textStyle(18, COLORS.warn))
      .setOrigin(0.5);
    this.tweens.add({ targets: prompt, alpha: 0.3, duration: 650, yoyo: true, repeat: -1 });
  }

  override update(_time: number, delta: number): void {
    this.starfield.update(delta);
    if (this.controls.justDown('confirm') || this.controls.justDown('back')) {
      getServices().sfx.play('menuSelect');
      this.scene.start(SCENES.menu);
    }
  }
}
