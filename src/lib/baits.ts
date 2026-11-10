/**
 * Bait kinds for "Beste Köder" (per lake and species, from real shared catches and the angler's own Fangbuch).
 * A fixed list so counts can be added up; free text from older entries is mapped by keywords (HEURISTIC, shown as such).
 */
export const BAITS = ['shad', 'twister', 'creature', 'wobbler', 'jerk', 'spinner', 'spoon', 'worm', 'maggot', 'deadbait', 'corn', 'boilie', 'bread', 'nymph'] as const;
export type BaitId = (typeof BAITS)[number];
export const isBait = (x: unknown): x is BaitId => typeof x === 'string' && (BAITS as readonly string[]).includes(x);

/** Keyword → kind, checked in order (first hit wins). German, Swiss German, English, French, Italian, Turkish words. */
const KEYS: [BaitId, RegExp][] = [
  ['twister', /twister|grub|curly/i],
  ['creature', /creature|krebs|craw|hog|kreatur/i],
  ['shad', /gummi|shad|swimbait|jig|soft|v-?tail|lunker|keitech|silikon|silikonski|gufi/i],
  ['jerk', /jerk|glide|pencil|popper|stickbait/i],
  ['wobbler', /wobbler|crank|hardbait|minnow|vobler|rapala/i],
  ['spinner', /spinner|mepps|rotating|leptir|rotativ|cuiller tournante/i],
  ['spoon', /blinker|l[öo]ffel|spoon|cuiller|ondulante|cucchiain|kaşık|kasik/i],
  ['maggot', /made|maden|maggot|asticot|camola|larv/i],
  ['worm', /wurm|würm|tauwurm|worm|ver\b|lombri|solucan|glista/i],
  ['deadbait', /k[öo]derfisch|deadbait|fischfetzen|poisson mort|pesce|ölü balık|olu balik/i],
  ['corn', /mais|corn|maïs|mısır|misir|kukuruz/i],
  ['boilie', /boilie|pellet/i],
  ['bread', /brot|teig|bread|pain|pane|ekmek|hljeb/i],
  ['nymph', /hegene|nymph|nymphe|fliege|fly|mouche/i],
];

/** Kind of bait from a free-text entry and/or the technique id (e.g. "e-dropshot" → shad). */
export function baitOf(text?: string | null, technique?: string | null): BaitId | null {
  const s = `${text ?? ''}`.trim();
  if (s) for (const [k, re] of KEYS) if (re.test(s)) return k;
  const tq = technique ?? '';
  if (/dropshot|jig|shad|texas|carolina/.test(tq)) return 'shad';
  if (/spinner/.test(tq)) return 'spinner';
  if (/spoon/.test(tq)) return 'spoon';
  if (/wobbler|crank|jerk/.test(tq)) return tq.includes('jerk') ? 'jerk' : 'wobbler';
  if (/deadbait/.test(tq)) return 'deadbait';
  if (/hegene/.test(tq)) return 'nymph';
  if (/pose|grund|feeder/.test(tq)) return 'worm';
  return null;
}

export interface BaitRow { species: string; n: number; baits: { k: BaitId; n: number }[] }

/** Count catches per species and bait kind; species sorted by catches with a known bait, baits by count. */
export function rankBaits(list: { species: string; bait: BaitId | null; count?: number }[]): BaitRow[] {
  const by = new Map<string, Map<BaitId, number>>();
  for (const c of list) {
    if (!c.bait || c.species === 'Yok' || c.species === 'Diğer') continue;
    const m = by.get(c.species) ?? new Map<BaitId, number>();
    m.set(c.bait, (m.get(c.bait) ?? 0) + Math.min(Math.max(1, c.count ?? 1), 5));
    by.set(c.species, m);
  }
  return [...by].map(([species, m]) => {
    const baits = [...m].map(([k, n]) => ({ k, n })).sort((a, b) => b.n - a.n || BAITS.indexOf(a.k) - BAITS.indexOf(b.k));
    return { species, n: baits.reduce((a, b) => a + b.n, 0), baits };
  }).sort((a, b) => b.n - a.n);
}

/**
 * Expert picks per species (HEURISTIC: common Swiss/central-European angling practice, not counted data).
 * w = base weight; m = months (Zurich) when that bait is especially good (+3). Shown as "Faustregel".
 * Checked 10.11.2026 against:
 *  - Zander: soft plastic on a jig head = "die erfolgreichste Zandermethode für Uferangler", wobblers at night
 *    (barsch-alarm.de/news/?p=12546)
 *  - Egli: drop-shot (no-action shads, worms) best after the first cold nights, autumn/winter
 *    (barsch-alarm.de/news/drop-shotten-auf-barsch); underspin/shad in autumn (barsch-alarm.de/news/underspin-power-fuer-den-herbst)
 *  - Seeforelle: silver soft plastics on jig heads, slim wobblers/minnows (barsch-alarm.de community thread "Seeforelle")
 *  - Felchen: anglers fish them with the Hegene (Kanton Schwyz, Felchen brochure, sz.ch)
 *  - Trüsche: fish pieces "Topköder", worm bundles, baitfish; lakes Oct/Nov and Mar/Apr, rivers Nov–Feb
 *    (anglerboard.de "Die Quappe (Lota lota)")
 *  - Alet/Döbel: corn, maggots, worms; small spinners/wobblers; bread at the surface (anglerboard.de "Döbel")
 *  Hecht, Karpfen, Rotauge, Wels: widely agreed practice; not tied to one source here (nicht einzeln verifiziert).
 */
type Pick = { k: BaitId; w: number; m?: number[] };
export const BAIT_GUIDE: Record<string, Pick[]> = {
  egli: [{ k: 'shad', w: 9, m: [9, 10, 11, 12, 1, 2] }, { k: 'worm', w: 8, m: [11, 12, 1, 2] }, { k: 'spinner', w: 6, m: [6, 7, 8, 9] }, { k: 'wobbler', w: 5, m: [6, 7, 8] }, { k: 'maggot', w: 5, m: [12, 1, 2] }, { k: 'twister', w: 5 }],
  hecht: [{ k: 'shad', w: 9, m: [10, 11, 12, 1] }, { k: 'deadbait', w: 8, m: [11, 12, 1, 2] }, { k: 'jerk', w: 7, m: [5, 6, 9, 10] }, { k: 'spinner', w: 6, m: [6, 7, 8] }, { k: 'wobbler', w: 6, m: [5, 6, 9] }, { k: 'spoon', w: 5 }],
  zander: [{ k: 'shad', w: 9 }, { k: 'deadbait', w: 8, m: [11, 12, 1, 2] }, { k: 'wobbler', w: 6, m: [6, 7, 8, 9] }, { k: 'worm', w: 4 }],
  forelle: [{ k: 'spoon', w: 8, m: [3, 4, 5, 9] }, { k: 'wobbler', w: 7, m: [3, 4, 5] }, { k: 'spinner', w: 6 }, { k: 'shad', w: 5, m: [3, 4, 10, 11] }, { k: 'worm', w: 5 }],
  felchen: [{ k: 'nymph', w: 10 }, { k: 'maggot', w: 4 }],
  alet: [{ k: 'maggot', w: 7 }, { k: 'worm', w: 7 }, { k: 'bread', w: 6, m: [6, 7, 8] }, { k: 'spinner', w: 6, m: [6, 7, 8, 9] }, { k: 'corn', w: 6 }],
  rotauge: [{ k: 'maggot', w: 9 }, { k: 'worm', w: 7 }, { k: 'bread', w: 6 }, { k: 'corn', w: 5 }],
  karpfen: [{ k: 'boilie', w: 9 }, { k: 'corn', w: 8 }, { k: 'bread', w: 6, m: [6, 7, 8] }, { k: 'worm', w: 4 }],
  wels: [{ k: 'deadbait', w: 9, m: [6, 7, 8] }, { k: 'shad', w: 7, m: [6, 7, 8, 9] }, { k: 'worm', w: 6 }],
  truesche: [{ k: 'deadbait', w: 9, m: [10, 11, 3, 4] }, { k: 'worm', w: 8, m: [10, 11, 12, 1, 2, 3, 4] }],
};
/** The species' bait picks ranked for this month. */
export const picksFor = (sp: string, month: number): BaitId[] =>
  (BAIT_GUIDE[sp] ?? []).map((p) => ({ k: p.k, s: p.w + (p.m?.includes(month) ? 3 : 0) })).sort((a, b) => b.s - a.s).map((p) => p.k);
