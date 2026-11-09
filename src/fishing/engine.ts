import type { MergedHour } from '../services/openmeteo';
import { isThunder } from '../services/openmeteo';
import { circularAbsDiff, gustSafety } from '../lib/wind';
import { zurichParts, isZurichSummerTime } from '../lib/time';
import { withinFishingHours, type SpeciesId } from './rules';

/**
 * HEURISTIC fishing score 0–100 per species and hour. Not a catch prediction and not calibrated against
 * catch data: it combines general angling knowledge with the data shown. Every factor is listed with its weight.
 */
import type { TKey } from '../i18n/tr';
/** A scoring factor. Text is a translation key + variables so the UI can render it in any language. */
export interface Factor { key: string; label: TKey; delta: number; detail: TKey; vars?: Record<string, string | number> }
export interface Score { species: SpeciesId; t: number; score: number; blocked: boolean; factors: Factor[] }

export const SPECIES_TR: Record<SpeciesId, string> = {
  egli: 'Egli', hecht: 'Hecht', zander: 'Zander', forelle: 'Forelle', felchen: 'Felchen', alet: 'Alet', rotauge: 'Rotauge', karpfen: 'Karpfen', wels: 'Wels', truesche: 'Trüsche',
};
export const ALL_SPECIES: SpeciesId[] = ['egli', 'zander', 'hecht', 'forelle', 'felchen', 'alet', 'rotauge', 'karpfen', 'wels', 'truesche'];

/**
 * General water-temperature bands (°C) in which a species feeds actively — HEURISTIC (common angling knowledge;
 * cold-water species trout/whitefish/burbot low, carp and wels high). Not measured for any lake.
 */
export const TEMP_PREF: Record<SpeciesId, [number, number]> = {
  egli: [10, 22], hecht: [6, 19], zander: [10, 22], forelle: [6, 16], felchen: [6, 14], alet: [10, 22], rotauge: [10, 22], karpfen: [16, 26], wels: [18, 28], truesche: [2, 10],
};

/** Seasonal activity by Zurich month (1–12), heuristic. Spawning months are flagged. */
const SEASON: Record<SpeciesId, { d: number[]; spawn: number[] }> = {
  egli:   { d: [-6, -5, 0, 4, 6, 4, 0, 2, 8, 10, 8, -2], spawn: [4, 5] },
  zander: { d: [-6, -6, -4, -2, -4, 2, 3, 4, 8, 10, 8, 0], spawn: [4, 5, 6] },
  hecht:  { d: [2, 2, -2, -4, 2, 2, -4, -2, 8, 12, 10, 5], spawn: [3, 4] },
  forelle: { d: [2, 2, 6, 8, 8, 4, 0, -2, 4, 6, 4, 2], spawn: [11, 12] },
  felchen: { d: [-4, -4, -2, 4, 8, 8, 6, 6, 6, 4, 0, -4], spawn: [12] },
  alet:    { d: [-4, -4, 0, 4, 4, 4, 8, 8, 6, 4, 0, -4], spawn: [5, 6] },
  rotauge: { d: [-2, -2, 2, 4, 4, 6, 6, 6, 6, 4, 0, -2], spawn: [4, 5] },
  karpfen: { d: [-10, -10, -4, 2, 4, 6, 10, 10, 6, 0, -6, -10], spawn: [5, 6] },
  wels:    { d: [-12, -12, -8, -2, 4, 6, 12, 12, 6, -2, -8, -12], spawn: [6] },
  truesche: { d: [6, 4, 2, -2, -4, -6, -6, -6, -2, 2, 6, 8], spawn: [1, 2] },
};

/**
 * Light (HEURISTIC): twilight bonus, darkness, bright and dull daylight. Sight hunters (perch, pike, trout) lose at night;
 * zander, wels and burbot are night feeders; whitefish feed by day.
 */
const LIGHT: Record<SpeciesId, { tw: number; night: number; bright: number; soft: number }> = {
  egli: { tw: 12, night: -20, bright: -2, soft: 2 }, hecht: { tw: 12, night: -15, bright: -2, soft: 2 }, zander: { tw: 16, night: 8, bright: -8, soft: 2 },
  forelle: { tw: 12, night: -12, bright: -6, soft: 3 }, felchen: { tw: 4, night: -25, bright: 0, soft: 2 }, alet: { tw: 10, night: -12, bright: -2, soft: 2 },
  rotauge: { tw: 8, night: -12, bright: -2, soft: 2 }, karpfen: { tw: 8, night: 4, bright: -4, soft: 2 }, wels: { tw: 10, night: 12, bright: -8, soft: 0 },
  truesche: { tw: 6, night: 14, bright: -10, soft: 0 },
};
/** Seasonal activity delta for a species in a Zurich month (1–12), and whether it spawns then. */
export const seasonOf = (sp: SpeciesId, month: number) => ({ d: SEASON[sp].d[month - 1]!, spawn: SEASON[sp].spawn.includes(month) });
const NIGHT_HUNTER = new Set<SpeciesId>(['zander', 'wels', 'truesche', 'karpfen']);

export interface SpotContext {
  maxDepthNear: number | null; // m within casting reach
  shoreFacing: number | null; // bearing toward deep water
  fetchFor?: (windFrom: number) => number; // upwind fetch in m
}

export interface ScoreInput {
  hour: MergedHour;
  prevPressure3h: number | null;
  prevPressure24h: number | null;
  sunrise: number | null;
  sunset: number | null;
  waterTemp: number | null;
  waterTrendPerDay: number | null;
  spot?: SpotContext;
  /** optional personal factor learned from the user's own log */
  extra?: Factor | null;
  /** lake-specific legal-hours check; defaults to Zürichsee hours */
  allowed?: (ms: number) => boolean;
  /** lake-specific closed season / protection for this species at an instant */
  closed?: (ms: number) => 'closed' | 'protected' | null;
}

/**
 * HEURISTIC fetch-limited wave height (JONSWAP, Hs = 0.0016·√(gF/U²)·U²/g).
 * The land station (Wädenswil) reads lower than wind over open water, so U is taken
 * as the mean of mean wind and gust. Not measured — no wave data exists for the lake.
 */
export function waveHeightM(windKmh: number, gustKmh: number | null, fetchM: number): number {
  if (!fetchM || fetchM < 200) return 0;
  const u = ((windKmh + (gustKmh ?? windKmh)) / 2) / 3.6;
  if (u < 1) return 0;
  return 0.0016 * Math.sqrt((9.81 * fetchM) / (u * u)) * (u * u) / 9.81;
}

export function scoreHour(species: SpeciesId, inp: ScoreInput): Score {
  const h = inp.hour;
  const f: Factor[] = [];
  let blocked = false;
  const add = (key: string, label: TKey, delta: number, detail: TKey, vars?: Factor['vars']) => f.push({ key, label, delta, detail, vars });
  const lp = zurichParts(h.t);
  const n0 = (x: number) => x.toFixed(0), n1 = (x: number) => x.toFixed(1);

  // Hard gates
  if (isThunder(h.weatherCode)) { blocked = true; add('storm', 'fx.safety', -100, 'fd.storm'); }
  const gs = gustSafety(h.windGust);
  if (gs === 'tehlike') { blocked = true; add('gust', 'fx.safety', -100, 'fd.gustDanger', { v: n0(h.windGust!) }); }
  else if (gs === 'dikkat') add('gust', 'fx.gust', -12, 'fd.gustCare', { v: n0(h.windGust!) });
  else if ((h.windGust ?? 0) >= 22) add('gust', 'fx.gust', -5, 'fd.gustFeel', { v: n0(h.windGust!) });
  // the whole hour must be allowed (sunrise/sunset-based rules end mid-hour)
  if (!(inp.allowed ? inp.allowed(h.t) && inp.allowed(h.t + 3599e3) : withinFishingHours(lp.hour, isZurichSummerTime(h.t)))) { blocked = true; add('hours', 'fx.hours', -100, 'fd.hours'); }

  const cl = inp.closed?.(h.t);
  if (cl) { blocked = true; add('closed', 'fx.closed', -100, cl === 'protected' ? 'fd.protected' : 'fd.closed'); }

  // Season
  const month = Number(lp.date.slice(5, 7));
  const se = SEASON[species];
  const sd = se.d[month - 1];
  add('season', 'fx.season', sd, se.spawn.includes(month) ? 'fd.spawn' : sd >= 8 ? 'fd.season.top' : sd >= 3 ? 'fd.season.good' : sd <= -4 ? 'fd.season.weak' : 'fd.season.mid');

  // Wind speed — owner preference: calm and light wind are best for shore fishing at Au.
  const w = h.windSpeed;
  if (w == null) add('wind', 'fx.wind', 0, 'fd.wind.none');
  else if (w < 4) add('wind', 'fx.wind', 8, 'fd.wind.calm', { v: n0(w) });
  else if (w <= 10) add('wind', 'fx.wind', 7, 'fd.wind.light', { v: n0(w) });
  else if (w <= 15) add('wind', 'fx.wind', 2, 'fd.wind.light', { v: n0(w) });
  else if (w <= 22) add('wind', 'fx.wind', -4, 'fd.wind.fresh', { v: n0(w) });
  else add('wind', 'fx.wind', -14, 'fd.wind.strong', { v: n0(w) });

  // Wind direction vs. shore (from bathymetry) + estimated chop.
  // Lesson from 2026-11-04 (owner: 6 h at Au, onshore NE wind 13–15 km/h, gusts ~26, strong chop, no fish):
  // onshore wind is only a plus while the water stays calm enough to control a light lure.
  // Thresholds (8 / 11 cm estimated) are calibrated on that single report — revisit as more sessions are logged.
  if (inp.spot?.shoreFacing != null && h.windDir != null && w != null && w >= 4) {
    const diff = circularAbsDiff(h.windDir, inp.spot.shoreFacing);
    const fetch = inp.spot.fetchFor ? inp.spot.fetchFor(h.windDir) : 0;
    const hs = diff <= 90 ? waveHeightM(w, h.windGust, fetch) : 0;
    if (hs >= 0.11) add('waves', 'fx.waves', -12, 'fd.waves.high', { cm: n0(hs * 100), km: n1(fetch / 1000) });
    else if (hs >= 0.08) add('waves', 'fx.waves', -6, 'fd.waves', { cm: n0(hs * 100), km: n1(fetch / 1000) });
    if (diff <= 60) hs < 0.08 && w <= 12 ? add('onshore', 'fx.onshore', species === 'hecht' ? 2 : 4, 'fd.onshore') : hs >= 0.08 ? null : add('onshore', 'fx.onshore', 0, 'fd.onshoreNeutral');
    else if (diff >= 120) add('onshore', 'fx.offshore', -2, 'fd.offshore');
    else add('onshore', 'fx.cross', 1, 'fd.cross');
  }

  // Light
  if (inp.sunrise && inp.sunset) {
    const near = Math.min(Math.abs(h.t - inp.sunrise), Math.abs(h.t - inp.sunset)) / 60000;
    const night = h.t < inp.sunrise - 30 * 60e3 || h.t > inp.sunset + 30 * 60e3;
    const L = LIGHT[species];
    if (near <= 90) add('light', 'fx.light', L.tw, 'fd.light.twilight');
    else if (night) add('light', 'fx.light', L.night, species === 'zander' ? 'fd.light.nightZander' : NIGHT_HUNTER.has(species) ? 'fd.light.nightGood' : 'fd.light.night');
    else {
      const bright = (h.cloud ?? 50) < 30;
      bright ? add('light', 'fx.light', L.bright, 'fd.light.bright') : add('light', 'fx.light', L.soft, 'fd.light.soft');
    }
  }

  // Pressure trend
  if (h.pressure != null && inp.prevPressure3h != null) {
    const d3 = h.pressure - inp.prevPressure3h;
    const d24 = inp.prevPressure24h != null ? h.pressure - inp.prevPressure24h : null;
    if (d3 <= -1.5) add('pressure', 'fx.pressure', 7, 'fd.press.falling', { v: n1(d3) });
    else if (d3 >= 2) add('pressure', 'fx.pressure', -7, 'fd.press.rising', { v: n1(d3) });
    else if (d24 != null && d24 >= 6) add('pressure', 'fx.pressure', -5, 'fd.press.post', { v: n0(d24) });
    else if (d24 != null && Math.abs(d24) < 3) add('pressure', 'fx.pressure', 3, 'fd.press.steady');
  }

  // Water temperature (MODELLED)
  if (inp.waterTemp != null) {
    const [lo, hi] = TEMP_PREF[species];
    const t = inp.waterTemp;
    if (t >= lo && t <= hi) add('water', 'fx.water', 6, 'fd.water.ok', { v: n1(t) });
    else add('water', 'fx.water', t < lo ? -6 : -8, 'fd.water.out', { v: n1(t), lo, hi });
    if (inp.waterTrendPerDay != null && Math.abs(inp.waterTrendPerDay) >= 0.3) {
      const falling = inp.waterTrendPerDay < 0;
      add('wtrend', 'fx.wtrend', falling && month >= 9 ? (species === 'egli' ? 2 : 4) : falling ? -2 : 2, falling ? 'fd.wtrend.cool' : 'fd.wtrend.warm', { v: n1(inp.waterTrendPerDay) });
    }
  } else add('water', 'fx.water', 0, 'fd.water.none');

  // Clouds / rain
  if (h.cloud != null && h.cloud >= 70) add('cloud', 'fx.cloud', species === 'hecht' ? 2 : 5, 'fd.cloud', { v: n0(h.cloud) });
  // Light drizzle on a calm day does not hurt the bite, but steady rain costs the angler control and hours on the bank,
  // and showers (WMO 80–82) mean unstable air with sudden gusts. Values in mm per hour.
  const shower = h.weatherCode != null && h.weatherCode >= 80 && h.weatherCode <= 82;
  if (h.precip != null && h.precip >= 0.1) {
    if (h.precip >= 6) add('rain', 'fx.rain', -18, 'fd.rain.heavy', { v: n1(h.precip) });
    else if (h.precip >= 2.5) add('rain', 'fx.rain', -12, 'fd.rain.heavy', { v: n1(h.precip) });
    else if (h.precip >= 1) add('rain', 'fx.rain', -6, 'fd.rain.mod', { v: n1(h.precip) });
    else add('rain', 'fx.rain', shower ? -2 : 0, 'fd.rain.light', { v: n1(h.precip) });
    if (shower) add('shower', 'fx.rain', -4, 'fd.rain.shower');
  } else if ((h.precipProb ?? 0) >= 60) add('rain', 'fx.rain', -2, 'fd.rain.risk', { v: n0(h.precipProb!) });

  // Structure: depth reachable from shore
  if (inp.spot) {
    const d = inp.spot.maxDepthNear;
    if (d == null) add('depth', 'fx.depth', species === 'hecht' || species === 'karpfen' || species === 'alet' ? 2 : -2, 'fd.depth.none');
    else if (species === 'hecht') add('depth', 'fx.depth', d <= 12 ? 4 : 1, 'fd.depth.pike', { v: n0(d) });
    // whitefish are fished deep (hegene over 10–30 m): a shallow shore is a real minus
    else if (species === 'felchen') add('depth', 'fx.depth', d >= 15 ? 6 : d >= 8 ? 0 : -8, 'fd.depth.felchen', { v: n0(d) });
    else if (species === 'karpfen' || species === 'alet' || species === 'rotauge') add('depth', 'fx.depth', d <= 10 ? 4 : 2, 'fd.depth.shallowOk', { v: n0(d) });
    else add('depth', 'fx.depth', d >= 8 ? 7 : 3, 'fd.depth.drop', { v: n0(d) });
  }

  if (inp.extra) f.push(inp.extra);

  // Context factors (season, modelled water temperature, depth at the spot, cloud) are the same on almost every day
  // of a week; uncapped they lifted every calm day into "very good". Their combined plus is capped at +10 so the
  // weather of the day (wind, gusts, waves, rain, light, pressure) decides between good and bad days.
  const CONTEXT = new Set(['season', 'water', 'depth', 'cloud', 'wtrend']);
  const ctxPlus = Math.min(10, f.filter((x) => CONTEXT.has(x.key) && x.delta > 0).reduce((a, x) => a + x.delta, 0));
  const rest = f.filter((x) => !(CONTEXT.has(x.key) && x.delta > 0) && x.delta > -100).reduce((a, x) => a + x.delta, 0);
  // Sum of factors is damped (×0.7) so only genuinely aligned conditions reach the top band.
  const raw = 50 + 0.7 * (ctxPlus + rest);
  return { species, t: h.t, score: blocked ? 0 : Math.max(0, Math.min(100, Math.round(raw))), blocked, factors: f };
}

export function scoreLabelTr(s: number, blocked: boolean): string {
  if (blocked) return 'Uygun değil';
  if (s >= 75) return 'Çok iyi';
  if (s >= 60) return 'İyi';
  if (s >= 45) return 'Orta';
  return 'Zayıf';
}

/**
 * Day summary for an angler: the best short window (top 3 hours) counts most, but a day only rates high if a
 * realistic session (~6 hours) is good too — a day with one bright hour between rain bands is not "very good".
 * Missing hours (blocked: night ban, storm) count as 0 in the 6-hour mean.
 */
export function dayScore(scores: Score[]): { score: number; bestT: number | null } {
  const ok = scores.filter((s) => !s.blocked).sort((a, b) => b.score - a.score);
  if (!ok.length) return { score: 0, bestT: null };
  const mean = (n: number) => ok.slice(0, n).reduce((a, s) => a + s.score, 0) / n;
  // today after the morning only the remaining hours exist: judge those, don't count the hours already gone as 0
  const session = scores.length < 20 ? Math.min(6, ok.length) : 6;
  return { score: Math.round(0.6 * mean(Math.min(3, ok.length)) + 0.4 * mean(session)), bestT: ok[0].t };
}

export interface WindWindow { start: number; end: number; avgWind: number; maxGust: number; dir: number | null; hours: number }

/** Contiguous comfortable shore-fishing wind windows: 0–15 km/h, gust < 30, no thunder, no heavy rain, legal hour. */
export function windWindows(hours: MergedHour[], minHours = 2, allowed?: (ms: number) => boolean): WindWindow[] {
  const ok = (h: MergedHour) => {
    const lp = zurichParts(h.t);
    return h.windSpeed != null && h.windSpeed <= 15 && (h.windGust ?? 0) < 30 && !isThunder(h.weatherCode) &&
      (h.precip ?? 0) < 2 && (allowed ? allowed(h.t) : withinFishingHours(lp.hour, isZurichSummerTime(h.t)));
  };
  const out: WindWindow[] = [];
  let cur: MergedHour[] = [];
  const flush = () => {
    if (cur.length >= minHours) {
      const sx = cur.reduce((a, h) => a + Math.sin(((h.windDir ?? 0) * Math.PI) / 180), 0);
      const cx = cur.reduce((a, h) => a + Math.cos(((h.windDir ?? 0) * Math.PI) / 180), 0);
      out.push({
        start: cur[0].t, end: cur[cur.length - 1].t + 3600e3, hours: cur.length,
        avgWind: cur.reduce((a, h) => a + (h.windSpeed ?? 0), 0) / cur.length,
        maxGust: Math.max(...cur.map((h) => h.windGust ?? 0)),
        dir: cur.every((h) => h.windDir != null) ? (((Math.atan2(sx, cx) * 180) / Math.PI) + 360) % 360 : null,
      });
    }
    cur = [];
  };
  for (const h of hours) (ok(h) ? cur.push(h) : flush());
  flush();
  return out;
}
