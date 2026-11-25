import { describe, expect, it } from 'vitest';
import { MemoryStore, NamespacedStore } from '../../src/storage/KeyValueStore';
import {
  DEFAULT_SETTINGS,
  LocalHighScoreRepository,
  LocalSettingsRepository,
  normalizeSettings,
} from '../../src/storage/repositories';

describe('stores', () => {
  it('memory store round-trips values', () => {
    const store = new MemoryStore();
    expect(store.getItem('a')).toBeNull();
    store.setItem('a', '1');
    expect(store.getItem('a')).toBe('1');
    store.removeItem('a');
    expect(store.getItem('a')).toBeNull();
  });

  it('namespaced store prefixes keys', () => {
    const inner = new MemoryStore();
    const store = new NamespacedStore(inner, 'ns:');
    store.setItem('k', 'v');
    expect(inner.getItem('ns:k')).toBe('v');
    expect(store.getItem('k')).toBe('v');
  });
});

describe('LocalHighScoreRepository', () => {
  it('saves and lists scores in order', async () => {
    const repo = new LocalHighScoreRepository(new MemoryStore());
    expect(await repo.list()).toEqual([]);
    await repo.submit({ name: 'A', score: 100, level: 1, date: 'd' });
    const { rank } = await repo.submit({ name: 'B', score: 500, level: 3, date: 'd' });
    expect(rank).toBe(0);
    expect((await repo.list()).map((e) => e.name)).toEqual(['B', 'A']);
  });

  it('survives corrupt stored data', async () => {
    const store = new MemoryStore();
    store.setItem(LocalHighScoreRepository.KEY, '{not json');
    const repo = new LocalHighScoreRepository(store);
    expect(await repo.list()).toEqual([]);
    expect(await repo.qualifies(10)).toBe(true);
  });

  it('keeps at most 10 entries', async () => {
    const repo = new LocalHighScoreRepository(new MemoryStore());
    for (let i = 1; i <= 15; i++) await repo.submit({ name: `P${i}`, score: i * 10, level: 1, date: 'd' });
    const table = await repo.list();
    expect(table).toHaveLength(10);
    expect(table[0]!.score).toBe(150);
    expect(await repo.qualifies(50)).toBe(false);
    await repo.clear();
    expect(await repo.list()).toEqual([]);
  });
});

describe('LocalSettingsRepository', () => {
  it('returns defaults when nothing is stored', async () => {
    expect(await new LocalSettingsRepository(new MemoryStore()).load()).toEqual(DEFAULT_SETTINGS);
  });

  it('round-trips settings', async () => {
    const repo = new LocalSettingsRepository(new MemoryStore());
    await repo.save({ muted: true, volume: 0.5, lastName: 'ACE' });
    expect(await repo.load()).toEqual({ muted: true, volume: 0.5, lastName: 'ACE' });
  });

  it('normalizes invalid values', () => {
    expect(normalizeSettings({ muted: 'yes', volume: 7, lastName: 3 })).toEqual({
      ...DEFAULT_SETTINGS,
      volume: 1,
    });
  });
});
