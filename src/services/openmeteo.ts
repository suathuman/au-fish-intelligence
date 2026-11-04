import { z } from 'zod';

/**
 * Open-Meteo forecast client (pure parsing logic shared by the app and server jobs).
 * Docs verified 2026-11-03: https://open-meteo.com/en/docs/meteoswiss-api , /ecmwf-api
 *  - meteoswiss_icon_ch1: ~1 km, 33 h horizon, updated every 3 h
 *  - meteoswiss_icon_ch2: ~2 km, 120 h horizon, updated every 6 h (identifier verified live 2026-11-03;
 *    if the API rejects/omits it the model is reported UNAVAILABLE at runtime, never invented)
 *  - ecmwf_ifs: IFS HRES 9 km, 15 days; 3-hourly after 90 h; gusts = max over preceding 3 h
 */
export const MODELS = [
  { id: 'meteoswiss_icon_ch1', label: 'ICON-CH1', res: '~1 km', horizonH: 33 },
  { id: 'meteoswiss_icon_ch2', label: 'ICON-CH2', res: '~2 km', horizonH: 120 },
  { id: 'ecmwf_ifs', label: 'ECMWF IFS', res: '~9 km', horizonH: 360 },
] as const;
export type ModelId = (typeof MODELS)[number]['id'];

export const HOURLY_VARS = [
  'temperature_2m',
  'apparent_temperature',
  'relative_humidity_2m',
  'precipitation',
  'precipitation_probability',
  'weather_code',
  'cloud_cover',
  'pressure_msl',
  'wind_speed_10m',
  'wind_direction_10m',
  'wind_gusts_10m',
] as const;
export type HourlyVar = (typeof HOURLY_VARS)[number];

export const OPEN_METEO_BASE = 'https://api.open-meteo.com/v1/forecast';

export function buildForecastUrl(lat: number, lng: number, days = 7, models: readonly string[] = MODELS.map((m) => m.id)): string {
  const p = new URLSearchParams({
    latitude: lat.toFixed(4),
    longitude: lng.toFixed(4),
    hourly: HOURLY_VARS.join(','),
    models: models.join(','),
    forecast_days: String(days),
    wind_speed_unit: 'kmh',
    temperature_unit: 'celsius',
    precipitation_unit: 'mm',
    timeformat: 'unixtime',
    timezone: 'GMT',
  });
  return `${OPEN_METEO_BASE}?${p.toString()}`;
}

const numArr = z.array(z.number().nullable());
export const RawSchema = z.object({
  latitude: z.number(),
  longitude: z.number(),
  elevation: z.number().optional(),
  hourly_units: z.record(z.string()).optional(),
  hourly: z.object({ time: z.array(z.number()) }).catchall(numArr),
});
export type RawForecast = z.infer<typeof RawSchema>;

export interface ModelSeries {
  model: ModelId;
  available: boolean;
  /** number of hours with non-null wind speed */
  coverageH: number;
  values: Partial<Record<HourlyVar, (number | null)[]>>;
}

export interface MergedHour {
  t: number; // UTC epoch ms, start of hour
  temperature: number | null;
  apparent: number | null;
  humidity: number | null;
  precip: number | null;
  precipProb: number | null;
  weatherCode: number | null;
  cloud: number | null;
  pressure: number | null;
  windSpeed: number | null;
  windDir: number | null;
  windGust: number | null;
  /** model that supplied wind/temperature for this hour */
  source: ModelId | null;
  /** spread (max−min) of sustained wind among models with data this hour */
  windSpread: number | null;
  modelsWithData: number;
  perModelWind: Partial<Record<ModelId, number | null>>;
  perModelGust: Partial<Record<ModelId, number | null>>;
  perModelDir: Partial<Record<ModelId, number | null>>;
}

export interface ParsedForecast {
  lat: number;
  lng: number;
  elevation: number | null;
  times: number[];
  models: ModelSeries[];
  hours: MergedHour[];
}

/** Open-Meteo suffixes keys with the model id when several models are requested. */
function seriesFor(raw: RawForecast, v: HourlyVar, model: string, single: boolean): (number | null)[] | undefined {
  const h = raw.hourly as Record<string, unknown>;
  const key = `${v}_${model}`;
  if (Array.isArray(h[key])) return h[key] as (number | null)[];
  if (single && Array.isArray(h[v])) return h[v] as (number | null)[];
  return undefined;
}

const PRECEDING = new Set<string>(['precipitation', 'precipitation_probability', 'wind_gusts_10m']);

export function parseForecast(json: unknown, models: readonly ModelId[] = MODELS.map((m) => m.id)): ParsedForecast {
  const raw = RawSchema.parse(json);
  const times = raw.hourly.time.map((s) => s * 1000);
  const n = times.length;
  const single = models.length === 1;

  const series: ModelSeries[] = models.map((model) => {
    const values: ModelSeries['values'] = {};
    for (const v of HOURLY_VARS) {
      const arr = seriesFor(raw, v, model, single);
      // Open-Meteo: precipitation, its probability and gusts describe the PRECEDING hour (value at t covers t−1h…t).
      // Our hour slot t means t…t+1h, so those series are shifted one step earlier (verified in the Open-Meteo docs 2026-11-04).
      if (arr && arr.length === n) values[v] = PRECEDING.has(v) ? [...arr.slice(1), null] : arr;
    }
    const ws = values.wind_speed_10m ?? [];
    const coverageH = ws.filter((x) => x != null).length;
    return { model, available: coverageH > 0, coverageH, values };
  });

  const pick = (i: number, v: HourlyVar): { val: number | null; model: ModelId | null } => {
    for (const s of series) {
      const x = s.values[v]?.[i];
      if (x != null && Number.isFinite(x)) return { val: x, model: s.model };
    }
    return { val: null, model: null };
  };

  const fromModel = (i: number, v: HourlyVar, m: ModelId | null) => (m ? series.find((s) => s.model === m)!.values[v]?.[i] ?? null : null);
  // Pressure from ONE model for the whole horizon, so a CH1→CH2→ECMWF hand-over never looks like a pressure change.
  const pModel = [...series].filter((s) => s.values.pressure_msl?.some((x) => x != null))
    .sort((a, b) => (b.values.pressure_msl!.filter((x) => x != null).length) - (a.values.pressure_msl!.filter((x) => x != null).length))[0]?.model ?? null;

  const hours: MergedHour[] = times.map((t, i) => {
    const wind = pick(i, 'wind_speed_10m');
    const pr = pick(i, 'precipitation');
    const perModelWind: MergedHour['perModelWind'] = {};
    const perModelGust: MergedHour['perModelGust'] = {};
    const perModelDir: MergedHour['perModelDir'] = {};
    const winds: number[] = [];
    for (const s of series) {
      const w = s.values.wind_speed_10m?.[i] ?? null;
      perModelWind[s.model] = w;
      perModelGust[s.model] = s.values.wind_gusts_10m?.[i] ?? null;
      perModelDir[s.model] = s.values.wind_direction_10m?.[i] ?? null;
      if (w != null) winds.push(w);
    }
    // Keep wind speed, direction and gust from the SAME model so they are internally consistent.
    const src = wind.model;
    const fromSrc = (v: HourlyVar) => (src ? series.find((s) => s.model === src)!.values[v]?.[i] ?? null : null);
    return {
      t,
      temperature: pick(i, 'temperature_2m').val,
      apparent: pick(i, 'apparent_temperature').val,
      humidity: pick(i, 'relative_humidity_2m').val,
      precip: pr.val,
      // probability from the same model as the amount when that model provides it
      precipProb: fromModel(i, 'precipitation_probability', pr.model) ?? pick(i, 'precipitation_probability').val,
      weatherCode: pick(i, 'weather_code').val,
      cloud: pick(i, 'cloud_cover').val,
      pressure: fromModel(i, 'pressure_msl', pModel),
      windSpeed: wind.val,
      windDir: fromSrc('wind_direction_10m'),
      windGust: fromSrc('wind_gusts_10m') ?? pick(i, 'wind_gusts_10m').val,
      source: src,
      windSpread: winds.length >= 2 ? Math.max(...winds) - Math.min(...winds) : null,
      modelsWithData: winds.length,
      perModelWind,
      perModelGust,
      perModelDir,
    };
  });

  return { lat: raw.latitude, lng: raw.longitude, elevation: raw.elevation ?? null, times, models: series, hours };
}

export function modelLabel(id: ModelId | null): string {
  return MODELS.find((m) => m.id === id)?.label ?? '—';
}

/** WMO weather code → Turkish text + simple icon key. */
export function weatherTextTr(code: number | null): { text: string; icon: string } {
  if (code == null) return { text: 'Bilinmiyor', icon: 'na' };
  if (code === 0) return { text: 'Açık', icon: 'clear' };
  if (code <= 2) return { text: 'Parçalı bulutlu', icon: 'partly' };
  if (code === 3) return { text: 'Kapalı', icon: 'cloud' };
  if (code === 45 || code === 48) return { text: 'Sis', icon: 'fog' };
  if (code >= 51 && code <= 57) return { text: 'Çisenti', icon: 'drizzle' };
  if (code >= 61 && code <= 67) return { text: 'Yağmur', icon: 'rain' };
  if (code >= 71 && code <= 77) return { text: 'Kar', icon: 'snow' };
  if (code >= 80 && code <= 82) return { text: 'Sağanak', icon: 'rain' };
  if (code === 85 || code === 86) return { text: 'Kar sağanağı', icon: 'snow' };
  if (code >= 95) return { text: 'Gök gürültülü fırtına', icon: 'storm' };
  return { text: 'Değişken', icon: 'partly' };
}

export const isThunder = (code: number | null) => code != null && code >= 95;

/** WMO weather code → translation key. */
export function weatherKey(code: number | null): 'wx.unknown' | 'wx.clear' | 'wx.partly' | 'wx.cloud' | 'wx.fog' | 'wx.drizzle' | 'wx.rain' | 'wx.snow' | 'wx.showers' | 'wx.snowShowers' | 'wx.storm' | 'wx.variable' {
  if (code == null) return 'wx.unknown';
  if (code === 0) return 'wx.clear';
  if (code <= 2) return 'wx.partly';
  if (code === 3) return 'wx.cloud';
  if (code === 45 || code === 48) return 'wx.fog';
  if (code >= 51 && code <= 57) return 'wx.drizzle';
  if (code >= 61 && code <= 67) return 'wx.rain';
  if (code >= 71 && code <= 77) return 'wx.snow';
  if (code >= 80 && code <= 82) return 'wx.showers';
  if (code === 85 || code === 86) return 'wx.snowShowers';
  if (code >= 95) return 'wx.storm';
  return 'wx.variable';
}
