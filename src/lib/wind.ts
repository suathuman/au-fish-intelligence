/** Meteorological convention: direction = where the wind comes FROM, degrees clockwise from north. */

const COMPASS_TR = ['K', 'KKD', 'KD', 'DKD', 'D', 'DGD', 'GD', 'GGD', 'G', 'GGB', 'GB', 'BGB', 'B', 'BKB', 'KB', 'KKB'];
const COMPASS_TR_LONG = [
  'Kuzey', 'Kuzey-kuzeydoğu', 'Kuzeydoğu', 'Doğu-kuzeydoğu', 'Doğu', 'Doğu-güneydoğu', 'Güneydoğu', 'Güney-güneydoğu',
  'Güney', 'Güney-güneybatı', 'Güneybatı', 'Batı-güneybatı', 'Batı', 'Batı-kuzeybatı', 'Kuzeybatı', 'Kuzey-kuzeybatı',
];

export function normalizeDeg(deg: number): number {
  const d = deg % 360;
  return d < 0 ? d + 360 : d;
}

export function compassIndex(deg: number): number {
  return Math.round(normalizeDeg(deg) / 22.5) % 16;
}

export function compassShort(deg: number): string {
  return COMPASS_TR[compassIndex(deg)];
}

export function compassLong(deg: number): string {
  return COMPASS_TR_LONG[compassIndex(deg)];
}

/**
 * Rotation for an arrow glyph that points "up" at 0°, showing where the air is GOING.
 * Wind from north (0°) blows toward south → arrow rotated 180°.
 */
export function arrowRotationDeg(fromDeg: number): number {
  return normalizeDeg(fromDeg + 180);
}

/** Smallest signed angular difference a−b in (−180, 180]. 359 vs 1 → −2. */
export function circularDiff(a: number, b: number): number {
  let d = normalizeDeg(a) - normalizeDeg(b);
  if (d > 180) d -= 360;
  if (d <= -180) d += 360;
  return d;
}

export function circularAbsDiff(a: number, b: number): number {
  return Math.abs(circularDiff(a, b));
}

/** Below this sustained speed (km/h) direction is treated as not meaningful for verification. */
export const CALM_THRESHOLD_KMH = 3.6;

export type WindBand = 'sakin' | 'hafif' | 'orta' | 'kuvvetli' | 'cok-kuvvetli' | 'firtina';

export function windBand(kmh: number): WindBand {
  if (kmh < 6) return 'sakin';
  if (kmh < 15) return 'hafif';
  if (kmh < 25) return 'orta';
  if (kmh < 39) return 'kuvvetli';
  if (kmh < 62) return 'cok-kuvvetli';
  return 'firtina';
}

export const WIND_BAND_TR: Record<WindBand, string> = {
  sakin: 'Sakin',
  hafif: 'Hafif',
  orta: 'Orta',
  kuvvetli: 'Kuvvetli',
  'cok-kuvvetli': 'Çok kuvvetli',
  firtina: 'Fırtına',
};

/** Safety level from gusts (km/h). Thresholds are conservative app heuristics, not official warnings. */
export type SafetyLevel = 'ok' | 'dikkat' | 'tehlike';
export function gustSafety(gustKmh: number | null): SafetyLevel {
  if (gustKmh == null) return 'ok';
  if (gustKmh >= 55) return 'tehlike';
  if (gustKmh >= 40) return 'dikkat';
  return 'ok';
}
