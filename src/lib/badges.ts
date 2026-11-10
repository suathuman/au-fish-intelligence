import type { Catch } from '../services/journal';
import { zurichParts } from './time';

/**
 * Achievements from the angler's own Fangbuch (on the phone, nothing leaves it). Deliberately no "most fish" race:
 * badges reward variety, patience, honest logging and personal records — not taking more fish.
 */
export interface Badge { id: string; got: boolean; progress: [number, number] }
const NO = 'Yok';
export const BIG: Record<string, number> = { Egli: 30, Hecht: 70, Zander: 60 };

export function badges(list: Catch[]): Badge[] {
  const fish = list.filter((c) => c.species !== NO);
  const n = fish.reduce((a, c) => a + Math.max(1, c.count || 1), 0);
  const species = new Set(fish.map((c) => c.species)).size;
  const days = new Set(list.map((c) => zurichParts(c.t).date)).size;
  const blanks = list.filter((c) => c.species === NO).length;
  const hour = (c: Catch) => zurichParts(c.t).hour;
  const early = fish.filter((c) => hour(c) < 7).length;
  const late = fish.filter((c) => hour(c) >= 20).length;
  const photos = fish.filter((c) => !!c.photo).length;
  const big = (sp: string) => fish.filter((c) => c.species === sp && (c.lengthCm ?? 0) >= BIG[sp]!).length;
  const b = (id: string, have: number, need: number): Badge => ({ id, got: have >= need, progress: [Math.min(have, need), need] });
  return [
    b('first', n, 1), b('fish10', n, 10), b('fish50', n, 50),
    b('species3', species, 3), b('species5', species, 5),
    b('days10', days, 10), b('days30', days, 30),
    b('early', early, 1), b('late', late, 1),
    b('bigEgli', big('Egli'), 1), b('bigHecht', big('Hecht'), 1), b('bigZander', big('Zander'), 1),
    b('honest', blanks, 5), b('photos', photos, 5),
  ];
}

/** Personal best per species (longest), newest record first. */
export function records(list: Catch[]) {
  const best = new Map<string, Catch>();
  for (const c of list) if (c.species !== NO && c.lengthCm != null && c.lengthCm > (best.get(c.species)?.lengthCm ?? 0)) best.set(c.species, c);
  return [...best.values()].sort((a, b) => b.t - a.t);
}
