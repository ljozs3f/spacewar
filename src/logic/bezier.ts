import type { Vec2 } from './math';

export interface PathSample {
  x: number;
  y: number;
  /** Direction of travel in radians (0 = right, PI/2 = down). */
  angle: number;
}

/** Point on a cubic Bezier curve at parameter t in [0, 1]. */
export function cubicPoint(
  p0: Vec2,
  p1: Vec2,
  p2: Vec2,
  p3: Vec2,
  t: number,
  out: Vec2 = { x: 0, y: 0 },
): Vec2 {
  const u = 1 - t;
  const uu = u * u;
  const tt = t * t;
  const a = uu * u;
  const b = 3 * uu * t;
  const c = 3 * u * tt;
  const d = tt * t;
  out.x = a * p0.x + b * p1.x + c * p2.x + d * p3.x;
  out.y = a * p0.y + b * p1.y + c * p2.y + d * p3.y;
  return out;
}

/** True if `count` points form a chain of cubic segments: P0, (C1, C2, P)+. */
export function isValidChainLength(count: number): boolean {
  return count >= 4 && (count - 1) % 3 === 0;
}

/**
 * A chain of cubic Bezier segments, sampled into a lookup table so it can be walked at constant speed
 * (by distance travelled rather than by curve parameter).
 *
 * Points: [P0, C1, C2, P1, C1, C2, P2, ...]. Segment i uses points 3i .. 3i+3.
 */
export class BezierPath {
  readonly length: number;
  private readonly xs: Float64Array;
  private readonly ys: Float64Array;
  private readonly dist: Float64Array;

  constructor(points: readonly Vec2[], samplesPerSegment = 24) {
    if (!isValidChainLength(points.length)) {
      throw new Error(`BezierPath needs 1 + 3n points (n >= 1), got ${points.length}`);
    }
    const segments = (points.length - 1) / 3;
    const count = segments * samplesPerSegment + 1;
    this.xs = new Float64Array(count);
    this.ys = new Float64Array(count);
    this.dist = new Float64Array(count);

    const tmp: Vec2 = { x: 0, y: 0 };
    let index = 0;
    for (let s = 0; s < segments; s++) {
      const p0 = points[s * 3] as Vec2;
      const p1 = points[s * 3 + 1] as Vec2;
      const p2 = points[s * 3 + 2] as Vec2;
      const p3 = points[s * 3 + 3] as Vec2;
      // The first sample of each segment equals the last of the previous one, so skip it after segment 0.
      for (let i = s === 0 ? 0 : 1; i <= samplesPerSegment; i++) {
        cubicPoint(p0, p1, p2, p3, i / samplesPerSegment, tmp);
        this.xs[index] = tmp.x;
        this.ys[index] = tmp.y;
        if (index > 0) {
          const dx = tmp.x - (this.xs[index - 1] as number);
          const dy = tmp.y - (this.ys[index - 1] as number);
          this.dist[index] = (this.dist[index - 1] as number) + Math.sqrt(dx * dx + dy * dy);
        }
        index++;
      }
    }
    this.length = this.dist[count - 1] as number;
  }

  get start(): Vec2 {
    return { x: this.xs[0] as number, y: this.ys[0] as number };
  }

  get end(): Vec2 {
    const last = this.xs.length - 1;
    return { x: this.xs[last] as number, y: this.ys[last] as number };
  }

  /** Position and heading after travelling `distance` along the path (clamped to [0, length]). */
  sample(distance: number, out: PathSample = { x: 0, y: 0, angle: 0 }): PathSample {
    const last = this.dist.length - 1;
    const d = distance <= 0 ? 0 : distance >= this.length ? this.length : distance;

    // Binary search for the first sample with dist >= d.
    let lo = 0;
    let hi = last;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if ((this.dist[mid] as number) < d) lo = mid + 1;
      else hi = mid;
    }
    const i1 = lo === 0 ? 1 : lo;
    const i0 = i1 - 1;
    const d0 = this.dist[i0] as number;
    const d1 = this.dist[i1] as number;
    const t = d1 > d0 ? (d - d0) / (d1 - d0) : 0;
    const x0 = this.xs[i0] as number;
    const y0 = this.ys[i0] as number;
    const x1 = this.xs[i1] as number;
    const y1 = this.ys[i1] as number;
    out.x = x0 + (x1 - x0) * t;
    out.y = y0 + (y1 - y0) * t;
    out.angle = Math.atan2(y1 - y0, x1 - x0);
    return out;
  }
}

/** Mirrors points horizontally around the vertical center line of a screen of the given width. */
export function mirrorPoints(points: readonly Vec2[], width: number): Vec2[] {
  return points.map((p) => ({ x: width - p.x, y: p.y }));
}

/** Translates points by (dx, dy). */
export function offsetPoints(points: readonly Vec2[], dx: number, dy: number): Vec2[] {
  return points.map((p) => ({ x: p.x + dx, y: p.y + dy }));
}
