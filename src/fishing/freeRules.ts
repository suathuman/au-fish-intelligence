import type { Technique } from './tackle';

/**
 * What free angling (fishing without a patent, from the shore) allows, per lake — read from the official texts quoted in
 * rulesCH.json (`free.detail`, `gear`). Only what those texts say: `null` = the text does not settle it (shown as "nicht verifiziert"
 * and treated as NOT allowed, so the app never recommends something that might be illegal).
 *   lures     artificial lures (Gummifisch, Jig, Spinner, Wobbler …)
 *   deadbait  (dead) bait fish
 *   float     a (fixed) float is required
 *   rods      rods allowed without patent
 *   card      a (free) Freiangelkarte is needed
 */
export interface FreeRules { lures: boolean | null; deadbait: boolean | null; float: boolean | null; flies: boolean | null; barbless: boolean | null; rods: number | null; card?: boolean }

const NATURAL_ONLY: FreeRules = { lures: false, deadbait: false, float: false, flies: null, barbless: true, rods: 1 };
export const FREE_RULES: Record<string, FreeRules> = {
  // §10 Ausführungsbestimmungen Zürichsee/Obersee: natürliche Köder, Lebensmittel, Fliegen (max. Grösse 8), keine Köderfische
  zurichsee: { ...NATURAL_ONLY, flies: true },
  walensee: { ...NATURAL_ONLY, flies: true },
  kloental: { ...NATURAL_ONLY, flies: true }, // "künstliche Köder nicht erlaubt"
  // §15 Fischereireglement: ein Köder, Einzelhaken ohne Widerhaken, keine Köderfische — Kunstköder im Text nicht geregelt
  greifensee: { lures: null, deadbait: false, float: false, flies: true, barbless: true, rods: 1 },
  pfaeffikersee: { lures: null, deadbait: false, float: false, flies: true, barbless: true, rods: 1 },
  tuerlersee: { lures: null, deadbait: false, float: false, flies: true, barbless: true, rods: 1 },
  zugersee: { ...NATURAL_ONLY, float: true }, // "mit Schwimmer und einem natürlichen Köder", ohne Löffel/Spinner
  vierwaldstaettersee: { ...NATURAL_ONLY }, // SZ-Teil: Freiangelkarte (nicht verifiziert)
  sempachersee: { ...NATURAL_ONLY },
  lauerzersee: { ...NATURAL_ONLY, float: true, card: true },
  'bodensee-obersee': { ...NATURAL_ONLY, float: true }, // "fester Zapfen … künstliche Köder und Köderfische untersagt"
  'bodensee-untersee': { ...NATURAL_ONLY, float: true },
  // FiDV Art. 12: eine Rute, ein Einzelhaken ohne Widerhaken, keine Köderfische — Kunstköder im Text nicht geregelt
  thunersee: { lures: null, deadbait: false, float: false, flies: null, barbless: true, rods: 1 },
  brienzersee: { lures: null, deadbait: false, float: false, flies: null, barbless: true, rods: 1 },
  bielersee: { lures: null, deadbait: false, float: false, flies: null, barbless: true, rods: 1 },
  // pêche libre: "lignes flottantes … flotteur fixe et hameçon simple"
  neuchatel: { lures: false, deadbait: null, float: true, flies: null, barbless: null, rods: 3 },
  murtensee: { lures: false, deadbait: null, float: true, flies: null, barbless: null, rods: 1 },
  leman: { lures: false, deadbait: null, float: true, flies: null, barbless: null, rods: 1 },
  joux: { lures: false, deadbait: null, float: true, flies: null, barbless: null, rods: 1 },
};

export type FreeVerdict = 'ok' | 'no' | 'unverified' | 'none';
/**
 * Can this technique be fished without a patent at this lake?
 * 'none' = no free angling for adults at this lake at all (or not found in the official texts).
 */
export function freeVerdict(lakeId: string | null | undefined, freeAllowed: boolean | null | undefined, tech: Technique): FreeVerdict {
  if (!lakeId || freeAllowed !== true) return 'none';
  const r = FREE_RULES[lakeId];
  if (!r) return 'unverified';
  if (tech.natural === 'deadbait') return r.deadbait === true ? 'ok' : r.deadbait === false ? 'no' : 'unverified';
  if (tech.natural === 'worm') {
    if (r.float && !tech.float) return 'no'; // e.g. Bodensee: only with a fixed float
    return 'ok';
  }
  return r.lures === true ? 'ok' : r.lures === false ? 'no' : 'unverified';
}
