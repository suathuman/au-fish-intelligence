import type { Catch } from '../services/journal';
import { zurichParts } from './time';

/**
 * "Deine Muster": what the angler's own catches have in common (HEURISTIC, from this phone's Fangbuch only).
 * Unlike fishing/learn.ts (which only moves the score from 20 catches on) this speaks earlier — from MIN_FISH catches
 * of a species — but only names a condition when it clearly stands out (≥ SHARE of the catches and ≥ 3 of them).
 */
export const MIN_FISH = 5;
const SHARE = 0.4;

export const HOURS = ['hb.early', 'hb.morning', 'hb.noon', 'hb.afternoon', 'hb.evening'] as const;
export const WINDS = ['pat.w0', 'pat.w1', 'pat.w2', 'pat.w3', 'pat.w4'] as const;
/** 8 bins → the 16-point compass labels dir.0 … dir.14 ("Aus Nord", "Aus Nordost", …) */
export const DIRS = ['dir.0', 'dir.2', 'dir.4', 'dir.6', 'dir.8', 'dir.10', 'dir.12', 'dir.14'] as const;
export const hourBin = (h: number) => (h < 8 ? 0 : h < 11 ? 1 : h < 15 ? 2 : h < 18 ? 3 : 4);
export const windBin = (w: number) => (w < 5 ? 0 : w < 10 ? 1 : w < 15 ? 2 : w < 20 ? 3 : 4);
export const dirBin = (d: number) => Math.round((((d % 360) + 360) % 360) / 45) % 8;

export interface Top<T> { v: T; n: number; of: number }
export interface Pattern {
  species: string;
  n: number;
  hour: Top<number> | null;
  wind: Top<number> | null;
  dir: Top<number> | null;
  /** water temperature band [lo, hi] in °C holding most catches (2-degree steps) */
  water: Top<[number, number]> | null;
  bait: Top<string> | null;
  color: Top<string> | null;
  depth: Top<[number, number]> | null;
}

function top<K>(vals: K[], key: (k: K) => string = String): Top<K> | null {
  if (vals.length < 3) return null;
  const m = new Map<string, { v: K; n: number }>();
  for (const v of vals) { const k = key(v); const e = m.get(k) ?? { v, n: 0 }; e.n++; m.set(k, e); }
  const best = [...m.values()].sort((a, b) => b.n - a.n)[0]!;
  return best.n >= 3 && best.n / vals.length >= SHARE ? { v: best.v, n: best.n, of: vals.length } : null;
}
const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');

/** One pattern per species with at least MIN_FISH caught fish (multi-fish entries count up to 5×). */
export function patterns(list: Catch[]): Pattern[] {
  const by = new Map<string, Catch[]>();
  for (const c of list) {
    if (c.species === 'Yok' || c.species === 'Diğer') continue;
    const k = Math.min(Math.max(1, c.count || 1), 5);
    by.set(c.species, [...(by.get(c.species) ?? []), ...Array<Catch>(k).fill(c)]);
  }
  const out: Pattern[] = [];
  for (const [species, cs] of by) {
    if (cs.length < MIN_FISH) continue;
    const band = (x: number, step: number): [number, number] => { const lo = Math.floor(x / step) * step; return [lo, lo + step]; };
    out.push({
      species, n: cs.length,
      hour: top(cs.map((c) => hourBin(zurichParts(c.t).hour))),
      wind: top(cs.filter((c) => c.wind != null).map((c) => windBin(c.wind!))),
      dir: top(cs.filter((c) => c.windDir != null && (c.wind ?? 0) >= 4).map((c) => dirBin(c.windDir!))),
      water: top(cs.filter((c) => c.waterTemp != null).map((c) => band(c.waterTemp!, 2)), (b) => b.join('-')),
      bait: top(cs.filter((c) => c.bait?.trim()).map((c) => c.bait.trim()), norm),
      color: top(cs.filter((c) => c.color).map((c) => c.color!)),
      depth: top(cs.filter((c) => c.depthM != null).map((c) => band(c.depthM!, 3)), (b) => b.join('-')),
    });
  }
  return out.sort((a, b) => b.n - a.n);
}

export interface HourLike { t: number; windSpeed: number | null; windDir: number | null }
/** Which of the species' clear patterns a forecast hour matches (hour slot, wind strength, wind direction). */
export function matches(p: Pattern, h: HourLike): ('hour' | 'wind' | 'dir')[] {
  const m: ('hour' | 'wind' | 'dir')[] = [];
  if (p.hour && hourBin(zurichParts(h.t).hour) === p.hour.v) m.push('hour');
  if (p.wind && h.windSpeed != null && windBin(h.windSpeed) === p.wind.v) m.push('wind');
  if (p.dir && h.windDir != null && (h.windSpeed ?? 0) >= 4 && dirBin(h.windDir) === p.dir.v) m.push('dir');
  return m;
}

/** Compact form sent with the notification settings, so the morning message can say "your conditions" (no catches, no places). */
/** Fish names that have a bite score (same as engine SPECIES_TR values). */
const SCORED_NAMES = new Set(['Egli', 'Zander', 'Hecht', 'Forelle', 'Felchen', 'Alet', 'Rotauge', 'Karpfen', 'Wels', 'Trüsche']);
export interface PatPref { sp: string; h: number | null; w: number | null; d: number | null }
export const patPref = (ps: Pattern[]): PatPref | undefined => {
  const p = ps.find((x) => SCORED_NAMES.has(x.species) && [x.hour, x.wind, x.dir].filter(Boolean).length >= 2);
  return p ? { sp: p.species, h: p.hour?.v ?? null, w: p.wind?.v ?? null, d: p.dir?.v ?? null } : undefined;
};
