import type { Catch } from '../services/journal';
import type { MergedHour } from '../services/openmeteo';
import { zurichParts } from '../lib/time';
import type { Factor } from './engine';

/**
 * Personal adjustment learned from the user's own catch log (HEURISTIC).
 * Starts only with ≥ MIN catches of a species; weight grows until FULL catches. Max ±8 points before damping.
 * It compares how often the user caught fish in a condition bin with an even spread over the bins seen.
 */
export const MIN = 20, FULL = 60, MAXPTS = 8;

const windBin = (w: number) => (w < 5 ? 0 : w < 10 ? 1 : w < 15 ? 2 : w < 20 ? 3 : 4);
const hourBin = (h: number) => (h < 8 ? 0 : h < 11 ? 1 : h < 15 ? 2 : h < 18 ? 3 : 4);
const dirBin = (d: number) => Math.round(((d % 360) + 360) % 360 / 45) % 8;
const WIND_TR = ['0–5', '5–10', '10–15', '15–20', '20+'];
const HOUR_KEYS = ['hb.early', 'hb.morning', 'hb.noon', 'hb.afternoon', 'hb.evening'] as const;

export type SpeciesKey = 'Egli' | 'Zander' | 'Hecht';
export interface Insight { species: string; wind: string; slot: 'hb.early' | 'hb.morning' | 'hb.noon' | 'hb.afternoon' | 'hb.evening'; n: number }
export interface Personal { n: Record<string, number>; factor: (species: SpeciesKey, h: MergedHour) => Factor | null; insights: Insight[] }

function shares(values: number[], bins: number) {
  const c = new Array(bins).fill(0);
  values.forEach((v) => c[v]++);
  const seen = c.filter((x) => x > 0).length || 1;
  return c.map((x) => (values.length ? x / values.length - 1 / seen : 0)); // excess share vs even spread
}

export function learn(catches: Catch[]): Personal {
  const by: Record<string, Catch[]> = {};
  for (const c of catches.filter((x) => x.species !== 'Yok')) (by[c.species] ??= []).push(...Array(Math.min(c.count || 1, 5)).fill(c));
  const models: Record<string, { w: number[]; h: number[]; d: number[]; weight: number }> = {};
  const insights: Insight[] = [];
  const n: Record<string, number> = {};
  for (const [sp, list] of Object.entries(by)) {
    n[sp] = list.length;
    if (list.length < MIN) continue;
    const w = shares(list.filter((c) => c.wind != null).map((c) => windBin(c.wind!)), 5);
    const h = shares(list.map((c) => hourBin(zurichParts(c.t).hour)), 5);
    const d = shares(list.filter((c) => c.windDir != null && (c.wind ?? 0) >= 4).map((c) => dirBin(c.windDir!)), 8);
    models[sp] = { w, h, d, weight: Math.min(1, list.length / FULL) };
    const bw = w.indexOf(Math.max(...w)), bh = h.indexOf(Math.max(...h));
    insights.push({ species: sp, wind: WIND_TR[bw], slot: HOUR_KEYS[bh], n: list.length });
  }
  return {
    n,
    insights,
    factor: (species, hour) => {
      const m = models[species];
      if (!m || hour.windSpeed == null) return null;
      const s = m.w[windBin(hour.windSpeed)] + m.h[hourBin(zurichParts(hour.t).hour)] + (hour.windDir != null ? m.d[dirBin(hour.windDir)] : 0);
      const pts = Math.round(Math.max(-MAXPTS, Math.min(MAXPTS, s * 20)) * m.weight);
      if (!pts) return null;
      return { key: 'personal', label: 'fx.personal', delta: pts, detail: pts > 0 ? 'fd.personal.pos' : 'fd.personal.neg' };
    },
  };
}
