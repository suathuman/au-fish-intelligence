import type { Catch } from '../services/journal';
import { zurichParts } from './time';
import { badges, records } from './badges';

/**
 * "Angler-Level": points for honest logging, learning and variety — never for taking more fish.
 * Every rule is shown to the angler (POINT_RULES), so the number is always explainable.
 *   catch logged 10 (max 5 entries a day count) · + photo 5 · + length 3 · + bait 2
 *   blank day logged 8 (honesty is worth almost as much as a fish)
 *   first fish of a new species 30 · new personal record 20 · each badge 25 · each active day 2
 */
export const POINT_RULES = [
  ['catch', 10], ['photo', 5], ['length', 3], ['bait', 2], ['blank', 8], ['species', 30], ['record', 20], ['badge', 25], ['day', 2],
] as const;
export type RuleId = (typeof POINT_RULES)[number][0];
const P = Object.fromEntries(POINT_RULES) as Record<RuleId, number>;
/** Points needed for level 1…10. Gentle at the start (a first level within the first trip), longer later. */
export const LEVELS = [0, 40, 120, 250, 450, 700, 1000, 1400, 1900, 2500];

export interface Progress { points: number; level: number; levelMin: number; next: number | null; by: Record<RuleId, number> }

export function progress(list: Catch[], activeDays: number): Progress {
  const by = Object.fromEntries(POINT_RULES.map(([k]) => [k, 0])) as Record<RuleId, number>;
  const perDay = new Map<string, number>();
  const seen = new Set<string>();
  for (const c of [...list].sort((a, b) => a.t - b.t)) {
    const d = zurichParts(c.t).date;
    if (c.species === 'Yok') { by.blank += P.blank; continue; }
    const n = (perDay.get(d) ?? 0) + 1; perDay.set(d, n);
    if (n <= 5) {
      by.catch += P.catch;
      if (c.photo) by.photo += P.photo;
      if (c.lengthCm) by.length += P.length;
      if (c.bait?.trim()) by.bait += P.bait;
    }
    if (c.species !== 'Diğer' && !seen.has(c.species)) { seen.add(c.species); by.species += P.species; }
  }
  by.record = records(list).length * P.record;
  by.badge = badges(list).filter((b) => b.got).length * P.badge;
  by.day = activeDays * P.day;
  const points = Object.values(by).reduce((a, b) => a + b, 0);
  let level = 1;
  for (let i = 0; i < LEVELS.length; i++) if (points >= LEVELS[i]!) level = i + 1;
  return { points, level, levelMin: LEVELS[level - 1]!, next: LEVELS[level] ?? null, by };
}

/** Weeks in a row (Mon–Sun, Zurich) with at least one logged trip, counting back from this or last week. */
export function weekStreak(list: Catch[], now = Date.now()): number {
  const wk = (t: number) => { const d = new Date(`${zurichParts(t).date}T12:00:00Z`); const day = (d.getUTCDay() + 6) % 7; return Math.floor((d.getTime() - day * 86400e3) / (7 * 86400e3)); };
  const weeks = new Set(list.map((c) => wk(c.t)));
  let w = wk(now);
  if (!weeks.has(w)) w -= 1; // this week not fished yet: the streak is still alive until Sunday
  let n = 0;
  while (weeks.has(w)) { n++; w--; }
  return n;
}
