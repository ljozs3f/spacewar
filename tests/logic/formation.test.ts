import { describe, expect, it } from 'vitest';
import { FORMATION, GAME_WIDTH } from '../../src/config/game';
import { NORMAL_LEVELS } from '../../src/data/levels';
import {
  breatheFactor,
  maxFormationWidth,
  slotBase,
  slotPosition,
  swayOffset,
  type FormationParams,
} from '../../src/logic/formation';
import { parseLayout } from '../../src/logic/levelPlan';

const params: FormationParams = {
  centerX: 400,
  topY: 80,
  spacingX: 50,
  spacingY: 40,
  swayAmplitude: 30,
  swayPeriodMs: 4000,
  breatheAmount: 0.1,
  breathePeriodMs: 2000,
};
const grid = { rows: 3, cols: 5 };

describe('formation', () => {
  it('centers the grid on centerX', () => {
    expect(slotBase(grid, 0, 2, params)).toEqual({ x: 400, y: 80 });
    expect(slotBase(grid, 0, 0, params).x).toBe(300);
    expect(slotBase(grid, 0, 4, params).x).toBe(500);
    expect(slotBase(grid, 2, 0, params).y).toBe(160);
  });

  it('centers even column counts between two slots', () => {
    const even = { rows: 1, cols: 4 };
    expect(slotBase(even, 0, 1, params).x).toBe(375);
    expect(slotBase(even, 0, 2, params).x).toBe(425);
  });

  it('sways within the amplitude', () => {
    expect(swayOffset(0, params)).toBeCloseTo(0);
    expect(swayOffset(1000, params)).toBeCloseTo(30);
    expect(swayOffset(3000, params)).toBeCloseTo(-30);
  });

  it('breathes between 0 and breatheAmount', () => {
    expect(breatheFactor(0, params)).toBeCloseTo(0);
    expect(breatheFactor(1000, params)).toBeCloseTo(0.1);
    for (let t = 0; t < 4000; t += 97) {
      const b = breatheFactor(t, params);
      expect(b).toBeGreaterThanOrEqual(0);
      expect(b).toBeLessThanOrEqual(0.1 + 1e-9);
    }
  });

  it('applies sway and breathing to slot positions', () => {
    const atRest = slotBase(grid, 1, 4, params);
    const moving = slotPosition(grid, 1, 4, 1000, params);
    expect(moving.x).toBeGreaterThan(atRest.x);
    expect(moving.y).toBeGreaterThan(atRest.y);
  });

  it('keeps every handcrafted layout on screen', () => {
    for (const level of NORMAL_LEVELS) {
      const layout = parseLayout(level.layout);
      const width = maxFormationWidth(layout, FORMATION);
      expect(width, level.name).toBeLessThan(GAME_WIDTH - 60);
    }
  });
});
