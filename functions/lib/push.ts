/**
 * Push notifications on Cloudflare (D1 only, no account needed):
 *   GET    /api/push                      → { publicKey }  (VAPID key made once and kept in D1)
 *   POST   /api/push {subscription, prefs} → save / update (prefs: storm, daily, lang, name, spot, lat, lng)
 *   POST   /api/push?test=1 {subscription} → test message with the angler's name
 *   DELETE /api/push {endpoint}            → remove
 *   POST   /api/push/run  (GitHub OIDC token or x-cron-secret) → hourly job: storm warning (max every 6 h) + at 19:00 tomorrow's best window
 *          ?force=daily sends tomorrow's summary now (owner test)
 * The hourly call comes from .github/workflows/push.yml (Pages Functions have no cron of their own).
 */
import type { D1 } from './community';
import { J, err, clean } from './community';
import { b64u, newVapid, sendPush, unb64u, type Vapid } from './webpush';
import { buildForecastUrl, parseForecast, isThunder } from '../../src/services/openmeteo';
import { scoreHour } from '../../src/fishing/engine';
import { sunTimes } from '../../src/lib/sun';
import { zurichParts } from '../../src/lib/time';
import { translate, type Lang } from '../../src/i18n/core';
import type { TKey } from '../../src/i18n/tr';

export interface PushEnv { DB?: D1; PUSH_CRON_SECRET?: string; PUSH_SUBJECT?: string; PUSH_REPO?: string; GH_JWKS_URL?: string }

/**
 * Who may start the hourly job: GitHub Actions of this repository, proven by GitHub's signed OIDC token
 * (no shared secret to set up). PUSH_CRON_SECRET still works as an alternative.
 */
const GH_ISS = 'https://token.actions.githubusercontent.com';
export const PUSH_AUD = 'bisszyt-push';
let ghKeys: { at: number; url: string; keys: { kid: string; n: string; e: string }[] } | null = null;
export async function verifyGithubOidc(token: string, repo: string, jwksUrl = GH_ISS + '/.well-known/jwks'): Promise<boolean> {
  const p = token.split('.');
  if (p.length !== 3) return false;
  const dec = (x: string) => JSON.parse(new TextDecoder().decode(unb64u(x))) as Record<string, unknown>;
  const head = dec(p[0]!);
  if (head.alg !== 'RS256') return false;
  if (!ghKeys || ghKeys.url !== jwksUrl || Date.now() - ghKeys.at > 3600e3) {
    const r = await fetch(jwksUrl); if (!r.ok) return false;
    ghKeys = { at: Date.now(), url: jwksUrl, keys: ((await r.json()) as { keys: { kid: string; n: string; e: string }[] }).keys };
  }
  const jwk = ghKeys.keys.find((k) => k.kid === head.kid);
  if (!jwk) return false;
  const key = await crypto.subtle.importKey('jwk', { kty: 'RSA', n: jwk.n, e: jwk.e, alg: 'RS256', ext: true }, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  if (!(await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, unb64u(p[2]!), new TextEncoder().encode(`${p[0]}.${p[1]}`)))) return false;
  const c = dec(p[1]!);
  const t = Date.now() / 1000;
  return c.iss === GH_ISS && c.aud === PUSH_AUD && c.repository === repo && c.ref === 'refs/heads/main'
    && typeof c.job_workflow_ref === 'string' && c.job_workflow_ref.startsWith(`${repo}/.github/workflows/push.yml@`)
    && typeof c.exp === 'number' && c.exp > t && (typeof c.nbf !== 'number' || c.nbf <= t + 60);
}
async function cronAllowed(req: Request, env: PushEnv) {
  if (env.PUSH_CRON_SECRET && req.headers.get('x-cron-secret') === env.PUSH_CRON_SECRET) return true;
  const a = req.headers.get('authorization');
  return !!a?.startsWith('Bearer ') && verifyGithubOidc(a.slice(7), env.PUSH_REPO || 'suathuman/au-fish-intelligence', env.GH_JWKS_URL).catch(() => false);
}

const SCHEMA = [
  'CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS push_subs (id TEXT PRIMARY KEY, endpoint TEXT NOT NULL, p256dh TEXT NOT NULL, auth TEXT NOT NULL, lang TEXT, name TEXT, spot TEXT, lat REAL, lng REAL, storm INTEGER NOT NULL DEFAULT 1, daily INTEGER NOT NULL DEFAULT 1, created INTEGER NOT NULL, last_storm INTEGER, last_daily TEXT)',
];
let ready = false;
const LANGS = ['tr', 'de', 'en', 'fr', 'it', 'es', 'pt', 'sq', 'sh'];
const SP = ['egli', 'zander', 'hecht'] as const;
const SPKEY = { egli: 'sp.Egli', zander: 'sp.Zander', hecht: 'sp.Hecht' } as const;

async function vapid(DB: D1): Promise<Vapid> {
  const row = await DB.prepare("SELECT v FROM kv WHERE k = 'vapid'").first<{ v: string }>();
  if (row) return JSON.parse(row.v) as Vapid;
  const v = await newVapid();
  await DB.prepare("INSERT OR IGNORE INTO kv (k, v) VALUES ('vapid', ?)").bind(JSON.stringify(v)).run();
  const again = await DB.prepare("SELECT v FROM kv WHERE k = 'vapid'").first<{ v: string }>(); // another isolate may have won the race
  return JSON.parse(again!.v) as Vapid;
}
const idOf = async (endpoint: string) => b64u(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(endpoint))).slice(0, 32);
const okEndpoint = (e: unknown): e is string => { try { const u = new URL(String(e)); return (u.protocol === 'https:' || (u.protocol === 'http:' && u.hostname === '127.0.0.1')) && String(e).length < 1000; } catch { return false; } };
const num = (v: unknown, lo: number, hi: number) => (typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi ? v : null);

interface Row { id: string; endpoint: string; p256dh: string; auth: string; lang: string | null; name: string | null; spot: string | null; lat: number | null; lng: number | null; storm: number; daily: number; last_storm: number | null; last_daily: string | null }
const L = (r: Row) => (LANGS.includes(r.lang ?? '') ? r.lang : 'de') as Lang;
const greet = (r: Row, withName: TKey, plain: TKey, p: Record<string, string | number>) => translate(L(r), r.name ? withName : plain, { ...p, name: r.name ?? '' });

async function deliver(DB: D1, v: Vapid, subject: string, r: Row, payload: { title: string; body: string; tag: string }) {
  const s = await sendPush(r, payload, v, subject).catch(() => 0);
  if (s === 404 || s === 410) await DB.prepare('DELETE FROM push_subs WHERE id = ?').bind(r.id).run();
  return s >= 200 && s < 300;
}

export async function push(req: Request, env: PushEnv, path: string[]): Promise<Response> {
  if (!env.DB) return err(503, 'notifications not available on this host yet');
  const DB = env.DB;
  if (!ready) { await DB.batch(SCHEMA.map((q) => DB.prepare(q))); ready = true; }
  const v = await vapid(DB);
  const subject = env.PUSH_SUBJECT || 'mailto:humansuat@gmail.com';
  const m = req.method;
  if (path[1] === 'run') return run(req, env, DB, v, subject);
  if (m === 'GET') return J({ publicKey: v.publicKey });
  const body = (await req.json().catch(() => ({}))) as { subscription?: { endpoint?: string; keys?: { p256dh?: string; auth?: string } }; prefs?: Record<string, unknown>; endpoint?: string };
  if (m === 'DELETE') {
    if (okEndpoint(body.endpoint)) await DB.prepare('DELETE FROM push_subs WHERE id = ?').bind(await idOf(body.endpoint)).run();
    return J({ ok: true });
  }
  if (m !== 'POST') return err(405, 'method');
  const s = body.subscription;
  if (!s || !okEndpoint(s.endpoint) || !s.keys?.p256dh || !s.keys.auth) return err(400, 'subscription missing');
  const id = await idOf(s.endpoint);
  const p = body.prefs;
  if (p) {
    const lang = LANGS.includes(String(p.lang)) ? String(p.lang) : 'de';
    await DB.prepare(`INSERT INTO push_subs (id, endpoint, p256dh, auth, lang, name, spot, lat, lng, storm, daily, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET p256dh = excluded.p256dh, auth = excluded.auth, lang = excluded.lang, name = excluded.name, spot = excluded.spot, lat = excluded.lat, lng = excluded.lng, storm = excluded.storm, daily = excluded.daily`)
      .bind(id, s.endpoint, clean(s.keys.p256dh, 200), clean(s.keys.auth, 100), lang, clean(p.name, 40) || null, clean(p.spot, 80) || null,
        num(p.lat, 45.7, 47.9), num(p.lng, 5.9, 10.6), p.storm === false ? 0 : 1, p.daily === false ? 0 : 1, Date.now()).run();
  }
  if (new URL(req.url).searchParams.get('test')) {
    const r = await DB.prepare('SELECT * FROM push_subs WHERE id = ?').bind(id).first<Row>();
    if (!r) return err(404, 'not subscribed');
    const ok = await deliver(DB, v, subject, r, { title: 'Bisszyt', body: greet(r, 'push.testN', 'push.test', {}), tag: 'test' });
    return J({ ok });
  }
  return J({ ok: true });
}

/** Hourly job. Server-side scores have no water temperature or depth → the message says "about". */
async function run(req: Request, env: PushEnv, DB: D1, v: Vapid, subject: string): Promise<Response> {
  if (!(await cronAllowed(req, env))) return err(401, 'no');
  const subs = (await DB.prepare('SELECT * FROM push_subs WHERE storm = 1 OR daily = 1').all<Row>()).results;
  const now = Date.now();
  const local = zurichParts(now);
  const force = new URL(req.url).searchParams.get('force') === 'daily'; // owner test: send tomorrow's summary now
  const evening = force || local.hour === 19;
  const tomorrow = zurichParts(now + 86400e3).date;
  // one forecast per ~1 km cell; default Au when the app sent no spot
  const groups = new Map<string, Row[]>();
  for (const r of subs) {
    const lat = r.lat ?? 47.2476, lng = r.lng ?? 8.6464;
    const k = `${lat.toFixed(2)},${lng.toFixed(2)}`;
    groups.set(k, [...(groups.get(k) ?? []), r]);
  }
  let sent = 0, failed = 0;
  for (const [k, rows] of groups) {
    const [lat, lng] = k.split(',').map(Number) as [number, number];
    let f;
    try { const res = await fetch(buildForecastUrl(lat, lng, 3)); if (!res.ok) { failed++; continue; } f = parseForecast(await res.json()); } catch { failed++; continue; }
    const next = f.hours.filter((h) => h.t >= now && h.t < now + 12 * 3600e3);
    const danger = next.find((h) => isThunder(h.weatherCode) || (h.windGust ?? 0) >= 55);
    let best: { t: number; score: number; sp: (typeof SP)[number] } | null = null;
    if (evening) {
      const sun = sunTimes(now + 86400e3, lat, lng);
      f.hours.forEach((h, i) => {
        if (zurichParts(h.t).date !== tomorrow) return;
        for (const sp of SP) {
          const s = scoreHour(sp, { hour: h, prevPressure3h: f.hours[i - 3]?.pressure ?? null, prevPressure24h: f.hours[i - 24]?.pressure ?? null, sunrise: sun.sunrise, sunset: sun.sunset, waterTemp: null, waterTrendPerDay: null });
          if (!s.blocked && (!best || s.score > best.score)) best = { t: h.t, score: s.score, sp };
        }
      });
    }
    for (const r of rows) {
      const spot = r.spot || 'Au';
      if (danger && r.storm && (!r.last_storm || now - r.last_storm > 6 * 3600e3)) {
        const what = isThunder(danger.weatherCode) ? translate(L(r), 'push.thunder') : translate(L(r), 'push.gust', { v: danger.windGust?.toFixed(0) ?? '' });
        const hour = String(zurichParts(danger.t).hour).padStart(2, '0');
        if (await deliver(DB, v, subject, r, { title: translate(L(r), 'push.stormTitleS', { spot }), body: greet(r, 'push.stormN', 'push.storm', { what, hour }), tag: 'storm' })) {
          await DB.prepare('UPDATE push_subs SET last_storm = ? WHERE id = ?').bind(now, r.id).run(); sent++;
        }
      }
      const b = best as { t: number; score: number; sp: (typeof SP)[number] } | null;
      if (b && r.daily && (force || r.last_daily !== local.date)) {
        const s = b.score;
        const label = translate(L(r), s >= 80 ? 'score.veryGood' : s >= 70 ? 'score.good' : s >= 55 ? 'score.ok' : 'score.weak');
        const hour = String(zurichParts(b.t).hour).padStart(2, '0');
        if (await deliver(DB, v, subject, r, { title: translate(L(r), 'push.dailyTitleS', { spot }), body: greet(r, 'push.dailyN', 'push.daily', { hour, species: translate(L(r), SPKEY[b.sp]), label, score: s }), tag: 'daily' })) {
          await DB.prepare('UPDATE push_subs SET last_daily = ? WHERE id = ?').bind(local.date, r.id).run(); sent++;
        }
      }
    }
  }
  return J({ subs: subs.length, cells: groups.size, failed, sent });
}
