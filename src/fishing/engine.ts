import type { MergedHour } from '../services/openmeteo';
import { isThunder } from '../services/openmeteo';
import { gustSafety } from '../lib/wind';
import { zurichParts, isZurichSummerTime } from '../lib/time';
import { withinFishingHours, type SpeciesId } from './rules';

/**
 * HEURISTIC fishing score 0–100 per species and hour. Not a catch prediction:
 * every factor is listed with its contribution so the user can judge it.
 */
export interface Factor {
  key: string;
  labelTr: string;
  delta: number;
  detail: string;
}
export interface Score {
  species: SpeciesId;
  t: number;
  score: number;
  blocked: boolean;
  factors: Factor[];
}

export const SPECIES_TR: Record<SpeciesId, string> = { egli: 'Egli', hecht: 'Hecht', zander: 'Zander' };

/** Rough preferred water-temperature bands (°C) from general literature — heuristic. */
const TEMP_PREF: Record<SpeciesId, [number, number]> = { egli: [12, 22], hecht: [8, 20], zander: [10, 22] };

export interface ScoreInput {
  hour: MergedHour;
  prevPressure: number | null; // pressure 3 h earlier
  sunrise: number | null;
  sunset: number | null;
  waterTemp: number | null;
}

export function scoreHour(species: SpeciesId, inp: ScoreInput): Score {
  const { hour: h } = inp;
  const f: Factor[] = [];
  let blocked = false;
  const add = (key: string, labelTr: string, delta: number, detail: string) => f.push({ key, labelTr, delta, detail });

  // Safety & legality gates
  if (isThunder(h.weatherCode)) {
    blocked = true;
    add('storm', 'Güvenlik', -100, 'Gök gürültüsü tahmini — karbon olta paratoner gibidir, balığa çıkma.');
  }
  const gs = gustSafety(h.windGust);
  if (gs === 'tehlike') {
    blocked = true;
    add('gust', 'Güvenlik', -100, `Hamle ${h.windGust?.toFixed(0)} km/s — tehlikeli.`);
  } else if (gs === 'dikkat') add('gust', 'Hamle', -20, `Hamle ${h.windGust?.toFixed(0)} km/s — dikkat.`);

  const lp = zurichParts(h.t);
  if (!withinFishingHours(lp.hour, isZurichSummerTime(h.t))) {
    blocked = true;
    add('hours', 'Yasal saat', -100, 'Avlanma saatleri dışında (kaynak 2019, doğrulanmadı).');
  }

  // Wind comfort / activity
  const w = h.windSpeed;
  if (w == null) add('wind', 'Rüzgar', 0, 'Rüzgar verisi yok.');
  else if (w < 4) add('wind', 'Rüzgar', species === 'hecht' ? -5 : 0, 'Durgun su; berrak suda balık temkinli olabilir.');
  else if (w < 15) add('wind', 'Rüzgar', 10, 'Hafif dalgalanma — genelde olumlu.');
  else if (w < 25) add('wind', 'Rüzgar', 0, 'Orta rüzgar; hafif jigde dip hissi zorlaşır.');
  else add('wind', 'Rüzgar', -15, 'Kuvvetli rüzgar; kontrol zor.');

  // Light: dawn/dusk window ±90 min
  if (inp.sunrise && inp.sunset) {
    const near = Math.min(Math.abs(h.t - inp.sunrise), Math.abs(h.t - inp.sunset)) / 60000;
    const night = h.t < inp.sunrise || h.t > inp.sunset;
    if (near <= 90) add('light', 'Işık', species === 'zander' ? 20 : 15, 'Şafak/alacakaranlık penceresi.');
    else if (night) add('light', 'Işık', species === 'zander' ? 10 : -10, species === 'zander' ? 'Karanlık — Zander aktif olabilir.' : 'Karanlık.');
    else add('light', 'Işık', 0, 'Gün ortası.');
  }

  // Cloud (overcast helps light-shy Zander and Egli in clear water)
  if (h.cloud != null) {
    if (h.cloud >= 70) add('cloud', 'Bulut', species === 'hecht' ? 3 : 8, `Kapalı (%${h.cloud.toFixed(0)}).`);
    else if (h.cloud <= 20) add('cloud', 'Bulut', species === 'zander' ? -8 : -2, `Açık gökyüzü (%${h.cloud.toFixed(0)}).`);
  }

  // Pressure trend over 3 h
  if (h.pressure != null && inp.prevPressure != null) {
    const d = h.pressure - inp.prevPressure;
    if (d <= -1.5) add('pressure', 'Basınç', 8, `Düşen basınç (${d.toFixed(1)} hPa/3 sa) — cephe öncesi aktivite olabilir.`);
    else if (d >= 1.5) add('pressure', 'Basınç', -5, `Yükselen basınç (+${d.toFixed(1)} hPa/3 sa).`);
  }

  // Water temperature (MODELLED)
  if (inp.waterTemp != null) {
    const [lo, hi] = TEMP_PREF[species];
    const t = inp.waterTemp;
    if (t >= lo && t <= hi) add('water', 'Su sıcaklığı', 8, `${t.toFixed(1)} °C (model) — uygun aralık.`);
    else add('water', 'Su sıcaklığı', -8, `${t.toFixed(1)} °C (model) — tercih aralığı dışında (${lo}–${hi}).`);
  } else add('water', 'Su sıcaklığı', 0, 'Su sıcaklığı verisi yok.');

  if (h.precip != null && h.precip >= 3) add('rain', 'Yağış', -5, `Yoğun yağış ${h.precip.toFixed(1)} mm/sa.`);

  const base = 50;
  const raw = base + f.reduce((a, x) => a + (x.delta > -100 ? x.delta : 0), 0);
  const score = blocked ? 0 : Math.max(0, Math.min(100, Math.round(raw)));
  return { species, t: h.t, score, blocked, factors: f };
}

export function scoreLabelTr(s: number, blocked: boolean): string {
  if (blocked) return 'Uygun değil';
  if (s >= 75) return 'Çok iyi';
  if (s >= 60) return 'İyi';
  if (s >= 45) return 'Orta';
  return 'Zayıf';
}
