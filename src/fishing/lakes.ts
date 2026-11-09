import type { LegalRule } from './rules';
import { zurichParts, isZurichSummerTime } from '../lib/time';
import { sunTimes } from '../lib/sun';
import DB from '../data/rulesCH.json';

/**
 * Angling rules for Swiss lakes, built from src/data/rulesCH.json (scripts/build_rules.py).
 * Every rule row carries the official source URL, document date and a verbatim quote.
 * Lakes not in the file have NO rules in the app: the UI says so and points to the canton.
 */
export type LakeId = string;

export type HoursSpec =
  | { kind: 'window'; summer: [number, number]; winter: [number, number] }
  | { kind: 'ban'; periods: { from: string; to: string; ban: [number, number] }[] }
  | { kind: 'sun'; before: number; after: number }
  | { kind: 'any' };

interface DbRule { species: string; label: string; minSizeCm: number | null; closed: { from: string; to: string } | null; dailyLimit: number | null; protectedAllYear: boolean; conflict: boolean; note: string | null; quote: string | null; sourceUrl: string | null; sourceDate: string | null }
interface DbLake {
  id: string; gkz: number[]; pos: { lngMin?: number; lngMax?: number } | null; name: string; part: string; cantons: string[]; authority: string | null;
  hoursText: string | null; hours: HoursSpec | null; free: { allowed: boolean | null; detail: string | null }; patent: string | null; buyUrl: string | null; buyLinks?: { label: string; url: string }[];
  sana: boolean | null; gear: string | null; rules: DbRule[]; sources: { url: string; title: string; date: string }[]; unverified: string[]; limitsStated: boolean; stand: string; oldText: boolean; standRaw: string;
}
export interface Presence { de: string; latin: string | null; survey: boolean | null; n: number | null; abundance: string | null }
const LAKES_DB = (DB as unknown as { lakes: DbLake[] }).lakes;
export const PRESENCE = (DB as unknown as { presence: Record<string, { source: { url: string; title: string; year: number; where: string }; species: Presence[]; notes: string[]; unverified: string[] }> }).presence;

export interface Lake extends Omit<DbLake, 'rules' | 'hours'> {
  rules: LegalRule[];
  /** is angling allowed at this instant at (lat,lng)? true when the text sets no hours */
  allowed: (ms: number) => boolean;
  hoursKnown: boolean;
  hoursSpec: HoursSpec | null;
}

const inRange = (md: string, from: string, to: string) => (from <= to ? md >= from && md <= to : md >= from || md <= to);

function hoursFn(h: HoursSpec | null, lat: number, lng: number): (ms: number) => boolean {
  if (!h || h.kind === 'any') return () => true;
  if (h.kind === 'window') return (ms) => { const hr = zurichParts(ms).hour; const [a, b] = isZurichSummerTime(ms) ? h.summer : h.winter; return hr >= a && hr < b; };
  if (h.kind === 'ban') return (ms) => {
    const p = zurichParts(ms), md = p.date.slice(5);
    const per = h.periods.find((x) => inRange(md, x.from, x.to));
    if (!per) return true;
    const [a, b] = per.ban;
    return a < b ? !(p.hour >= a && p.hour < b) : !(p.hour >= a || p.hour < b);
  };
  return (ms) => {
    const s = sunTimes(ms, lat, lng);
    if (!s.sunrise || !s.sunset) return true;
    return ms >= s.sunrise - h.before * 60e3 && ms <= s.sunset + h.after * 60e3;
  };
}

function build(d: DbLake, lat: number, lng: number): Lake {
  return {
    ...d,
    rules: d.rules.map((r) => ({ species: r.species, nameTr: r.label, label: r.label, minSizeCm: r.minSizeCm, closed: r.closed, dailyLimit: r.dailyLimit, protectedAllYear: r.protectedAllYear,
      conflict: r.conflict, note: r.note, quote: r.quote, sourceUrl: r.sourceUrl, sourceDate: r.sourceDate, verified: true })),
    allowed: hoursFn(d.hours, lat, lng),
    hoursKnown: d.hours != null,
    hoursSpec: d.hours,
  };
}

/** All lakes with rules, for selectors (sun-based hours use the lake's first gkz centre only for display). */
export const LAKES: Lake[] = LAKES_DB.map((d) => build(d, 47, 8.3));
export const lakeById = (id: LakeId) => LAKES.find((l) => l.id === id) ?? LAKES[0];

/** VECTOR25 carries the Untersee as its own feature (gkz 10014); the rules list it under the Bodensee (9326). */
const GKZ_ALIAS: Record<number, number> = { 10014: 9326 };
function byGkz(gkz0: number, _lat: number, lng: number): DbLake | null {
  const gkz = GKZ_ALIAS[gkz0] ?? gkz0;
  return LAKES_DB.find((d) => d.gkz.includes(gkz) && (!d.pos || ((d.pos.lngMin == null || lng >= d.pos.lngMin) && (d.pos.lngMax == null || lng < d.pos.lngMax)))) ?? null;
}

/** Zürichsee main spot fallback before the region has resolved. */
export function lakeOf(lat: number, lng: number): Lake | null {
  if (lat > 47.15 && lat < 47.38 && lng > 8.5 && lng < 9.02) { const d = byGkz(9050, lat, lng); return d ? build(d, lat, lng) : null; }
  if (lat > 47.03 && lat < 47.2 && lng > 8.42 && lng < 8.56) { const d = byGkz(9175, lat, lng); return d ? build(d, lat, lng) : null; }
  return null;
}

/** Rule set for a resolved region; null = no source-checked rules in the app for this water. */
export function rulesForRegion(region: { lake: { gkz: number } | null } | null, lat: number, lng: number): Lake | null {
  const gkz = region?.lake?.gkz;
  if (gkz == null) return region ? null : lakeOf(lat, lng);
  const d = byGkz(gkz, lat, lng);
  return d ? build(d, lat, lng) : null;
}
