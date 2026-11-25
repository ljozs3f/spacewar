import Phaser from 'phaser';
import { Sfx } from './audio/Sfx';
import { LAUNCH } from './config/debug';
import { GAME_HEIGHT, GAME_TITLE, GAME_WIDTH } from './config/game';
import { BootScene } from './scenes/BootScene';
import { GameOverScene } from './scenes/GameOverScene';
import { GameScene } from './scenes/GameScene';
import { HighScoresScene } from './scenes/HighScoresScene';
import { MenuScene } from './scenes/MenuScene';
import { PauseScene } from './scenes/PauseScene';
import { PreloadScene } from './scenes/PreloadScene';
import { initServices } from './services';
import { createBrowserStore } from './storage/KeyValueStore';
import { DEFAULT_SETTINGS, LocalHighScoreRepository, LocalSettingsRepository } from './storage/repositories';

document.title = GAME_TITLE;

// Swap these for backend implementations later; the game only uses the interfaces.
const store = createBrowserStore();
const sfx = new Sfx();
initServices({
  highScores: new LocalHighScoreRepository(store),
  settingsRepo: new LocalSettingsRepository(store),
  sfx,
  settings: DEFAULT_SETTINGS,
});

// Browsers only allow audio after a user gesture.
const unlockAudio = (): void => sfx.unlock();
window.addEventListener('keydown', unlockAudio);
window.addEventListener('pointerdown', unlockAudio);

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: '#000000',
  title: GAME_TITLE,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  // Sound effects are synthesized by our own Web Audio code (src/audio/Sfx.ts).
  audio: { noAudio: true },
  input: { gamepad: false },
  scene: [BootScene, PreloadScene, MenuScene, GameScene, PauseScene, GameOverScene, HighScoresScene],
});

// Debug mode: expose the game instance for inspection from the browser console.
if (LAUNCH.debug) (window as unknown as { spaceWar: Phaser.Game }).spaceWar = game;
