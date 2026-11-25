import type Phaser from 'phaser';

/**
 * Listens for key presses, handling each DOM event exactly once.
 *
 * Phaser 4.2.1 re-processes its per-frame keyboard queue on every DOM key event and only skips a repeat of
 * the very last event, so when several keys arrive within one frame (fast typing) `keydown` listeners
 * receive older events again. Polled key state (`isDown`, `JustDown`) is not affected.
 *
 * @param key A Phaser key name such as 'H', or null for any key.
 */
export function onKeyDown(
  scene: Phaser.Scene,
  key: string | null,
  handler: (event: KeyboardEvent) => void,
): void {
  const seen = new WeakSet<KeyboardEvent>();
  scene.input.keyboard?.on(key === null ? 'keydown' : `keydown-${key}`, (event: KeyboardEvent) => {
    if (seen.has(event)) return;
    seen.add(event);
    handler(event);
  });
}
