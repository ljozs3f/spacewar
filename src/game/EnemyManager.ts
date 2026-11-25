import Phaser from 'phaser';
import { getAssetDef } from '../config/assets';
import { DEPTH, ENEMY, FORMATION, GAME_HEIGHT, GAME_WIDTH } from '../config/game';
import { ENEMIES } from '../data/enemies';
import { ENTRY_PATHS } from '../data/paths';
import type { EnemyDef, EnemyTypeId } from '../data/types';
import { BezierPath, offsetPoints, type PathSample } from '../logic/bezier';
import type { Difficulty } from '../logic/difficulty';
import { slotBase, slotPosition, type FormationGrid } from '../logic/formation';
import type { LevelPlan, SpawnPlan } from '../logic/levelPlan';
import { angleTo, rotateToward, type Vec2 } from '../logic/math';
import { buildDivePath, buildEntryPath } from '../logic/paths';
import { clampAimDown, enemyShot, type BulletShot } from '../logic/patterns';
import type { Rng } from '../logic/rng';
import { fitToAsset } from './textures';

export type EnemyState = 'inactive' | 'entering' | 'joining' | 'formation' | 'diving' | 'returning';

export class Enemy {
  readonly sprite: Phaser.GameObjects.Image;
  def: EnemyDef = ENEMIES.drone;
  state: EnemyState = 'inactive';
  hp = 0;
  row = 0;
  col = 0;
  radius = 0;
  /** Boss minions have no formation slot and leave after one dive. */
  minion = false;
  path: BezierPath | null = null;
  pathDist = 0;
  speedMul = 1;
  shotsLeft = 0;
  nextShotMs = 0;
  flashMs = 0;

  constructor(scene: Phaser.Scene) {
    this.sprite = scene.add.image(-200, -200, 'enemy_drone').setDepth(DEPTH.enemies).setVisible(false);
  }

  get active(): boolean {
    return this.state !== 'inactive';
  }

  /** Entering, diving or flying back: worth more points. */
  get attacking(): boolean {
    return this.state !== 'formation';
  }

  activate(def: EnemyDef, hp: number, row: number, col: number, minion: boolean): void {
    const asset = getAssetDef(def.texture);
    this.def = def;
    this.hp = hp;
    this.row = row;
    this.col = col;
    this.minion = minion;
    this.radius = asset.width * def.hitScale;
    this.flashMs = 0;
    this.shotsLeft = 0;
    this.sprite.setTexture(def.texture).clearTint().setVisible(true).setActive(true).setRotation(0);
    fitToAsset(this.sprite, asset);
  }

  deactivate(): void {
    this.state = 'inactive';
    this.path = null;
    this.sprite.setVisible(false).setActive(false).setPosition(-200, -200);
  }
}

export interface EnemyCallbacks {
  /** An enemy fires: spawn these bullets at (x, y). */
  fire(x: number, y: number, shots: readonly BulletShot[]): void;
  /** A dive starts (for sound). */
  dive(): void;
}

export interface PlayerTarget {
  readonly x: number;
  readonly y: number;
  readonly alive: boolean;
}

const DIVE_AREA = { width: GAME_WIDTH, height: GAME_HEIGHT, margin: 40 };
const MAX_SHOTS_PER_DIVE = 4;

/**
 * Owns the enemy pool and everything enemies do: spawning along entry paths, the swaying formation,
 * dive attacks (alone or with wingmen), wrap-around, and firing.
 */
export class EnemyManager {
  readonly enemies: Enemy[] = [];
  private readonly callbacks: EnemyCallbacks;
  private queue: readonly SpawnPlan[] = [];
  private queueIndex = 0;
  private levelTime = 0;
  private formationTime = 0;
  private diveTimer = 0;
  private grid: FormationGrid = { rows: 1, cols: 1 };
  private difficulty: Difficulty | null = null;
  private rng: Rng | null = null;
  private readonly sample: PathSample = { x: 0, y: 0, angle: 0 };
  private readonly tmp: Vec2 = { x: 0, y: 0 };

  constructor(scene: Phaser.Scene, callbacks: EnemyCallbacks) {
    this.callbacks = callbacks;
    for (let i = 0; i < ENEMY.poolSize; i++) this.enemies.push(new Enemy(scene));
  }

  /** Enemies still to destroy: active ones plus those waiting to spawn. */
  get remaining(): number {
    return this.activeCount + (this.queue.length - this.queueIndex);
  }

  get activeCount(): number {
    let n = 0;
    for (const e of this.enemies) if (e.active) n++;
    return n;
  }

  countByState(state: EnemyState): number {
    let n = 0;
    for (const e of this.enemies) if (e.state === state) n++;
    return n;
  }

  startLevel(plan: LevelPlan, rng: Rng): void {
    this.reset();
    this.queue = [...plan.spawns].sort((a, b) => a.atMs - b.atMs);
    this.grid = plan.grid;
    this.difficulty = plan.difficulty;
    this.rng = rng;
    this.diveTimer = plan.difficulty.diveIntervalMs;
  }

  /** Used by boss levels: no formation, but minions still need difficulty and rng. */
  prepareForBoss(difficulty: Difficulty, rng: Rng): void {
    this.reset();
    this.difficulty = difficulty;
    this.rng = rng;
  }

  reset(): void {
    for (const e of this.enemies) e.deactivate();
    this.queue = [];
    this.queueIndex = 0;
    this.levelTime = 0;
    this.formationTime = 0;
  }

  /** Removes enemies that have not spawned yet (debug skip). */
  clearQueue(): void {
    this.queueIndex = this.queue.length;
  }

  /** Applies damage. Returns true if the enemy was destroyed (the caller scores and deactivates it). */
  damage(enemy: Enemy, amount: number): boolean {
    enemy.hp -= amount;
    if (enemy.hp <= 0) return true;
    enemy.flashMs = ENEMY.hitFlashMs;
    enemy.sprite.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    return false;
  }

  /** A boss minion: dives immediately from (x, y) toward the player and leaves the screen. */
  spawnMinion(type: EnemyTypeId, x: number, y: number, targetX: number): void {
    const enemy = this.enemies.find((e) => !e.active);
    if (!enemy || !this.rng || !this.difficulty) return;
    const def = ENEMIES[type];
    enemy.activate(def, def.hp + this.difficulty.extraHp, 0, 0, true);
    enemy.sprite.setPosition(x, y);
    this.startDive(enemy, buildDivePath({ x, y }, targetX, 'swoop', this.rng, DIVE_AREA));
  }

  update(deltaMs: number, player: PlayerTarget): void {
    const rng = this.rng;
    const difficulty = this.difficulty;
    if (!rng || !difficulty) return;
    const dt = deltaMs / 1000;
    this.levelTime += deltaMs;
    this.formationTime += deltaMs;

    // Spawn queued enemies whose time has come.
    while (this.queueIndex < this.queue.length) {
      const next = this.queue[this.queueIndex] as SpawnPlan;
      if (next.atMs > this.levelTime) break;
      this.queueIndex++;
      this.spawn(next, difficulty);
    }

    const allSpawned = this.queueIndex >= this.queue.length;
    let entering = 0;
    let divers = 0;

    for (const e of this.enemies) {
      if (!e.active) continue;
      if (e.flashMs > 0) {
        e.flashMs -= deltaMs;
        if (e.flashMs <= 0) e.sprite.clearTint();
      }
      switch (e.state) {
        case 'entering':
          entering++;
          this.followPath(e, ENEMY.entrySpeed * e.speedMul, dt, () => (e.state = 'joining'));
          break;
        case 'joining':
        case 'returning':
          if (e.state === 'returning') divers++;
          this.flyToSlot(e, dt);
          break;
        case 'formation':
          slotPosition(this.grid, e.row, e.col, this.formationTime, FORMATION, this.tmp);
          e.sprite.setPosition(this.tmp.x, this.tmp.y);
          e.sprite.rotation = rotateToward(e.sprite.rotation, 0, 6 * dt);
          if (allSpawned && player.alive) this.formationFire(e, player, difficulty, rng, dt);
          break;
        case 'diving':
          divers++;
          this.followPath(e, ENEMY.diveSpeed * e.speedMul, dt, () => this.endDive(e));
          if (player.alive) this.diveFire(e, player, difficulty, rng, deltaMs);
          break;
        case 'inactive':
          break;
      }
    }

    // Dive scheduling starts once everyone has arrived.
    if (allSpawned && entering <= ENEMY.maxEnteringForDives && player.alive) {
      this.diveTimer -= deltaMs;
      if (this.diveTimer <= 0) {
        const aggressive = this.remaining <= ENEMY.lastEnemiesAggression;
        this.diveTimer = difficulty.diveIntervalMs * (aggressive ? 0.5 : 1) * rng.range(0.7, 1.3);
        if (divers < difficulty.maxDivers)
          this.launchDive(player, difficulty, rng, difficulty.maxDivers - divers);
      }
    }
  }

  private spawn(plan: SpawnPlan, difficulty: Difficulty): void {
    const enemy = this.enemies.find((e) => !e.active);
    if (!enemy) {
      console.warn('Enemy pool exhausted; increase ENEMY.poolSize');
      return;
    }
    const def = ENEMIES[plan.type];
    enemy.activate(def, def.hp + difficulty.extraHp, plan.row, plan.col, false);
    enemy.speedMul = def.speed * difficulty.enemySpeed;
    const slot = slotBase(this.grid, plan.row, plan.col, FORMATION);
    enemy.path = new BezierPath(buildEntryPath(ENTRY_PATHS[plan.path], slot, plan.mirror, GAME_WIDTH));
    enemy.pathDist = 0;
    enemy.state = 'entering';
    enemy.path.sample(0, this.sample);
    enemy.sprite.setPosition(this.sample.x, this.sample.y);
  }

  private followPath(e: Enemy, speed: number, dt: number, onEnd: () => void): void {
    const path = e.path;
    if (!path) {
      onEnd();
      return;
    }
    e.pathDist += speed * dt;
    path.sample(e.pathDist, this.sample);
    e.sprite.setPosition(this.sample.x, this.sample.y);
    // Sprites face down; rotate toward the direction of travel.
    e.sprite.rotation = rotateToward(e.sprite.rotation, this.sample.angle - Math.PI / 2, 10 * dt);
    if (e.pathDist >= path.length) onEnd();
  }

  private flyToSlot(e: Enemy, dt: number): void {
    const target = slotPosition(this.grid, e.row, e.col, this.formationTime, FORMATION, this.tmp);
    const dx = target.x - e.sprite.x;
    const dy = target.y - e.sprite.y;
    const dist = Math.hypot(dx, dy);
    const step = ENEMY.returnSpeed * e.speedMul * dt;
    if (dist <= Math.max(2, step)) {
      e.sprite.setPosition(target.x, target.y);
      e.state = 'formation';
      e.path = null;
      return;
    }
    e.sprite.x += (dx / dist) * step;
    e.sprite.y += (dy / dist) * step;
    // Turn to face the slot, but settle upright when close.
    const heading = dist > 30 ? Math.atan2(dy, dx) - Math.PI / 2 : 0;
    e.sprite.rotation = rotateToward(e.sprite.rotation, heading, 8 * dt);
  }

  private launchDive(player: PlayerTarget, difficulty: Difficulty, rng: Rng, maxNew: number): void {
    const candidates = this.enemies.filter((e) => e.state === 'formation');
    if (candidates.length === 0 || maxNew <= 0) return;
    const leader = rng.pick(candidates);
    const group = [leader];
    if (leader.def.canLead && rng.chance(difficulty.groupDiveChance)) {
      const wingmen = candidates.filter(
        (e) =>
          e !== leader &&
          e.def.id === 'drone' &&
          Math.abs(e.col - leader.col) <= 2 &&
          Math.abs(e.row - leader.row) <= 1,
      );
      rng.shuffle(wingmen);
      group.push(...wingmen.slice(0, Math.min(2, maxNew - 1)));
    }
    const start = { x: leader.sprite.x, y: leader.sprite.y };
    const home = slotBase(this.grid, leader.row, leader.col, FORMATION);
    const points = buildDivePath(start, player.x, leader.def.diveKind, rng, DIVE_AREA, home);
    for (const member of group) {
      const dx = member.sprite.x - start.x;
      const dy = member.sprite.y - start.y;
      this.startDive(member, dx === 0 && dy === 0 ? points : offsetPoints(points, dx, dy));
      member.shotsLeft = Math.min(
        MAX_SHOTS_PER_DIVE,
        Math.round(
          rng.int(member.def.shot.perDive[0], member.def.shot.perDive[1]) * Math.sqrt(difficulty.fireRate),
        ),
      );
    }
    this.callbacks.dive();
  }

  private startDive(e: Enemy, points: readonly Vec2[]): void {
    e.path = new BezierPath(points);
    e.pathDist = 0;
    e.state = 'diving';
    e.nextShotMs = this.rng ? this.rng.range(250, 700) : 400;
    if (this.difficulty) e.speedMul = e.def.speed * this.difficulty.enemySpeed;
    if (e.minion) e.shotsLeft = 1;
  }

  private endDive(e: Enemy): void {
    if (e.minion) {
      e.deactivate();
      return;
    }
    if (e.sprite.y > GAME_HEIGHT) {
      // Wrap around: reappear above the screen and fly back to the slot.
      const slot = slotPosition(this.grid, e.row, e.col, this.formationTime, FORMATION, this.tmp);
      e.sprite.setPosition(slot.x, -40);
      e.sprite.rotation = 0;
      e.state = 'returning';
    } else {
      e.state = 'joining';
    }
    e.path = null;
  }

  private diveFire(e: Enemy, player: PlayerTarget, difficulty: Difficulty, rng: Rng, deltaMs: number): void {
    if (e.shotsLeft <= 0) return;
    e.nextShotMs -= deltaMs;
    if (e.nextShotMs > 0) return;
    const y = e.sprite.y;
    if (y < 40 || y > player.y - ENEMY.minFireDistanceY) return;
    e.shotsLeft--;
    e.nextShotMs = rng.range(350, 800);
    this.fire(e, player, difficulty);
  }

  private formationFire(e: Enemy, player: PlayerTarget, difficulty: Difficulty, rng: Rng, dt: number): void {
    const chance = e.def.shot.formationPerSec * difficulty.fireRate * dt;
    if (rng.chance(chance)) this.fire(e, player, difficulty);
  }

  private fire(e: Enemy, player: PlayerTarget, difficulty: Difficulty): void {
    const { x, y } = e.sprite;
    const aim = clampAimDown(angleTo(x, y, player.x, player.y), 50);
    const shot = e.def.shot;
    this.callbacks.fire(
      x,
      y + e.sprite.displayHeight * 0.3,
      enemyShot(shot.pattern, aim, shot.count, shot.spreadDeg, difficulty.bulletSpeed),
    );
  }
}
