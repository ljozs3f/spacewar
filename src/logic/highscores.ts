export interface HighScoreEntry {
  readonly name: string;
  readonly score: number;
  readonly level: number;
  /** ISO date string. */
  readonly date: string;
}

export interface HighScoreRules {
  readonly maxEntries: number;
  readonly maxNameLength: number;
  readonly defaultName: string;
}

/** Sorts by score (desc); ties keep their existing order, so earlier entries rank higher. */
export function sortTable(table: readonly HighScoreEntry[]): HighScoreEntry[] {
  return table
    .map((entry, index) => ({ entry, index }))
    .sort((a, b) => b.entry.score - a.entry.score || a.index - b.index)
    .map((x) => x.entry);
}

/** True if a score would enter the table. */
export function qualifies(table: readonly HighScoreEntry[], score: number, maxEntries: number): boolean {
  if (score <= 0) return false;
  if (table.length < maxEntries) return true;
  const sorted = sortTable(table);
  const lowest = sorted[maxEntries - 1];
  return lowest === undefined || score > lowest.score;
}

export interface InsertResult {
  readonly table: HighScoreEntry[];
  /** 0-based rank of the new entry, or -1 if it did not make the table. */
  readonly rank: number;
}

/** Inserts an entry and trims the table. A new score that ties an existing one ranks below it. */
export function insertScore(
  table: readonly HighScoreEntry[],
  entry: HighScoreEntry,
  maxEntries: number,
): InsertResult {
  const sorted = sortTable(table);
  let rank = sorted.findIndex((e) => entry.score > e.score);
  if (rank === -1) rank = sorted.length;
  if (rank >= maxEntries || entry.score <= 0) {
    return { table: sorted.slice(0, maxEntries), rank: -1 };
  }
  const next = [...sorted.slice(0, rank), entry, ...sorted.slice(rank)].slice(0, maxEntries);
  return { table: next, rank };
}

/** Uppercases and strips a name to A-Z, 0-9, space, dash and dot; falls back to the default name. */
export function sanitizeName(raw: string, rules: HighScoreRules): string {
  const cleaned = raw
    .toUpperCase()
    .replace(/[^A-Z0-9 .-]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, rules.maxNameLength)
    .trim();
  return cleaned.length > 0 ? cleaned : rules.defaultName;
}

/** Validates untrusted data (e.g. from storage) into a clean, sorted table. Invalid rows are dropped. */
export function normalizeTable(data: unknown, rules: HighScoreRules): HighScoreEntry[] {
  if (!Array.isArray(data)) return [];
  const entries: HighScoreEntry[] = [];
  for (const row of data as unknown[]) {
    if (typeof row !== 'object' || row === null) continue;
    const r = row as Record<string, unknown>;
    const score = r.score;
    if (typeof score !== 'number' || !Number.isFinite(score) || score < 0) continue;
    const level =
      typeof r.level === 'number' && Number.isFinite(r.level) ? Math.max(1, Math.floor(r.level)) : 1;
    entries.push({
      name: sanitizeName(typeof r.name === 'string' ? r.name : '', rules),
      score: Math.floor(score),
      level,
      date: typeof r.date === 'string' ? r.date : '',
    });
  }
  return sortTable(entries).slice(0, rules.maxEntries);
}
