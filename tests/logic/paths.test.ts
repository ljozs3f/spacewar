import { describe, expect, it } from 'vitest';
import { ENTRY_PATHS } from '../../src/data/paths';
import type { EntryPathId } from '../../src/data/types';
import { BezierPath } from '../../src/logic/bezier';
import { buildDivePath, buildEntryPath } from '../../src/logic/paths';
import { Rng } from '../../src/logic/rng';

const area = { width: 800, height: 600, margin: 40 };

describe('buildEntryPath', () => {
  it.each(Object.keys(ENTRY_PATHS) as EntryPathId[])(
    'template "%s" is a valid chain ending in the slot',
    (id) => {
      const slot = { x: 300, y: 120 };
      for (const mirror of [false, true]) {
        const points = buildEntryPath(ENTRY_PATHS[id], slot, mirror, 800);
        const path = new BezierPath(points);
        expect(path.end.x).toBeCloseTo(slot.x);
        expect(path.end.y).toBeCloseTo(slot.y);
        // Starts off screen.
        const start = path.start;
        const offscreen = start.x < 0 || start.x > 800 || start.y < 0;
        expect(offscreen, `${id} mirror=${mirror}`).toBe(true);
        // Stays above the player's zone.
        for (let d = 0; d <= path.length; d += 10) expect(path.sample(d).y).toBeLessThan(530);
      }
    },
  );

  it('mirrors horizontally', () => {
    const a = buildEntryPath(ENTRY_PATHS.loop, { x: 400, y: 100 }, false, 800);
    const b = buildEntryPath(ENTRY_PATHS.loop, { x: 400, y: 100 }, true, 800);
    expect(b[0]!.x).toBe(800 - a[0]!.x);
    expect(b[0]!.y).toBe(a[0]!.y);
  });

  it('rejects malformed templates', () => {
    expect(() =>
      buildEntryPath({ points: [{ x: 0, y: 0 }], approach: { x: 0, y: 0 } }, { x: 0, y: 0 }, false, 800),
    ).toThrow();
  });
});

describe('buildDivePath', () => {
  it('swoop dives leave the bottom of the screen', () => {
    const rng = new Rng(11);
    for (let i = 0; i < 50; i++) {
      const start = { x: rng.range(150, 650), y: rng.range(80, 240) };
      const path = new BezierPath(buildDivePath(start, rng.range(0, 800), 'swoop', rng, area));
      expect(path.start).toEqual(start);
      expect(path.end.y).toBeGreaterThan(area.height);
    }
  });

  it('swoop dives pass near the target x', () => {
    const rng = new Rng(3);
    const path = new BezierPath(buildDivePath({ x: 300, y: 120 }, 600, 'swoop', rng, area));
    let closest = Infinity;
    for (let d = 0; d <= path.length; d += 5) {
      const p = path.sample(d);
      if (p.y > 400 && p.y < 500) closest = Math.min(closest, Math.abs(p.x - 600));
    }
    expect(closest).toBeLessThan(120);
  });

  it('u-turn dives come back near home and stay on screen vertically', () => {
    const rng = new Rng(5);
    for (let i = 0; i < 50; i++) {
      const home = { x: rng.range(150, 650), y: rng.range(80, 240) };
      const path = new BezierPath(buildDivePath(home, rng.range(0, 800), 'uturn', rng, area, home));
      expect(Math.abs(path.end.x - home.x)).toBeLessThan(1);
      expect(Math.abs(path.end.y - home.y)).toBeLessThan(40);
      for (let d = 0; d <= path.length; d += 10) expect(path.sample(d).y).toBeLessThan(area.height * 0.8);
    }
  });

  it('is deterministic for the same rng state', () => {
    const a = buildDivePath({ x: 200, y: 100 }, 400, 'swoop', new Rng(9), area);
    const b = buildDivePath({ x: 200, y: 100 }, 400, 'swoop', new Rng(9), area);
    expect(a).toEqual(b);
  });
});
