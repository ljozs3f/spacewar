# Space War

A personal, single-player, fixed-screen arcade shooter for the browser, built with Phaser 4, TypeScript and Vite.
Waves of enemies fly in on curved paths, settle into a swaying formation and dive at your ship. Every 10th level
is a boss fight.

> Inspiration: _Warblade_ by Edgar M. Vigdal, the PC remake of the Amiga game _Deluxe Galaga_. Space War is an
> original, non-commercial homage: it uses none of their names, graphics, sounds, music, level data or text.

Design notes: [docs/GAME_DESIGN.md](docs/GAME_DESIGN.md). Roadmap: [docs/PLAN.md](docs/PLAN.md).

## Quick start

Requirements: Docker with Docker Compose, and `make`. Node is not needed on the host; everything runs in containers.

```sh
make up      # build and start the production build (nginx): http://localhost:8080
make down    # stop it
```

For development with hot reload:

```sh
make dev     # Vite dev server: http://localhost:5173 (Ctrl+C to stop)
```

The game runs fine with an empty `assets-src/`: every image has a placeholder drawn in code.

### Make targets

| Target              | What it does                                                                         |
| ------------------- | ------------------------------------------------------------------------------------ |
| `make up`           | Build the production image and start it on port 8080 (`PORT=9000 make up` to change) |
| `make down`         | Stop all containers                                                                  |
| `make logs`         | Follow container logs                                                                |
| `make dev`          | Dev server with hot reload on port 5173 (`DEV_PORT` to change)                       |
| `make build`        | Type-check and build the static site into `dist/`                                    |
| `make test`         | Unit tests (Vitest)                                                                  |
| `make lint`         | Type-check, ESLint and Prettier check                                                |
| `make format`       | Prettier and ESLint auto-fix                                                         |
| `make assets`       | Process images from `assets-src/` into `public/assets/`                              |
| `make assets-clean` | Same, and delete processed images whose source image is gone                         |
| `make smoke`        | Headless browser play session against the production build (fails on console errors) |
| `make install`      | Install npm dependencies (runs automatically when the lockfile changes)              |
| `make shell`        | Shell in the Node container                                                          |
| `make clean`        | Remove `dist/`, `node_modules/` and test output                                      |

Containers run as your user, so generated files (`node_modules/`, `public/assets/`) belong to you. If hot reload
misses file changes (for example with the project on a Windows drive under WSL), run
`VITE_USE_POLLING=true make dev`.

## Controls

| Action | Keys                                                 |
| ------ | ---------------------------------------------------- |
| Move   | Left/Right arrows or A/D (Up/Down or W/S if enabled) |
| Fire   | Space (hold for auto fire)                           |
| Bomb   | B or Shift (one per game for now)                    |
| Pause  | P or Esc (also pauses when the window loses focus)   |
| Sound  | M                                                    |
| Menu   | Enter or Space to start, H for high scores           |

### URL options

| Option      | Effect                                                                                |
| ----------- | ------------------------------------------------------------------------------------- |
| `?seed=123` | Fixed game seed: the same seed gives the same levels, enemy upgrades, dives and drops |
| `?debug=1`  | Hit circles, FPS, entity counts and debug keys (below)                                |
| `?level=10` | Start at a level (only together with `debug=1`)                                       |

Debug keys: **N** skip level, **I** toggle invincibility, **K** self-destruct, **U** drop a power-up (cycles
weapon, shield, life). In debug mode the Phaser game is available as `window.spaceWar` in the browser console.

## Gameplay summary

- 3 enemy types: Drone (1 HP), Fighter (2 HP, aimed shots, leads group dives), Heavy (4 HP, 3-way spread,
  U-turn dives). Enemies are worth double while entering or diving.
- 2 weapons with 3 levels each: Blaster (focused) and Spread (wide). Dying costs one weapon level.
- Power-ups: Weapon (alternates between Blaster and Spread while falling: same type upgrades, the other type
  switches), Shield (8 s), Extra Life (at most one per level).
- Extra lives at 20,000 and 60,000 points, then every 60,000. Local top 10 with name entry.
- 12 handcrafted levels plus the Hive Carrier boss on every 10th level; after the handcrafted set the levels repeat
  with rising difficulty and seeded variations.

## Project structure

```
assets-src/            raw images you provide (ignored by git)
public/assets/         processed images written by `make assets` (ignored by git)
docs/                  GAME_DESIGN.md, PLAN.md
scripts/
  process-assets.ts    the asset pipeline (sharp)
  image.ts             chroma key and trim helpers (unit tested)
src/
  main.ts              creates services and the Phaser game
  services.ts          shared services (storage repositories, sound, settings)
  config/              tunable settings: game.ts (balancing), assets.ts (manifest), difficulty.ts,
                       controls.ts, debug.ts (URL options), title.ts (the game's name)
  data/                content: enemies, weapons, powerups, bosses, entry paths, levels
  logic/               pure logic without Phaser (unit tested): rng, bezier, formation, levelPlan, paths,
                       difficulty, scoring, drops, weapons, patterns, boss, highscores, math
  storage/             KeyValueStore interface + localStorage/memory stores, high score and settings repositories
  audio/Sfx.ts         synthesized Web Audio sound effects
  game/                Phaser-side objects: Player, EnemyManager, Boss, BulletPool, PowerUps, Effects, Hud,
                       Starfield, Controls, DebugOverlay, textures (placeholders and code-drawn effects)
  scenes/              Boot, Preload, Menu, Game, Pause, GameOver, HighScores
tests/
  logic/, data/, scripts/   unit tests (Vitest)
  e2e/smoke.ts              headless play session (Playwright)
```

Everything numeric lives in `src/config/` or `src/data/`; the scenes only wire things together.

## Images

### Adding or replacing images

1. Generate a large square PNG (about 1024x1024) with a **transparent** or **flat magenta `#FF00FF`** background.
2. Save it in `assets-src/` with the file name from the manifest (table below).
3. Run `make assets`. The processed file lands in `public/assets/`.
4. Reload the page (`make dev` reloads automatically). For the production container run `make up` again.

No code changes are needed: the preloader loads every processed image that exists and draws a placeholder for the
rest. To go back to a placeholder, delete the raw image and run `make assets-clean`.

| Key              | Source file          | Target size | Notes                                                      |
| ---------------- | -------------------- | ----------- | ---------------------------------------------------------- |
| `player`         | `player.png`         | 64x64       | Ship pointing **up**                                       |
| `enemy_drone`    | `enemy_drone.png`    | 48x48       | Enemies point **down** (toward the player)                 |
| `enemy_fighter`  | `enemy_fighter.png`  | 48x48       |                                                            |
| `enemy_heavy`    | `enemy_heavy.png`    | 56x56       |                                                            |
| `boss_1`         | `boss_1.png`         | 256x256     | Points down                                                |
| `powerup_weapon` | `powerup_weapon.png` | 32x32       | Use light/white tones: it is tinted with the weapon colour |
| `powerup_shield` | `powerup_shield.png` | 32x32       |                                                            |
| `powerup_life`   | `powerup_life.png`   | 32x32       |                                                            |
| `bg_space`       | `bg_space.png`       | 800x600     | Only resized and cropped (never keyed), saved as JPEG      |
| `logo`           | `logo.png`           | max 600x200 | Without it the menu shows the title as text                |

Bullets, explosions, particles, the shield bubble and the scrolling star layers are always drawn in code.

### What `make assets` does

For sprites (`fit: 'contain'`) and the logo (`fit: 'inside'`):

1. Removes the `#FF00FF` background: pixels within `CHROMA_KEY.tolerance` of magenta become transparent.
2. Cleans the edge: in a thin band (`despillRadius`) around the removed background, partially magenta pixels get
   soft alpha and the pink spill is removed. Colours away from the edge (including pink or purple details) stay
   untouched. Images that already have a transparent background are not altered.
3. Trims empty borders, scales to fit the target size keeping the aspect ratio, and centers the result on a
   transparent canvas of exactly the target size (the logo is not padded).

Backgrounds (`fit: 'cover'`) are scaled and cropped to fill the target size.

Tips: avoid magenta or strong pink right at a sprite's outline; keep the subject large in the frame. Tune
`CHROMA_KEY` in `src/config/assets.ts` if edges look too hard or too soft.

### Changing sizes or adding an image

Sizes live in `src/config/assets.ts` (`ASSETS`). Change `width`/`height`, run `make assets` again, done: hit
circles are defined relative to sprite size. To add a new image, add an entry there, reference its key from data
(e.g. an enemy's `texture`), and optionally add a placeholder drawing in `src/game/textures.ts`
(`PLACEHOLDERS`); without one a generic labelled box is used.

## Extending the game

### Add an enemy type

1. Add the id to `EnemyTypeId` in `src/data/types.ts`.
2. Add its definition in `src/data/enemies.ts` (HP, scores, speed, hit scale, dive kind, drop chance, shot
   pattern, explosion colour, texture key) and, if it should appear in layouts, a character in `LAYOUT_CHARS`.
3. Add its image to the asset manifest (see above) and a placeholder drawing if you like.

### Add or change a level

Levels are data in `src/data/levels.ts`:

```ts
{
  name: 'Pincer',
  layout: ['HH......HH', 'FFF....FFF', 'DDDDDDDDDD'],   // D drone, F fighter, H heavy, . empty
  waves: [
    { rows: [0, 1], side: 'left', path: 'side', delayMs: 300 },
    { rows: [0, 1], side: 'right', path: 'side', mirror: true, delayMs: 200 },
    { rows: [2], path: 'cross', alternate: true, delayMs: 600 },
  ],
}
```

- A wave fills the given formation rows (optionally only the `left` or `right` half). `mirror` makes the wave
  enter from the other side; `alternate` sends enemies in mirrored pairs from both sides.
- `delayMs` is the pause after the previous wave's last enemy; `intervalMs` (default 150) spaces enemies.
- Entry paths are Bezier templates in `src/data/paths.ts` (`loop`, `side`, `cross`, `dropS`, `rise`, `hook`).
  Each ends in the enemy's own formation slot. Add your own by adding a template and its id to `EntryPathId`.
- The unit tests check that every cell of every layout is covered by exactly one wave and fits on screen.

Normal levels play in list order; every `LEVELS.bossEvery`-th level (default 10) is a boss level and does not use
a list entry. After the last entry the list repeats with the difficulty of the current level number
(`src/config/difficulty.ts`).

### Add a weapon

Add the id to `WeaponId` (`src/data/types.ts`), a definition with its levels to `src/data/weapons.ts` (fire
interval and shots per level: horizontal offset and angle), and the id to `WEAPON_ORDER` so the weapon power-up
offers it.

### Add or tune a boss

Bosses are data in `src/data/bosses.ts`: HP and growth per encounter, hit circles and muzzles (relative to the
sprite size), movement, and phases that start at an HP fraction. Each phase lists attacks (`fan`, `aimed`, `ring`,
`spiral`) and optional minions. Boss levels cycle through `BOSS_ROTATION` in `src/data/levels.ts`.

### Balancing

- `src/config/game.ts`: player speed and lives, enemy speeds, formation spacing and sway, scoring and extra
  lives, timings. `PLAYER.allowVerticalMovement` enables up/down movement.
- `src/config/difficulty.ts`: how speed, dive frequency, fire rate, bullet speed, enemy mix and HP scale per level.
- `src/data/powerups.ts`: drop weights, shield duration, extra life cap per level.
- `src/config/controls.ts`: key bindings.

## Storage

High scores (top 10) and settings (mute, volume, last entered name) are stored in `localStorage` under keys
prefixed `space-war:`. The game only talks to the `HighScoreRepository` and `SettingsRepository` interfaces in
`src/storage/repositories.ts`; their methods return promises, so a backend implementation can replace the
local ones in `src/main.ts` without touching the scenes.

## Sound

All sound effects are synthesized with Web Audio in `src/audio/Sfx.ts` (no audio files, no music). Audio starts
after the first key press or click, as browsers require. To use recorded sounds later, change `Sfx.play`.

## Tech notes

- Phaser 4.2.1, TypeScript 6.0 (strict), Vite 8, Vitest 5, ESLint 10 with typescript-eslint, Prettier.
  All npm versions are pinned exactly (`.npmrc` has `save-exact=true`).
- Docker images: `node:26.13.1-alpine3.24`, `nginx:1.30.8-alpine3.24`, `mcr.microsoft.com/playwright:v1.65.1-noble`
  (smoke test only).
- A small Vite plugin (`vite.config.ts`) exposes the list of processed images as `virtual:available-assets`, so the
  preloader never requests missing files.
- Bullets, enemies, power-ups, particles and score popups are pooled; collision checks are circle tests.
