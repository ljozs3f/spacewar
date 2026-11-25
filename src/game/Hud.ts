import type Phaser from 'phaser';
import { getAssetDef } from '../config/assets';
import { DEPTH, GAME_HEIGHT, GAME_WIDTH } from '../config/game';
import { POWERUP_RULES } from '../data/powerups';
import { WEAPONS } from '../data/weapons';
import type { WeaponState } from '../logic/weapons';
import { COLORS, formatScore, monoStyle, textStyle } from '../ui/style';

const MAX_LIFE_ICONS = 6;
const BOSS_BAR_WIDTH = 360;

/** Score, lives, level, weapon, bombs, boss HP bar and the center banner. Texts only re-render on change. */
export class Hud {
  private readonly scene: Phaser.Scene;
  private readonly score: Phaser.GameObjects.Text;
  private readonly hiScore: Phaser.GameObjects.Text;
  private readonly level: Phaser.GameObjects.Text;
  private readonly weapon: Phaser.GameObjects.Text;
  private readonly bombs: Phaser.GameObjects.Text;
  private readonly livesExtra: Phaser.GameObjects.Text;
  private readonly lifeIcons: Phaser.GameObjects.Image[] = [];
  private readonly bars: Phaser.GameObjects.Graphics;
  private readonly bossName: Phaser.GameObjects.Text;
  private readonly banner: Phaser.GameObjects.Text;
  private readonly subBanner: Phaser.GameObjects.Text;
  private readonly cache = new Map<string, string | number>();
  private bossFraction = -1;
  private shieldFraction = 0;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    const d = DEPTH.hud;
    scene.add.text(12, 6, 'SCORE', textStyle(11, COLORS.dim)).setDepth(d);
    this.score = scene.add.text(12, 18, '0', monoStyle(20)).setDepth(d);
    scene.add
      .text(GAME_WIDTH / 2, 6, 'HIGH SCORE', textStyle(11, COLORS.dim))
      .setOrigin(0.5, 0)
      .setDepth(d);
    this.hiScore = scene.add
      .text(GAME_WIDTH / 2, 18, '0', monoStyle(20, COLORS.warn))
      .setOrigin(0.5, 0)
      .setDepth(d);
    this.level = scene.add
      .text(GAME_WIDTH - 12, 12, '', monoStyle(18, COLORS.accent))
      .setOrigin(1, 0)
      .setDepth(d);
    this.weapon = scene.add
      .text(GAME_WIDTH - 12, GAME_HEIGHT - 44, '', monoStyle(14))
      .setOrigin(1, 0)
      .setDepth(d);
    this.bombs = scene.add
      .text(GAME_WIDTH - 12, GAME_HEIGHT - 24, '', monoStyle(14, COLORS.warn))
      .setOrigin(1, 0)
      .setDepth(d);

    const asset = getAssetDef('player');
    for (let i = 0; i < MAX_LIFE_ICONS; i++) {
      this.lifeIcons.push(
        scene.add
          .image(20 + i * 24, GAME_HEIGHT - 18, 'player')
          .setDisplaySize(asset.width * 0.32, asset.height * 0.32)
          .setDepth(d),
      );
    }
    this.livesExtra = scene.add
      .text(20 + MAX_LIFE_ICONS * 24, GAME_HEIGHT - 28, '', monoStyle(14))
      .setDepth(d);

    this.bars = scene.add.graphics().setDepth(d);
    this.bossName = scene.add
      .text(GAME_WIDTH / 2, 46, '', textStyle(12, '#ffb3ec'))
      .setOrigin(0.5, 0)
      .setDepth(d)
      .setVisible(false);
    this.banner = scene.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 30, '', textStyle(44, COLORS.text, { align: 'center' }))
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay)
      .setVisible(false);
    this.subBanner = scene.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 20, '', textStyle(20, COLORS.accent, { align: 'center' }))
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay)
      .setVisible(false);
  }

  private changed(key: string, value: string | number): boolean {
    if (this.cache.get(key) === value) return false;
    this.cache.set(key, value);
    return true;
  }

  setScore(score: number): void {
    if (this.changed('score', score)) this.score.setText(formatScore(score));
  }

  setHiScore(score: number): void {
    if (this.changed('hi', score)) this.hiScore.setText(formatScore(score));
  }

  setLevel(level: number): void {
    if (this.changed('level', level)) this.level.setText(`LEVEL ${level}`);
  }

  setLives(lives: number): void {
    if (!this.changed('lives', lives)) return;
    // The ship in play is not counted: show the spare lives.
    const spare = Math.max(0, lives - 1);
    this.lifeIcons.forEach((icon, i) => icon.setVisible(i < Math.min(spare, MAX_LIFE_ICONS)));
    this.livesExtra.setText(spare > MAX_LIFE_ICONS ? `+${spare - MAX_LIFE_ICONS}` : '');
  }

  setWeapon(state: WeaponState): void {
    const def = WEAPONS[state.type];
    const pips = '■'.repeat(state.level) + '□'.repeat(Math.max(0, def.levels.length - state.level));
    const text = `${def.name.toUpperCase()} ${pips}`;
    if (this.changed('weapon', text)) {
      this.weapon.setText(text).setColor(`#${def.color.toString(16).padStart(6, '0')}`);
    }
  }

  setBombs(bombs: number): void {
    if (this.changed('bombs', bombs)) this.bombs.setText(`BOMB x${bombs}`);
  }

  setShield(ms: number): void {
    this.shieldFraction = Math.min(1, ms / POWERUP_RULES.shieldDurationMs);
  }

  setBoss(name: string | null, fraction: number): void {
    this.bossName.setVisible(name !== null);
    if (name !== null && this.changed('bossName', name)) this.bossName.setText(name.toUpperCase());
    this.bossFraction = name === null ? -1 : fraction;
  }

  /** Big centered message. Pass 0 as duration to keep it until `hideBanner`. */
  showBanner(title: string, subtitle = '', durationMs = 1800, color: string = COLORS.text): void {
    this.scene.tweens.killTweensOf([this.banner, this.subBanner]);
    this.banner.setText(title).setColor(color).setAlpha(1).setScale(0.6).setVisible(true);
    this.subBanner
      .setText(subtitle)
      .setAlpha(1)
      .setVisible(subtitle.length > 0);
    this.scene.tweens.add({ targets: this.banner, scale: 1, duration: 260, ease: 'Back.easeOut' });
    if (durationMs > 0) {
      this.scene.tweens.add({
        targets: [this.banner, this.subBanner],
        alpha: 0,
        delay: durationMs,
        duration: 300,
        onComplete: () => this.hideBanner(),
      });
    }
  }

  hideBanner(): void {
    this.banner.setVisible(false);
    this.subBanner.setVisible(false);
  }

  /** Redraws the bars; call once per frame. */
  update(): void {
    const g = this.bars;
    g.clear();
    if (this.bossFraction >= 0) {
      const x = (GAME_WIDTH - BOSS_BAR_WIDTH) / 2;
      const y = 64;
      g.fillStyle(0x000000, 0.6).fillRect(x - 2, y - 2, BOSS_BAR_WIDTH + 4, 12);
      g.fillStyle(0x3a0d2e, 1).fillRect(x, y, BOSS_BAR_WIDTH, 8);
      const color = this.bossFraction > 0.66 ? 0xff4fd8 : this.bossFraction > 0.33 ? 0xffa83a : 0xff3b3b;
      g.fillStyle(color, 1).fillRect(x, y, BOSS_BAR_WIDTH * this.bossFraction, 8);
    }
    if (this.shieldFraction > 0) {
      const w = 120;
      const x = (GAME_WIDTH - w) / 2;
      const y = GAME_HEIGHT - 10;
      g.fillStyle(0x000000, 0.5).fillRect(x - 1, y - 1, w + 2, 6);
      g.fillStyle(0x6fe8ff, 1).fillRect(x, y, w * this.shieldFraction, 4);
    }
  }
}
