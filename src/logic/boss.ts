/** Index of the active boss phase for an HP fraction in [0, 1]. Phases are ordered by `fromHp` descending. */
export function bossPhaseIndex(hpFraction: number, phases: readonly { readonly fromHp: number }[]): number {
  let index = 0;
  phases.forEach((phase, i) => {
    if (hpFraction <= phase.fromHp) index = i;
  });
  return index;
}

/** Boss HP for its n-th appearance (1-based): grows by `growth` x base per previous encounter. */
export function bossMaxHp(baseHp: number, growth: number, encounter: number): number {
  return Math.round(baseHp * (1 + growth * Math.max(0, encounter - 1)));
}
