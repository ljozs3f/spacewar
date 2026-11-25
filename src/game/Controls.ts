import Phaser from 'phaser';
import { CONTROLS, type ControlAction } from '../config/controls';

/** Maps the actions in `src/config/controls.ts` to Phaser keys for one scene. */
export class Controls {
  private readonly keys = new Map<ControlAction, Phaser.Input.Keyboard.Key[]>();
  private readonly keyboard: Phaser.Input.Keyboard.KeyboardPlugin;

  constructor(
    scene: Phaser.Scene,
    actions: readonly ControlAction[] = Object.keys(CONTROLS) as ControlAction[],
  ) {
    const keyboard = scene.input.keyboard;
    if (!keyboard) throw new Error('Keyboard input is not available');
    this.keyboard = keyboard;
    for (const action of actions) {
      this.keys.set(
        action,
        CONTROLS[action].map((name) => keyboard.addKey(name, true)),
      );
    }
  }

  isDown(action: ControlAction): boolean {
    return this.keys.get(action)?.some((k) => k.isDown) ?? false;
  }

  /** True once per key press. Checks every key so no stale "just pressed" state is left behind. */
  justDown(action: ControlAction): boolean {
    let pressed = false;
    for (const key of this.keys.get(action) ?? []) {
      if (Phaser.Input.Keyboard.JustDown(key)) pressed = true;
    }
    return pressed;
  }

  /** Releases all keys (e.g. after resuming from pause). */
  reset(): void {
    this.keyboard.resetKeys();
  }
}
