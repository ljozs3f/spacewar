/** Pure pixel helpers for the asset pipeline (unit tested in tests/scripts). */

export interface ChromaSettings {
  readonly color: { readonly r: number; readonly g: number; readonly b: number };
  readonly tolerance: number;
  readonly softness: number;
  readonly despillRadius: number;
}

export interface RawImage {
  /** RGBA, 4 bytes per pixel, row-major. */
  data: Uint8Array;
  width: number;
  height: number;
}

/**
 * Makes the key colour transparent in an RGBA buffer, in place.
 * - Pixels within `tolerance` (RGB distance) of the key colour become fully transparent ("keyed").
 * - Only in a thin band (`despillRadius` px) around keyed pixels: pixels within the softness range get
 *   partial alpha (anti-aliased edges), and magenta spill is removed (pink fringe cleanup).
 * Pixels away from the keyed background, and edges next to pixels that were already transparent,
 * are left untouched, so pink or purple details inside a sprite survive.
 */
export function chromaKey(img: RawImage, cfg: ChromaSettings): void {
  const { data, width, height } = img;
  const { r: kr, g: kg, b: kb } = cfg.color;
  const pixels = width * height;
  const keyed = new Uint8Array(pixels);
  const dist = new Float32Array(pixels);

  for (let i = 0; i < pixels; i++) {
    const o = i * 4;
    if (data[o + 3] === 0) continue;
    const dr = (data[o] as number) - kr;
    const dg = (data[o + 1] as number) - kg;
    const db = (data[o + 2] as number) - kb;
    const d = Math.sqrt(dr * dr + dg * dg + db * db);
    dist[i] = d;
    if (d <= cfg.tolerance) {
      data[o + 3] = 0;
      keyed[i] = 1;
    }
  }

  const band = dilate(keyed, width, height, cfg.despillRadius);
  const softEnd = cfg.tolerance + cfg.softness;

  for (let i = 0; i < pixels; i++) {
    if (!band[i] || keyed[i]) continue;
    const o = i * 4;
    const a = data[o + 3] as number;
    if (a === 0) continue;
    const d = dist[i] as number;
    if (cfg.softness > 0 && d < softEnd) {
      data[o + 3] = Math.round(a * ((d - cfg.tolerance) / cfg.softness));
    }
    // Spill suppression: magenta spill raises red and blue above green. Pull both back down.
    const r = data[o] as number;
    const g = data[o + 1] as number;
    const b = data[o + 2] as number;
    const spill = Math.min(r, b) - g;
    if (spill > 0) {
      data[o] = r - spill;
      data[o + 2] = b - spill;
    }
  }
}

/** Marks every pixel within `radius` (Chebyshev distance) of a marked pixel. */
function dilate(mask: Uint8Array, width: number, height: number, radius: number): Uint8Array {
  if (radius <= 0) return mask.slice();
  // Separable max filter: horizontal pass, then vertical pass.
  const horizontal = new Uint8Array(mask.length);
  for (let y = 0; y < height; y++) {
    const row = y * width;
    for (let x = 0; x < width; x++) {
      if (!mask[row + x]) continue;
      const from = Math.max(0, x - radius);
      const to = Math.min(width - 1, x + radius);
      for (let nx = from; nx <= to; nx++) horizontal[row + nx] = 1;
    }
  }
  const result = new Uint8Array(mask.length);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!horizontal[y * width + x]) continue;
      const from = Math.max(0, y - radius);
      const to = Math.min(height - 1, y + radius);
      for (let ny = from; ny <= to; ny++) result[ny * width + x] = 1;
    }
  }
  return result;
}

/** Bounding box of pixels with alpha above the threshold, or null if the image is empty. */
export function alphaBounds(
  img: RawImage,
  threshold: number,
): { left: number; top: number; width: number; height: number } | null {
  const { data, width, height } = img;
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if ((data[(y * width + x) * 4 + 3] as number) > threshold) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return null;
  return { left: minX, top: minY, width: maxX - minX + 1, height: maxY - minY + 1 };
}
