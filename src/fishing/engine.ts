import type { MergedHour } from '../services/openmeteo';
import { isThunder } from '../services/openmeteo';
import { circularAbsDiff, compassLong, gustSafety } from '../lib/wind';
import { zurichParts, isZurichSummerTime } from '../lib/time';
import { withinFishingHours, type SpeciesId } from './rules';

/**
 * HEURISTIC fishing score 0–100 per species and hour. Not a catch prediction and not calibrated against
 * catch data: it combines general angling knowledge with the data shown. Every factor is listed with its weight.
 */
export interface Factor { key: string; labelTr: string; delta: number; detail: string }
export interface Score { species: SpeciesId; t: number; score: number; blocked: boolean; factors: Factor[] }

export const SPECIES_TR: Record<SpeciesId, string> = { egli: 'Egli', hecht: 'Hecht', zander: 'Zander' };
export const ALL_SPECIES: SpeciesId[] = ['egli', 'zander', 'hecht'];

/** General preferred water-temperature bands (°C) for activity — heuristic. */
export const TEMP_PREF: Record<SpeciesId, [number, number]> = { egli: [10, 22], hecht: [6, 19], zander: [10, 22] };

/** Seasonal activity by Zurich month (1–12), heuristic. Spawning months are flagged. */
const SEASON: Record<SpeciesId, { d: number[]; spawn: number[] }> = {
  egli:   { d: [-6, -5, 0, 4, 6, 4, 0, 2, 8, 10, 8, -2], spawn: [4, 5] },
  zander: { d: [-6, -6, -4, -2, -4, 2, 3, 4, 8, 10, 8, 0], spawn: [4, 5, 6] },
  hecht:  { d: [2, 2, -2, -4, 2, 2, -4, -2, 8, 12, 10, 5], spawn: [3, 4] },
};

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
}

export function scoreHour(species: SpeciesId, inp: ScoreInput): Score {
  const h = inp.hour;
  const f: Factor[] = [];
  let blocked = false;
  const add = (key: string, labelTr: string, delta: number, detail: string) => f.push({ key, labelTr, delta, detail });
  const lp = zurichParts(h.t);

  // ── Hard gates ─────────────────────────────────────────────
  if (isThunder(h.weatherCode)) { blocked = true; add('storm', 'Güvenlik', -100, 'Gök gürültüsü tahmini — karbon olta yıldırım çeker, kıyıdan uzak dur.'); }
  const gs = gustSafety(h.windGust);
  if (gs === 'tehlike') { blocked = true; add('gust', 'Güvenlik', -100, `Hamle ${h.windGust?.toFixed(0)} km/s — tehlikeli.`); }
  else if (gs === 'dikkat') add('gust', 'Hamle', -12, `Hamle ${h.windGust?.toFixed(0)} km/s — atış ve kontrol zor, dikkat.`);
  if (!withinFishingHours(lp.hour, isZurichSummerTime(h.t))) { blocked = true; add('hours', 'Yasal saat', -100, 'Avlanma saatleri dışında (2019 kaynağı, 2026 için doğrulanmadı).'); }

  // ── Season ─────────────────────────────────────────────────
  const month = Number(lp.date.slice(5, 7));
  const se = SEASON[species];
  add('season', 'Mevsim', se.d[month - 1], se.spawn.includes(month) ? 'Yumurtlama dönemi olabilir — balığı yorma, bırakmayı düşün.' : seasonText(se.d[month - 1]));

  // ── Wind speed (per species sweet spot) ─────────────────────
  const w = h.windSpeed;
  if (w == null) add('wind', 'Rüzgar', 0, 'Rüzgar verisi yok.');
  else {
    const [lo, hi] = species === 'zander' ? [8, 24] : species === 'egli' ? [5, 18] : [5, 20];
    if (w < 3.6) add('wind', 'Rüzgar', species === 'zander' ? -6 : species === 'hecht' ? -3 : 0, `Neredeyse durgun (${w.toFixed(0)} km/s) — berrak, sakin suda balık temkinli.`);
    else if (w >= lo && w <= hi) add('wind', 'Rüzgar', 8, `${w.toFixed(0)} km/s — bu tür için iyi aralık (${lo}–${hi}).`);
    else if (w < lo) add('wind', 'Rüzgar', 2, `Hafif (${w.toFixed(0)} km/s).`);
    else if (w <= 30) add('wind', 'Rüzgar', -6, `Kuvvetli (${w.toFixed(0)} km/s) — hafif yemlerde dip teması zor.`);
    else add('wind', 'Rüzgar', -14, `Çok kuvvetli (${w.toFixed(0)} km/s).`);
  }

  // ── Wind direction vs. shore (needs bathymetry) ─────────────
  if (inp.spot?.shoreFacing != null && h.windDir != null && w != null && w >= 3.6) {
    const diff = circularAbsDiff(h.windDir, inp.spot.shoreFacing);
    if (diff <= 60) add('onshore', 'Kıyıya rüzgar', w <= 25 ? (species === 'hecht' ? 3 : 7) : -3, `Rüzgar gölden kıyıya esiyor (${compassLong(h.windDir)}): yem balığı ve bulanık su kıyıya itilir.`);
    else if (diff >= 120) add('onshore', 'Kıyıdan rüzgar', -3, 'Rüzgar kıyıdan göle esiyor: kıyı suyu durgun, yem uzağa sürüklenir.');
    else add('onshore', 'Yan rüzgar', 2, 'Yan rüzgar: hafif akıntı, kontrol edilebilir.');
    if (inp.spot.fetchFor) {
      const fetch = inp.spot.fetchFor(h.windDir);
      if (fetch > 1500 && w >= 12 && diff <= 60) add('waves', 'Dalga', species === 'zander' ? 4 : 0, `Rüzgarın göl üzerinde aldığı yol ~${(fetch / 1000).toFixed(1)} km — kıyıda dalga, bulanık kenar.`);
    }
  } else add('onshore', 'Kıyı yönü', 0, 'Kıyı yönü bilinmiyor (derinlik verisi yok) veya rüzgar sakin.');

  // ── Light ───────────────────────────────────────────────────
  if (inp.sunrise && inp.sunset) {
    const near = Math.min(Math.abs(h.t - inp.sunrise), Math.abs(h.t - inp.sunset)) / 60000;
    const night = h.t < inp.sunrise - 30 * 60e3 || h.t > inp.sunset + 30 * 60e3;
    if (near <= 90) add('light', 'Işık', species === 'zander' ? 16 : 12, 'Şafak / alacakaranlık penceresi — en aktif zaman.');
    else if (night) add('light', 'Işık', species === 'zander' ? 8 : species === 'egli' ? -20 : -15, species === 'zander' ? 'Karanlık — Zander avlanır.' : 'Karanlık — bu tür gözle avlanır, aktivite düşük.');
    else {
      const bright = (h.cloud ?? 50) < 30;
      add('light', 'Işık', bright ? (species === 'zander' ? -8 : -2) : 2, bright ? 'Parlak öğle güneşi — Zander derine çekilir.' : 'Kapalı gündüz — ışık yumuşak.');
    }
  }

  // ── Pressure trend ──────────────────────────────────────────
  if (h.pressure != null && inp.prevPressure3h != null) {
    const d3 = h.pressure - inp.prevPressure3h;
    const d24 = inp.prevPressure24h != null ? h.pressure - inp.prevPressure24h : null;
    if (d3 <= -1.5) add('pressure', 'Basınç', 7, `Düşüyor (${d3.toFixed(1)} hPa/3 sa) — cephe öncesi beslenme.`);
    else if (d3 >= 2) add('pressure', 'Basınç', -7, `Hızlı yükseliyor (+${d3.toFixed(1)} hPa/3 sa) — cephe sonrası durgunluk.`);
    else if (d24 != null && d24 >= 6) add('pressure', 'Basınç', -5, `Son 24 sa +${d24.toFixed(0)} hPa — cephe sonrası.`);
    else if (d24 != null && Math.abs(d24) < 3) add('pressure', 'Basınç', 3, 'Stabil basınç.');
  }

  // ── Water temperature (MODELLED) ────────────────────────────
  if (inp.waterTemp != null) {
    const [lo, hi] = TEMP_PREF[species];
    const t = inp.waterTemp;
    if (t >= lo && t <= hi) add('water', 'Su sıcaklığı', 6, `${t.toFixed(1)} °C (model) — uygun.`);
    else add('water', 'Su sıcaklığı', t < lo ? -6 : -8, `${t.toFixed(1)} °C (model) — tercih aralığı ${lo}–${hi} °C dışında.`);
    if (inp.waterTrendPerDay != null && Math.abs(inp.waterTrendPerDay) >= 0.3) {
      const falling = inp.waterTrendPerDay < 0;
      add('wtrend', 'Su eğilimi', falling && month >= 9 ? (species === 'egli' ? 2 : 4) : falling ? -2 : 2, `${falling ? 'Soğuyor' : 'Isınıyor'} ${inp.waterTrendPerDay.toFixed(1)} °C/gün.`);
    }
  } else add('water', 'Su sıcaklığı', 0, 'Su sıcaklığı verisi yok (göl modeli bu noktayı kapsamıyor olabilir).');

  // ── Clouds / rain ───────────────────────────────────────────
  if (h.cloud != null && h.cloud >= 70) add('cloud', 'Bulut', species === 'hecht' ? 2 : 5, `Kapalı (%${h.cloud.toFixed(0)}).`);
  if (h.precip != null) {
    if (h.precip >= 3) add('rain', 'Yağış', -7, `Yoğun yağış ${h.precip.toFixed(1)} mm/sa.`);
    else if (h.precip >= 0.2) add('rain', 'Yağış', 2, `Hafif yağmur ${h.precip.toFixed(1)} mm/sa — yüzey kırılır.`);
  }

  // ── Structure: depth reachable from shore ───────────────────
  if (inp.spot) {
    const d = inp.spot.maxDepthNear;
    if (d == null) add('depth', 'Derinlik', species === 'hecht' ? 2 : -2, 'Atış mesafesinde ≥5 m ölçülmüş su yok (sığ kıyı veya veri yok).');
    else if (species === 'hecht') add('depth', 'Derinlik', d <= 12 ? 4 : 1, `Atış mesafesinde ~${d.toFixed(0)} m — Hecht kenar/sığ bölgeyi de kullanır.`);
    else add('depth', 'Derinlik', d >= 8 ? 7 : 3, `Atış mesafesinde ~${d.toFixed(0)} m derinlik — drop-off avantajı.`);
  }

  if (inp.extra) f.push(inp.extra);

  // Sum of factors is damped (×0.7) so only genuinely aligned conditions reach the top band.
  const raw = 50 + 0.7 * f.reduce((a, x) => a + (x.delta > -100 ? x.delta : 0), 0);
  return { species, t: h.t, score: blocked ? 0 : Math.max(0, Math.min(100, Math.round(raw))), blocked, factors: f };
}

function seasonText(d: number) {
  if (d >= 8) return 'Mevsim çok iyi (sonbahar beslenmesi).';
  if (d >= 3) return 'Mevsim iyi.';
  if (d <= -4) return 'Mevsim zayıf — balık derin ve yavaş.';
  return 'Mevsim orta.';
}

export function scoreLabelTr(s: number, blocked: boolean): string {
  if (blocked) return 'Uygun değil';
  if (s >= 75) return 'Çok iyi';
  if (s >= 60) return 'İyi';
  if (s >= 45) return 'Orta';
  return 'Zayıf';
}

/** Day summary: mean of the best 3 non-blocked hours. */
export function dayScore(scores: Score[]): { score: number; bestT: number | null } {
  const ok = scores.filter((s) => !s.blocked).sort((a, b) => b.score - a.score);
  if (!ok.length) return { score: 0, bestT: null };
  const top = ok.slice(0, 3);
  return { score: Math.round(top.reduce((a, s) => a + s.score, 0) / top.length), bestT: ok[0].t };
}

export interface WindWindow { start: number; end: number; avgWind: number; maxGust: number; dir: number | null; hours: number }

/** Contiguous comfortable shore-fishing wind windows: 4–20 km/h, gust < 35, no thunder, no heavy rain, legal hour. */
export function windWindows(hours: MergedHour[], minHours = 2): WindWindow[] {
  const ok = (h: MergedHour) => {
    const lp = zurichParts(h.t);
    return h.windSpeed != null && h.windSpeed >= 4 && h.windSpeed <= 20 && (h.windGust ?? 0) < 35 && !isThunder(h.weatherCode) &&
      (h.precip ?? 0) < 2 && withinFishingHours(lp.hour, isZurichSummerTime(h.t));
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
