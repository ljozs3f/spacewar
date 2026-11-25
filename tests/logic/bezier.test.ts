import { describe, expect, it } from 'vitest';
import {
  BezierPath,
  cubicPoint,
  isValidChainLength,
  mirrorPoints,
  offsetPoints,
} from '../../src/logic/bezier';

const line = [
  { x: 0, y: 0 },
  { x: 100, y: 0 },
  { x: 200, y: 0 },
  { x: 300, y: 0 },
];

describe('cubicPoint', () => {
  it('starts and ends on the anchors', () => {
    const [p0, p1, p2, p3] = [
      { x: 0, y: 0 },
      { x: 10, y: 50 },
      { x: 90, y: 50 },
      { x: 100, y: 0 },
    ];
    expect(cubicPoint(p0, p1, p2, p3, 0)).toEqual({ x: 0, y: 0 });
    expect(cubicPoint(p0, p1, p2, p3, 1)).toEqual({ x: 100, y: 0 });
    const mid = cubicPoint(p0, p1, p2, p3, 0.5);
    expect(mid.x).toBeCloseTo(50);
    expect(mid.y).toBeCloseTo(37.5);
  });
});

describe('BezierPath', () => {
  it('rejects invalid point counts', () => {
    expect(() => new BezierPath(line.slice(0, 3))).toThrow();
    expect(() => new BezierPath([...line, { x: 1, y: 1 }])).toThrow();
    expect(isValidChainLength(7)).toBe(true);
    expect(isValidChainLength(6)).toBe(false);
  });

  it('measures arc length', () => {
    expect(new BezierPath(line).length).toBeCloseTo(300, 5);
  });

  it('samples by distance at constant speed', () => {
    const path = new BezierPath(line);
    expect(path.sample(0).x).toBeCloseTo(0);
    expect(path.sample(150).x).toBeCloseTo(150, 0);
    expect(path.sample(300).x).toBeCloseTo(300);
    expect(path.sample(150).angle).toBeCloseTo(0);
  });

  it('clamps out-of-range distances', () => {
    const path = new BezierPath(line);
    expect(path.sample(-50).x).toBeCloseTo(0);
    expect(path.sample(1e6).x).toBeCloseTo(300);
  });

  it('chains segments continuously', () => {
    const points = [
      { x: 0, y: 0 },
      { x: 0, y: 50 },
      { x: 0, y: 50 },
      { x: 0, y: 100 },
      { x: 0, y: 150 },
      { x: 0, y: 150 },
      { x: 0, y: 200 },
    ];
    const path = new BezierPath(points);
    expect(path.length).toBeCloseTo(200, 3);
    expect(path.end).toEqual({ x: 0, y: 200 });
    expect(path.start).toEqual({ x: 0, y: 0 });
    // Heading straight down.
    expect(path.sample(120).angle).toBeCloseTo(Math.PI / 2);
  });

  it('writes into the out parameter without allocating', () => {
    const path = new BezierPath(line);
    const out = { x: 0, y: 0, angle: 0 };
    expect(path.sample(100, out)).toBe(out);
  });
});

describe('point helpers', () => {
  it('mirrors around the screen center', () => {
    expect(mirrorPoints([{ x: 100, y: 5 }], 800)).toEqual([{ x: 700, y: 5 }]);
  });

  it('offsets points', () => {
    expect(offsetPoints([{ x: 1, y: 2 }], 10, -2)).toEqual([{ x: 11, y: 0 }]);
  });
});
