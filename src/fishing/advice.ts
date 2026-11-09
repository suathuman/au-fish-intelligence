import type { MergedHour } from '../services/openmeteo';
import type { TKey } from '../i18n/tr';
import type { SpeciesId } from './rules';
import { TECHNIQUES, type Technique, type Light, type Group } from './tackle';
import { freeVerdict, type FreeVerdict } from './freeRules';
import { zurichParts } from '../lib/time';

/**
 * HEURISTIC tackle advice for one species at one hour.
 * Every technique for the species is rated against the conditions of that hour — depth within casting reach,
 * water temperature (presentation speed), wind (line control), light and season — and ranked.
 * The best one gets weight, colour, speed and leader; the others are listed with their main reason.
 * These are general angling rules of thumb, not measured data; each effect is listed as a reason.
 */
export type Reason = { key: TKey; vars?: Record<string, string | number>; d: number };

export interface Rated { tech: Technique; fit: number; reasons: Reason[] }

export interface Advice {
  techniqueId: string;
  techKey: TKey;
  weightG: [number, number];
  colourKey: TKey;
  speedKey: TKey;
  leaderKey: TKey;
  reasons: { key: TKey; vars?: Record<string, string | number> }[];
  rodId: string | null; // the angler's own rod that fits, if any
  fit: number;
  natural?: Technique['natural'];
  ranked: Rated[]; // all techniques, best first
  /** techniques left out for this angler, and why */
  excluded: { tech: Technique; why: 'free' | 'unverified' | 'method' }[];
}

/** Who is fishing: patent or not at this lake, which methods, which rods. */
export interface AnglerCtx {
  lakeId?: string | null;
  freeAllowed?: boolean | null;
  permit?: 'patent' | 'free' | null;
  methods?: Group[];
  rods?: { id: string; castMinG?: number; castMaxG?: number }[];
}
/** No method fits this angler (e.g. Zander without patent): the card says so instead of recommending something illegal. */
export interface NoAdvice { none: true; why: 'free' | 'method'; excluded: Advice['excluded']; freeOnly: FreeVerdict }

export interface AdviceInput {
  species: SpeciesId;
  hour: MergedHour;
  isDark: boolean;
  isTwilight: boolean;
  depthNear: number | null;
  waterTemp: number | null;
}

const lightOf = (inp: AdviceInput): Light => {
  if (inp.isDark) return 'dark';
  const cloudy = (inp.hour.cloud ?? 0) >= 80 || (inp.hour.precip ?? 0) >= 0.5;
  return inp.isTwilight || cloudy ? 'low' : 'day';
};

/** Cyprinids take maize, maggots, bread or boilies rather than worms. */
const BAIT_FISH = new Set<SpeciesId>(['karpfen', 'rotauge', 'alet']);
/** Leader per species: steel for pike (teeth), heavy mono/braid for wels and carp, fine line for white fish. */
const LEADER: Record<SpeciesId, TKey> = {
  egli: 'adv.l.fluoroE', zander: 'adv.l.fluoroZ', hecht: 'adv.l.steel', forelle: 'adv.l.fluoroE', felchen: 'adv.l.hegene',
  alet: 'adv.l.fine', rotauge: 'adv.l.fine', karpfen: 'adv.l.carp', wels: 'adv.l.wels', truesche: 'adv.l.mono',
};

/** Rate one technique for the hour (0–100). */
export function rate(tech: Technique, inp: AdviceInput): Rated {
  const r: Reason[] = [];
  const w = inp.hour.windSpeed ?? 0;
  const T = inp.waterTemp;
  const d = inp.depthNear;
  const light = lightOf(inp);
  const month = Number(zurichParts(inp.hour.t).date.slice(5, 7));

  // depth within casting reach
  if (d != null) {
    if (d < tech.minDepth) r.push({ key: 'tk.r.tooShallow', vars: { d: d.toFixed(0), need: tech.minDepth }, d: -30 });
    else if (tech.maxDepth != null && d > tech.maxDepth * 2) r.push({ key: 'tk.r.deepShallowLure', vars: { d: d.toFixed(0) }, d: -8 });
    else if (tech.maxDepth == null && d >= 8 && tech.pace !== 'fast') r.push({ key: 'tk.r.deepGood', vars: { d: d.toFixed(0) }, d: 8 });
  }

  // water temperature → presentation speed
  if (T != null) {
    if (T < 8) {
      if (tech.pace === 'slow') r.push({ key: 'tk.r.coldSlow', vars: { t: T.toFixed(1) }, d: 14 });
      else if (tech.pace === 'fast') r.push({ key: 'tk.r.coldFast', vars: { t: T.toFixed(1) }, d: -20 });
    } else if (T < 12) {
      if (tech.pace === 'slow') r.push({ key: 'tk.r.coolSlow', vars: { t: T.toFixed(1) }, d: 6 });
      else if (tech.pace === 'fast') r.push({ key: 'tk.r.coolFast', vars: { t: T.toFixed(1) }, d: -8 });
    } else if (T >= 16) {
      if (tech.pace === 'fast') r.push({ key: 'tk.r.warmFast', vars: { t: T.toFixed(1) }, d: 10 });
      else if (tech.pace === 'slow') r.push({ key: 'tk.r.warmSlow', vars: { t: T.toFixed(1) }, d: -4 });
    }
  } else r.push({ key: 'tk.r.noTemp', d: 0 });

  // wind → line control
  if (w > tech.windMax) r.push({ key: 'tk.r.windHard', vars: { w: w.toFixed(0) }, d: -18 });
  else if (tech.windOk && w >= 15) r.push({ key: 'tk.r.windGood', vars: { w: w.toFixed(0) }, d: 8 });
  else if (!tech.windOk && tech.pace === 'slow' && w < 8) r.push({ key: 'tk.r.calmFinesse', d: 6 });

  // light
  if (tech.light) {
    if (tech.light[0] === 'dark' && light === 'dark') r.push({ key: 'tk.r.nightMethod', d: 14 });
    else if (tech.light[0] === 'dark' && light === 'day') r.push({ key: 'tk.r.nightOnly', d: -30 });
    else if (!tech.light.includes(light)) r.push({ key: 'tk.r.lightBad', d: -14 });
    else if (light === 'low' && tech.pace !== 'slow') r.push({ key: 'tk.r.lowLight', d: 6 });
  }

  // season
  if (tech.months?.includes(month)) r.push({ key: 'tk.r.season', d: 8 });

  // natural bait: always the bait-fish rule note
  if (tech.natural === 'deadbait') r.push({ key: 'tk.r.baitRule', d: 0 });

  const fit = Math.max(0, Math.min(100, 60 + r.reduce((a, x) => a + x.d, 0)));
  return { tech, fit, reasons: r };
}

export function advise(inp: AdviceInput, who: AnglerCtx = {}): Advice | NoAdvice {
  const excluded: Advice['excluded'] = [];
  const all = TECHNIQUES.filter((t) => t.species.includes(inp.species));
  const usable = all.filter((t) => {
    if (who.permit === 'free') {
      const v = freeVerdict(who.lakeId, who.freeAllowed, t);
      if (v !== 'ok') { excluded.push({ tech: t, why: v === 'unverified' ? 'unverified' : 'free' }); return false; }
    }
    if (who.methods && who.methods.length && !who.methods.includes(t.group)) { excluded.push({ tech: t, why: 'method' }); return false; }
    return true;
  });
  if (!usable.length) return { none: true, why: who.permit === 'free' && excluded.some((e) => e.why !== 'method') ? 'free' : 'method', excluded, freeOnly: who.permit === 'free' ? (all.some((t) => freeVerdict(who.lakeId, who.freeAllowed, t) === 'ok') ? 'ok' : freeVerdict(who.lakeId, who.freeAllowed, all[0]!)) : 'ok' };
  const ranked = usable.map((t) => rate(t, inp)).sort((a, b) => b.fit - a.fit);
  const best = ranked[0]!;
  const tech = best.tech;
  const w = inp.hour.windSpeed ?? 0;
  const reasons: Advice['reasons'] = best.reasons.filter((x) => x.d !== 0 || x.key === 'tk.r.baitRule').map(({ key, vars }) => ({ key, vars }));
  let [lo, hi] = tech.weightG;

  // weight: bottom methods get heavier with depth and wind; floats/dead bait keep their range
  if (!tech.natural) {
    if (inp.depthNear != null && inp.depthNear >= 15 && tech.maxDepth == null) { lo += 4; hi += 6; reasons.push({ key: 'adv.r.deep', vars: { d: inp.depthNear.toFixed(0) } }); }
    if (w > 15) { lo += 3; hi += 4; reasons.push({ key: 'adv.r.wind', vars: { w: w.toFixed(0) } }); }
    if (w < 4) { lo = Math.max(3, lo - 2); hi = Math.max(lo + 2, hi - 3); reasons.push({ key: 'adv.r.calm' }); }
  }

  const light = lightOf(inp);
  let colourKey: TKey = 'adv.c.natural';
  if (tech.natural) colourKey = tech.natural === 'deadbait' ? 'adv.c.deadbait' : BAIT_FISH.has(inp.species) ? 'adv.c.bait' : 'adv.c.worm';
  else if (light === 'dark') { colourKey = 'adv.c.dark'; reasons.push({ key: 'adv.r.dark' }); }
  else if (light === 'low' || w > 15) { colourKey = 'adv.c.bright'; reasons.push({ key: 'adv.r.lowlight' }); }
  else reasons.push({ key: 'adv.r.clear' });

  let speedKey: TKey = 'adv.s.normal';
  if (tech.natural) speedKey = 'adv.s.still';
  else if (inp.waterTemp != null && inp.waterTemp < 10) speedKey = 'adv.s.slow';
  else if (inp.waterTemp != null && inp.waterTemp > 18) speedKey = 'adv.s.fast';

  const leaderKey: TKey = LEADER[inp.species];
  const fits = (r: NonNullable<AnglerCtx['rods']>[number]) => r.castMinG != null && r.castMaxG != null && lo >= r.castMinG - 2 && hi <= r.castMaxG + 2;
  const rod = (who.rods ?? []).find(fits) ?? null;
  return { techniqueId: tech.id, techKey: `tech.${tech.id}` as TKey, weightG: [Math.round(lo), Math.round(hi)], colourKey, speedKey, leaderKey, reasons, rodId: rod?.id ?? null, fit: best.fit, natural: tech.natural, ranked, excluded };
}
