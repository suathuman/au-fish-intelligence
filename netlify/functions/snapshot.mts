import { getStore } from '@netlify/blobs';
import { buildForecastUrl, parseForecast } from '../../src/services/openmeteo';
import { SMN_URL, parseSmnCsv } from '../../src/services/meteoswiss';
import { AU_HARBOR } from '../../src/config/location';
import { upstream } from '../lib/http';
import { withLastGood } from '../lib/cache';
import { checkForecast, checkObservations, checkLake, cleanLake, crossCheck, cleanForecast, cleanObservations, type Check } from '../../src/services/validate';
import type { ParsedForecast } from '../../src/services/openmeteo';
import type { Observation } from '../../src/services/meteoswiss';
import { lakePointUrl, parseLakePoint, type LakeSeries } from '../../src/services/alplakes';

/**
 * Scheduled hourly: stores (1) a compact forecast snapshot for verification and (2) the WAE observations.
 * Forecast snapshot keeps only wind/gust/dir per model for the next 72 h to stay small.
 */
export default async () => {
  const store = getStore('verification');
  const issuedAt = Date.now();
  const key = new Date(issuedAt).toISOString().slice(0, 13);
  const out: Record<string, unknown> = { issuedAt };
  let fcData: ParsedForecast | null = null, obsData: Observation[] | null = null, lakeData: LakeSeries | null = null;
  try {
    const f = cleanForecast(parseForecast(await (await upstream(buildForecastUrl(AU_HARBOR.lat, AU_HARBOR.lng, 7))).json())).data;
    fcData = f;
    out.forecast = f.hours.filter((h) => h.t >= issuedAt - 3600e3).slice(0, 72).map((h) => ({
      t: h.t, w: h.perModelWind, g: h.perModelGust, d: h.perModelDir, temp: h.temperature,
    }));
  } catch (e) {
    out.forecastError = String(e);
  }
  try {
    const obs = cleanObservations(parseSmnCsv(await (await upstream(SMN_URL('wae', 'now'))).text()));
    obsData = obs;
    for (const o of obs.filter((o) => o.t >= issuedAt - 2 * 3600e3 && o.windSpeed != null)) {
      await store.setJSON(`obs/${o.t}`, o);
    }
  } catch (e) {
    out.obsError = String(e);
  }
  // warm the lake-model cache for the main spot so the app never waits on the slow upstream
  try {
    const lat = AU_HARBOR.lat, lng = AU_HARBOR.lng;
    const r = await withLastGood(`lake-${lat.toFixed(3)}-${lng.toFixed(3)}-1`, 50 * 60e3, async () => {
      const start = Math.floor((issuedAt - 24 * 3600e3) / 10800e3) * 10800e3;
      return (await upstream(lakePointUrl(start, start + 6 * 86400e3, 1, +lat.toFixed(4), +lng.toFixed(4)), 25000)).json();
    });
    lakeData = cleanLake(parseLakePoint(r.data)); // also catches upstream format changes
  } catch (e) {
    out.lakeError = String(e);
  }
  await store.setJSON(`fc/${key}`, out);
  const checks: Check[] = [...checkForecast(fcData), ...checkObservations(obsData), ...checkLake(lakeData), ...crossCheck(fcData, obsData)];
  await store.setJSON('health/latest', { checkedAt: issuedAt, ok: checks.every((c) => c.ok), checks, errors: { forecast: out.forecastError ?? null, obs: out.obsError ?? null, lake: out.lakeError ?? null } });
  return new Response('ok');
};

export const config = { schedule: '@hourly' };
