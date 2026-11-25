import { describe, expect, it } from 'vitest';
import {
  aimedBurst,
  clampAimDown,
  enemyShot,
  fanPattern,
  ringPattern,
  spiralPattern,
} from '../../src/logic/patterns';

const DOWN = Math.PI / 2;

describe('bullet patterns', () => {
  it('fan is symmetric around the aim', () => {
    const shots = fanPattern(DOWN, 5, 60, 200);
    expect(shots).toHaveLength(5);
    expect(shots[2]!.angle).toBeCloseTo(DOWN);
    expect(shots[0]!.angle).toBeCloseTo(DOWN - Math.PI / 6);
    expect(shots[4]!.angle).toBeCloseTo(DOWN + Math.PI / 6);
    expect(fanPattern(DOWN, 1, 60, 200)).toEqual([{ angle: DOWN, speed: 200, delayMs: 0 }]);
    expect(fanPattern(DOWN, 0, 60, 200)).toEqual([]);
  });

  it('ring covers the full circle evenly', () => {
    const shots = ringPattern(8, 100);
    expect(shots).toHaveLength(8);
    expect(shots[1]!.angle - shots[0]!.angle).toBeCloseTo(Math.PI / 4);
  });

  it('aimed burst staggers the shots', () => {
    const shots = aimedBurst(1, 3, 100, 250);
    expect(shots.map((s) => s.delayMs)).toEqual([0, 100, 200]);
    expect(shots.every((s) => s.angle === 1)).toBe(true);
  });

  it('spiral rotates per step and spreads arms', () => {
    const shots = spiralPattern(0, 4, 10, 50, 150, 2);
    expect(shots).toHaveLength(8);
    expect(shots[2]!.angle).toBeCloseTo((10 * Math.PI) / 180);
    expect(shots[1]!.angle).toBeCloseTo(Math.PI);
    expect(shots[7]!.delayMs).toBe(150);
  });

  it('enemy shots follow the pattern', () => {
    expect(enemyShot('straight', 0, 1, 0, 200)[0]!.angle).toBeCloseTo(DOWN);
    expect(enemyShot('aimed', 1.2, 1, 0, 200)[0]!.angle).toBe(1.2);
    expect(enemyShot('spread', DOWN, 3, 30, 200)).toHaveLength(3);
  });

  it('clamps aims to a downward cone', () => {
    expect(clampAimDown(DOWN, 45)).toBeCloseTo(DOWN);
    expect(clampAimDown(0, 45)).toBeCloseTo(DOWN - Math.PI / 4);
    expect(clampAimDown(Math.PI, 45)).toBeCloseTo(DOWN + Math.PI / 4);
    expect(clampAimDown(-DOWN, 45)).toBeCloseTo(DOWN - Math.PI / 4);
    expect(clampAimDown(-Math.PI * 0.9, 45)).toBeCloseTo(DOWN + Math.PI / 4);
  });
});
