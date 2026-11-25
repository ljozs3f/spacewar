import type Phaser from 'phaser';
import { DEPTH, GAME_HEIGHT } from '../config/game';
import { monoStyle } from '../ui/style';

export type CircleVisitor = (draw: (x: number, y: number, r: number, color: number) => void) => void;

/** `?debug=1` overlay: hit circles, FPS and entity counts. */
export class DebugOverlay {
  private readonly graphics: Phaser.GameObjects.Graphics;
  private readonly text: Phaser.GameObjects.Text;
  private elapsed = 0;

  constructor(scene: Phaser.Scene) {
    this.graphics = scene.add.graphics().setDepth(DEPTH.debug);
    this.text = scene.add
      .text(8, GAME_HEIGHT - 150, '', monoStyle(11, '#9effa0', { strokeThickness: 3 }))
      .setDepth(DEPTH.debug);
  }

  update(deltaMs: number, lines: () => string[], circles: CircleVisitor): void {
    const g = this.graphics;
    g.clear();
    circles((x, y, r, color) => {
      g.lineStyle(1, color, 0.9).strokeCircle(x, y, r);
    });
    // Text re-renders are relatively costly: update a few times per second.
    this.elapsed += deltaMs;
    if (this.elapsed >= 250) {
      this.elapsed = 0;
      this.text.setText(lines());
    }
  }
}
