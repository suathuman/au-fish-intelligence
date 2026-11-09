import type { Catch } from '../services/journal';
import { zurichParts } from './time';

/**
 * Monthly tasks from the own Fangbuch. Three per month, rotating; they reward variety and good logging, never
 * "more fish" (a task never asks to take or keep more). Missing one costs nothing — no streaks, no penalty.
 */
export type ChallengeId = 'spots3' | 'species2' | 'days4' | 'photo2' | 'early1' | 'length3' | 'lure2' | 'blank1' | 'evening1';
const POOL: { id: ChallengeId; need: number }[] = [
  { id: 'spots3', need: 3 }, { id: 'species2', need: 2 }, { id: 'days4', need: 4 },
  { id: 'photo2', need: 2 }, { id: 'early1', need: 1 }, { id: 'length3', need: 3 },
  { id: 'lure2', need: 2 }, { id: 'blank1', need: 1 }, { id: 'evening1', need: 1 },
];
export interface Challenge { id: ChallengeId; have: number; need: number; done: boolean }

/** Month key 'YYYY-MM' in Zurich time. */
export const monthOf = (t: number) => zurichParts(t).date.slice(0, 7);

export function challenges(list: Catch[], now = Date.now()): { month: string; items: Challenge[] } {
  const month = monthOf(now);
  const [y, m] = month.split('-').map(Number) as [number, number];
  const idx = (y * 12 + m) % 3; // 3 disjoint sets of 3 → every task comes back every three months
  const pick = [POOL[idx]!, POOL[idx + 3]!, POOL[idx + 6]!];
  const mine = list.filter((c) => monthOf(c.t) === month);
  const fish = mine.filter((c) => c.species !== 'Yok');
  const hour = (c: Catch) => zurichParts(c.t).hour;
  const count: Record<ChallengeId, number> = {
    spots3: new Set(fish.map((c) => c.spotId || c.spotName)).size,
    species2: new Set(fish.filter((c) => c.species !== 'Diğer').map((c) => c.species)).size,
    days4: new Set(mine.map((c) => zurichParts(c.t).date)).size,
    photo2: fish.filter((c) => !!c.photo).length,
    early1: fish.filter((c) => hour(c) < 8).length,
    length3: fish.filter((c) => c.lengthCm != null).length,
    lure2: new Set(fish.filter((c) => c.bait?.trim()).map((c) => c.bait.trim().toLowerCase())).size,
    blank1: mine.filter((c) => c.species === 'Yok').length,
    evening1: fish.filter((c) => hour(c) >= 18).length,
  };
  return { month, items: pick.map((p) => ({ id: p.id, need: p.need, have: Math.min(count[p.id], p.need), done: count[p.id] >= p.need })) };
}
