/**
 * Plain-language ratings for shore anglers. Thresholds are the app's rules of thumb (HEURISTIC), tuned to the
 * owner's preference: calm and light wind are best at the Au pier. One place, shared by every screen and the guide.
 */
import type { TKey } from '../i18n/tr';
import { circularAbsDiff, compassIndex } from './wind';

export type Level = 'iyi' | 'orta' | 'kotu' | 'yok';
export interface Rated { level: Level; label: TKey }

/** 8-point compass name for a bearing (where something faces, not where wind comes from). */
export const compassKey = (deg: number) => `cp.${Math.round((((deg % 360) + 360) % 360) / 45) % 8}` as TKey;
export const dirKey = (deg: number) => `dir.${compassIndex(deg)}` as TKey;
export const faceKey = (deg: number) => `face.${compassIndex(deg)}` as TKey;

export const RULES = { wind: { good: 15, ok: 22 }, gust: { good: 30, ok: 40, danger: 55 }, rain: { good: 0.5, ok: 2 } };

export function rateWind(kmh: number | null): Rated {
  if (kmh == null) return { level: 'yok', label: 'r.noData' };
  if (kmh < 4) return { level: 'iyi', label: 'r.wind.calm' };
  if (kmh <= 10) return { level: 'iyi', label: 'r.wind.light' };
  if (kmh <= RULES.wind.good) return { level: 'iyi', label: 'r.wind.moderate' };
  if (kmh <= RULES.wind.ok) return { level: 'orta', label: 'r.wind.fresh' };
  return { level: 'kotu', label: 'r.wind.strong' };
}
export function rateGust(kmh: number | null): Rated {
  if (kmh == null) return { level: 'yok', label: 'r.noData' };
  if (kmh < RULES.gust.good) return { level: 'iyi', label: 'r.gust.ok' };
  if (kmh < RULES.gust.ok) return { level: 'orta', label: 'r.gust.care' };
  if (kmh < RULES.gust.danger) return { level: 'kotu', label: 'r.gust.hard' };
  return { level: 'kotu', label: 'r.gust.danger' };
}
export function rateRain(mm: number | null): Rated {
  if (mm == null) return { level: 'yok', label: 'r.noData' };
  if (mm < 0.1) return { level: 'iyi', label: 'r.rain.dry' };
  if (mm < RULES.rain.good) return { level: 'iyi', label: 'r.rain.light' };
  if (mm < RULES.rain.ok) return { level: 'orta', label: 'r.rain.rain' };
  return { level: 'kotu', label: 'r.rain.heavy' };
}
export function ratePressureTrend(d3: number | null): Rated {
  if (d3 == null) return { level: 'yok', label: 'r.noData' };
  if (d3 <= -1.5) return { level: 'iyi', label: 'r.press.falling' };
  if (d3 >= 2) return { level: 'kotu', label: 'r.press.rising' };
  return { level: 'iyi', label: 'r.press.steady' };
}
/** Wind relative to the shore; null when unknown or wind too weak to matter. */
export function windSide(windFrom: number | null, shoreFacing: number | null, kmh: number | null): TKey | null {
  if (windFrom == null || shoreFacing == null || (kmh ?? 0) < 4) return null;
  const d = circularAbsDiff(windFrom, shoreFacing);
  return d <= 60 ? 'r.side.on' : d >= 120 ? 'r.side.off' : 'r.side.cross';
}

export function scoreLevel(score: number, blocked: boolean): Level {
  if (blocked) return 'yok';
  if (score >= 70) return 'iyi';
  if (score >= 55) return 'orta';
  return 'kotu';
}
export const scoreKey = (score: number, blocked: boolean): TKey =>
  blocked ? 'score.blocked' : score >= 80 ? 'score.veryGood' : score >= 70 ? 'score.good' : score >= 55 ? 'score.ok' : 'score.weak';
/**
 * Day headline. The score is the mean of the best 3 hours, so a day with only a short good window
 * (e.g. calm morning, stormy afternoon) is called a "short window", never "a very good day".
 */
export const dayTitleKey = (score: number, goodHours = 99): TKey =>
  score >= 70 && goodHours < 4 ? 'dayT.window' : score >= 80 ? 'dayT.veryGood' : score >= 70 ? 'dayT.good' : score >= 55 ? 'dayT.ok' : 'dayT.weak';

export const SLOTS = [
  { id: 'sabah', key: 'slot.sabah', from: 5, to: 10 },
  { id: 'ogle', key: 'slot.ogle', from: 10, to: 14 },
  { id: 'os', key: 'slot.os', from: 14, to: 18 },
  { id: 'aksam', key: 'slot.aksam', from: 18, to: 22 },
] as const;
/** Scores are 0–100 inside; people see 0–10 (simpler to read). Colours and thresholds stay on the 0–100 scale. */
export const ten = (x: number) => Math.round(x / 10);
