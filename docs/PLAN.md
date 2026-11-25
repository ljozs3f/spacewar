# Space War: Plan

## Phase 1: playable core

### Project and tooling

- [x] Vite + TypeScript (strict) + Phaser 4, exact dependency versions
- [x] ESLint (type-aware) + Prettier, Vitest
- [x] Dockerfile (dev, build, nginx prod) and Docker Compose (dev with hot reload, prod, tools)
- [x] Makefile: `dev`, `build`, `test`, `lint`, `assets`, `up`, `down`, `logs`
- [x] README: running, controls, structure, extending, replacing images

### Assets

- [x] Asset manifest `src/config/assets.ts` (key, file, target size, chroma key, fit)
- [x] `make assets`: chroma key #FF00FF with fringe cleanup, trim, resize, center, write `public/assets/`
- [x] Runtime list of processed files (no 404s for missing files)
- [x] Code placeholders for every manifest key, title text when `logo.png` is missing
- [x] Code-drawn bullets, explosions, particles, shield bubble, starfield

### Pure logic (unit tested)

- [x] Seeded RNG
- [x] Bezier paths with arc-length sampling
- [x] Formation layout, sway and breathing
- [x] Level plan builder (waves, spawn order, seeded variation)
- [x] Difficulty curve
- [x] Scoring, extra lives, high score table
- [x] Drop tables, weapon patterns, weapon pickup rules, boss bullet patterns
- [x] Dive path generator
- [x] Storage interface (localStorage + in-memory)

### Game

- [x] Scenes: Boot, Preload, Menu, Game, Pause overlay, GameOver, HighScores
- [x] Player movement, auto fire, lives, respawn invulnerability
- [x] Enemies: drone, fighter, heavy; entry paths, formation, dives, wrap-around, enemy bullets
- [x] Weapons: Blaster and Spread, 3 levels each; weapon level drops on death
- [x] Power-ups: weapon, shield, extra life
- [x] 12 handcrafted levels and a boss every 10th level (HP bar, 3 attack phases)
- [x] Score, extra life thresholds, level clear bonus, game over, top 10 with name entry
- [x] Object pools for bullets, enemies, power-ups, particles
- [x] Synthesized sound effects (Web Audio), mute toggle
- [x] Debug mode `?debug=1` (hitboxes, FPS, counts, skip level, invincibility)
- [x] `make smoke`: scripted headless play session that fails on console errors

## Phase 2: depth (plan only)

- [ ] Shop between levels: spend credits on lives, weapon levels, shields, bombs
- [ ] Credits drop from enemies and boss; show credits on the HUD
- [ ] Bonus stages every N levels: enemies fly through without shooting, bonus for hitting all
- [ ] Procedural level generator beyond the handcrafted levels (layouts, wave composition, path selection)
- [ ] New enemy types (e.g. shielded, splitter, kamikaze)
- [ ] New weapons: laser (piercing beam), homing missiles
- [ ] Bomb pickups and a bomb inventory
- [ ] Rapid fire power-up
- [ ] Settings screen: volume, key bindings (persisted through the storage interface)

## Phase 3: co-op and polish (plan only)

- [ ] Local 2 player co-op (shared screen, separate lives and scores)
- [ ] Gamepad support (Phaser gamepad plugin)
- [ ] More particles, screen shake tuning, hit flash, combo multiplier
- [ ] Original music and richer sound design
- [ ] Optional backend for high scores (swap the storage implementation)
