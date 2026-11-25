export const SCENES = {
  boot: 'Boot',
  preload: 'Preload',
  menu: 'Menu',
  game: 'Game',
  pause: 'Pause',
  gameOver: 'GameOver',
  highScores: 'HighScores',
} as const;

export interface GameSceneData {
  readonly seed?: number;
  readonly startLevel?: number;
}

export interface GameOverData {
  readonly score: number;
  readonly level: number;
  readonly seed: number;
}

export interface HighScoresData {
  /** 0-based rank to highlight (a fresh entry). */
  readonly highlight?: number;
}
