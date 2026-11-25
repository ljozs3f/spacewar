import type Phaser from 'phaser';

export const FONT_FAMILY = '"Trebuchet MS", "Segoe UI", Verdana, sans-serif';
export const MONO_FAMILY = '"Courier New", Consolas, monospace';

export const COLORS = {
  text: '#e8f4ff',
  dim: '#8aa4c0',
  accent: '#5fd4ff',
  warn: '#ffcc4d',
  danger: '#ff5c7a',
  good: '#7dff9a',
} as const;

export function textStyle(
  size: number,
  color: string = COLORS.text,
  extra: Phaser.Types.GameObjects.Text.TextStyle = {},
): Phaser.Types.GameObjects.Text.TextStyle {
  return {
    fontFamily: FONT_FAMILY,
    fontSize: `${size}px`,
    color,
    stroke: '#000000',
    strokeThickness: Math.max(2, Math.round(size / 8)),
    ...extra,
  };
}

export function monoStyle(
  size: number,
  color: string = COLORS.text,
  extra: Phaser.Types.GameObjects.Text.TextStyle = {},
): Phaser.Types.GameObjects.Text.TextStyle {
  return textStyle(size, color, { fontFamily: MONO_FAMILY, fontStyle: 'bold', ...extra });
}

/** Formats a score with thin spacing between thousands, e.g. 1 234 567. */
export function formatScore(score: number): string {
  return Math.floor(score)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}
