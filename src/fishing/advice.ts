import type { MergedHour } from '../services/openmeteo';
import type { TKey } from '../i18n/tr';
import type { SpeciesId } from './rules';
import { TECHNIQUES, RODS, type Technique } from './tackle';

/**
 * HEURISTIC tackle advice for one species at one hour. Adapts the technique, weight and lure colour
 * to depth within casting range, wind, light and water temperature. General angling rules of thumb,
 * not measured data; every adjustment is listed as a reason so users can judge it.
 */
export interface Advice {
  techniqueId: string;
  techKey: TKey;
  weightG: [number, number];
  colourKey: TKey;
  speedKey: TKey;
  leaderKey: TKey;
  reasons: { key: TKey; vars?: Record<string, string | number> }[];
  rodId: string | null; // owner rod that fits, if any
}

export interface AdviceInput {
  species: SpeciesId;
  hour: MergedHour;
  isDark: boolean;
  isTwilight: boolean;
  depthNear: number | null;
  waterTemp: number | null;
}

const pick = (species: SpeciesId, depth: number | null, wind: number): Technique => {
  const list = TECHNIQUES.filter((t) => t.species.includes(species));
  if (species === 'hecht') return list[0];
  if (species === 'zander') return list.find((t) => t.id === ((depth ?? 0) >= 12 || wind > 15 ? 'zander-jig' : 'dropshot'))!;
  // egli
  if ((depth ?? 0) >= 15) return list.find((t) => t.id === 'dropshot')!;
  if (wind > 15) return list.find((t) => t.id === 'carolina')!;
  return list.find((t) => t.id === 'egli-jig')!;
};

export function advise(inp: AdviceInput): Advice {
  const w = inp.hour.windSpeed ?? 0;
  const tech = pick(inp.species, inp.depthNear, w);
  const reasons: Advice['reasons'] = [];
  let [lo, hi] = tech.weightG;

  if (inp.depthNear != null && inp.depthNear >= 15) { lo += 4; hi += 6; reasons.push({ key: 'adv.r.deep', vars: { d: inp.depthNear.toFixed(0) } }); }
  if (w > 15) { lo += 3; hi += 4; reasons.push({ key: 'adv.r.wind', vars: { w: w.toFixed(0) } }); }
  if (w < 4) { lo = Math.max(3, lo - 2); hi = Math.max(lo + 2, hi - 3); reasons.push({ key: 'adv.r.calm' }); }

  const cloudy = (inp.hour.cloud ?? 50) >= 70;
  const rain = (inp.hour.precip ?? 0) >= 0.5;
  let colourKey: TKey = 'adv.c.natural';
  if (inp.isDark) { colourKey = 'adv.c.dark'; reasons.push({ key: 'adv.r.dark' }); }
  else if (inp.isTwilight || cloudy || rain || w > 15) { colourKey = 'adv.c.bright'; reasons.push({ key: 'adv.r.lowlight' }); }
  else reasons.push({ key: 'adv.r.clear' });

  let speedKey: TKey = 'adv.s.normal';
  if (inp.waterTemp != null && inp.waterTemp < 10) { speedKey = 'adv.s.slow'; reasons.push({ key: 'adv.r.cold', vars: { t: inp.waterTemp.toFixed(1) } }); }
  else if (inp.waterTemp != null && inp.waterTemp > 18) { speedKey = 'adv.s.fast'; reasons.push({ key: 'adv.r.warm', vars: { t: inp.waterTemp.toFixed(1) } }); }

  const leaderKey: TKey = inp.species === 'hecht' ? 'adv.l.steel' : inp.species === 'zander' ? 'adv.l.fluoroZ' : 'adv.l.fluoroE';
  const rod = RODS.find((r) => lo >= r.castMinG - 2 && hi <= r.castMaxG + 2 && r.id === tech.rodId) ?? RODS.find((r) => lo >= r.castMinG - 2 && hi <= r.castMaxG + 2) ?? null;
  return { techniqueId: tech.id, techKey: `tech.${tech.id}` as TKey, weightG: [Math.round(lo), Math.round(hi)], colourKey, speedKey, leaderKey, reasons, rodId: rod?.id ?? null };
}
