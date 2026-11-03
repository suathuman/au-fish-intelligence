/**
 * Plain-language ratings for shore anglers. These thresholds are the app's own rules of thumb
 * (HEURISTIC), not official values. One place so the guide page and every screen agree.
 */
import { circularAbsDiff, compassIndex } from './wind';

export type Level = 'iyi' | 'orta' | 'kotu' | 'yok';
export interface Rated { level: Level; label: string }

export const LEVEL_TR: Record<Level, string> = { iyi: 'İyi', orta: 'Orta', kotu: 'Kötü', yok: 'Veri yok' };

const FROM_TR = ['Kuzeyden', 'Kuzey-kuzeydoğudan', 'Kuzeydoğudan', 'Doğu-kuzeydoğudan', 'Doğudan', 'Doğu-güneydoğudan', 'Güneydoğudan', 'Güney-güneydoğudan',
  'Güneyden', 'Güney-güneybatıdan', 'Güneybatıdan', 'Batı-güneybatıdan', 'Batıdan', 'Batı-kuzeybatıdan', 'Kuzeybatıdan', 'Kuzey-kuzeybatıdan'];
export const fromTr = (deg: number) => FROM_TR[compassIndex(deg)];

export const RULES = {
  wind: { iyi: [5, 18], orta: [18, 25], note: '5–18 km/s ideal: su hafif kırışır, balık temkinsiz. 0–4 durgun (berrak suda zor), 25+ dip hissi ve kontrol kaybolur.' },
  gust: { iyi: 30, orta: 40, note: 'Hamle (ani rüzgar) 30 altı rahat, 30–40 dikkat, 40+ kötü, 55+ tehlikeli.' },
  rain: { iyi: 0.5, orta: 2, note: '0.5 mm/sa altı yok gibi, 2 üstü yoğun.' },
  pressure: { note: 'Sabit veya yavaş düşen basınç iyi; 3 saatte 2 hPa+ hızlı yükseliş (cephe sonrası) kötü.' },
};

export function rateWind(kmh: number | null): Rated {
  if (kmh == null) return { level: 'yok', label: 'Veri yok' };
  if (kmh < 4) return { level: 'orta', label: 'Durgun' };
  if (kmh <= RULES.wind.iyi[1]) return { level: 'iyi', label: kmh < 10 ? 'Hafif, ideal' : 'Hafif dalgalı, ideal' };
  if (kmh <= RULES.wind.orta[1]) return { level: 'orta', label: 'Sertçe' };
  return { level: 'kotu', label: 'Çok sert' };
}
export function rateGust(kmh: number | null): Rated {
  if (kmh == null) return { level: 'yok', label: 'Veri yok' };
  if (kmh < RULES.gust.iyi) return { level: 'iyi', label: 'Rahat' };
  if (kmh < RULES.gust.orta) return { level: 'orta', label: 'Dikkat' };
  if (kmh < 55) return { level: 'kotu', label: 'Sert hamle' };
  return { level: 'kotu', label: 'Tehlikeli' };
}
export function rateRain(mm: number | null): Rated {
  if (mm == null) return { level: 'yok', label: 'Veri yok' };
  if (mm < RULES.rain.iyi) return { level: 'iyi', label: mm < 0.1 ? 'Kuru' : 'Çok hafif' };
  if (mm < RULES.rain.orta) return { level: 'orta', label: 'Yağmurlu' };
  return { level: 'kotu', label: 'Yoğun yağmur' };
}
export function ratePressureTrend(d3: number | null): Rated {
  if (d3 == null) return { level: 'yok', label: 'Veri yok' };
  if (d3 <= -1.5) return { level: 'iyi', label: 'Düşüyor (aktif)' };
  if (d3 >= 2) return { level: 'kotu', label: 'Hızlı yükseliyor' };
  return { level: 'iyi', label: 'Sabit' };
}
/** Wind relative to the shore: from the lake side (onshore) is good for shore anglers. */
export function rateWindSide(windFrom: number | null, shoreFacing: number | null): Rated & { text: string } {
  if (windFrom == null || shoreFacing == null) return { level: 'yok', label: '', text: '' };
  const d = circularAbsDiff(windFrom, shoreFacing);
  if (d <= 60) return { level: 'iyi', label: 'Gölden kıyıya', text: 'göl tarafından kıyıya esiyor' };
  if (d >= 120) return { level: 'orta', label: 'Kıyıdan göle', text: 'karadan göle esiyor' };
  return { level: 'iyi', label: 'Yandan', text: 'kıyıya yandan esiyor' };
}

export function scoreLevel(score: number, blocked: boolean): Level {
  if (blocked) return 'yok';
  if (score >= 70) return 'iyi';
  if (score >= 55) return 'orta';
  return 'kotu';
}
export const SCORE_TR = (score: number, blocked: boolean) =>
  blocked ? 'Uygun değil' : score >= 80 ? 'Çok iyi' : score >= 70 ? 'İyi' : score >= 55 ? 'Orta' : 'Zayıf';

export const SLOTS = [
  { id: 'sabah', label: 'Sabah', from: 5, to: 10, icon: '🌅' },
  { id: 'ogle', label: 'Öğle', from: 10, to: 14, icon: '☀️' },
  { id: 'os', label: 'Öğleden sonra', from: 14, to: 18, icon: '🌤' },
  { id: 'aksam', label: 'Akşam', from: 18, to: 22, icon: '🌇' },
] as const;
