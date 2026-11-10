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
import { snapshot } from './verify';
import { J, err, clean } from './community';
import { b64u, newVapid, sendPush, unb64u, type Vapid } from './webpush';
import { buildForecastUrl, parseForecast, isThunder } from '../../src/services/openmeteo';
import { scoreHour, ALL_SPECIES, SPECIES_TR } from '../../src/fishing/engine';
import type { SpeciesId } from '../../src/fishing/rules';
import { sunTimes } from '../../src/lib/sun';
import { zurichParts } from '../../src/lib/time';
import { translate, type Lang } from '../../src/i18n/core';
import type { TKey } from '../../src/i18n/tr';
import { hourBin, windBin, dirBin, HOURS, WINDS, DIRS } from '../../src/lib/patterns';
import { pickVariant } from '../../src/i18n/pushVariants';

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
/** Added after launch (ignored when they already exist). */
const MIGRATIONS = ['ALTER TABLE push_subs ADD COLUMN user_id TEXT', 'ALTER TABLE push_subs ADD COLUMN social INTEGER NOT NULL DEFAULT 1', 'ALTER TABLE push_subs ADD COLUMN last_social INTEGER', 'ALTER TABLE push_subs ADD COLUMN social_day TEXT', 'ALTER TABLE push_subs ADD COLUMN social_n INTEGER NOT NULL DEFAULT 0',
  'ALTER TABLE push_subs ADD COLUMN morning INTEGER NOT NULL DEFAULT 1', 'ALTER TABLE push_subs ADD COLUMN last_morn TEXT', 'ALTER TABLE push_subs ADD COLUMN pat TEXT',
  'ALTER TABLE push_subs ADD COLUMN quiet_day TEXT', 'ALTER TABLE push_subs ADD COLUMN quiet_n INTEGER NOT NULL DEFAULT 0', 'ALTER TABLE push_subs ADD COLUMN sps TEXT', 'ALTER TABLE push_subs ADD COLUMN win TEXT'];
let ready = false;
export async function ensurePushSchema(DB: D1) {
  if (ready) return;
  await DB.batch(SCHEMA.map((q) => DB.prepare(q)));
  for (const q of MIGRATIONS) await DB.prepare(q).run().catch(() => undefined);
  ready = true;
}
const LANGS = ['tr', 'de', 'en', 'fr', 'it', 'es', 'pt', 'sq', 'sh'];
const SP = ALL_SPECIES;
const SPKEY = Object.fromEntries(ALL_SPECIES.map((s) => [s, `sp.${SPECIES_TR[s]}`])) as Record<SpeciesId, TKey>;
/** Species the message may talk about: the ones of the angler's lake (sent by the app), else the three predators. */
const DEFAULT_SP: SpeciesId[] = ['egli', 'zander', 'hecht'];
const spsOf = (r: Row): SpeciesId[] => { try { const a = JSON.parse(r.sps ?? 'null') as unknown; return Array.isArray(a) && a.length ? (a as SpeciesId[]) : DEFAULT_SP; } catch { return DEFAULT_SP; } };
/** preferred time slots (patterns.hourBin 0–4) from "Mein Bisszyt"; null = no preference */
export const cleanWin = (x: unknown): string | null => { if (!Array.isArray(x)) return null; const a = [...new Set(x.filter((v): v is number => Number.isInteger(v) && v >= 0 && v <= 4))].sort(); return a.length ? JSON.stringify(a) : null; };
const winOf = (r: Row): number[] => { try { const a = JSON.parse(r.win ?? 'null') as unknown; return Array.isArray(a) ? (a as number[]) : []; } catch { return []; } };
/** Is the hour inside the angler's slots (always true without a preference)? */
export const inWin = (r: Row, t: number) => { const w = winOf(r); return !w.length || w.includes(hourBin(zurichParts(t).hour)); };
export const cleanSps = (x: unknown): string | null => (Array.isArray(x) ? JSON.stringify([...new Set(x.filter((v): v is SpeciesId => typeof v === 'string' && (ALL_SPECIES as string[]).includes(v)))].slice(0, 10)) : null);

async function vapid(DB: D1): Promise<Vapid> {
  const row = await DB.prepare("SELECT v FROM kv WHERE k = 'vapid'").first<{ v: string }>();
  if (row) return JSON.parse(row.v) as Vapid;
  const v = await newVapid();
  await DB.prepare("INSERT OR IGNORE INTO kv (k, v) VALUES ('vapid', ?)").bind(JSON.stringify(v)).run();
  const again = await DB.prepare("SELECT v FROM kv WHERE k = 'vapid'").first<{ v: string }>(); // another isolate may have won the race
  return JSON.parse(again!.v) as Vapid;
}
export const pushId = async (endpoint: string) => b64u(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(endpoint))).slice(0, 32);
const okEndpoint = (e: unknown): e is string => { try { const u = new URL(String(e)); return (u.protocol === 'https:' || (u.protocol === 'http:' && u.hostname === '127.0.0.1')) && String(e).length < 1000; } catch { return false; } };
const num = (v: unknown, lo: number, hi: number) => (typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi ? v : null);

interface Row { id: string; endpoint: string; p256dh: string; auth: string; lang: string | null; name: string | null; spot: string | null; lat: number | null; lng: number | null; storm: number; daily: number; last_storm: number | null; last_daily: string | null; user_id?: string | null; social?: number; last_social?: number | null; social_day?: string | null; social_n?: number; morning?: number; last_morn?: string | null; pat?: string | null; quiet_day?: string | null; quiet_n?: number; sps?: string | null; win?: string | null }
const L = (r: Row) => (LANGS.includes(r.lang ?? '') ? r.lang : 'de') as Lang;
/** With a name: one of a few warm variants (changes per day), else the plain text. */
const greet = (r: Row, withName: TKey, plain: TKey, p: Record<string, string | number>) => {
  const vars = { ...p, name: r.name ?? '' };
  const v = r.name ? pickVariant(L(r), withName, `${r.id}:${zurichParts(Date.now()).date}:${withName}`) : null;
  return v ? v.replace(/\{(\w+)\}/g, (_, n: string) => (vars[n as keyof typeof vars] != null ? String(vars[n as keyof typeof vars]) : `{${n}}`)) : translate(L(r), r.name ? withName : plain, vars);
};

/**
 * Never annoying: at most DAILY_MAX friendly messages per device and day (morning, evening, community together).
 * Storm warnings are about safety and do not count — they have their own 6-hour guard.
 */
export const DAILY_MAX = 2;
const budgetLeft = (r: Row, date: string) => (r.quiet_day === date ? DAILY_MAX - (r.quiet_n ?? 0) : DAILY_MAX);
async function spend(DB: D1, r: Row, date: string) {
  await DB.prepare('UPDATE push_subs SET quiet_n = CASE WHEN quiet_day = ? THEN quiet_n + 1 ELSE 1 END, quiet_day = ? WHERE id = ?').bind(date, date, r.id).run();
  r.quiet_n = r.quiet_day === date ? (r.quiet_n ?? 0) + 1 : 1; r.quiet_day = date;
}

async function deliver(DB: D1, v: Vapid, subject: string, r: Row, payload: { title: string; body: string; tag: string; url?: string }) {
  const s = await sendPush(r, payload, v, subject).catch(() => 0);
  if (s === 404 || s === 410) await DB.prepare('DELETE FROM push_subs WHERE id = ?').bind(r.id).run();
  return s >= 200 && s < 300;
}

export async function push(req: Request, env: PushEnv, path: string[]): Promise<Response> {
  if (!env.DB) return err(503, 'notifications not available on this host yet');
  const DB = env.DB;
  await ensurePushSchema(DB);
  const v = await vapid(DB);
  const subject = env.PUSH_SUBJECT || 'mailto:humansuat@gmail.com';
  const m = req.method;
  if (path[1] === 'run') return run(req, env, DB, v, subject);
  if (m === 'GET') return J({ publicKey: v.publicKey });
  const body = (await req.json().catch(() => ({}))) as { subscription?: { endpoint?: string; keys?: { p256dh?: string; auth?: string } }; prefs?: Record<string, unknown>; endpoint?: string };
  if (m === 'DELETE') {
    if (okEndpoint(body.endpoint)) await DB.prepare('DELETE FROM push_subs WHERE id = ?').bind(await pushId(body.endpoint)).run();
    return J({ ok: true });
  }
  if (m !== 'POST') return err(405, 'method');
  const s = body.subscription;
  if (!s || !okEndpoint(s.endpoint) || !s.keys?.p256dh || !s.keys.auth) return err(400, 'subscription missing');
  const id = await pushId(s.endpoint);
  const p = body.prefs;
  if (p) {
    const lang = LANGS.includes(String(p.lang)) ? String(p.lang) : 'de';
    await DB.prepare(`INSERT INTO push_subs (id, endpoint, p256dh, auth, lang, name, spot, lat, lng, storm, daily, created, social) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET p256dh = excluded.p256dh, auth = excluded.auth, lang = excluded.lang, name = excluded.name, spot = excluded.spot, lat = excluded.lat, lng = excluded.lng, storm = excluded.storm, daily = excluded.daily, social = excluded.social`)
      .bind(id, s.endpoint, clean(s.keys.p256dh, 200), clean(s.keys.auth, 100), lang, clean(p.name, 40) || null, clean(p.spot, 80) || null,
        num(p.lat, 45.7, 47.9), num(p.lng, 5.9, 10.6), p.storm === false ? 0 : 1, p.daily === false ? 0 : 1, Date.now(), p.social === false ? 0 : 1).run();
    await DB.prepare('UPDATE push_subs SET morning = ?, pat = ?, sps = ?, win = ? WHERE id = ?').bind(p.morning === false ? 0 : 1, cleanPat(p.pat), cleanSps(p.sps), cleanWin(p.win), id).run();
  }
  if (new URL(req.url).searchParams.get('test')) {
    const r = await DB.prepare('SELECT * FROM push_subs WHERE id = ?').bind(id).first<Row>();
    if (!r) return err(404, 'not subscribed');
    const ok = await deliver(DB, v, subject, r, { title: 'Bisszyt', body: greet(r, 'push.testN', 'push.test', {}), tag: 'test' });
    return J({ ok });
  }
  return J({ ok: true });
}

/**
 * Community digest (hourly job): one bundled message per account with what is new for it — Petri Heil, comments, replies,
 * new followers, catches of people it follows. Never at night (09–20 h), at most 1 a day, and only while the daily budget (DAILY_MAX, shared with morning/evening) is not used up. Nothing new → nothing sent.
 */
export async function socialDigest(DB: D1, v: Vapid, subject: string, now: number, local: { hour: number; date: string }) {
  if (local.hour < 9 || local.hour > 20) return 0;
  const hasUsers = await DB.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'users'").first();
  if (!hasUsers) return 0;
  const subs = (await DB.prepare(`SELECT s.*, u.name AS u_name, u.seen_activity FROM push_subs s JOIN users u ON u.id = s.user_id
    WHERE s.user_id IS NOT NULL AND s.social = 1 AND (s.last_social IS NULL OR s.last_social < ?) AND (s.social_day IS NULL OR s.social_day != ?) AND (s.quiet_day IS NULL OR s.quiet_day != ? OR s.quiet_n < ?)`)
    .bind(now - 5 * 3600e3, local.date, local.date, DAILY_MAX).all<Row & { u_name: string; seen_activity: number | null }>()).results;
  let sent = 0;
  for (const r of subs) {
    const since = Math.max(r.last_social ?? 0, r.seen_activity ?? 0, now - 2 * 86400e3);
    const uid = r.user_id!;
    const c = await DB.prepare(`SELECT
        (SELECT COUNT(*) FROM likes l JOIN posts p ON p.id = l.post_id WHERE p.user_id = ?1 AND l.user_id != ?1 AND l.created > ?2) AS likes,
        (SELECT COUNT(*) FROM comments c JOIN posts p ON p.id = c.post_id WHERE p.user_id = ?1 AND c.user_id != ?1 AND c.hidden = 0 AND c.created > ?2) AS comments,
        (SELECT COUNT(*) FROM comments c JOIN comments m ON m.id = c.parent_id WHERE m.user_id = ?1 AND c.user_id != ?1 AND c.hidden = 0 AND c.created > ?2) AS replies,
        (SELECT COUNT(*) FROM follows f WHERE f.followee = ?1 AND f.created > ?2) AS follows,
        (SELECT COUNT(*) FROM posts p WHERE p.hidden = 0 AND p.created > ?2 AND p.user_id IN (SELECT followee FROM follows WHERE follower = ?1)) AS posts,
        (SELECT u.name FROM posts p JOIN users u ON u.id = p.user_id WHERE p.hidden = 0 AND p.created > ?2 AND p.user_id IN (SELECT followee FROM follows WHERE follower = ?1) ORDER BY p.created DESC LIMIT 1) AS poster`)
      .bind(uid, since).first<{ likes: number; comments: number; replies: number; follows: number; posts: number; poster: string | null }>();
    if (!c) continue;
    const lang = L(r);
    const parts: string[] = [];
    if (c.likes) parts.push(translate(lang, 'push.s.likes', { n: c.likes }));
    if (c.comments + c.replies) parts.push(translate(lang, 'push.s.comments', { n: c.comments + c.replies }));
    if (c.follows) parts.push(translate(lang, 'push.s.follows', { n: c.follows }));
    if (c.posts && c.poster) parts.push(c.posts === 1 ? translate(lang, 'push.s.post1', { name: c.poster.split(' ')[0] ?? c.poster }) : translate(lang, 'push.s.posts', { n: c.posts }));
    if (!parts.length) continue;
    const first = (r.name || r.u_name || '').split(' ')[0] ?? '';
    if (await deliver(DB, v, subject, r, { title: first ? translate(lang, 'push.s.titleN', { name: first }) : translate(lang, 'push.s.title'), body: parts.join(' · '), tag: 'social', url: '/?open=community' })) {
      await DB.prepare('UPDATE push_subs SET last_social = ?, social_n = CASE WHEN social_day = ? THEN social_n + 1 ELSE 1 END, social_day = ? WHERE id = ?').bind(now, local.date, local.date, r.id).run();
      await spend(DB, r, local.date);
      sent++;
    }
  }
  return sent;
}

interface Pat { sp: string; h: number | null; w: number | null; d: number | null }
/** Only three small numbers per species leave the phone (hour slot, wind bin, direction bin) — never catches or places. */
export function cleanPat(x: unknown): string | null {
  if (!x || typeof x !== 'object') return null;
  const o = x as Record<string, unknown>;
  const n = (v: unknown, hi: number) => (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= hi ? v : null);
  if (typeof o.sp !== 'string' || !Object.values(SPECIES_TR).includes(o.sp)) return null;
  const p: Pat = { sp: o.sp, h: n(o.h, 4), w: n(o.w, 4), d: n(o.d, 7) };
  return [p.h, p.w, p.d].filter((v) => v != null).length >= 2 ? JSON.stringify(p) : null;
}

/**
 * Morning note: "your conditions" when today's best hour for the angler's own pattern species matches ≥ 2 of its bins
 * (and is at least ok, ≥ 55); otherwise only a clearly good day (≥ 70) is worth a message. Nothing worth it → nothing sent.
 */
export function morningNote(r: Row, all: { t: number; score: number; sp: SpeciesId; wind: number | null; dir: number | null }[]): string | null {
  const lang = L(r);
  const mine = spsOf(r);
  const hours = all.filter((h) => mine.includes(h.sp) && inWin(r, h.t));
  const hh = (t: number) => String(zurichParts(t).hour).padStart(2, '0');
  let pat: Pat | null = null;
  try { pat = r.pat ? (JSON.parse(r.pat) as Pat) : null; } catch { pat = null; }
  if (pat) {
    const sp = (Object.entries(SPECIES_TR).find(([, v]) => v === pat!.sp)?.[0] ?? '') as SpeciesId;
    let best: { t: number; score: number; m: string[] } | null = null;
    for (const h of hours) {
      if (h.sp !== sp || h.score < 55) continue;
      const m: string[] = [];
      if (pat.h != null && hourBin(zurichParts(h.t).hour) === pat.h) m.push(translate(lang, HOURS[pat.h]!));
      if (pat.w != null && h.wind != null && windBin(h.wind) === pat.w) m.push(translate(lang, WINDS[pat.w]!));
      if (pat.d != null && h.dir != null && (h.wind ?? 0) >= 4 && dirBin(h.dir) === pat.d) m.push(translate(lang, DIRS[pat.d] as TKey));
      if (m.length >= 2 && (!best || m.length > best.m.length || (m.length === best.m.length && h.score > best.score))) best = { t: h.t, score: h.score, m };
    }
    if (best) return greet(r, 'push.mineN', 'push.mine', { species: translate(lang, SPKEY[sp]), hour: hh(best.t), score: Math.round(best.score / 10), what: best.m.join(', ') });
  }
  const top = hours.reduce<(typeof hours)[number] | null>((a, h) => (!a || h.score > a.score ? h : a), null);
  if (!top || top.score < 70) return null;
  return greet(r, 'push.mornN', 'push.morn', { species: translate(lang, SPKEY[top.sp]), hour: hh(top.t), score: Math.round(top.score / 10) });
}

/** Hourly job (GitHub Actions; app traffic as a backup, see maybeRun). */
async function run(req: Request, env: PushEnv, DB: D1, v: Vapid, subject: string): Promise<Response> {
  if (!(await cronAllowed(req, env))) return err(401, 'no');
  await DB.prepare("INSERT INTO kv (k, v) VALUES ('push_last_run', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v").bind(String(Date.now())).run();
  await snapshot(DB).catch(() => undefined); // data check + verification history; never blocks the notifications
  return J(await job(DB, v, subject, new URL(req.url).searchParams.get('force')));
}

/**
 * GitHub's scheduled workflows often run only every few hours. So any API request also starts the job in the background
 * when the last run is more than 55 minutes old (claimed atomically in D1, so two requests never run it twice).
 * Every message type has its own once-per-day / per-hours guard, so an extra run can never send a duplicate.
 */
export async function maybeRun(env: PushEnv): Promise<void> {
  if (!env.DB) return;
  const DB = env.DB;
  await ensurePushSchema(DB);
  const now = Date.now();
  await DB.prepare("INSERT OR IGNORE INTO kv (k, v) VALUES ('push_last_run', '0')").run();
  const claimed = (await DB.prepare("UPDATE kv SET v = ? WHERE k = 'push_last_run' AND CAST(v AS INTEGER) < ?").bind(String(now), now - 55 * 60e3).run()) as { meta?: { changes?: number } };
  if (!claimed.meta?.changes) return;
  await snapshot(DB, now).catch(() => undefined); // data check + verification history; never blocks the notifications
  await job(DB, await vapid(DB), env.PUSH_SUBJECT || 'mailto:humansuat@gmail.com', null);
}

/** One run. Server-side scores have no water temperature or depth → the message says "about". */
/** force: 'daily' = evening preview now, 'morning' = morning note now (owner tests). */
async function job(DB: D1, v: Vapid, subject: string, force: string | null) {
  const subs = (await DB.prepare('SELECT * FROM push_subs WHERE storm = 1 OR daily = 1 OR morning = 1').all<Row>()).results;
  const now = Date.now();
  const local = zurichParts(now);
  // evening preview for tomorrow: the first run between 18:00 and 21:59 (runs are not exactly hourly), once a day
  const evening = force === 'daily' || (!force && local.hour >= 18 && local.hour <= 21);
  const tomorrow = zurichParts(now + 86400e3).date;
  // morning note for today: the first run between 06:00 and 10:59, once a day — only when the day is worth it
  const morning = force === 'morning' || (!force && local.hour >= 6 && local.hour <= 10);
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
    const tomorrowHours: { t: number; score: number; sp: SpeciesId }[] = [];
    if (evening) {
      const sun = sunTimes(now + 86400e3, lat, lng);
      f.hours.forEach((h, i) => {
        if (zurichParts(h.t).date !== tomorrow) return;
        for (const sp of SP) {
          const s = scoreHour(sp, { hour: h, prevPressure3h: f.hours[i - 3]?.pressure ?? null, prevPressure24h: f.hours[i - 24]?.pressure ?? null, sunrise: sun.sunrise, sunset: sun.sunset, waterTemp: null, waterTrendPerDay: null });
          if (!s.blocked) tomorrowHours.push({ t: h.t, score: s.score, sp });
        }
      });
    }
    // today's remaining allowed hours, all three species (for the morning note)
    const todayHours: { t: number; score: number; sp: SpeciesId; wind: number | null; dir: number | null }[] = [];
    if (morning) {
      const sun = sunTimes(now, lat, lng);
      f.hours.forEach((h, i) => {
        if (h.t < now || zurichParts(h.t).date !== local.date) return;
        for (const sp of SP) {
          const s = scoreHour(sp, { hour: h, prevPressure3h: f.hours[i - 3]?.pressure ?? null, prevPressure24h: f.hours[i - 24]?.pressure ?? null, sunrise: sun.sunrise, sunset: sun.sunset, waterTemp: null, waterTrendPerDay: null });
          if (!s.blocked) todayHours.push({ t: h.t, score: s.score, sp, wind: h.windSpeed, dir: h.windDir });
        }
      });
    }
    for (const r of rows) {
      const spot = r.spot || 'Au';
      if (morning && r.morning !== 0 && (force === 'morning' || (r.last_morn !== local.date && budgetLeft(r, local.date) > 0)) && todayHours.length) {
        const msg = morningNote(r, todayHours);
        if (msg && await deliver(DB, v, subject, r, { title: translate(L(r), 'push.mornTitleS', { spot }), body: msg, tag: 'morning' })) {
          await DB.prepare('UPDATE push_subs SET last_morn = ? WHERE id = ?').bind(local.date, r.id).run(); await spend(DB, r, local.date); sent++;
        }
      }
      if (danger && r.storm && (!r.last_storm || now - r.last_storm > 6 * 3600e3)) {
        const what = isThunder(danger.weatherCode) ? translate(L(r), 'push.thunder') : translate(L(r), 'push.gust', { v: danger.windGust?.toFixed(0) ?? '' });
        const hour = String(zurichParts(danger.t).hour).padStart(2, '0');
        if (await deliver(DB, v, subject, r, { title: translate(L(r), 'push.stormTitleS', { spot }), body: greet(r, 'push.stormN', 'push.storm', { what, hour }), tag: 'storm' })) {
          await DB.prepare('UPDATE push_subs SET last_storm = ? WHERE id = ?').bind(now, r.id).run(); sent++;
        }
      }
      const mineSp = spsOf(r);
      const b = tomorrowHours.filter((x) => mineSp.includes(x.sp) && inWin(r, x.t)).reduce<{ t: number; score: number; sp: SpeciesId } | null>((a, x) => (!a || x.score > a.score ? x : a), null);
      // evening preview only when tomorrow is at least ok — no "tomorrow is weak" message
      if (b && r.daily && (force === 'daily' || (r.last_daily !== local.date && b.score >= 60 && budgetLeft(r, local.date) > 0))) {
        const s = b.score;
        const label = translate(L(r), s >= 80 ? 'score.veryGood' : s >= 70 ? 'score.good' : s >= 55 ? 'score.ok' : 'score.weak');
        const hour = String(zurichParts(b.t).hour).padStart(2, '0');
        if (await deliver(DB, v, subject, r, { title: translate(L(r), 'push.dailyTitleS', { spot }), body: greet(r, 'push.dailyN', 'push.daily', { hour, species: translate(L(r), SPKEY[b.sp]), label, score: Math.round(s / 10) }), tag: 'daily' })) {
          await DB.prepare('UPDATE push_subs SET last_daily = ? WHERE id = ?').bind(local.date, r.id).run(); await spend(DB, r, local.date); sent++;
        }
      }
    }
  }
  const social = await socialDigest(DB, v, subject, now, local);
  return { subs: subs.length, cells: groups.size, failed, sent, social };
}

/** A direct-message notice to one account (all of its phones with community notices on). Respects the daily quiet budget. */
export async function notifyUser(DB: D1, subject: string, userId: string, payload: { title: string; body: string; tag: string; url?: string }) {
  await ensurePushSchema(DB);
  const v = await vapid(DB);
  const subs = (await DB.prepare('SELECT * FROM push_subs WHERE user_id = ? AND social = 1').bind(userId).all<Row>()).results;
  for (const r of subs) await deliver(DB, v, subject, r, payload).catch(() => undefined);
}
