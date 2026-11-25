import type { Sfx } from './audio/Sfx';
import type { HighScoreRepository, Settings, SettingsRepository } from './storage/repositories';

/** Long-lived services shared by all scenes. Created once in main.ts. */
export interface Services {
  readonly highScores: HighScoreRepository;
  readonly settingsRepo: SettingsRepository;
  readonly sfx: Sfx;
  /** Current settings (loaded in the Boot scene). */
  settings: Settings;
}

let services: Services | null = null;

export function initServices(value: Services): void {
  services = value;
}

export function getServices(): Services {
  if (!services) throw new Error('Services are not initialized');
  return services;
}

/** Updates settings in memory and persists them. */
export function updateSettings(patch: Partial<Settings>): void {
  const s = getServices();
  s.settings = { ...s.settings, ...patch };
  void s.settingsRepo.save(s.settings);
}
