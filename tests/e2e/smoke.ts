/**
 * End-to-end smoke test: a scripted play session in headless Chromium against the running game.
 *
 *   make smoke      (starts the prod container, then runs this inside the Playwright image)
 *
 * Plays level 1, pauses, skips to the boss, uses a bomb, dies until game over, enters a name and checks the
 * high score table. Fails if the browser logs any error or warning, a request fails, or the flow breaks.
 * Screenshots go to test-results/smoke/.
 */
import { mkdirSync } from 'node:fs';
import { chromium, type Page } from 'playwright';

const BASE_URL = process.env.BASE_URL ?? 'http://localhost:80';
const OUT_DIR = process.env.OUT_DIR ?? 'test-results/smoke';
const NAME = 'SMOKE';

interface GameState {
  scene: string;
  level: number;
  phase: string;
  lives: number;
  score: number;
  boss: string;
}

const problems: string[] = [];

function check(condition: boolean, message: string): void {
  if (!condition) problems.push(`[assert] ${message}`);
}

async function main(): Promise<void> {
  mkdirSync(OUT_DIR, { recursive: true });
  const browser = await chromium.launch({
    args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'],
  });
  const page = await browser.newPage({ viewport: { width: 1000, height: 750 } });
  page.on('console', (msg) => {
    if (msg.type() === 'error' || msg.type() === 'warning')
      problems.push(`[console.${msg.type()}] ${msg.text()}`);
  });
  page.on('pageerror', (err) => problems.push(`[pageerror] ${err.message}`));
  page.on('requestfailed', (req) => problems.push(`[requestfailed] ${req.url()}`));
  page.on('response', (res) => {
    if (res.status() >= 400) problems.push(`[http ${res.status()}] ${res.url()}`);
  });

  const wait = (ms: number): Promise<void> => page.waitForTimeout(ms);
  const shot = (name: string): Promise<Buffer> => page.screenshot({ path: `${OUT_DIR}/${name}.png` });
  const tap = async (key: string): Promise<void> => {
    await page.keyboard.down(key);
    await wait(60);
    await page.keyboard.up(key);
  };
  const sweep = async (ms: number): Promise<void> => {
    const end = Date.now() + ms;
    let dir = 'ArrowLeft';
    while (Date.now() < end) {
      await page.keyboard.down(dir);
      await wait(600);
      await page.keyboard.up(dir);
      dir = dir === 'ArrowLeft' ? 'ArrowRight' : 'ArrowLeft';
    }
  };

  // Fresh high score table for a predictable result.
  await page.goto(`${BASE_URL}/?debug=1&seed=42`);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await wait(2500);
  await shot('01-menu');
  check((await state(page)).scene === 'Menu', 'menu is shown after loading');

  await tap('Enter');
  await wait(2500);
  check((await state(page)).scene === 'Game', 'game starts from the menu');

  // Level 1: fire and move.
  await page.keyboard.down('Space');
  await sweep(15000);
  await page.keyboard.up('Space');
  await shot('02-playing');
  const afterPlay = await state(page);
  check(afterPlay.score > 0, `scored points while playing (score ${afterPlay.score})`);

  // Pause and resume.
  await tap('p');
  await wait(400);
  check(await isActive(page, 'Pause'), 'pause overlay opens');
  await shot('03-paused');
  await tap('p');
  await wait(400);
  check(!(await isActive(page, 'Pause')), 'pause overlay closes');

  // Skip to the boss (level 10) with the debug key.
  for (let i = 0; i < 15 && (await state(page)).level < 10; i++) {
    await tap('n');
    await wait(4700);
  }
  await wait(3500);
  const bossState = await state(page);
  check(
    bossState.level === 10 && bossState.boss !== 'inactive',
    `boss level reached (${JSON.stringify(bossState)})`,
  );
  await page.keyboard.down('Space');
  await sweep(6000);
  await page.keyboard.up('Space');
  await tap('b');
  await wait(500);
  await shot('04-boss-bomb');

  // Finish the boss and check the next level starts.
  await tap('n');
  await wait(7000);
  const afterBoss = await state(page);
  check(afterBoss.level === 11, `level 11 follows the boss (level ${afterBoss.level})`);

  // Die until game over.
  for (let i = 0; i < 12 && (await state(page)).phase !== 'gameover'; i++) {
    await tap('k');
    await wait(2000);
  }
  await wait(3500);
  check((await state(page)).scene === 'GameOver', 'game over screen after losing all lives');
  await shot('05-gameover');

  await page.keyboard.type(NAME);
  await wait(300);
  await tap('Enter');
  await wait(1500);
  check((await state(page)).scene === 'HighScores', 'high score table after name entry');
  await shot('06-highscores');
  const stored = await page.evaluate(() => localStorage.getItem('space-war:highscores.v1'));
  check(stored?.includes(`"name":"${NAME}"`) ?? false, `high score saved (${stored})`);

  await tap('Enter');
  await wait(1000);
  check((await state(page)).scene === 'Menu', 'back to the menu');

  await browser.close();
}

/** Reads game state through the instance exposed in debug mode. */
function state(page: Page): Promise<GameState> {
  return page.evaluate(() => {
    interface SceneLike {
      sys: { settings: { key: string } };
      level?: number;
      phase?: string;
      lives?: number;
      score?: number;
      boss?: { state: string };
    }
    const game = (window as unknown as { spaceWar: { scene: { getScenes(active: boolean): SceneLike[] } } })
      .spaceWar;
    const scenes = game.scene.getScenes(true);
    const top = scenes[scenes.length - 1];
    const gameScene = scenes.find((s) => s.sys.settings.key === 'Game');
    return {
      scene: top?.sys.settings.key ?? '',
      level: gameScene?.level ?? 0,
      phase: gameScene?.phase ?? '',
      lives: gameScene?.lives ?? 0,
      score: gameScene?.score ?? 0,
      boss: gameScene?.boss?.state ?? 'inactive',
    };
  });
}

function isActive(page: Page, key: string): Promise<boolean> {
  return page.evaluate((k) => {
    const game = (window as unknown as { spaceWar: { scene: { isActive(key: string): boolean } } }).spaceWar;
    return game.scene.isActive(k);
  }, key);
}

main()
  .catch((error: unknown) => problems.push(`[error] ${error instanceof Error ? error.stack : String(error)}`))
  .finally(() => {
    if (problems.length > 0) {
      console.error(`SMOKE TEST FAILED (${problems.length} problems):\n${problems.join('\n')}`);
      process.exitCode = 1;
    } else {
      console.info('Smoke test passed: full session without console errors or warnings.');
    }
  });
