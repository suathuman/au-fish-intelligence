/**
 * Data check and forecast verification on Cloudflare (D1), the same content the Netlify functions kept in Blobs:
 *   snapshot(DB)      hourly (from the push run): forecast snapshot for the next 72 h, WAE observations, health result
 *   GET /api/health        → last check; when none is younger than 2 h it is run on the spot (no history needed)
 *   GET /api/verification  → forecast vs. WAE over the last 14 days (needs the stored history; empty at first)
 * Nothing is invented: with no stored snapshots the result list is empty and the counts say so.
 */
import type { D1 } from './community';
import { json, upstream } from '../../netlify/lib/http';
import { buildForecastUrl, parseForecast, type ParsedForecast } from '../../src/services/openmeteo';
import { SMN_URL, parseSmnCsv, type Observation } from '../../src/services/meteoswiss';
import { AU_HARBOR } from '../../src/config/location';
import { checkForecast, checkObservations, checkLake, cleanLake, crossCheck, cleanForecast, cleanObservations, type Check } from '../../src/services/validate';
import { lakePointUrl, parseLakePoint, type LakeSeries } from '../../src/services/alplakes';
import { computeVerification, type FcSnapshot } from '../../src/services/verify';

const SCHEMA = [
  'CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS fc_snaps (k TEXT PRIMARY KEY, issued INTEGER NOT NULL, body TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS wx_obs (t INTEGER PRIMARY KEY, body TEXT NOT NULL)',
];
let ready = false;
async function ensure(DB: D1) { if (ready) return; await DB.batch(SCHEMA.map((q) => DB.prepare(q))); ready = true; }
const KEEP_MS = 15 * 86400e3;

export interface Health { checkedAt: number; ok: boolean; checks: Check[]; errors: { forecast: string | null; obs: string | null; lake: string | null } }

/** Fetch the three sources once and judge them. `lake` is optional (slow upstream): skipped for the on-the-spot check. */
export async function collect(now: number, withLake: boolean): Promise<{ health: Health; fc: ParsedForecast | null; obs: Observation[] | null }> {
  let fc: ParsedForecast | null = null, obs: Observation[] | null = null, lake: LakeSeries | null = null;
  const errors: Health['errors'] = { forecast: null, obs: null, lake: null };
  try { fc = cleanForecast(parseForecast(await (await upstream(buildForecastUrl(AU_HARBOR.lat, AU_HARBOR.lng, 7))).json())).data; } catch (e) { errors.forecast = String(e); }
  try { obs = cleanObservations(parseSmnCsv(await (await upstream(SMN_URL('wae', 'now'))).text())); } catch (e) { errors.obs = String(e); }
  if (withLake) {
    try {
      const start = Math.floor((now - 24 * 3600e3) / 10800e3) * 10800e3;
      lake = cleanLake(parseLakePoint(await (await upstream(lakePointUrl(start, start + 6 * 86400e3, 1, +AU_HARBOR.lat.toFixed(4), +AU_HARBOR.lng.toFixed(4)), 25000)).json()));
    } catch (e) { errors.lake = String(e); }
  }
  const checks: Check[] = [...checkForecast(fc), ...checkObservations(obs), ...(withLake ? checkLake(lake) : []), ...crossCheck(fc, obs)];
  return { health: { checkedAt: now, ok: checks.every((c) => c.ok), checks, errors }, fc, obs };
}

/** Hourly: keep a compact snapshot (wind/gust/direction per model, next 72 h), the observations and the health result. */
export async function snapshot(DB: D1, now = Date.now()): Promise<Health> {
  await ensure(DB);
  const { health, fc, obs } = await collect(now, true);
  if (fc) {
    const body: FcSnapshot = { issuedAt: now, forecast: fc.hours.filter((h) => h.t >= now - 3600e3).slice(0, 72).map((h) => ({ t: h.t, w: h.perModelWind, g: h.perModelGust, d: h.perModelDir })) };
    await DB.prepare('INSERT OR REPLACE INTO fc_snaps (k, issued, body) VALUES (?, ?, ?)').bind(new Date(now).toISOString().slice(0, 13), now, JSON.stringify(body)).run();
  }
  for (const o of (obs ?? []).filter((x) => x.t >= now - 2 * 3600e3 && x.windSpeed != null)) {
    await DB.prepare('INSERT OR REPLACE INTO wx_obs (t, body) VALUES (?, ?)').bind(o.t, JSON.stringify(o)).run();
  }
  await DB.prepare("INSERT INTO kv (k, v) VALUES ('health_latest', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v").bind(JSON.stringify(health)).run();
  await DB.prepare('DELETE FROM fc_snaps WHERE issued < ?').bind(now - KEEP_MS).run();
  await DB.prepare('DELETE FROM wx_obs WHERE t < ?').bind(now - KEEP_MS).run();
  return health;
}

export async function health(env: { DB?: D1 }, now = Date.now()): Promise<Response> {
  let h: Health | null = null;
  if (env.DB) {
    await ensure(env.DB);
    const row = await env.DB.prepare("SELECT v FROM kv WHERE k = 'health_latest'").first<{ v: string }>();
    try { h = row ? JSON.parse(row.v) as Health : null; } catch { h = null; }
  }
  if (!h || now - h.checkedAt > 2 * 3600e3) h = (await collect(now, false)).health; // no stored check: look now (without the slow lake model)
  return json(h, 200, 300);
}

export async function verification(env: { DB?: D1 }, now = Date.now()): Promise<Response> {
  if (!env.DB) return json({ error: 'verification history not available on this host' }, 404, 600);
  await ensure(env.DB);
  const since = now - 14 * 86400e3;
  const parse = <X>(s: string): X | null => { try { return JSON.parse(s) as X; } catch { return null; } };
  const snaps = (await env.DB.prepare('SELECT body FROM fc_snaps WHERE issued >= ? ORDER BY issued').bind(since).all<{ body: string }>()).results.map((r) => parse<FcSnapshot>(r.body)).filter((x): x is FcSnapshot => !!x);
  const obs = (await env.DB.prepare('SELECT body FROM wx_obs WHERE t >= ? ORDER BY t').bind(since).all<{ body: string }>()).results.map((r) => parse<Observation>(r.body)).filter((x): x is Observation => !!x);
  return json({ generatedAt: now, snapshots: snaps.length, observations: obs.length, result: computeVerification(snaps, obs) }, 200, 600);
}
