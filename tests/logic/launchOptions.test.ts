import { describe, expect, it } from 'vitest';
import { parseLaunchOptions } from '../../src/config/debug';

describe('parseLaunchOptions', () => {
  it('defaults to a normal game', () => {
    expect(parseLaunchOptions('')).toEqual({ debug: false, seed: null, startLevel: 1 });
  });

  it('reads debug, seed and level', () => {
    expect(parseLaunchOptions('?debug=1&seed=42&level=10')).toEqual({
      debug: true,
      seed: 42,
      startLevel: 10,
    });
    expect(parseLaunchOptions('?debug=true').debug).toBe(true);
  });

  it('only honours the start level in debug mode', () => {
    expect(parseLaunchOptions('?level=10').startLevel).toBe(1);
  });

  it('ignores invalid values', () => {
    expect(parseLaunchOptions('?debug=0&seed=abc&level=-3')).toEqual({
      debug: false,
      seed: null,
      startLevel: 1,
    });
    expect(parseLaunchOptions('?debug=1&level=0').startLevel).toBe(1);
  });
});
