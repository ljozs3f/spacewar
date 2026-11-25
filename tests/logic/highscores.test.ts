import { describe, expect, it } from 'vitest';
import { HIGH_SCORES } from '../../src/config/game';
import {
  insertScore,
  normalizeTable,
  qualifies,
  sanitizeName,
  sortTable,
  type HighScoreEntry,
} from '../../src/logic/highscores';

const entry = (name: string, score: number): HighScoreEntry => ({
  name,
  score,
  level: 1,
  date: '2026-01-01',
});
const fullTable = (): HighScoreEntry[] =>
  Array.from({ length: 10 }, (_, i) => entry(`P${i}`, 1000 - i * 100));

describe('high scores', () => {
  it('sorts descending and keeps tie order', () => {
    const sorted = sortTable([entry('A', 100), entry('B', 300), entry('C', 100)]);
    expect(sorted.map((e) => e.name)).toEqual(['B', 'A', 'C']);
  });

  it('qualifies into a non-full table with any positive score', () => {
    expect(qualifies([], 10, 10)).toBe(true);
    expect(qualifies([], 0, 10)).toBe(false);
  });

  it('qualifies into a full table only by beating the lowest score', () => {
    expect(qualifies(fullTable(), 100, 10)).toBe(false);
    expect(qualifies(fullTable(), 101, 10)).toBe(true);
  });

  it('inserts at the right rank and trims to the max size', () => {
    const { table, rank } = insertScore(fullTable(), entry('NEW', 750), 10);
    expect(rank).toBe(3);
    expect(table).toHaveLength(10);
    expect(table[3]!.name).toBe('NEW');
    expect(table.at(-1)!.score).toBe(200);
  });

  it('ranks a new score below an existing equal score', () => {
    const { rank } = insertScore([entry('OLD', 500)], entry('NEW', 500), 10);
    expect(rank).toBe(1);
  });

  it('rejects scores that do not make the table', () => {
    const { table, rank } = insertScore(fullTable(), entry('LOW', 50), 10);
    expect(rank).toBe(-1);
    expect(table).toEqual(fullTable());
  });

  it('sanitizes names', () => {
    expect(sanitizeName('  ace pilot!! ', HIGH_SCORES)).toBe('ACE PILOT');
    expect(sanitizeName('averyveryverylongname', HIGH_SCORES)).toBe('AVERYVERYV');
    expect(sanitizeName('<script>', HIGH_SCORES)).toBe('SCRIPT');
    expect(sanitizeName('***', HIGH_SCORES)).toBe(HIGH_SCORES.defaultName);
  });

  it('normalizes untrusted data', () => {
    expect(normalizeTable(null, HIGH_SCORES)).toEqual([]);
    expect(normalizeTable('nope', HIGH_SCORES)).toEqual([]);
    const table = normalizeTable(
      [{ name: 'ok', score: 100, level: 2, date: 'd' }, { score: 'x' }, null, { name: 5, score: 300.7 }],
      HIGH_SCORES,
    );
    expect(table).toEqual([
      { name: HIGH_SCORES.defaultName, score: 300, level: 1, date: '' },
      { name: 'OK', score: 100, level: 2, date: 'd' },
    ]);
  });
});
