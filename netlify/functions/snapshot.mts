import { getStore } from '@netlify/blobs';
import { buildForecastUrl, parseForecast } from '../../src/services/openmeteo';
import { SMN_URL, parseSmnCsv } from '../../src/services/meteoswiss';
import { AU_HARBOR } from '../../src/config/location';
import { upstream } from '../lib/http';

/**
 * Scheduled hourly: stores (1) a compact forecast snapshot for verification and (2) the WAE observations.
 * Forecast snapshot keeps only wind/gust/dir per model for the next 72 h to stay small.
 */
export default async () => {
  const store = getStore('verification');
  const issuedAt = Date.now();
  const key = new Date(issuedAt).toISOString().slice(0, 13);
  const out: Record<string, unknown> = { issuedAt };
  try {
    const f = parseForecast(await (await upstream(buildForecastUrl(AU_HARBOR.lat, AU_HARBOR.lng, 3))).json());
    out.forecast = f.hours.filter((h) => h.t >= issuedAt - 3600e3).slice(0, 72).map((h) => ({
      t: h.t, w: h.perModelWind, g: h.perModelGust, d: h.perModelDir, temp: h.temperature,
    }));
  } catch (e) {
    out.forecastError = String(e);
  }
  try {
    const obs = parseSmnCsv(await (await upstream(SMN_URL('wae', 'now'))).text());
    for (const o of obs.filter((o) => o.t >= issuedAt - 2 * 3600e3 && o.windSpeed != null)) {
      await store.setJSON(`obs/${o.t}`, o);
    }
  } catch (e) {
    out.obsError = String(e);
  }
  await store.setJSON(`fc/${key}`, out);
  return new Response('ok');
};

export const config = { schedule: '@hourly' };
