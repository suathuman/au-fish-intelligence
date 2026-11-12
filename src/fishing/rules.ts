import { zurichParts } from '../lib/time';
/**
 * Zürichsee fishing rules relevant to shore anglers.
 * Source (verified): Kanton Zürich, Fischerei- und Jagdverwaltung, "Merkblatt Fischerei Zürichsee", Stand Jan 2026,
 * and Fischereireglement LS 923.12 (Änderung 18.12.2025). Items marked verified:false come from older documents
 * and MUST be checked by the angler before relying on them.
 */
/** Species with an hourly bite score. Beyond the three predators: common shore targets in Swiss lakes. */
export type SpeciesId = 'egli' | 'hecht' | 'zander' | 'forelle' | 'felchen' | 'alet' | 'rotauge' | 'karpfen' | 'wels' | 'truesche';

export interface LegalRule {
  species: string;
  nameTr: string;
  minSizeCm: number | null;
  closed: { from: string; to: string } | null; // 'MM-DD'
  dailyLimit: number | null;
  protectedAllYear?: boolean;
  verified: boolean;
  /** original row label from the source (e.g. "Forelle (See-/Bachforelle)") */
  label?: string;
  /** sources disagree (e.g. cantonal minimum size vs federal catch ban) — show both, decide nothing */
  conflict?: boolean;
  note?: string | null;
  quote?: string | null;
  sourceUrl?: string | null;
  sourceDate?: string | null;
}

export const LEGAL_RULES: LegalRule[] = [
  { species: 'Egli', nameTr: 'Tatlı su levreği (Egli)', minSizeCm: null, closed: null, dailyLimit: 50, verified: true },
  { species: 'Hecht', nameTr: 'Turna (Hecht)', minSizeCm: null, closed: null, dailyLimit: 5, verified: true },
  { species: 'Zander', nameTr: 'Sudak (Zander)', minSizeCm: null, closed: null, dailyLimit: null, verified: true },
  { species: 'Forelle', nameTr: 'Alabalık (Seeforelle)', minSizeCm: 40, closed: { from: '10-01', to: '12-25' }, dailyLimit: 4, verified: true },
  { species: 'Felchen', nameTr: 'Felchen', minSizeCm: 25, closed: { from: '11-20', to: '12-31' }, dailyLimit: 10, verified: true },
  { species: 'Seesaibling', nameTr: 'Göl alabalığı (Seesaibling)', minSizeCm: 25, closed: { from: '10-01', to: '12-25' }, dailyLimit: 5, verified: true },
  { species: 'Äsche', nameTr: 'Kılçıklı alabalık (Äsche)', minSizeCm: null, closed: null, dailyLimit: 0, protectedAllYear: true, verified: true },
];

/** Fishing hours — from 2019 regulation text; NOT re-verified for 2026. */
export const FISHING_HOURS = {
  summer: { from: 4, to: 23 },
  winter: { from: 5, to: 22 },
  verified: false,
  note: 'Avlanma saatleri eski (2019) kaynaktan; 2026 için doğrulanmadı — Merkblatt’ı kontrol et.',
};

export const SHORE_RODS_NOTE = { text: 'Kıyıdan en fazla 2 olta (2019 kaynağı, 2026 için doğrulanmadı).', verified: false };

export function inClosedSeason(rule: LegalRule, ms: number): boolean {
  if (!rule.closed) return false;
  const md = zurichParts(ms).date.slice(5); // MM-DD in Zurich local time
  const { from, to } = rule.closed;
  return from <= to ? md >= from && md <= to : md >= from || md <= to;
}

const DOY = (md: string) => { const [m, d] = md.split('-').map(Number); return [0, 31, 60, 91, 121, 152, 182, 213, 244, 274, 305, 335][m! - 1]! + d! - 1; }; // leap-year table, 0..365
const MD = (n: number) => { const c = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]; let m = 0; while (n >= c[m]!) { n -= c[m]!; m++; } return `${String(m + 1).padStart(2, '0')}-${String(n + 1).padStart(2, '0')}`; };
/**
 * The one rule the app works with for a species at a lake. Some lakes regulate several kinds under one name
 * (Vierwaldstättersee: Albeli 22 cm from 1 Oct, Balchen 30 cm from 15 Oct, Edelfisch protected). An angler cannot be
 * expected to tell them apart before the catch, so the app takes the strict side of the kinds that may be fished:
 * the largest minimum size, the smallest daily limit and the closed season covering all of them. Kinds protected all
 * year are named in the note. The full rows stay untouched in the lake's rule list.
 */
export function ruleOf(rules: LegalRule[] | undefined | null, species: string): LegalRule | undefined {
  const list = (rules ?? []).filter((r) => r.species === species);
  if (list.length <= 1) return list[0];
  const open = list.filter((r) => !r.protectedAllYear);
  if (!open.length) return list[0];
  const nums = (f: (r: LegalRule) => number | null) => open.map(f).filter((x): x is number => x != null);
  const sizes = nums((r) => r.minSizeCm), limits = nums((r) => r.dailyLimit);
  // union of the closed seasons as one stretch of the year (kept only when it is one stretch)
  const days = new Array<boolean>(366).fill(false);
  for (const r of open) if (r.closed) { const a = DOY(r.closed.from), b = DOY(r.closed.to); for (let i = a; ; i = (i + 1) % 366) { days[i] = true; if (i === b) break; } }
  let closed: LegalRule['closed'] = null;
  if (days.some(Boolean) && !days.every(Boolean)) {
    const starts = days.map((v, i) => v && !days[(i + 365) % 366]).reduce<number[]>((a, v, i) => (v ? [...a, i] : a), []);
    if (starts.length === 1) { let e = starts[0]!; while (days[(e + 1) % 366]) e = (e + 1) % 366; closed = { from: MD(starts[0]!), to: MD(e) }; }
    else closed = open.find((r) => r.closed)?.closed ?? null;
  }
  const kinds = list.map((r) => `${r.label ?? r.species}: ${r.protectedAllYear ? 'ganzjährig geschützt' : [r.minSizeCm != null ? `${r.minSizeCm} cm` : null, r.closed ? `${r.closed.from.slice(3)}.${r.closed.from.slice(0, 2)}.–${r.closed.to.slice(3)}.${r.closed.to.slice(0, 2)}.` : null].filter(Boolean).join(', ') || '–'}`).join(' · ');
  return { ...open[0]!, label: species, minSizeCm: sizes.length ? Math.max(...sizes) : null, dailyLimit: limits.length ? Math.min(...limits) : null, closed, conflict: open.some((r) => r.conflict), note: kinds };
}

export function withinFishingHours(hourLocal: number, summer: boolean): boolean {
  const h = summer ? FISHING_HOURS.summer : FISHING_HOURS.winter;
  return hourLocal >= h.from && hourLocal < h.to;
}

export const PATENT_INFO = {
  verified: true,
  items: [
    'Patent takvim yılı için geçerlidir (01.01–31.12).',
    'Yıllık patent için SaNa (Sachkunde-Nachweis) zorunludur.',
    'Seenpatent CHF 160 · Einzelseepatent CHF 100 · Tagespatent CHF 30 (zh.ch fiyat listesi).',
  ],
  source: 'zh.ch – Fischereipatente; Fischereireglement LS 923.12',
};
