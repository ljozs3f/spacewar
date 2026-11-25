export interface LaunchOptions {
  /** `?debug=1`: hitboxes, FPS, entity counts and debug keys. */
  readonly debug: boolean;
  /** `?seed=123`: fixed game seed so levels can be reproduced. */
  readonly seed: number | null;
  /** `?level=7` (debug only): start at this level. */
  readonly startLevel: number;
}

function parsePositiveInt(value: string | null): number | null {
  if (value === null || !/^\d+$/.test(value)) return null;
  const n = Number(value);
  return Number.isSafeInteger(n) ? n : null;
}

/** Parses launch options from a URL query string such as `?debug=1&seed=42&level=10`. */
export function parseLaunchOptions(search: string): LaunchOptions {
  const params = new URLSearchParams(search);
  const debugValue = params.get('debug');
  const debug = debugValue === '1' || debugValue === 'true';
  const seed = parsePositiveInt(params.get('seed'));
  const level = parsePositiveInt(params.get('level'));
  return {
    debug,
    seed: seed === null ? null : seed >>> 0,
    startLevel: debug && level !== null && level >= 1 ? Math.min(level, 999) : 1,
  };
}

export const LAUNCH: LaunchOptions =
  typeof window === 'undefined'
    ? { debug: false, seed: null, startLevel: 1 }
    : parseLaunchOptions(window.location.search);
