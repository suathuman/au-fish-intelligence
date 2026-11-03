/**
 * Zürichsee fishing rules relevant to shore anglers.
 * Source (verified): Kanton Zürich, Fischerei- und Jagdverwaltung, "Merkblatt Fischerei Zürichsee", Stand Jan 2026,
 * and Fischereireglement LS 923.12 (Änderung 18.12.2025). Items marked verified:false come from older documents
 * and MUST be checked by the angler before relying on them.
 */
export type SpeciesId = 'egli' | 'hecht' | 'zander';

export interface LegalRule {
  species: string;
  nameTr: string;
  minSizeCm: number | null;
  closed: { from: string; to: string } | null; // 'MM-DD'
  dailyLimit: number | null;
  protectedAllYear?: boolean;
  verified: boolean;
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
  const d = new Date(ms);
  const md = `${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
  const { from, to } = rule.closed;
  return from <= to ? md >= from && md <= to : md >= from || md <= to;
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
