export interface ExtraLifeRule {
  /** Explicit thresholds, ascending. */
  readonly extraLifeThresholds: readonly number[];
  /** After the last threshold, one more extra life every this many points (0 = none). */
  readonly extraLifeEvery: number;
}

export interface ClearBonusRule {
  readonly levelClearBase: number;
  readonly levelClearPerLevel: number;
}

export function killScore(
  def: { readonly scoreFormation: number; readonly scoreAttacking: number },
  attacking: boolean,
): number {
  return attacking ? def.scoreAttacking : def.scoreFormation;
}

export function levelClearBonus(level: number, rule: ClearBonusRule): number {
  return rule.levelClearBase + rule.levelClearPerLevel * level;
}

export function bossScore(scorePerEncounter: number, encounter: number): number {
  return scorePerEncounter * Math.max(1, encounter);
}

/** Number of extra life thresholds at or below `score`. */
function thresholdsReached(score: number, rule: ExtraLifeRule): number {
  const list = rule.extraLifeThresholds;
  let count = 0;
  for (const t of list) if (score >= t) count++;
  const last = list.length > 0 ? (list[list.length - 1] as number) : 0;
  if (rule.extraLifeEvery > 0 && score >= last) {
    count += Math.floor((score - last) / rule.extraLifeEvery);
  }
  return count;
}

/** Extra lives earned when the score goes from `previous` to `next`. */
export function extraLivesEarned(previous: number, next: number, rule: ExtraLifeRule): number {
  if (next <= previous) return 0;
  return thresholdsReached(next, rule) - thresholdsReached(previous, rule);
}

/** The next score that awards an extra life, or null if there is none. */
export function nextExtraLifeAt(score: number, rule: ExtraLifeRule): number | null {
  for (const t of rule.extraLifeThresholds) if (t > score) return t;
  if (rule.extraLifeEvery <= 0) return null;
  const list = rule.extraLifeThresholds;
  const last = list.length > 0 ? (list[list.length - 1] as number) : 0;
  const steps = Math.floor((score - last) / rule.extraLifeEvery) + 1;
  return last + steps * rule.extraLifeEvery;
}
