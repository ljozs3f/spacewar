import { LEVELS } from '../config/game';
import { ENEMY_UPGRADES, LAYOUT_CHARS } from '../data/enemies';
import { BOSS_ROTATION, DEFAULT_WAVE_INTERVAL_MS, NORMAL_LEVELS } from '../data/levels';
import type { BossId, EnemyTypeId, EntryPathId, LevelDef, Side, WaveDef } from '../data/types';
import { difficultyFor, type Difficulty } from './difficulty';
import type { FormationGrid } from './formation';
import { hashSeed, Rng } from './rng';

export interface LayoutCell {
  readonly row: number;
  readonly col: number;
  readonly type: EnemyTypeId;
}

export interface ParsedLayout extends FormationGrid {
  readonly cells: readonly LayoutCell[];
}

/** Parses layout rows such as `'..DDFF..'` into formation cells. */
export function parseLayout(lines: readonly string[]): ParsedLayout {
  if (lines.length === 0) throw new Error('Layout has no rows');
  const cols = (lines[0] as string).length;
  const cells: LayoutCell[] = [];
  lines.forEach((line, row) => {
    if (line.length !== cols) {
      throw new Error(`Layout row ${row} has ${line.length} columns, expected ${cols}`);
    }
    [...line].forEach((ch, col) => {
      if (ch === '.' || ch === ' ') return;
      const type = LAYOUT_CHARS[ch];
      if (!type) throw new Error(`Unknown layout character '${ch}' at row ${row}, col ${col}`);
      cells.push({ row, col, type });
    });
  });
  return { rows: lines.length, cols, cells };
}

export interface SpawnPlan {
  readonly type: EnemyTypeId;
  readonly row: number;
  readonly col: number;
  readonly path: EntryPathId;
  readonly mirror: boolean;
  /** Spawn time after the level starts, ms. */
  readonly atMs: number;
}

export interface LevelPlan {
  readonly level: number;
  readonly seed: number;
  readonly name: string;
  readonly kind: 'normal' | 'boss';
  /** 0 for the first pass through the handcrafted levels, 1 for the second, ... */
  readonly cycle: number;
  readonly bossId: BossId | null;
  /** 1 for the first boss level, 2 for the second, ... (0 on normal levels). */
  readonly bossEncounter: number;
  readonly grid: FormationGrid;
  readonly spawns: readonly SpawnPlan[];
  readonly difficulty: Difficulty;
}

export interface LevelData {
  readonly normalLevels: readonly LevelDef[];
  readonly bossRotation: readonly BossId[];
  readonly bossEvery: number;
}

const DEFAULT_DATA: LevelData = {
  normalLevels: NORMAL_LEVELS,
  bossRotation: BOSS_ROTATION,
  bossEvery: LEVELS.bossEvery,
};

export function isBossLevel(level: number, bossEvery: number = LEVELS.bossEvery): boolean {
  return bossEvery > 0 && level % bossEvery === 0;
}

/** Seed for one level of a game. */
export function levelSeed(gameSeed: number, level: number): number {
  return hashSeed(gameSeed, 'level', level);
}

export type ResolvedLevel =
  | { readonly kind: 'normal'; readonly def: LevelDef; readonly index: number; readonly cycle: number }
  | { readonly kind: 'boss'; readonly bossId: BossId; readonly encounter: number };

/** Which handcrafted level or boss a level number maps to. */
export function resolveLevel(level: number, data: LevelData = DEFAULT_DATA): ResolvedLevel {
  if (level < 1) throw new Error(`Level must be >= 1, got ${level}`);
  if (isBossLevel(level, data.bossEvery)) {
    const encounter = level / data.bossEvery;
    const bossId = data.bossRotation[(encounter - 1) % data.bossRotation.length];
    if (!bossId) throw new Error('No bosses defined');
    return { kind: 'boss', bossId, encounter };
  }
  if (data.normalLevels.length === 0) throw new Error('No normal levels defined');
  const bossesBefore = data.bossEvery > 0 ? Math.floor(level / data.bossEvery) : 0;
  const normalIndex = level - 1 - bossesBefore;
  const index = normalIndex % data.normalLevels.length;
  const cycle = Math.floor(normalIndex / data.normalLevels.length);
  return { kind: 'normal', def: data.normalLevels[index] as LevelDef, index, cycle };
}

function matchesSide(col: number, cols: number, side: Side): boolean {
  if (side === 'all') return true;
  const isLeft = col < cols / 2;
  return side === 'left' ? isLeft : !isLeft;
}

/**
 * Orders a wave's cells and decides which path variant each enemy flies.
 * Alternating waves interleave left and right halves (outermost first) and enter in mirrored pairs.
 */
function orderWave(
  cells: readonly LayoutCell[],
  cols: number,
  wave: WaveDef,
  mirror: boolean,
): { cell: LayoutCell; mirror: boolean; slot: number }[] {
  if (wave.alternate) {
    const left = cells.filter((c) => c.col < cols / 2).sort((a, b) => a.row - b.row || a.col - b.col);
    const right = cells.filter((c) => c.col >= cols / 2).sort((a, b) => a.row - b.row || b.col - a.col);
    const ordered: { cell: LayoutCell; mirror: boolean; slot: number }[] = [];
    const pairs = Math.max(left.length, right.length);
    for (let i = 0; i < pairs; i++) {
      const l = left[i];
      const r = right[i];
      // The left half uses the path as given, the right half its mirror image (swapped if mirrored).
      if (l) ordered.push({ cell: l, mirror, slot: i });
      if (r) ordered.push({ cell: r, mirror: !mirror, slot: i });
    }
    return ordered;
  }
  const sorted = [...cells].sort((a, b) => a.row - b.row || (mirror ? b.col - a.col : a.col - b.col));
  return sorted.map((cell, i) => ({ cell, mirror, slot: i }));
}

/** Builds the full, reproducible plan for a level: grid, enemy types, entry paths and spawn times. */
export function buildLevelPlan(level: number, gameSeed: number, data: LevelData = DEFAULT_DATA): LevelPlan {
  const seed = levelSeed(gameSeed, level);
  const difficulty = difficultyFor(level);
  const resolved = resolveLevel(level, data);

  if (resolved.kind === 'boss') {
    return {
      level,
      seed,
      name: 'Boss',
      kind: 'boss',
      cycle: Math.floor((resolved.encounter - 1) / Math.max(1, data.bossRotation.length)),
      bossId: resolved.bossId,
      bossEncounter: resolved.encounter,
      grid: { rows: 1, cols: 1 },
      spawns: [],
      difficulty,
    };
  }

  const rng = new Rng(seed);
  const { def, cycle } = resolved;
  const layout = parseLayout(def.layout);

  // Enemy mix scaling: some enemies are upgraded one tier on higher levels.
  const typeOf = new Map<string, EnemyTypeId>();
  for (const cell of layout.cells) {
    const upgrade = ENEMY_UPGRADES[cell.type];
    const upgraded = upgrade && difficulty.upgradeChance > 0 && rng.chance(difficulty.upgradeChance);
    typeOf.set(`${cell.row},${cell.col}`, upgraded ? upgrade : cell.type);
  }

  const assigned = new Set<string>();
  const spawns: SpawnPlan[] = [];
  let time = 0;

  const addWave = (wave: WaveDef): void => {
    const side = wave.side ?? 'all';
    const cells = layout.cells.filter(
      (c) =>
        wave.rows.includes(c.row) &&
        matchesSide(c.col, layout.cols, side) &&
        !assigned.has(`${c.row},${c.col}`),
    );
    time += wave.delayMs;
    if (cells.length === 0) return;
    // From the second cycle on, waves may enter from the other side.
    const flip = cycle > 0 && rng.chance(0.5);
    const mirror = (wave.mirror ?? false) !== flip;
    const interval = wave.intervalMs ?? DEFAULT_WAVE_INTERVAL_MS;
    let lastSlot = 0;
    for (const { cell, mirror: m, slot } of orderWave(cells, layout.cols, wave, mirror)) {
      const key = `${cell.row},${cell.col}`;
      assigned.add(key);
      spawns.push({
        type: typeOf.get(key) ?? cell.type,
        row: cell.row,
        col: cell.col,
        path: wave.path,
        mirror: m,
        atMs: time + slot * interval,
      });
      lastSlot = Math.max(lastSlot, slot);
    }
    time += lastSlot * interval;
  };

  def.waves.forEach(addWave);

  // Safety net: cells not covered by any wave enter last.
  const leftovers = layout.cells.filter((c) => !assigned.has(`${c.row},${c.col}`));
  if (leftovers.length > 0) {
    addWave({ rows: [...new Set(leftovers.map((c) => c.row))], path: 'loop', alternate: true, delayMs: 800 });
  }

  return {
    level,
    seed,
    name: def.name,
    kind: 'normal',
    cycle,
    bossId: null,
    bossEncounter: 0,
    grid: { rows: layout.rows, cols: layout.cols },
    spawns,
    difficulty,
  };
}
