/**
 * Keyboard bindings. Values are Phaser key names (see Phaser.Input.Keyboard.KeyCodes).
 */
export const CONTROLS = {
  left: ['LEFT', 'A'],
  right: ['RIGHT', 'D'],
  up: ['UP', 'W'],
  down: ['DOWN', 'S'],
  fire: ['SPACE'],
  bomb: ['B', 'SHIFT'],
  pause: ['P', 'ESC'],
  mute: ['M'],
  confirm: ['ENTER', 'SPACE'],
  back: ['ESC'],
} as const;

/** Extra keys that only work in debug mode (`?debug=1`). */
export const DEBUG_CONTROLS = {
  skipLevel: 'N',
  invincible: 'I',
  selfDestruct: 'K',
  dropPowerUp: 'U',
} as const;

export type ControlAction = keyof typeof CONTROLS;
