import { describe, expect, it } from 'vitest';
import { alphaBounds, chromaKey, type RawImage } from '../../scripts/image';
import { CHROMA_KEY } from '../../src/config/assets';

type Rgba = [number, number, number, number];
const MAGENTA: Rgba = [255, 0, 255, 255];

function image(width: number, height: number, fill: (x: number, y: number) => Rgba): RawImage {
  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) data.set(fill(x, y), (y * width + x) * 4);
  }
  return { data, width, height };
}

const px = (img: RawImage, x: number, y: number): number[] => [
  ...img.data.slice((y * img.width + x) * 4, (y * img.width + x) * 4 + 4),
];

describe('chromaKey', () => {
  it('removes the magenta background and keeps the subject', () => {
    const img = image(10, 10, (x, y) => (x >= 3 && x < 7 && y >= 3 && y < 7 ? [20, 200, 60, 255] : MAGENTA));
    chromaKey(img, CHROMA_KEY);
    expect(px(img, 0, 0)[3]).toBe(0);
    expect(px(img, 9, 9)[3]).toBe(0);
    expect(px(img, 5, 5)).toEqual([20, 200, 60, 255]);
  });

  it('removes near-magenta pixels within the tolerance (compression noise)', () => {
    const img = image(2, 1, () => [240, 20, 235, 255]);
    chromaKey(img, CHROMA_KEY);
    expect(px(img, 0, 0)[3]).toBe(0);
  });

  it('gives blended edge pixels partial alpha and removes the pink tint', () => {
    // A blend of white and magenta, as produced by anti-aliasing.
    const img = image(3, 1, (x) =>
      x === 0 ? MAGENTA : x === 1 ? [255, 100, 255, 255] : [255, 255, 255, 255],
    );
    chromaKey(img, CHROMA_KEY);
    const [r, g, b, a] = px(img, 1, 0) as [number, number, number, number];
    expect(a).toBeGreaterThan(0);
    expect(a).toBeLessThan(255);
    // Spill removed: red and blue no longer exceed green.
    expect(Math.min(r, b)).toBeLessThanOrEqual(g);
  });

  it('only despills pixels near the background', () => {
    const purple: Rgba = [180, 40, 200, 255];
    const img = image(20, 1, (x) => (x === 0 ? MAGENTA : purple));
    chromaKey(img, { ...CHROMA_KEY, despillRadius: 2 });
    expect(px(img, 15, 0)).toEqual([...purple]);
    expect(px(img, 1, 0)).not.toEqual([...purple]);
  });

  it('keeps pink and purple details away from the background', () => {
    const pink: Rgba = [255, 120, 230, 255];
    const img = image(20, 1, (x) => (x === 0 ? MAGENTA : pink));
    chromaKey(img, CHROMA_KEY);
    expect(px(img, 10, 0)).toEqual([...pink]);
  });

  it('does not touch edges of images that already have a transparent background', () => {
    const pink: Rgba = [255, 61, 110, 255];
    const img = image(4, 1, (x) => (x === 0 ? [0, 0, 0, 0] : pink));
    chromaKey(img, CHROMA_KEY);
    expect(px(img, 1, 0)).toEqual([...pink]);
  });

  it('leaves already transparent pixels alone', () => {
    const img = image(2, 1, () => [255, 0, 255, 0]);
    chromaKey(img, CHROMA_KEY);
    expect(px(img, 0, 0)).toEqual([255, 0, 255, 0]);
  });
});

describe('alphaBounds', () => {
  it('finds the visible area', () => {
    const img = image(8, 6, (x, y) => (x >= 2 && x <= 4 && y >= 1 && y <= 3 ? [1, 1, 1, 255] : [0, 0, 0, 0]));
    expect(alphaBounds(img, 10)).toEqual({ left: 2, top: 1, width: 3, height: 3 });
  });

  it('ignores nearly transparent pixels and returns null for empty images', () => {
    expect(
      alphaBounds(
        image(4, 4, () => [0, 0, 0, 5]),
        10,
      ),
    ).toBeNull();
  });
});
