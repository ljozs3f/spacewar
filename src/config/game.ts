/**
 * Global game configuration and balancing numbers.
 * This module has no runtime imports, so it can be used by the Vite config and Node scripts too.
 */

/** The game's display name. Used for the page title, the menu (when no logo image exists) and docs. */
export const GAME_TITLE = 'Space War';
export const GAME_VERSION = '0.1.0';

/** Fixed logical resolution. The canvas is scaled to fit the browser window. */
export const GAME_WIDTH = 800;
export const GAME_HEIGHT = 600;

export const PLAYER = {
  /** Horizontal (and vertical, if enabled) speed in px/s. */
  speed: 330,
  /** Allow moving up and down inside [minY, maxY]. */
  allowVerticalMovement: false,
  startY: 548,
  minY: 400,
  maxY: 568,
  /** Horizontal margin the ship cannot leave. */
  marginX: 30,
  startLives: 3,
  maxLives: 9,
  startBombs: 1,
  respawnDelayMs: 1500,
  respawnInvulnerableMs: 2500,
  /** Size of the player bullet pool. */
  maxBullets: 128,
  /** Bullets leave the ship this far above its center. */
  muzzleOffsetY: -26,
} as const;

export const ENEMY = {
  /** Entry path speed in px/s before type and difficulty multipliers. */
  entrySpeed: 300,
  /** Dive path speed in px/s before type and difficulty multipliers. */
  diveSpeed: 250,
  /** Speed when flying back to a formation slot, px/s. */
  returnSpeed: 260,
  /** Size of the enemy pool (formation enemies plus boss minions). */
  poolSize: 72,
  /** Size of the enemy bullet pool. */
  maxBullets: 220,
  bulletRadius: 4,
  /** Dives only start when at most this many enemies are still entering. */
  maxEnteringForDives: 0,
  /** When this few enemies remain, dives come twice as often. */
  lastEnemiesAggression: 4,
  /** Enemies do not fire when closer than this to the player's y. */
  minFireDistanceY: 110,
  /** How long the white hit flash lasts. */
  hitFlashMs: 70,
} as const;

export const FORMATION = {
  centerX: GAME_WIDTH / 2,
  topY: 76,
  spacingX: 50,
  spacingY: 40,
  swayAmplitude: 34,
  swayPeriodMs: 5600,
  /** Maximum extra spacing as a fraction of the base spacing. */
  breatheAmount: 0.09,
  breathePeriodMs: 3800,
} as const;

export const SCORING = {
  extraLifeThresholds: [20000, 60000],
  extraLifeEvery: 60000,
  levelClearBase: 500,
  levelClearPerLevel: 100,
  /** Points for a weapon pickup when the weapon is already at max level. */
  maxWeaponBonus: 500,
} as const;

export const LEVELS = {
  /** Every Nth level is a boss level. */
  bossEvery: 10,
} as const;

export const TIMING = {
  levelIntroMs: 1900,
  levelClearMs: 2400,
  gameOverDelayMs: 2600,
  /** Frame deltas are clamped to this to avoid tunnelling after a hitch. */
  maxFrameDeltaMs: 50,
} as const;

export const HIGH_SCORES = {
  maxEntries: 10,
  maxNameLength: 10,
  defaultName: 'PILOT',
} as const;

export const AUDIO = {
  masterVolume: 0.35,
} as const;

/** Render depth of each layer. */
export const DEPTH = {
  background: 0,
  stars: 1,
  boss: 10,
  powerups: 15,
  enemies: 20,
  playerBullets: 30,
  player: 40,
  enemyBullets: 45,
  effects: 50,
  hud: 100,
  overlay: 150,
  debug: 200,
} as const;
