import { describe, expect, it } from 'vitest';
import { LEVELS } from '../../src/config/game';
import { ENTRY_PATHS } from '../../src/data/paths';
import { NORMAL_LEVELS } from '../../src/data/levels';
import {
  buildLevelPlan,
  isBossLevel,
  levelSeed,
  parseLayout,
  resolveLevel,
  type LevelData,
} from '../../src/logic/levelPlan';

describe('parseLayout', () => {
  it('parses enemy cells', () => {
    const layout = parseLayout(['D.F', '.H.']);
    expect(layout.rows).toBe(2);
    expect(layout.cols).toBe(3);
    expect(layout.cells).toEqual([
      { row: 0, col: 0, type: 'drone' },
      { row: 0, col: 2, type: 'fighter' },
      { row: 1, col: 1, type: 'heavy' },
    ]);
  });

  it('rejects ragged rows and unknown characters', () => {
    expect(() => parseLayout(['DD', 'D'])).toThrow(/columns/);
    expect(() => parseLayout(['DX'])).toThrow(/Unknown/);
    expect(() => parseLayout([])).toThrow();
  });
});

describe('resolveLevel', () => {
  it('puts a boss on every 10th level', () => {
    expect(isBossLevel(10)).toBe(true);
    expect(isBossLevel(20)).toBe(true);
    expect(isBossLevel(9)).toBe(false);
    const boss = resolveLevel(20);
    expect(boss.kind).toBe('boss');
    if (boss.kind === 'boss') expect(boss.encounter).toBe(2);
  });

  it('skips boss levels when mapping to handcrafted levels', () => {
    const expectIndex = (level: number, index: number, cycle = 0): void => {
      const r = resolveLevel(level);
      expect(r.kind).toBe('normal');
      if (r.kind === 'normal') {
        expect(r.index, `level ${level}`).toBe(index);
        expect(r.cycle, `level ${level}`).toBe(cycle);
      }
    };
    expectIndex(1, 0);
    expectIndex(9, 8);
    expectIndex(11, 9);
    expectIndex(13, 11);
    // 12 handcrafted levels: level 14 starts the second cycle.
    expectIndex(14, 0, 1);
  });

  it('rejects level 0', () => {
    expect(() => resolveLevel(0)).toThrow();
  });
});

describe('buildLevelPlan', () => {
  it('is reproducible from the game seed', () => {
    expect(buildLevelPlan(17, 1234)).toEqual(buildLevelPlan(17, 1234));
    expect(levelSeed(1234, 17)).not.toBe(levelSeed(1234, 18));
  });

  it('builds boss levels without formation spawns', () => {
    const plan = buildLevelPlan(10, 1);
    expect(plan.kind).toBe('boss');
    expect(plan.bossId).toBe('boss_1');
    expect(plan.bossEncounter).toBe(1);
    expect(plan.spawns).toHaveLength(0);
  });

  it('has at least 10 handcrafted levels', () => {
    expect(NORMAL_LEVELS.length).toBeGreaterThanOrEqual(10);
  });

  it.each(NORMAL_LEVELS.map((def, index) => [def.name, index] as const))(
    'level "%s" assigns every formation cell exactly once, via its own waves',
    (_name, index) => {
      const def = NORMAL_LEVELS[index]!;
      const layout = parseLayout(def.layout);
      // Find the level number for this handcrafted entry (first cycle, skipping bosses).
      let level = 1;
      for (;;) {
        const r = resolveLevel(level);
        if (r.kind === 'normal' && r.index === index) break;
        level++;
      }
      const plan = buildLevelPlan(level, 99);
      expect(plan.spawns).toHaveLength(layout.cells.length);
      const keys = plan.spawns.map((s) => `${s.row},${s.col}`);
      expect(new Set(keys).size).toBe(keys.length);
      for (const cell of layout.cells) expect(keys).toContain(`${cell.row},${cell.col}`);
      // Every cell is covered by a wave defined in the data (no safety-net wave needed).
      for (const cell of layout.cells) {
        const covered = def.waves.some((w) => {
          const side = w.side ?? 'all';
          const left = cell.col < layout.cols / 2;
          return w.rows.includes(cell.row) && (side === 'all' || (side === 'left') === left);
        });
        expect(covered, `${def.name} cell ${cell.row},${cell.col}`).toBe(true);
      }
      for (const wave of def.waves) {
        expect(ENTRY_PATHS[wave.path]).toBeDefined();
        for (const row of wave.rows) expect(row).toBeLessThan(layout.rows);
      }
    },
  );

  it('keeps first-cycle levels exactly as designed (no upgrades)', () => {
    const plan = buildLevelPlan(1, 5);
    const layout = parseLayout(NORMAL_LEVELS[0]!.layout);
    for (const spawn of plan.spawns) {
      const cell = layout.cells.find((c) => c.row === spawn.row && c.col === spawn.col);
      expect(spawn.type).toBe(cell?.type);
    }
  });

  it('upgrades some enemies on high levels', () => {
    const plan = buildLevelPlan(41, 5);
    const def = resolveLevel(41);
    if (def.kind !== 'normal') throw new Error('expected normal level');
    const layout = parseLayout(def.def.layout);
    const upgraded = plan.spawns.filter((s) => {
      const cell = layout.cells.find((c) => c.row === s.row && c.col === s.col);
      return cell?.type !== s.type;
    });
    expect(upgraded.length).toBeGreaterThan(0);
  });

  it('orders spawns in time with alternate waves entering in mirrored pairs', () => {
    const plan = buildLevelPlan(2, 1);
    const firstWave = plan.spawns.filter((s) => s.row === 1);
    // Twin Wings, wave 1: row 1 alternates; pairs share a spawn time and use opposite mirrors.
    const byTime = new Map<number, boolean[]>();
    for (const s of firstWave) byTime.set(s.atMs, [...(byTime.get(s.atMs) ?? []), s.mirror]);
    for (const mirrors of byTime.values()) {
      expect(mirrors).toHaveLength(2);
      expect(mirrors[0]).not.toBe(mirrors[1]);
    }
    const times = plan.spawns.map((s) => s.atMs);
    expect(Math.min(...times)).toBeGreaterThan(0);
  });

  it('falls back to a catch-all wave for cells no wave covers', () => {
    const data: LevelData = {
      normalLevels: [
        { name: 'Test', layout: ['DD', 'FF'], waves: [{ rows: [0], path: 'loop', delayMs: 100 }] },
      ],
      bossRotation: ['boss_1'],
      bossEvery: LEVELS.bossEvery,
    };
    const plan = buildLevelPlan(1, 1, data);
    expect(plan.spawns).toHaveLength(4);
    const lastRow = plan.spawns.filter((s) => s.row === 1);
    expect(lastRow.every((s) => s.atMs > 100)).toBe(true);
  });
});
