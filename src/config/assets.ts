/**
 * Asset manifest: every image the game uses.
 *
 * - `file` is the raw image in `assets-src/` (large square PNG, transparent or flat #FF00FF background).
 * - `make assets` processes it into `public/assets/<key>.<format>` at `width` x `height`.
 * - If the processed file is missing, the game draws a placeholder in code with the same key and size.
 *
 * This module has no imports so the Node asset script can load it directly.
 */

/**
 * How an image is fitted to its target size.
 * - `contain`: trim empty borders, scale to fit inside the box keeping aspect ratio, center on a transparent
 *   canvas of exactly width x height. Used for sprites.
 * - `inside`: trim, scale to fit inside the box keeping aspect ratio, no padding (the size is a maximum).
 * - `cover`: scale and crop to fill exactly width x height. Never trimmed. Used for backgrounds.
 */
export type AssetFit = 'contain' | 'inside' | 'cover';

export interface AssetDef {
  readonly key: string;
  /** Source file name inside `assets-src/`. */
  readonly file: string;
  readonly width: number;
  readonly height: number;
  /** Remove the #FF00FF background. */
  readonly chromaKey: boolean;
  readonly fit: AssetFit;
  /** Output format. Defaults to png. */
  readonly format?: 'png' | 'jpg';
}

export const ASSETS = [
  { key: 'player', file: 'player.png', width: 64, height: 64, chromaKey: true, fit: 'contain' },
  { key: 'enemy_drone', file: 'enemy_drone.png', width: 48, height: 48, chromaKey: true, fit: 'contain' },
  { key: 'enemy_fighter', file: 'enemy_fighter.png', width: 48, height: 48, chromaKey: true, fit: 'contain' },
  { key: 'enemy_heavy', file: 'enemy_heavy.png', width: 56, height: 56, chromaKey: true, fit: 'contain' },
  { key: 'boss_1', file: 'boss_1.png', width: 256, height: 256, chromaKey: true, fit: 'contain' },
  {
    key: 'powerup_weapon',
    file: 'powerup_weapon.png',
    width: 32,
    height: 32,
    chromaKey: true,
    fit: 'contain',
  },
  {
    key: 'powerup_shield',
    file: 'powerup_shield.png',
    width: 32,
    height: 32,
    chromaKey: true,
    fit: 'contain',
  },
  { key: 'powerup_life', file: 'powerup_life.png', width: 32, height: 32, chromaKey: true, fit: 'contain' },
  {
    key: 'bg_space',
    file: 'bg_space.png',
    width: 800,
    height: 600,
    chromaKey: false,
    fit: 'cover',
    format: 'jpg',
  },
  { key: 'logo', file: 'logo.png', width: 600, height: 200, chromaKey: true, fit: 'inside' },
] as const satisfies readonly AssetDef[];

export type AssetKey = (typeof ASSETS)[number]['key'];

/** URL path (relative to the site root) where processed images are served from. */
export const ASSET_URL_PATH = 'assets/';

/** Tuning for the chroma key step of `make assets`. */
export const CHROMA_KEY = {
  /** The key colour (#FF00FF). */
  color: { r: 255, g: 0, b: 255 },
  /** Pixels closer than this (RGB distance, 0-441) to the key colour become fully transparent. */
  tolerance: 70,
  /** Edge pixels between tolerance and tolerance + softness get partial alpha (smooth edges). */
  softness: 60,
  /** Width in px of the edge band around removed background where soft alpha and despill apply. */
  despillRadius: 2,
  /** Alpha below this counts as empty when trimming borders. */
  trimAlphaThreshold: 10,
} as const;

/** Output name of a processed asset, e.g. `player.png`. */
export function outputFileName(asset: AssetDef): string {
  return `${asset.key}.${asset.format ?? 'png'}`;
}

export function getAssetDef(key: AssetKey): AssetDef {
  const def = ASSETS.find((a) => a.key === key);
  if (!def) throw new Error(`Unknown asset key: ${key}`);
  return def;
}
