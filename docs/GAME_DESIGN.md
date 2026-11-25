# Space War: Game Design

A fixed-screen vertical arcade shooter. Logical resolution 800x600, scaled to fit the window.
All balancing numbers live in `src/config/` and `src/data/`; the values below are the defaults.

## Core loop

1. **Level intro**: banner "LEVEL n" (or a boss warning), short pause.
2. **Entry**: enemies fly in along curved (cubic Bezier) paths in waves and take their slot in a grid formation.
3. **Formation**: the grid sways left/right and slowly "breathes" (spacing expands and contracts).
4. **Attack**: enemies leave the formation alone or in small groups, dive at the player along curved paths and
   shoot. A diver that leaves the bottom of the screen wraps to the top and flies back to its slot; heavy enemies
   make a U-turn back into the formation.
5. **Clear**: the level ends when every enemy is destroyed. Clear bonus, then the next level.
6. **Death**: lose a life, the weapon drops one level, enemy bullets are cleared, short respawn invulnerability.
7. **Game over**: when no lives are left. If the score makes the local top 10, enter a name.

## Entities

### Player

- Moves horizontally at the bottom of the screen (vertical movement is a config flag, off by default).
- 3 lives, max 9. Hitbox is a small circle (radius 12), smaller than the sprite.
- 2.5 s blinking invulnerability after respawn.

### Enemies

| Type    | HP  | Score (formation / attacking) | Speed | Behaviour                                   | Shots              |
| ------- | --- | ----------------------------- | ----- | ------------------------------------------- | ------------------ |
| Drone   | 1   | 50 / 100                      | 1.0x  | Dives alone or as a wingman, wraps around   | Rare straight shot |
| Fighter | 2   | 80 / 160                      | 1.15x | Fast dives, leads groups of drones          | Aimed shots        |
| Heavy   | 4   | 150 / 300                     | 0.85x | Slow dive with a U-turn back into formation | 3-way aimed spread |

"Attacking" means entering or diving. Ramming the player destroys the enemy and costs the player a life.

### Boss: Hive Carrier (every 10th level)

- Large ship with an HP bar. Enters from the top (invulnerable while entering), then weaves left and right.
- Three phases by remaining HP:
  1. **> 66 %**: aimed fan (7 bullets) and aimed 3-shot bursts.
  2. **33 to 66 %**: adds radial rings and launches drone minions that dive at the player.
  3. **< 33 %**: faster movement, rotating spiral stream, denser fans.
- HP grows by 50 % with each boss encounter. When it dies, all minions explode with it and it drops 3 items.

## Weapons

Two types with three levels each. Every bullet does 1 damage.

| Weapon  | Level 1                | Level 2                | Level 3                              |
| ------- | ---------------------- | ---------------------- | ------------------------------------ |
| Blaster | 1 shot, every 180 ms   | 2 parallel, 160 ms     | 3 shots (outer ones +-4 deg), 140 ms |
| Spread  | 3-way +-10 deg, 260 ms | 5-way +-20 deg, 240 ms | 7-way +-30 deg, 220 ms               |

Holding fire auto-fires at the weapon's interval.

## Power-ups

Dropped by destroyed enemies and fall slowly toward the bottom.

| Power-up   | Effect                                                                                                                                                                              |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Weapon     | Its colour alternates between Blaster (blue) and Spread (orange) every 1.2 s. Same type as yours: +1 level. Other type: switch to it and keep the level. At max level: +500 points. |
| Shield     | Bubble for 8 s that absorbs bullets and destroys enemies that ram you.                                                                                                              |
| Extra life | +1 life (max 9). At most one drops per level.                                                                                                                                       |

Drop chance per kill: drone 3 %, fighter 6 %, heavy 15 %. Item weights: weapon 55, shield 30, life 15.

## Scoring and lives

- Enemy score as in the table above; boss: 5000 x boss number.
- Level clear bonus: 500 + 100 x level.
- Extra life at 20,000 and 60,000 points, then every 60,000.
- Local top 10 high score table (name, score, level, date) stored in `localStorage`.

## Level structure

- Each level is data: a formation layout (rows of `D`/`F`/`H`/`.`) plus a list of waves. A wave names the
  formation rows (and optionally the left or right half) it fills, the entry path, whether the path is mirrored
  or alternates between mirror images, a start delay and the spacing between enemies.
- Levels 1-9 and 11-13 are handcrafted. Level 10 (and every 10th level) is a boss level.
- After the handcrafted set, the layouts repeat with the higher difficulty of the current level number. A seeded
  RNG adds variation (mirrored entries, enemies upgraded to a tougher type), so a level is reproducible from its
  seed.

## Difficulty curve

With `n = level - 1` (each value is capped):

| Parameter               | Formula                            | Cap      |
| ----------------------- | ---------------------------------- | -------- |
| Enemy speed multiplier  | 1 + 0.05 n                         | 1.8      |
| Time between dives      | 2800 ms x 0.92^n                   | ≥ 650 ms |
| Max simultaneous divers | 2 + floor(n / 2)                   | 8        |
| Group dive chance       | 0.2 + 0.04 n                       | 0.6      |
| Enemy fire rate         | 1 + 0.12 n                         | 3.0      |
| Enemy bullet speed      | 190 + 10 n px/s                    | 420      |
| Enemy upgrade chance    | 0.04 x (level - 13), from level 14 | 0.5      |
| Extra enemy HP          | +1 every 20 levels                 |          |

## Controls

| Action          | Keys                                                         |
| --------------- | ------------------------------------------------------------ |
| Move            | Left/Right arrows or A/D                                     |
| Move up/down    | Up/Down or W/S (only if enabled)                             |
| Fire            | Space (hold for auto fire)                                   |
| Bomb            | B or Shift                                                   |
| Pause           | P or Esc                                                     |
| Mute            | M                                                            |
| Debug (debug=1) | N skip level, I invincible, K self-destruct, U drop power-up |

The bomb is a simple screen clear (destroys normal enemies, damages the boss, removes enemy bullets).
The player starts with one per game; bomb pickups come with Phase 2.
