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
