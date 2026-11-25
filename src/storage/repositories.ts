import { AUDIO, HIGH_SCORES } from '../config/game';
import {
  insertScore,
  normalizeTable,
  qualifies,
  type HighScoreEntry,
  type HighScoreRules,
} from '../logic/highscores';
import type { KeyValueStore } from './KeyValueStore';

/**
 * High score persistence. Async so a network backend can implement the same interface later.
 */
export interface HighScoreRepository {
  list(): Promise<HighScoreEntry[]>;
  qualifies(score: number): Promise<boolean>;
  /** Saves an entry; resolves with the updated table and the entry's 0-based rank (-1 if not ranked). */
  submit(entry: HighScoreEntry): Promise<{ table: HighScoreEntry[]; rank: number }>;
  clear(): Promise<void>;
}

export interface Settings {
  readonly muted: boolean;
  /** Master volume, 0 to 1. */
  readonly volume: number;
  /** Last name entered in the high score table, offered as the default next time. */
  readonly lastName: string;
}

export const DEFAULT_SETTINGS: Settings = {
  muted: false,
  volume: AUDIO.masterVolume,
  lastName: '',
};

export interface SettingsRepository {
  load(): Promise<Settings>;
  save(settings: Settings): Promise<void>;
}

function readJson(store: KeyValueStore, key: string): unknown {
  const raw = store.getItem(key);
  if (raw === null) return null;
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
}

function writeJson(store: KeyValueStore, key: string, value: unknown): void {
  try {
    store.setItem(key, JSON.stringify(value));
  } catch (error) {
    // Quota exceeded or storage disabled: keep playing, just do not persist.
    console.warn(`Could not save "${key}"`, error);
  }
}

export class LocalHighScoreRepository implements HighScoreRepository {
  static readonly KEY = 'highscores.v1';
  private readonly store: KeyValueStore;
  private readonly rules: HighScoreRules;

  constructor(store: KeyValueStore, rules: HighScoreRules = HIGH_SCORES) {
    this.store = store;
    this.rules = rules;
  }

  list(): Promise<HighScoreEntry[]> {
    return Promise.resolve(this.read());
  }

  qualifies(score: number): Promise<boolean> {
    return Promise.resolve(qualifies(this.read(), score, this.rules.maxEntries));
  }

  submit(entry: HighScoreEntry): Promise<{ table: HighScoreEntry[]; rank: number }> {
    const result = insertScore(this.read(), entry, this.rules.maxEntries);
    if (result.rank >= 0) writeJson(this.store, LocalHighScoreRepository.KEY, result.table);
    return Promise.resolve(result);
  }

  clear(): Promise<void> {
    this.store.removeItem(LocalHighScoreRepository.KEY);
    return Promise.resolve();
  }

  private read(): HighScoreEntry[] {
    return normalizeTable(readJson(this.store, LocalHighScoreRepository.KEY), this.rules);
  }
}

/** Validates untrusted settings data, filling in defaults. */
export function normalizeSettings(data: unknown): Settings {
  if (typeof data !== 'object' || data === null) return { ...DEFAULT_SETTINGS };
  const d = data as Record<string, unknown>;
  const volume =
    typeof d.volume === 'number' && Number.isFinite(d.volume)
      ? Math.min(1, Math.max(0, d.volume))
      : DEFAULT_SETTINGS.volume;
  return {
    muted: typeof d.muted === 'boolean' ? d.muted : DEFAULT_SETTINGS.muted,
    volume,
    lastName: typeof d.lastName === 'string' ? d.lastName.slice(0, 32) : DEFAULT_SETTINGS.lastName,
  };
}

export class LocalSettingsRepository implements SettingsRepository {
  static readonly KEY = 'settings.v1';
  private readonly store: KeyValueStore;

  constructor(store: KeyValueStore) {
    this.store = store;
  }

  load(): Promise<Settings> {
    return Promise.resolve(normalizeSettings(readJson(this.store, LocalSettingsRepository.KEY)));
  }

  save(settings: Settings): Promise<void> {
    writeJson(this.store, LocalSettingsRepository.KEY, settings);
    return Promise.resolve();
  }
}
