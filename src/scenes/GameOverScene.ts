import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, HIGH_SCORES } from '../config/game';
import { Starfield } from '../game/Starfield';
import { sanitizeName } from '../logic/highscores';
import { getServices, updateSettings } from '../services';
import { COLORS, formatScore, monoStyle, textStyle } from '../ui/style';
import { SCENES, type GameOverData, type HighScoresData } from './keys';
import { onKeyDown } from '../game/keyEvents';

const NAME_CHAR = /^[a-zA-Z0-9 .-]$/;

/** Shows the final score; if it makes the top 10, asks for a name and saves it. */
export class GameOverScene extends Phaser.Scene {
  private starfield!: Starfield;
  private data_: GameOverData = { score: 0, level: 1, seed: 0 };
  private name = '';
  private entering = false;
  private submitted = false;
  private nameText!: Phaser.GameObjects.Text;
  private prompt!: Phaser.GameObjects.Text;
  private cursorOn = true;

  constructor() {
    super(SCENES.gameOver);
  }

  init(data: GameOverData): void {
    this.data_ = data;
    this.entering = false;
    this.submitted = false;
    this.name = getServices().settings.lastName.toUpperCase().slice(0, HIGH_SCORES.maxNameLength);
  }

  create(): void {
    this.starfield = new Starfield(this);
    const cx = GAME_WIDTH / 2;
    this.add.text(cx, 120, 'GAME OVER', textStyle(60, COLORS.danger)).setOrigin(0.5);
    this.add
      .text(cx, 200, `SCORE  ${formatScore(this.data_.score)}`, monoStyle(28, COLORS.warn))
      .setOrigin(0.5);
    this.add.text(cx, 240, `REACHED LEVEL ${this.data_.level}`, monoStyle(18, COLORS.dim)).setOrigin(0.5);
    this.add
      .text(
        cx,
        GAME_HEIGHT - 30,
        `SEED ${this.data_.seed}  (replay with ?seed=${this.data_.seed})`,
        monoStyle(12, COLORS.dim),
      )
      .setOrigin(0.5);
    this.nameText = this.add.text(cx, 340, '', monoStyle(34)).setOrigin(0.5);
    this.prompt = this.add
      .text(cx, 400, '', textStyle(18, COLORS.accent, { align: 'center' }))
      .setOrigin(0.5);

    this.time.addEvent({
      delay: 400,
      loop: true,
      callback: () => {
        this.cursorOn = !this.cursorOn;
        this.renderName();
      },
    });

    onKeyDown(this, null, (event) => this.onKey(event));

    void getServices()
      .highScores.qualifies(this.data_.score)
      .then((qualifies) => {
        if (!this.sys.isActive()) return;
        this.entering = qualifies;
        this.add
          .text(cx, 290, qualifies ? 'NEW HIGH SCORE! ENTER YOUR NAME' : '', textStyle(20, COLORS.good))
          .setOrigin(0.5);
        this.prompt.setText(qualifies ? 'TYPE YOUR NAME, THEN PRESS ENTER' : 'PRESS ENTER TO CONTINUE');
        this.renderName();
      });
  }

  override update(_time: number, delta: number): void {
    this.starfield.update(delta);
  }

  private onKey(event: KeyboardEvent): void {
    // Ignore auto-repeat (e.g. fire still held down when the game ended).
    if (this.submitted || event.repeat) return;
    if (!this.entering) {
      if (event.key === 'Enter' || event.key === ' ' || event.key === 'Escape') {
        this.submitted = true;
        this.scene.start(SCENES.highScores);
      }
      return;
    }
    if (event.key === 'Enter') {
      this.submit();
    } else if (event.key === 'Backspace') {
      this.name = this.name.slice(0, -1);
      getServices().sfx.play('menuMove');
    } else if (NAME_CHAR.test(event.key) && this.name.length < HIGH_SCORES.maxNameLength) {
      this.name += event.key.toUpperCase();
      getServices().sfx.play('menuMove');
    }
    this.renderName();
  }

  private renderName(): void {
    if (!this.entering) {
      this.nameText.setText('');
      return;
    }
    const cursor = this.cursorOn && this.name.length < HIGH_SCORES.maxNameLength ? '_' : ' ';
    this.nameText.setText(`${this.name}${cursor}`.padEnd(HIGH_SCORES.maxNameLength + 1, ' '));
  }

  private submit(): void {
    this.submitted = true;
    const services = getServices();
    const name = sanitizeName(this.name, HIGH_SCORES);
    updateSettings({ lastName: name });
    services.sfx.play('menuSelect');
    void services.highScores
      .submit({ name, score: this.data_.score, level: this.data_.level, date: new Date().toISOString() })
      .then(({ rank }) => {
        const data: HighScoresData = rank >= 0 ? { highlight: rank } : {};
        this.scene.start(SCENES.highScores, data);
      });
  }
}
