import Phaser from 'phaser';
import type { Sfx } from '../audio/Sfx';
import { DEBUG_CONTROLS } from '../config/controls';
import { LAUNCH } from '../config/debug';
import { DEPTH, ENEMY, PLAYER, SCORING, TIMING } from '../config/game';
import { BOSSES } from '../data/bosses';
import { POWERUP_RULES } from '../data/powerups';
import type { PowerUpId } from '../data/types';
import { STARTING_WEAPON, WEAPON_ORDER, WEAPONS } from '../data/weapons';
import { Boss } from '../game/Boss';
import { BulletPool } from '../game/BulletPool';
import { Controls } from '../game/Controls';
import { DebugOverlay } from '../game/DebugOverlay';
import { Effects } from '../game/Effects';
import { EnemyManager, type Enemy } from '../game/EnemyManager';
import { Hud } from '../game/Hud';
import { Player } from '../game/Player';
import { PowerUpManager, type PowerUp } from '../game/PowerUps';
import { Starfield } from '../game/Starfield';
import { FX } from '../game/textures';
import { pickDrop, rollDrop, type DropContext } from '../logic/drops';
import { buildLevelPlan, type LevelPlan } from '../logic/levelPlan';
import { circlesOverlap } from '../logic/math';
import type { BulletShot } from '../logic/patterns';
import { hashSeed, randomSeed, Rng } from '../logic/rng';
import { bossScore, extraLivesEarned, killScore, levelClearBonus } from '../logic/scoring';
import {
  applyWeaponPickup,
  fireInterval,
  fireWeapon,
  maxLevel,
  weaponAfterDeath,
  type WeaponState,
} from '../logic/weapons';
import { getServices, updateSettings } from '../services';
import { COLORS, formatScore } from '../ui/style';
import { SCENES, type GameOverData, type GameSceneData } from './keys';

type Phase = 'intro' | 'playing' | 'cleared' | 'gameover';

const ENEMY_BULLET_TINT = 0xff6a5a;
const BOSS_BULLET_TINT = 0xff6fe0;
/** The shield bubble is larger than the ship's hit circle. */
const SHIELD_RADIUS = 30;
/** Share of the boss's max HP a bomb removes. */
const BOMB_BOSS_DAMAGE = 0.08;

export class GameScene extends Phaser.Scene {
  private sfx!: Sfx;
  private starfield!: Starfield;
  private controls!: Controls;
  private player!: Player;
  private enemies!: EnemyManager;
  private boss!: Boss;
  private powerUps!: PowerUpManager;
  private effects!: Effects;
  private hud!: Hud;
  private debug: DebugOverlay | null = null;
  private playerBullets!: BulletPool;
  private enemyBullets!: BulletPool;

  private seed = 0;
  private level = 1;
  private score = 0;
  private hiScore = 0;
  private lives: number = PLAYER.startLives;
  private bombs: number = PLAYER.startBombs;
  private weapon: WeaponState = { type: STARTING_WEAPON, level: 1 };
  private phase: Phase = 'intro';
  private phaseTimer = 0;
  private respawnTimer = 0;
  private gameOverTimer = 0;
  private plan!: LevelPlan;
  private dropRng = new Rng(1);
  private lifeDropsThisLevel = 0;
  private invincible = false;
  private debugPowerUp = 0;

  constructor() {
    super(SCENES.game);
  }

  /** Scene instances are reused, so all game state is reset here. */
  init(data: GameSceneData): void {
    this.seed = data.seed ?? randomSeed();
    this.level = Math.max(1, data.startLevel ?? 1);
    this.score = 0;
    this.hiScore = 0;
    this.lives = PLAYER.startLives;
    this.bombs = PLAYER.startBombs;
    this.weapon = { type: STARTING_WEAPON, level: 1 };
    this.phase = 'intro';
    this.respawnTimer = 0;
    this.gameOverTimer = 0;
    this.invincible = false;
    this.debug = null;
  }

  create(): void {
    this.sfx = getServices().sfx;
    this.starfield = new Starfield(this);
    this.playerBullets = new BulletPool(
      this,
      FX.bulletPlayer,
      PLAYER.maxBullets,
      DEPTH.playerBullets,
      4,
      Phaser.BlendModes.ADD,
    );
    this.enemyBullets = new BulletPool(
      this,
      FX.bulletEnemy,
      ENEMY.maxBullets,
      DEPTH.enemyBullets,
      ENEMY.bulletRadius,
      Phaser.BlendModes.ADD,
    );
    this.player = new Player(this);
    this.enemies = new EnemyManager(this, {
      fire: (x, y, shots) => this.spawnEnemyShots(x, y, shots),
      dive: () => this.sfx.play('dive'),
    });
    this.boss = new Boss(this, {
      fire: (x, y, angle, speed) => {
        this.enemyBullets.spawn(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed, 1, BOSS_BULLET_TINT);
        this.sfx.play('enemyShoot');
      },
      spawnMinion: (type, x, y) => this.enemies.spawnMinion(type, x, y, this.player.x),
      phaseChanged: () => {
        this.effects.flash(250, 255, 80, 200);
        this.effects.shake(300, 0.008);
        this.sfx.play('explodeBig');
      },
      explosion: (x, y, big) => {
        this.effects.explosion(x, y, this.boss.def?.color ?? 0xffffff, big ? 'large' : 'medium');
        this.sfx.play(big ? 'explodeBig' : 'explode');
        if (big) this.effects.shake(600, 0.02);
      },
      defeated: (x, y) => this.onBossDefeated(x, y),
    });
    this.powerUps = new PowerUpManager(this);
    this.effects = new Effects(this);
    this.hud = new Hud(this);
    this.controls = new Controls(this);
    if (LAUNCH.debug) this.setupDebug();

    // Pausing: keys are released on resume, and losing window focus pauses the game.
    // Scene and game emitters outlive this run of the scene, so the listeners are removed on shutdown.
    const onResume = (): void => this.controls.reset();
    const onBlur = (): void => this.pauseGame();
    this.events.on(Phaser.Scenes.Events.RESUME, onResume);
    this.game.events.on(Phaser.Core.Events.BLUR, onBlur);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.events.off(Phaser.Scenes.Events.RESUME, onResume);
      this.game.events.off(Phaser.Core.Events.BLUR, onBlur);
    });

    void getServices()
      .highScores.list()
      .then((table) => {
        this.hiScore = table[0]?.score ?? 0;
      });

    this.startLevel(this.level);
  }

  override update(_time: number, rawDelta: number): void {
    const dt = Math.min(rawDelta, TIMING.maxFrameDeltaMs);
    this.starfield.update(dt);

    if (this.controls.justDown('pause')) {
      this.pauseGame();
      return;
    }
    if (this.controls.justDown('mute')) {
      this.sfx.setMuted(!this.sfx.isMuted());
      updateSettings({ muted: this.sfx.isMuted() });
    }

    this.player.update(dt, {
      left: this.controls.isDown('left'),
      right: this.controls.isDown('right'),
      up: this.controls.isDown('up'),
      down: this.controls.isDown('down'),
    });
    if (this.phase !== 'gameover' && this.player.alive) {
      if (this.controls.isDown('fire') && this.player.fireCooldownMs <= 0) this.firePlayer();
      if (this.controls.justDown('bomb')) this.useBomb();
    }

    switch (this.phase) {
      case 'intro':
        this.phaseTimer -= dt;
        if (this.phaseTimer <= 0) this.beginPlay();
        break;
      case 'playing':
        if (this.enemies.remaining === 0 && !this.boss.active) this.levelCleared();
        break;
      case 'cleared':
        this.phaseTimer -= dt;
        if (this.phaseTimer <= 0) this.startLevel(this.level + 1);
        break;
      case 'gameover':
        this.gameOverTimer -= dt;
        if (this.gameOverTimer <= 0) {
          const data: GameOverData = { score: this.score, level: this.level, seed: this.seed };
          this.scene.start(SCENES.gameOver, data);
          return;
        }
        break;
    }

    const target = {
      x: this.player.x,
      y: this.player.y,
      alive: this.player.alive && this.phase !== 'gameover',
    };
    this.enemies.update(dt, target);
    this.boss.update(dt, this.player.x, this.player.y);
    this.playerBullets.update(dt);
    this.enemyBullets.update(dt);
    this.powerUps.update(dt);
    this.checkCollisions();

    if (!this.player.alive && this.lives > 0 && this.phase !== 'gameover') {
      this.respawnTimer -= dt;
      if (this.respawnTimer <= 0) this.player.respawn();
    }

    this.updateHud();
    this.debug?.update(
      rawDelta,
      () => this.debugLines(),
      (draw) => this.debugCircles(draw),
    );
  }

  // --- Level flow --------------------------------------------------------------------------------

  private startLevel(level: number): void {
    this.level = level;
    this.plan = buildLevelPlan(level, this.seed);
    this.dropRng = new Rng(hashSeed(this.seed, 'drops', level));
    this.lifeDropsThisLevel = 0;
    this.enemyBullets.clear();
    this.enemies.reset();
    this.boss.deactivate();
    this.phase = 'intro';
    this.phaseTimer = TIMING.levelIntroMs;
    this.starfield.setSpeedFactor(1);

    if (this.plan.kind === 'boss' && this.plan.bossId) {
      const boss = BOSSES[this.plan.bossId];
      this.hud.showBanner(
        'WARNING',
        `${boss.name.toUpperCase()} APPROACHING`,
        TIMING.levelIntroMs,
        COLORS.danger,
      );
      this.sfx.play('bossWarning');
    } else {
      this.hud.showBanner(`LEVEL ${level}`, this.plan.name.toUpperCase(), TIMING.levelIntroMs);
      this.sfx.play('levelStart');
    }
  }

  private beginPlay(): void {
    this.phase = 'playing';
    const playRng = new Rng(hashSeed(this.seed, 'play', this.level));
    if (this.plan.kind === 'boss' && this.plan.bossId) {
      this.enemies.prepareForBoss(this.plan.difficulty, playRng);
      this.boss.start(BOSSES[this.plan.bossId], this.plan.bossEncounter, playRng);
    } else {
      this.enemies.startLevel(this.plan, playRng);
    }
  }

  private levelCleared(): void {
    this.phase = 'cleared';
    this.phaseTimer = TIMING.levelClearMs;
    const bonus = levelClearBonus(this.level, SCORING);
    this.addScore(bonus);
    this.enemyBullets.clear();
    this.hud.showBanner('LEVEL CLEAR', `BONUS ${formatScore(bonus)}`, TIMING.levelClearMs - 500, COLORS.good);
    this.sfx.play('levelClear');
    this.starfield.setSpeedFactor(7);
  }

  private pauseGame(): void {
    if (this.phase === 'gameover' || !this.sys.isActive()) return;
    this.scene.launch(SCENES.pause);
    this.scene.pause();
  }

  // --- Player actions ----------------------------------------------------------------------------

  private firePlayer(): void {
    const def = WEAPONS[this.weapon.type];
    const shots = fireWeapon(def, this.weapon.level, this.player.x, this.player.y + PLAYER.muzzleOffsetY);
    for (const s of shots) this.playerBullets.spawn(s.x, s.y, s.vx, s.vy, s.damage, def.color);
    this.player.fireCooldownMs = fireInterval(def, this.weapon.level);
    this.sfx.play(this.weapon.type === 'spread' ? 'shootSpread' : 'shoot');
  }

  private useBomb(): void {
    if (this.bombs <= 0) return;
    this.bombs--;
    this.sfx.play('bomb');
    this.effects.flash(300, 255, 255, 255);
    this.effects.ring(this.player.x, this.player.y, 0xffffff, 14, 700);
    this.effects.shake(500, 0.015);
    this.enemyBullets.clear();
    for (const e of this.enemies.enemies) {
      if (e.active && e.sprite.y > -10) this.destroyEnemy(e);
    }
    if (this.boss.hittable) {
      this.hitBoss(Math.ceil(this.boss.maxHp * BOMB_BOSS_DAMAGE), this.boss.sprite.x, this.boss.sprite.y);
    }
  }

  private playerHit(): void {
    if (this.invincible || !this.player.alive) return;
    const { x, y } = this.player;
    this.player.die();
    this.effects.explosion(x, y, 0x8fe6ff, 'large');
    this.effects.shake(450, 0.014);
    this.sfx.play('playerDie');
    this.lives--;
    this.weapon = weaponAfterDeath(this.weapon);
    this.enemyBullets.clear();
    if (this.lives <= 0) {
      this.phase = 'gameover';
      this.gameOverTimer = TIMING.gameOverDelayMs;
      this.hud.showBanner('GAME OVER', '', 0, COLORS.danger);
      this.time.delayedCall(600, () => this.sfx.play('gameOver'));
    } else {
      this.respawnTimer = PLAYER.respawnDelayMs;
    }
  }

  private addScore(points: number): void {
    const previous = this.score;
    this.score += points;
    const extra = extraLivesEarned(previous, this.score, SCORING);
    if (extra > 0) {
      this.lives = Math.min(PLAYER.maxLives, this.lives + extra);
      this.sfx.play('extraLife');
      this.effects.popup(this.player.x, this.player.y - 50, 'EXTRA LIFE', COLORS.good);
    }
  }

  // --- Enemies and boss --------------------------------------------------------------------------

  private spawnEnemyShots(x: number, y: number, shots: readonly BulletShot[]): void {
    for (const s of shots) {
      this.enemyBullets.spawn(
        x,
        y,
        Math.cos(s.angle) * s.speed,
        Math.sin(s.angle) * s.speed,
        1,
        ENEMY_BULLET_TINT,
      );
    }
    this.sfx.play('enemyShoot');
  }

  private hitEnemy(e: Enemy, damage: number): void {
    if (this.enemies.damage(e, damage)) {
      this.destroyEnemy(e);
    } else {
      this.sfx.play('hit');
      this.effects.hitSpark(e.sprite.x, e.sprite.y, 0xffffff);
    }
  }

  private destroyEnemy(e: Enemy): void {
    const { x, y } = e.sprite;
    const attacking = e.attacking;
    const points = killScore(e.def, attacking);
    this.addScore(points);
    if (attacking) this.effects.popup(x, y, String(points), COLORS.warn);
    this.effects.explosion(x, y, e.def.color, e.def.id === 'heavy' ? 'medium' : 'small');
    this.sfx.play('explode');
    const drop = rollDrop(this.dropRng, e.def.dropChance, POWERUP_RULES.dropWeights, this.dropContext());
    if (drop) this.spawnPowerUp(drop, x, y);
    e.deactivate();
  }

  private hitBoss(damage: number, x: number, y: number): void {
    const killed = this.boss.damage(damage);
    this.effects.hitSpark(x, y, 0xffd0f0);
    this.sfx.play('hit');
    if (!killed || !this.boss.def) return;
    const points = bossScore(this.boss.def.scorePerEncounter, this.boss.encounter);
    this.addScore(points);
    this.effects.popup(this.boss.sprite.x, this.boss.sprite.y - 60, formatScore(points), COLORS.warn);
    this.sfx.play('explodeBig');
    this.enemyBullets.clear();
    // Minions go down with their carrier.
    for (const e of this.enemies.enemies) if (e.active) this.destroyEnemy(e);
  }

  private onBossDefeated(x: number, y: number): void {
    const drops = this.boss.def?.drops ?? 0;
    for (let i = 0; i < drops; i++) {
      const id = pickDrop(this.dropRng, POWERUP_RULES.dropWeights, this.dropContext());
      if (id) this.spawnPowerUp(id, x + (i - (drops - 1) / 2) * 50, y);
    }
  }

  // --- Power-ups ---------------------------------------------------------------------------------

  private dropContext(): DropContext {
    return {
      lifeDropsThisLevel: this.lifeDropsThisLevel,
      maxLifeDropsPerLevel: POWERUP_RULES.maxLifeDropsPerLevel,
      lives: this.lives,
      maxLives: PLAYER.maxLives,
    };
  }

  private spawnPowerUp(id: PowerUpId, x: number, y: number): void {
    if (id === 'life') this.lifeDropsThisLevel++;
    this.powerUps.spawn(id, x, y, this.dropRng.int(0, WEAPON_ORDER.length - 1));
  }

  private collect(p: PowerUp): void {
    const { x, y } = p.sprite;
    switch (p.def.id) {
      case 'weapon': {
        const offered = this.powerUps.weaponOf(p);
        const result = applyWeaponPickup(this.weapon, offered, maxLevel(WEAPONS[offered]));
        if (result.maxed) {
          this.addScore(SCORING.maxWeaponBonus);
          this.effects.popup(x, y - 20, `+${SCORING.maxWeaponBonus}`, COLORS.warn);
        } else {
          const def = WEAPONS[result.state.type];
          this.effects.popup(x, y - 20, `${def.name.toUpperCase()} ${result.state.level}`, COLORS.accent);
        }
        this.weapon = result.state;
        this.sfx.play('weaponUp');
        break;
      }
      case 'shield':
        this.player.giveShield();
        this.effects.popup(x, y - 20, 'SHIELD', COLORS.accent);
        this.sfx.play('shield');
        break;
      case 'life':
        this.lives = Math.min(PLAYER.maxLives, this.lives + 1);
        this.effects.popup(x, y - 20, '1UP', COLORS.good);
        this.sfx.play('extraLife');
        break;
    }
    this.effects.ring(x, y, p.def.color, 1.2);
    this.powerUps.kill(p);
  }

  // --- Collisions --------------------------------------------------------------------------------

  private checkCollisions(): void {
    const enemies = this.enemies.enemies;

    // Player bullets against enemies and the boss.
    for (const b of this.playerBullets.items) {
      if (!b.active) continue;
      const bx = b.sprite.x;
      const by = b.sprite.y;
      for (const e of enemies) {
        if (!e.active || !circlesOverlap(bx, by, b.radius, e.sprite.x, e.sprite.y, e.radius)) continue;
        this.playerBullets.kill(b);
        this.hitEnemy(e, b.damage);
        break;
      }
      if (b.active && this.boss.hittable && this.boss.hitTest(bx, by, b.radius)) {
        this.playerBullets.kill(b);
        this.hitBoss(b.damage, bx, by);
      }
    }

    const player = this.player;
    if (!player.alive || this.phase === 'gameover') return;
    const safe = player.isInvulnerable || this.invincible;

    // Enemy bullets against the player (or the shield).
    for (const b of this.enemyBullets.items) {
      if (!b.active || !player.alive) continue;
      const radius = player.hasShield ? SHIELD_RADIUS : player.radius;
      if (!circlesOverlap(b.sprite.x, b.sprite.y, b.radius, player.x, player.y, radius)) continue;
      if (player.hasShield) {
        this.enemyBullets.kill(b);
        this.effects.hitSpark(b.sprite.x, b.sprite.y, 0x8ff4ff);
        this.sfx.play('shieldHit');
      } else if (!safe) {
        this.enemyBullets.kill(b);
        this.playerHit();
      }
    }

    // Enemies ramming the player.
    for (const e of enemies) {
      if (!e.active || e.state === 'formation' || !player.alive) continue;
      const radius = player.hasShield ? SHIELD_RADIUS : player.radius;
      if (!circlesOverlap(e.sprite.x, e.sprite.y, e.radius, player.x, player.y, radius)) continue;
      if (player.hasShield) {
        this.destroyEnemy(e);
      } else if (!safe) {
        this.destroyEnemy(e);
        this.playerHit();
      }
    }

    // The boss's hull.
    if (player.alive && this.boss.active && !player.hasShield && !safe) {
      if (this.boss.hitTest(player.x, player.y, player.radius)) this.playerHit();
    }

    // Pickups.
    if (!player.alive) return;
    for (const p of this.powerUps.items) {
      if (!p.active) continue;
      if (circlesOverlap(p.sprite.x, p.sprite.y, p.def.radius, player.x, player.y, player.radius + 8)) {
        this.collect(p);
      }
    }
  }

  // --- HUD and debug -----------------------------------------------------------------------------

  private updateHud(): void {
    this.hud.setScore(this.score);
    this.hud.setHiScore(Math.max(this.hiScore, this.score));
    this.hud.setLevel(this.level);
    this.hud.setLives(this.lives);
    this.hud.setWeapon(this.weapon);
    this.hud.setBombs(this.bombs);
    this.hud.setShield(this.player.alive ? this.player.shieldMs : 0);
    this.hud.setBoss(this.boss.active && this.boss.def ? this.boss.def.name : null, this.boss.hpFraction);
    this.hud.update();
  }

  private setupDebug(): void {
    this.debug = new DebugOverlay(this);
    const keyboard = this.input.keyboard;
    if (!keyboard) return;
    keyboard.on(`keydown-${DEBUG_CONTROLS.skipLevel}`, () => {
      if (this.phase === 'gameover' || this.phase === 'cleared') return;
      if (this.phase === 'intro') this.beginPlay();
      this.enemies.clearQueue();
      for (const e of this.enemies.enemies) if (e.active) e.deactivate();
      this.boss.deactivate();
      this.enemyBullets.clear();
    });
    keyboard.on(`keydown-${DEBUG_CONTROLS.invincible}`, () => {
      this.invincible = !this.invincible;
      this.effects.popup(
        this.player.x,
        this.player.y - 40,
        this.invincible ? 'INVINCIBLE' : 'MORTAL',
        COLORS.good,
      );
    });
    keyboard.on(`keydown-${DEBUG_CONTROLS.selfDestruct}`, () => {
      const was = this.invincible;
      this.invincible = false;
      if (this.player.alive && this.phase !== 'gameover') this.playerHit();
      this.invincible = was;
    });
    keyboard.on(`keydown-${DEBUG_CONTROLS.dropPowerUp}`, () => {
      const ids: PowerUpId[] = ['weapon', 'shield', 'life'];
      const id = ids[this.debugPowerUp++ % ids.length] as PowerUpId;
      this.powerUps.spawn(id, this.player.x, this.player.y - 220, this.debugPowerUp % WEAPON_ORDER.length);
    });
  }

  private debugLines(): string[] {
    const e = this.enemies;
    return [
      `FPS ${this.game.loop.actualFps.toFixed(1)}`,
      `LEVEL ${this.level} (${this.plan.kind}) SEED ${this.seed}`,
      `ENEMIES ${e.activeCount} (+${e.remaining - e.activeCount} queued) ` +
        `entering ${e.countByState('entering')} formation ${e.countByState('formation')} ` +
        `diving ${e.countByState('diving')}`,
      `BULLETS player ${this.playerBullets.count} enemy ${this.enemyBullets.count}`,
      `POWERUPS ${this.powerUps.count}  PARTICLES ${this.effects.particleCount}`,
      `BOSS ${this.boss.active ? `${this.boss.state} hp ${this.boss.hp}/${this.boss.maxHp} phase ${this.boss.phase + 1}` : '-'}`,
      `INVINCIBLE ${this.invincible ? 'ON' : 'off'}   [N] skip  [I] invincible  [K] die  [U] power-up`,
    ];
  }

  private debugCircles(draw: (x: number, y: number, r: number, color: number) => void): void {
    if (this.player.alive) draw(this.player.x, this.player.y, this.player.radius, 0x00ff00);
    for (const e of this.enemies.enemies) if (e.active) draw(e.sprite.x, e.sprite.y, e.radius, 0xff3333);
    for (const b of this.playerBullets.items) if (b.active) draw(b.sprite.x, b.sprite.y, b.radius, 0x33aaff);
    for (const b of this.enemyBullets.items) if (b.active) draw(b.sprite.x, b.sprite.y, b.radius, 0xffaa00);
    for (const p of this.powerUps.items) if (p.active) draw(p.sprite.x, p.sprite.y, p.def.radius, 0xffffff);
    if (this.boss.active) this.boss.forEachHitCircle((x, y, r) => draw(x, y, r, 0xff00ff));
  }
}
