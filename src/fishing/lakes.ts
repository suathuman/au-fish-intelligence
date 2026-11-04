import type { LegalRule } from './rules';
import { LEGAL_RULES } from './rules';
import { zurichParts, isZurichSummerTime } from '../lib/time';

/**
 * Supported lakes with their own, source-checked angling rules.
 * - Zürichsee: Kanton Zürich, Merkblatt Fischerei Zürichsee (Stand Januar 2026).
 * - Obersee: SG 854.351.3 Ausführungsbestimmungen über die Fischerei im Zürichsee und Obersee (Stand 1.2.2019) — older text.
 * - Zugersee: Kanton Zug, Infoblatt Angelfischerei (Stand November 2025).
 */
export type LakeId = 'zurichsee' | 'obersee' | 'zugersee';

export interface Lake {
  id: LakeId;
  nameKey: 'lake.zurichsee' | 'lake.obersee' | 'lake.zugersee';
  /** rough bounding boxes used only to decide which lake a spot is on */
  boxes: [number, number, number, number][]; // latMin, latMax, lngMin, lngMax
  alplakes: { model: 'delft3d-flow' | 'mitgcm'; key: string };
  rules: LegalRule[];
  /** is angling allowed at this instant? */
  allowed: (ms: number) => boolean;
  hoursKey: 'lh.zurich' | 'lh.obersee' | 'lh.zug';
  sourceKey: 'ls.zurich' | 'ls.obersee' | 'ls.zug';
  stand: string;
  hoursVerified: boolean;
  noteKey?: 'ln.zugPfas';
  /** false when the source document does not state daily limits at all */
  limitsStated: boolean;
}

const zhHours = (ms: number) => {
  const h = zurichParts(ms).hour;
  return isZurichSummerTime(ms) ? h >= 4 && h < 23 : h >= 5 && h < 22;
};

export const LAKES: Lake[] = [
  {
    id: 'zurichsee', nameKey: 'lake.zurichsee', boxes: [[47.21, 47.37, 8.53, 8.82]], alplakes: { model: 'delft3d-flow', key: 'zurich' },
    rules: LEGAL_RULES, allowed: zhHours, hoursKey: 'lh.zurich', sourceKey: 'ls.zurich', stand: '01.2026', hoursVerified: false, limitsStated: true,
  },
  {
    id: 'obersee', nameKey: 'lake.obersee', boxes: [[47.17, 47.25, 8.82, 9.02]], alplakes: { model: 'delft3d-flow', key: 'zurich' },
    rules: [
      { species: 'Egli', nameTr: 'Egli', minSizeCm: null, closed: null, dailyLimit: 50, verified: true },
      { species: 'Hecht', nameTr: 'Hecht', minSizeCm: null, closed: null, dailyLimit: 5, verified: true },
      { species: 'Zander', nameTr: 'Zander', minSizeCm: null, closed: null, dailyLimit: null, verified: true },
      { species: 'Forelle', nameTr: 'Forelle', minSizeCm: 40, closed: { from: '10-01', to: '12-25' }, dailyLimit: 4, verified: true },
      { species: 'Felchen', nameTr: 'Felchen', minSizeCm: 25, closed: { from: '11-20', to: '12-31' }, dailyLimit: 10, verified: true },
      { species: 'Seesaibling', nameTr: 'Seesaibling', minSizeCm: 25, closed: { from: '10-01', to: '12-25' }, dailyLimit: 10, verified: true },
      { species: 'Äsche', nameTr: 'Äsche', minSizeCm: 32, closed: { from: '01-01', to: '04-30' }, dailyLimit: null, verified: true },
    ],
    allowed: zhHours, hoursKey: 'lh.obersee', sourceKey: 'ls.obersee', stand: '02.2019', hoursVerified: true, limitsStated: true,
  },
  {
    id: 'zugersee', nameKey: 'lake.zugersee', boxes: [[47.03, 47.20, 8.42, 8.56]], alplakes: { model: 'mitgcm', key: 'zug' },
    rules: [
      { species: 'Egli', nameTr: 'Egli', minSizeCm: 15, closed: null, dailyLimit: null, verified: true },
      { species: 'Hecht', nameTr: 'Hecht', minSizeCm: 50, closed: { from: '03-01', to: '04-30' }, dailyLimit: null, verified: true },
      { species: 'Felchen', nameTr: 'Felchen', minSizeCm: 28, closed: { from: '11-15', to: '01-31' }, dailyLimit: null, verified: true },
      { species: 'Forelle', nameTr: 'Forelle', minSizeCm: 40, closed: { from: '10-01', to: '12-25' }, dailyLimit: null, verified: true },
      { species: 'Seesaibling', nameTr: 'Seesaibling', minSizeCm: 22, closed: { from: '10-15', to: '01-15' }, dailyLimit: null, verified: true },
      { species: 'Äsche', nameTr: 'Äsche', minSizeCm: 30, closed: { from: '02-01', to: '04-30' }, dailyLimit: null, verified: true },
    ],
    // Forbidden 1 Mar–31 Oct 23:00–03:00, 1 Nov–end Feb 20:00–05:00.
    allowed: (ms) => {
      const p = zurichParts(ms), m = Number(p.date.slice(5, 7));
      return m >= 3 && m <= 10 ? !(p.hour >= 23 || p.hour < 3) : !(p.hour >= 20 || p.hour < 5);
    },
    hoursKey: 'lh.zug', sourceKey: 'ls.zug', stand: '11.2025', hoursVerified: true, noteKey: 'ln.zugPfas', limitsStated: false,
  },
];

export function lakeOf(lat: number, lng: number): Lake | null {
  return LAKES.find((l) => l.boxes.some(([a, b, c, d]) => lat >= a && lat <= b && lng >= c && lng <= d)) ?? null;
}
export const lakeById = (id: LakeId) => LAKES.find((l) => l.id === id)!;

/** Cantons whose waters touch the supported lakes; spots elsewhere are not accepted yet. */
export const ALLOWED_CANTONS = ['ZH', 'SZ', 'SG', 'ZG'];
