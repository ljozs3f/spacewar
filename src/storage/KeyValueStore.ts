/**
 * Minimal string key/value storage. The game only talks to this interface (through the repositories),
 * so localStorage can later be swapped for a backend or another storage.
 */
export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/** In-memory store, used in tests and when localStorage is unavailable (e.g. blocked by the browser). */
export class MemoryStore implements KeyValueStore {
  private readonly data = new Map<string, string>();

  getItem(key: string): string | null {
    return this.data.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.data.set(key, value);
  }

  removeItem(key: string): void {
    this.data.delete(key);
  }
}

/** Store that prefixes keys, so several games can share one origin's localStorage. */
export class NamespacedStore implements KeyValueStore {
  private readonly inner: KeyValueStore;
  private readonly prefix: string;

  constructor(inner: KeyValueStore, prefix: string) {
    this.inner = inner;
    this.prefix = prefix;
  }

  getItem(key: string): string | null {
    return this.inner.getItem(this.prefix + key);
  }

  setItem(key: string, value: string): void {
    this.inner.setItem(this.prefix + key, value);
  }

  removeItem(key: string): void {
    this.inner.removeItem(this.prefix + key);
  }
}

/** localStorage if it is usable, otherwise an in-memory fallback. */
export function createBrowserStore(prefix = 'space-war:'): KeyValueStore {
  try {
    const storage = globalThis.localStorage;
    const probe = `${prefix}__probe__`;
    storage.setItem(probe, '1');
    storage.removeItem(probe);
    return new NamespacedStore(storage, prefix);
  } catch {
    console.warn('localStorage is not available; high scores and settings will not be saved.');
    return new MemoryStore();
  }
}
