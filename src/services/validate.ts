/**
 * Plausibility rules applied to every value before it is shown or scored.
 * Physically impossible or clearly broken values are replaced by null (never "fixed" or guessed).
 * Shared by the app and by the scheduled server health check.
 */
import type { ParsedForecast } from './openmeteo';
import type { Observation } from './meteoswiss';
import type { LakeSeries } from './alplakes';

export const LIMITS = {
  windKmh: [0, 200], gustKmh: [0, 250], dirDeg: [0, 360], tempC: [-40, 45], precipMm: [0, 150], probPct: [0, 100],
  cloudPct: [0, 100], pressureHpa: [870, 1090], stationPressureHpa: [600, 1090], humidityPct: [0, 100], waterC: [0, 32], levelM: [190, 2000],
} as const;
const inR = (v: number | null | undefined, [lo, hi]: readonly [number, number]) => (v == null || !Number.isFinite(v) || v < lo || v > hi ? null : v);

export interface Check { id: string; ok: boolean; detail: string }

export function cleanForecast(f: ParsedForecast): { data: ParsedForecast; rejected: number } {
  let rejected = 0;
  const c = <T extends number | null>(v: T, r: readonly [number, number]) => { const x = inR(v, r); if (v != null && x == null) rejected++; return x; };
  const hours = f.hours.map((h) => {
    const windSpeed = c(h.windSpeed, LIMITS.windKmh);
    let windGust = c(h.windGust, LIMITS.gustKmh);
    if (windGust != null && windSpeed != null && windGust < windSpeed) { windGust = windSpeed; } // gust can never be below mean wind
    return {
      ...h, windSpeed, windGust, windDir: c(h.windDir, LIMITS.dirDeg), temperature: c(h.temperature, LIMITS.tempC), apparent: c(h.apparent, LIMITS.tempC),
      precip: c(h.precip, LIMITS.precipMm), precipProb: c(h.precipProb, LIMITS.probPct), cloud: c(h.cloud, LIMITS.cloudPct),
      pressure: c(h.pressure, LIMITS.pressureHpa), humidity: c(h.humidity, LIMITS.humidityPct),
    };
  });
  return { data: { ...f, hours }, rejected };
}

export function cleanObservations(obs: Observation[]): Observation[] {
  return obs.map((o) => ({
    ...o, windSpeed: inR(o.windSpeed, LIMITS.windKmh), windGust: inR(o.windGust, LIMITS.gustKmh), windDir: inR(o.windDir, LIMITS.dirDeg),
    temperature: inR(o.temperature, LIMITS.tempC), humidity: inR(o.humidity, LIMITS.humidityPct), pressure: inR(o.pressure, LIMITS.stationPressureHpa),
    precip10: inR(o.precip10, LIMITS.precipMm),
  }));
}

export function cleanLake(s: LakeSeries): LakeSeries {
  return { ...s, points: s.points.map((p) => ({ ...p, temp: inR(p.temp, LIMITS.waterC) })) };
}

/** Health checks for the server monitor and the in-app status page. */
export function checkForecast(f: ParsedForecast | null, now = Date.now()): Check[] {
  if (!f) return [{ id: 'forecast', ok: false, detail: 'no data' }];
  const future = f.hours.filter((h) => h.t >= now);
  const withWind = future.filter((h) => h.windSpeed != null).length;
  const models = f.models.filter((m) => m.available).map((m) => m.model).join(',');
  return [
    { id: 'forecast.horizon', ok: withWind >= 120, detail: `${withWind} future hours with wind` },
    { id: 'forecast.models', ok: f.models.some((m) => m.available), detail: models || 'none' },
    { id: 'forecast.fresh', ok: f.times.length > 0 && Math.abs(f.times[0] - now) < 36 * 3600e3, detail: `first hour ${new Date(f.times[0]).toISOString()}` },
  ];
}
export function checkObservations(o: Observation[] | null, now = Date.now()): Check[] {
  const last = o?.filter((x) => x.windSpeed != null).at(-1);
  if (!last) return [{ id: 'obs', ok: false, detail: 'no valid observation' }];
  const age = (now - last.t) / 60000;
  return [{ id: 'obs.fresh', ok: age <= 40, detail: `last station value ${age.toFixed(0)} min old` }];
}
export function checkLake(s: LakeSeries | null, now = Date.now()): Check[] {
  if (!s) return [{ id: 'lake', ok: false, detail: 'no data' }];
  const valid = s.points.filter((p) => p.temp != null);
  const covers = valid.some((p) => p.t <= now) && valid.some((p) => p.t >= now);
  return [
    { id: 'lake.cover', ok: covers, detail: `${valid.length} model steps, covers now: ${covers}` },
    { id: 'lake.grid', ok: (s.distanceM ?? 0) <= 1500, detail: `nearest model cell ${s.distanceM?.toFixed(0)} m` },
  ];
}
export function checkLevel(level: number | null, time: string | null, now = Date.now()): Check[] {
  if (level == null) return [{ id: 'level', ok: false, detail: 'no data' }];
  const age = time ? (now - Date.parse(time)) / 3600e3 : Infinity;
  return [{ id: 'level.fresh', ok: age <= 6, detail: `${level.toFixed(2)} m, ${age.toFixed(1)} h old` }];
}
/** Cross-check: forecast for the last hour vs WAE measurement (large gaps flag a broken source, not normal forecast error). */
export function crossCheck(f: ParsedForecast | null, o: Observation[] | null): Check[] {
  const last = o?.filter((x) => x.windSpeed != null).at(-1);
  const h = f?.hours.find((x) => Math.abs(x.t - (last?.t ?? 0)) <= 1800e3);
  if (!last || !h || h.windSpeed == null || last.windSpeed == null) return [];
  const d = Math.abs(h.windSpeed - last.windSpeed);
  const td = h.temperature != null && last.temperature != null ? Math.abs(h.temperature - last.temperature) : 0;
  return [{ id: 'cross.windTemp', ok: d <= 30 && td <= 12, detail: `forecast vs station: wind Δ${d.toFixed(0)} km/h, temp Δ${td.toFixed(1)} °C` }];
}
