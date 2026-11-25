import { describe, expect, it } from 'vitest';
import { hashSeed, Rng } from '../../src/logic/rng';

describe('Rng', () => {
  it('is deterministic for a seed', () => {
    const a = new Rng(1234);
    const b = new Rng(1234);
    const seqA = Array.from({ length: 20 }, () => a.next());
    const seqB = Array.from({ length: 20 }, () => b.next());
    expect(seqA).toEqual(seqB);
  });

  it('differs between seeds', () => {
    expect(new Rng(1).next()).not.toEqual(new Rng(2).next());
  });

  it('returns floats in [0, 1)', () => {
    const rng = new Rng(99);
    for (let i = 0; i < 10000; i++) {
      const v = rng.next();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it('int() covers the inclusive range', () => {
    const rng = new Rng(7);
    const seen = new Set<number>();
    for (let i = 0; i < 2000; i++) {
      const v = rng.int(2, 5);
      expect(v).toBeGreaterThanOrEqual(2);
      expect(v).toBeLessThanOrEqual(5);
      seen.add(v);
    }
    expect([...seen].sort()).toEqual([2, 3, 4, 5]);
  });

  it('weighted() respects weights and skips zero weights', () => {
    const rng = new Rng(42);
    const counts = { a: 0, b: 0, c: 0 };
    for (let i = 0; i < 20000; i++) {
      const k = rng.weighted({ a: 1, b: 3, c: 0 });
      if (k) counts[k]++;
    }
    expect(counts.c).toBe(0);
    expect(counts.b / counts.a).toBeGreaterThan(2.6);
    expect(counts.b / counts.a).toBeLessThan(3.4);
  });

  it('weighted() returns null when nothing has weight', () => {
    expect(new Rng(1).weighted({ a: 0 })).toBeNull();
    expect(new Rng(1).weighted({})).toBeNull();
  });

  it('pick() throws on an empty array', () => {
    expect(() => new Rng(1).pick([])).toThrow();
  });

  it('shuffle() keeps all elements', () => {
    const items = [1, 2, 3, 4, 5, 6, 7, 8];
    expect(new Rng(3).shuffle([...items]).sort()).toEqual(items);
  });

  it('state can be saved and restored', () => {
    const rng = new Rng(5);
    rng.next();
    const state = rng.getState();
    const expected = rng.next();
    rng.setState(state);
    expect(rng.next()).toBe(expected);
  });
});

describe('hashSeed', () => {
  it('is stable and sensitive to every part', () => {
    expect(hashSeed(1, 'level', 3)).toBe(hashSeed(1, 'level', 3));
    expect(hashSeed(1, 'level', 3)).not.toBe(hashSeed(1, 'level', 4));
    expect(hashSeed(1, 'level', 3)).not.toBe(hashSeed(2, 'level', 3));
    expect(hashSeed('1')).not.toBe(hashSeed(1));
  });

  it('returns an unsigned 32-bit integer', () => {
    const h = hashSeed('anything', 123);
    expect(Number.isInteger(h)).toBe(true);
    expect(h).toBeGreaterThanOrEqual(0);
    expect(h).toBeLessThanOrEqual(0xffffffff);
  });
});
