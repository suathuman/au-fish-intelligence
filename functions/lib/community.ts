/**
 * Accounts + community posts on Cloudflare (D1 for data, R2 for photos).
 * Everything is off (`/api/auth/config` → enabled:false) until the owner binds DB + a photo store (R2 `MEDIA`, or a second D1 `MEDIA_DB`)
 * and sets GOOGLE_CLIENT_ID or the e-mail sign-in variables.
 *
 * Privacy by design:
 *  - exact coordinates of a catch are never stored, only the place name the angler types or picks;
 *  - phone number is shown to others only when the user switched it on;
 *  - users can delete their account and all posts (also an App Store requirement).
 */

import { LEAGUE_RULES, biggest, leagueTable, monthRange, zurichMonth, type LeaguePost } from './league';
import { billing } from './billing';
import { pushId, ensurePushSchema } from './push';
import { translate, type Lang } from '../../src/i18n/core';
import { isBait } from '../../src/lib/baits';
import { chat } from './chat';

// ---- minimal Cloudflare binding types (no extra dependency) ----
export interface D1Stmt { bind(...v: unknown[]): D1Stmt; first<T = Record<string, unknown>>(): Promise<T | null>; all<T = Record<string, unknown>>(): Promise<{ results: T[] }>; run(): Promise<unknown> }
export interface D1 { prepare(q: string): D1Stmt; batch(s: D1Stmt[]): Promise<unknown> }
export interface R2Obj { body: ReadableStream; httpMetadata?: { contentType?: string } }
export interface R2 { put(k: string, v: ArrayBuffer, o?: { httpMetadata?: { contentType?: string } }): Promise<unknown>; get(k: string): Promise<R2Obj | null>; delete(k: string | string[]): Promise<void> }
export interface Env { DB?: D1; MEDIA?: R2; MEDIA_DB?: D1; ASSETS?: { fetch(r: Request | string): Promise<Response> }; GOOGLE_CLIENT_ID?: string; ADMIN_EMAILS?: string; JWKS_URL?: string; SUPPORT_EMAIL?: string;
  STRIPE_SECRET_KEY?: string; STRIPE_WEBHOOK_SECRET?: string; STRIPE_PRICE_YEARLY?: string; STRIPE_PRICE_MONTHLY?: string; STRIPE_PRICE_SEASON?: string; PAYWALL?: string; APP_URL?: string;
  RESEND_API_KEY?: string; MAIL_FROM?: string; RESEND_URL?: string }

export const J = (body: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra } });
export const err = (status: number, error: string) => J({ error }, status);

export const now = () => Date.now();
/** Today's date in Zürich as YYYY-MM-DD. */
export const zurichDay = (t = now()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Zurich', year: 'numeric', month: '2-digit', day: '2-digit' }).format(t);
const b64url = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b instanceof Uint8Array ? b : new Uint8Array(b)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromB64url = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));
export const rid = (n = 16) => b64url(crypto.getRandomValues(new Uint8Array(n)));
const sha = async (s: string) => b64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
export const clean = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, max) : '');

export const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, google_sub TEXT UNIQUE, email TEXT, name TEXT NOT NULL, photo_key TEXT, phone TEXT, show_phone INTEGER NOT NULL DEFAULT 0, spot TEXT, verified INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL,
  ref_code TEXT UNIQUE, referred_by TEXT, stripe_customer TEXT UNIQUE, sub_status TEXT NOT NULL DEFAULT 'none', sub_plan TEXT, sub_until INTEGER, pay_fp TEXT);
CREATE TABLE IF NOT EXISTS payments (invoice_id TEXT PRIMARY KEY, charge_id TEXT, user_id TEXT NOT NULL, amount_rp INTEGER NOT NULL, fp TEXT, created INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS payments_charge ON payments(charge_id);
CREATE TABLE IF NOT EXISTS gifts (code TEXT PRIMARY KEY, months INTEGER NOT NULL, max_uses INTEGER NOT NULL, uses INTEGER NOT NULL DEFAULT 0, note TEXT, created INTEGER NOT NULL, expires INTEGER);
CREATE TABLE IF NOT EXISTS gift_uses (code TEXT NOT NULL, user_id TEXT NOT NULL, at INTEGER NOT NULL, until INTEGER NOT NULL, PRIMARY KEY (code, user_id));
CREATE TABLE IF NOT EXISTS ledger (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, amount_rp INTEGER NOT NULL, kind TEXT NOT NULL, source TEXT, friend_id TEXT, created INTEGER NOT NULL, available_at INTEGER NOT NULL, UNIQUE (kind, source, user_id));
CREATE INDEX IF NOT EXISTS ledger_user ON ledger(user_id);
CREATE TABLE IF NOT EXISTS orders (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, items TEXT NOT NULL, total_rp INTEGER NOT NULL, address TEXT NOT NULL, status TEXT NOT NULL, created INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL, created INTEGER NOT NULL, expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS posts (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, species TEXT NOT NULL, caught_on TEXT NOT NULL, place TEXT, lake TEXT, img_key TEXT NOT NULL, created INTEGER NOT NULL, hidden INTEGER NOT NULL DEFAULT 0, reports INTEGER NOT NULL DEFAULT 0, caption TEXT, length_cm INTEGER);
CREATE TABLE IF NOT EXISTS likes (post_id TEXT NOT NULL, user_id TEXT NOT NULL, created INTEGER NOT NULL, PRIMARY KEY (post_id, user_id));
CREATE TABLE IF NOT EXISTS comments (id TEXT PRIMARY KEY, post_id TEXT NOT NULL, user_id TEXT NOT NULL, body TEXT NOT NULL, created INTEGER NOT NULL, hidden INTEGER NOT NULL DEFAULT 0, reports INTEGER NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS comments_post ON comments(post_id, created);
CREATE TABLE IF NOT EXISTS comment_reports (comment_id TEXT NOT NULL, user_id TEXT NOT NULL, PRIMARY KEY (comment_id, user_id));
CREATE INDEX IF NOT EXISTS posts_created ON posts(created DESC);
CREATE INDEX IF NOT EXISTS posts_user ON posts(user_id, created DESC);
CREATE TABLE IF NOT EXISTS reports (post_id TEXT NOT NULL, user_id TEXT NOT NULL, created INTEGER NOT NULL, PRIMARY KEY (post_id, user_id));
CREATE TABLE IF NOT EXISTS email_tokens (hash TEXT PRIMARY KEY, email TEXT NOT NULL, name TEXT, ip TEXT, created INTEGER NOT NULL, expires INTEGER NOT NULL, used INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS follows (follower TEXT NOT NULL, followee TEXT NOT NULL, created INTEGER NOT NULL, PRIMARY KEY (follower, followee));
CREATE INDEX IF NOT EXISTS follows_followee ON follows(followee, created DESC);
CREATE TABLE IF NOT EXISTS blocks (blocker TEXT NOT NULL, blocked TEXT NOT NULL, created INTEGER NOT NULL, PRIMARY KEY (blocker, blocked));
CREATE INDEX IF NOT EXISTS likes_created ON likes(created DESC);
`;
/** Columns added after launch: applied once per isolate, "duplicate column" errors are expected and ignored. */
const MIGRATIONS = ['ALTER TABLE users ADD COLUMN gift_until INTEGER', 'ALTER TABLE posts ADD COLUMN kind TEXT', 'ALTER TABLE comments ADD COLUMN parent_id TEXT', 'ALTER TABLE posts ADD COLUMN method TEXT', 'ALTER TABLE posts ADD COLUMN cond TEXT', 'ALTER TABLE users ADD COLUMN terms_at INTEGER', 'ALTER TABLE users ADD COLUMN seen_activity INTEGER', 'ALTER TABLE users ADD COLUMN founder INTEGER', 'ALTER TABLE posts ADD COLUMN bait TEXT', 'ALTER TABLE users ADD COLUMN kit TEXT', 'ALTER TABLE users ADD COLUMN show_email INTEGER', 'ALTER TABLE posts ADD COLUMN weight_g INTEGER'];

/**
 * Minimal word filter (Apple guideline 1.2 asks for filtering of objectionable content). Reports + auto-hide after 3 stay the main tool.
 * Whole words only, case-insensitive; the list is short on purpose (insults that are never fishing talk).
 */
const BAD = ['arschloch', 'hurensohn', 'wichser', 'fotze', 'missgeburt', 'schlampe', 'nigger', 'neger', 'kanake', 'fuck', 'fucking', 'motherfucker', 'cunt', 'faggot', 'retard', 'putain', 'connard', 'salope', 'enculé', 'pute', 'stronzo', 'vaffanculo', 'puttana', 'troia', 'frocio', 'orospu', 'piç', 'siktir', 'amına', 'yarrak', 'pička', 'kurva', 'jebem', 'peder', 'kurwa'];
/** First word of a name, lower-case — what people type after "@". */
export const firstName = (n: string) => (n.trim().split(/\s+/)[0] ?? '').toLowerCase().slice(0, 30);
/** Subscription state the app sees: a paid/trial Stripe subscription wins; else a gift (e.g. 3 months from a code) while it lasts. */
export const subOf = (u: UserRow) => {
  const st = u.sub_status ?? 'none';
  if (st === 'active' || st === 'trial' || st === 'past_due') return { status: st, plan: u.sub_plan ?? null, until: u.sub_until ?? null };
  if ((u.gift_until ?? 0) > now()) return { status: 'gift', plan: null, until: u.gift_until! };
  return { status: st, plan: u.sub_plan ?? null, until: u.sub_until ?? null };
};
/** Public name from a Google account: first name + initial ("Anna Keller" → "Anna K."). Changeable in the profile. */
export const shortName = (n: string) => { const w = n.trim().split(/\s+/).filter(Boolean); return w.length > 1 ? `${w[0]} ${w[w.length - 1]![0]!.toUpperCase()}.` : (w[0] ?? ''); };
export const offensive = (text: string) => { const w = text.toLowerCase().normalize('NFC').split(/[^\p{L}\p{N}]+/u); return w.some((x) => BAD.includes(x)); };

/**
 * Photo store on a second D1 database, used when no R2 bucket is bound (R2 needs a card on file at Cloudflare).
 * D1 limits (developers.cloudflare.com/d1/platform/limits, read 06.11.2026): 2 MB per row, 500 MB per database on Free.
 */
export const D1_MEDIA_MAX = 1_950_000;
export function d1Media(db: D1): R2 {
  let ready = false;
  const init = async () => { if (!ready) { await db.prepare('CREATE TABLE IF NOT EXISTS media (k TEXT PRIMARY KEY, type TEXT NOT NULL, data BLOB NOT NULL, created INTEGER NOT NULL)').run(); ready = true; } };
  return {
    async put(k, v, o) {
      if (v.byteLength > D1_MEDIA_MAX) throw new Error('photo too large');
      await init();
      await db.prepare('INSERT OR REPLACE INTO media (k, type, data, created) VALUES (?, ?, ?, ?)').bind(k, o?.httpMetadata?.contentType ?? 'image/jpeg', v, Date.now()).run();
    },
    async get(k) {
      await init();
      const r = await db.prepare('SELECT type, data FROM media WHERE k = ?').bind(k).first<{ type: string; data: ArrayBuffer | number[] }>();
      if (!r) return null;
      const bytes = r.data instanceof ArrayBuffer ? new Uint8Array(r.data) : Uint8Array.from(r.data as number[]);
      return { body: new Response(bytes).body!, httpMetadata: { contentType: r.type } };
    },
    async delete(k) {
      await init();
      const ks = Array.isArray(k) ? k : [k];
      for (const x of ks) await db.prepare('DELETE FROM media WHERE k = ?').bind(x).run();
    },
  };
}

/** The developer's launch catches (dates as he stated them; month only where he gave no day). `order` keeps them below newer posts. */
const FEATURED = [
  { n: 1, species: 'Hecht', date: '2026-11-03', order: Date.UTC(2026, 10, 3, 12, 0) },
  { n: 2, species: 'Egli', date: '2026-11-03', order: Date.UTC(2026, 10, 3, 11, 59) },
  ...[3, 4, 5, 6, 7, 8, 9].map((n) => ({ n, species: 'Egli', date: '2026-10', order: Date.UTC(2026, 9, 31, 12, 0) - n * 60e3 })),
];

// ---------------- Google ID token ----------------
interface Jwk { kid: string; n: string; e: string; kty: string; alg?: string }
let jwksCache: { at: number; keys: Jwk[] } | null = null;
async function googleKeys(url: string): Promise<Jwk[]> {
  if (jwksCache && now() - jwksCache.at < 3600e3) return jwksCache.keys;
  const r = await fetch(url);
  if (!r.ok) throw new Error('jwks ' + r.status);
  const j = (await r.json()) as { keys: Jwk[] };
  jwksCache = { at: now(), keys: j.keys };
  return j.keys;
}
export const _resetJwks = () => { jwksCache = null; };

export interface GoogleClaims { sub: string; email?: string; email_verified?: boolean; name?: string; aud: string; iss: string; exp: number }
/** Verifies signature (RS256), issuer, audience and expiry of a Google Sign-In credential. */
export async function verifyGoogle(token: string, clientId: string, jwksUrl = 'https://www.googleapis.com/oauth2/v3/certs'): Promise<GoogleClaims> {
  const parts = token.split('.');
  if (parts.length !== 3) throw new Error('bad token');
  const head = JSON.parse(new TextDecoder().decode(fromB64url(parts[0]!))) as { kid?: string; alg?: string };
  if (head.alg !== 'RS256') throw new Error('bad alg');
  const jwk = (await googleKeys(jwksUrl)).find((k) => k.kid === head.kid);
  if (!jwk) throw new Error('unknown key');
  const key = await crypto.subtle.importKey('jwk', { kty: 'RSA', n: jwk.n, e: jwk.e, alg: 'RS256', ext: true }, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, fromB64url(parts[2]!), new TextEncoder().encode(`${parts[0]}.${parts[1]}`));
  if (!ok) throw new Error('bad signature');
  const c = JSON.parse(new TextDecoder().decode(fromB64url(parts[1]!))) as GoogleClaims;
  if (c.iss !== 'accounts.google.com' && c.iss !== 'https://accounts.google.com') throw new Error('bad issuer');
  if (c.aud !== clientId) throw new Error('bad audience');
  if (!c.exp || c.exp * 1000 < now()) throw new Error('expired');
  if (!c.sub) throw new Error('no subject');
  return c;
}

// ---------------- sessions ----------------
const COOKIE = 'af_s';
const SESSION_DAYS = 90;
function tokenFrom(req: Request): string | null {
  const a = req.headers.get('authorization');
  if (a?.startsWith('Bearer ')) return a.slice(7);
  const m = /(?:^|;\s*)af_s=([A-Za-z0-9_-]+)/.exec(req.headers.get('cookie') ?? '');
  return m ? m[1]! : null;
}
const cookie = (tok: string, maxAge: number) => `${COOKIE}=${tok}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;

export interface UserRow { id: string; google_sub: string | null; email: string | null; name: string; photo_key: string | null; phone: string | null; show_phone: number; spot: string | null; verified: number; created: number; terms_at?: number | null; show_email?: number | null; seen_activity?: number | null; gift_until?: number | null;
  ref_code?: string | null; referred_by?: string | null; stripe_customer?: string | null; sub_status?: string; sub_plan?: string | null; sub_until?: number | null; pay_fp?: string | null }
export async function currentUser(env: Env, req: Request): Promise<UserRow | null> {
  const tok = tokenFrom(req);
  if (!tok || !env.DB) return null;
  const s = await env.DB.prepare('SELECT user_id, expires FROM sessions WHERE token_hash = ?').bind(await sha(tok)).first<{ user_id: string; expires: number }>();
  if (!s || s.expires < now()) return null;
  return env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(s.user_id).first<UserRow>();
}
export const isAdmin = (env: Env, u: UserRow | null) => !!u?.email && (env.ADMIN_EMAILS ?? '').toLowerCase().split(',').map((x) => x.trim()).includes(u.email.toLowerCase());
const media = (k: string | null) => (k ? `/api/media/${k}` : null);
const publicUser = (u: UserRow, self = false) => ({
  id: u.id, name: u.name, photo: media(u.photo_key), spot: u.spot, verified: !!u.verified,
  phone: self || u.show_phone ? u.phone : null,
  // e-mail only when he chose to show it (opt-in, like the phone); he always sees his own
  ...(self ? { email: u.email, showPhone: !!u.show_phone, showEmail: !!u.show_email, terms: !!u.terms_at } : u.show_email && u.email ? { email: u.email } : {}),
});

async function startSession(DB: D1, u: UserRow) {
  const tok = rid(32);
  await DB.prepare('INSERT INTO sessions (token_hash, user_id, created, expires) VALUES (?, ?, ?, ?)').bind(await sha(tok), u.id, now(), now() + SESSION_DAYS * 86400e3).run();
  return J({ user: publicUser(u, true), token: tok }, 200, { 'set-cookie': cookie(tok, SESSION_DAYS * 86400) });
}

// ---------------- images ----------------
const IMG_TYPES = ['image/jpeg', 'image/webp', 'image/png'];
const MAX_IMG = 3 * 1024 * 1024;
async function readImage(f: FormDataEntryValue | null, max = MAX_IMG): Promise<{ buf: ArrayBuffer; type: string } | string> {
  if (!f || typeof f === 'string') return 'photo missing';
  const file = f as File;
  if (!IMG_TYPES.includes(file.type)) return 'photo type';
  if (file.size > max) return 'photo too large';
  const buf = await file.arrayBuffer();
  const b = new Uint8Array(buf.slice(0, 12));
  const jpg = b[0] === 0xff && b[1] === 0xd8, png = b[0] === 0x89 && b[1] === 0x50, webp = b[8] === 0x57 && b[9] === 0x45;
  if (!jpg && !png && !webp) return 'photo content';
  return { buf, type: file.type };
}

// ---------------- router ----------------
// tables are created on first use, so the owner only has to bind DB/MEDIA (no manual migration)
let schemaReady = false;
export async function community(req: Request, env: Env, path: string[]): Promise<Response> {
  const [area, a1, a2] = path;
  const mail = !!(env.RESEND_API_KEY && env.MAIL_FROM);
  const store = env.MEDIA ?? (env.MEDIA_DB ? d1Media(env.MEDIA_DB) : undefined);
  const enabled = !!(env.DB && store && (env.GOOGLE_CLIENT_ID || mail));
  const billingOn = !!(env.STRIPE_SECRET_KEY && env.STRIPE_PRICE_YEARLY && env.STRIPE_PRICE_MONTHLY);
  if (area === 'auth' && a1 === 'config') {
    // featured: the developer's launch photos already live in his account (then the app hides its built-in copy)
    const featured = enabled ? !!(await env.DB!.prepare("SELECT 1 FROM posts WHERE id = 'su-1' AND hidden = 0").first().catch(() => null)) : false;
    // founder seats left: a real count of marked founders (shown only while billing is live)
    const fRow = enabled && billingOn ? await env.DB!.prepare('SELECT COUNT(*) AS n FROM users WHERE founder = 1').first<{ n: number }>().catch(() => null) : null;
    const founderLeft = fRow ? Math.max(0, 100 - fRow.n) : null;
    return J({ enabled, google: enabled ? env.GOOGLE_CLIENT_ID ?? null : null, email: enabled && mail, billing: enabled && billingOn, season: enabled && billingOn && !!env.STRIPE_PRICE_SEASON, founderLeft, paywall: enabled && billingOn && env.PAYWALL === 'on', featured, support: env.SUPPORT_EMAIL ?? null });
  }
  if (!enabled) return err(503, 'community not enabled on this host yet');
  const DB = env.DB!, MEDIA = store!;
  const imgMax = env.MEDIA ? MAX_IMG : D1_MEDIA_MAX;
  if (!schemaReady) {
    await DB.batch(SCHEMA.split(';').map((q) => q.trim()).filter(Boolean).map((q) => DB.prepare(q)));
    for (const q of MIGRATIONS) await DB.prepare(q).run().catch(() => undefined);
    await ensurePushSchema(DB); // account deletion and push linking touch push_subs
    schemaReady = true;
  }
  const m = req.method;
  if (['wallet', 'referral', 'redeem', 'billing', 'orders'].includes(area ?? '') || (area === 'admin' && a1 !== 'import-featured')) return billing(req, env, path);

  // POST /api/auth/google {credential}
  if (area === 'auth' && a1 === 'google' && m === 'POST') {
    if (!env.GOOGLE_CLIENT_ID) return err(404, 'google sign-in off');
    const body = (await req.json().catch(() => ({}))) as { credential?: string };
    let c: GoogleClaims;
    try { c = await verifyGoogle(String(body.credential ?? ''), env.GOOGLE_CLIENT_ID!, env.JWKS_URL); } catch { return err(401, 'sign-in failed'); }
    let u = await DB.prepare('SELECT * FROM users WHERE google_sub = ?').bind(c.sub).first<UserRow>();
    const email = c.email_verified ? c.email ?? null : null;
    if (!u && email) { // same verified address signed in by e-mail link before → one account, not two
      const byMail = await DB.prepare('SELECT * FROM users WHERE lower(email) = ? AND google_sub IS NULL ORDER BY created LIMIT 1').bind(email.toLowerCase()).first<UserRow>();
      if (byMail) { await DB.prepare('UPDATE users SET google_sub = ? WHERE id = ?').bind(c.sub, byMail.id).run(); u = { ...byMail, google_sub: c.sub }; }
    }
    if (!u) {
      const id = rid(9);
      await DB.prepare('INSERT INTO users (id, google_sub, email, name, show_phone, verified, created) VALUES (?, ?, ?, ?, 0, 0, ?)').bind(id, c.sub, email, shortName(clean(c.name, 60)) || 'Angler', now()).run();
      u = (await DB.prepare('SELECT * FROM users WHERE id = ?').bind(id).first<UserRow>())!;
    }
    const admin = isAdmin(env, { ...u, email });
    if (admin !== !!u.verified || (email && email !== u.email)) {
      await DB.prepare('UPDATE users SET verified = ?, email = ? WHERE id = ?').bind(admin ? 1 : 0, email ?? u.email, u.id).run();
      u = { ...u, verified: admin ? 1 : 0, email: email ?? u.email };
    }
    return startSession(DB, u);
  }

  // POST /api/auth/email {email, lang, name?} → one-time link by mail (same answer whether or not the address is known)
  if (area === 'auth' && a1 === 'email' && !a2 && m === 'POST') {
    if (!mail) return err(404, 'email sign-in off');
    const body = (await req.json().catch(() => ({}))) as { email?: string; lang?: string; name?: string };
    const email = clean(body.email, 120).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return err(400, 'bad email');
    const ip = (req.headers.get('cf-connecting-ip') ?? '').slice(0, 64);
    const since = now() - 15 * 60e3;
    const byMail = await DB.prepare('SELECT COUNT(*) AS n FROM email_tokens WHERE email = ? AND created > ?').bind(email, since).first<{ n: number }>();
    const byIp = ip ? await DB.prepare('SELECT COUNT(*) AS n FROM email_tokens WHERE ip = ? AND created > ?').bind(ip, now() - 3600e3).first<{ n: number }>() : { n: 0 };
    if ((byMail?.n ?? 0) >= 3 || (byIp?.n ?? 0) >= 10) return err(429, 'too many');
    const tok = rid(32);
    await DB.prepare('INSERT INTO email_tokens (hash, email, name, ip, created, expires) VALUES (?, ?, ?, ?, ?, ?)').bind(await sha(tok), email, clean(body.name, 60) || null, ip || null, now(), now() + 15 * 60e3).run();
    await DB.prepare('DELETE FROM email_tokens WHERE expires < ?').bind(now() - 86400e3).run();
    const L = (['tr', 'de', 'en', 'fr', 'it', 'es', 'pt', 'sq', 'sh'].includes(String(body.lang)) ? body.lang : 'de') as Lang;
    const link = `${(env.APP_URL || new URL(req.url).origin).replace(/\/$/, '')}/?login=${tok}`;
    const r = await fetch(env.RESEND_URL || 'https://api.resend.com/emails', {
      method: 'POST', headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({ from: env.MAIL_FROM, to: [email], subject: translate(L, 'mail.subject'),
        text: `${translate(L, 'mail.body')}\n\n${link}\n\n${translate(L, 'mail.ignore')}`,
        html: `<div style="font-family:system-ui,sans-serif;font-size:16px;line-height:1.5;color:#05182b"><p><b>Bisszyt</b></p><p>${translate(L, 'mail.body')}</p><p><a href="${link}" style="display:inline-block;background:#0b5fd7;color:#fff;padding:12px 20px;border-radius:999px;text-decoration:none;font-weight:600">${translate(L, 'mail.button')}</a></p><p style="color:#5b6b7b;font-size:13px">${translate(L, 'mail.ignore')}</p></div>` }),
    }).catch(() => null);
    if (!r || !r.ok) return err(502, 'mail failed');
    return J({ ok: true });
  }
  // POST /api/auth/email/verify {token}
  if (area === 'auth' && a1 === 'email' && a2 === 'verify' && m === 'POST') {
    const body = (await req.json().catch(() => ({}))) as { token?: string };
    const t = await DB.prepare('UPDATE email_tokens SET used = 1 WHERE hash = ? AND used = 0 AND expires > ? RETURNING email, name').bind(await sha(String(body.token ?? '')), now()).first<{ email: string; name: string | null }>();
    if (!t) return err(401, 'link invalid or expired');
    let u = await DB.prepare('SELECT * FROM users WHERE lower(email) = ? ORDER BY created LIMIT 1').bind(t.email).first<UserRow>();
    if (!u) {
      const id = rid(9);
      const nm = t.name || t.email.split('@')[0]!.replace(/[._-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()).slice(0, 60) || 'Angler';
      await DB.prepare('INSERT INTO users (id, google_sub, email, name, show_phone, verified, created) VALUES (?, NULL, ?, ?, 0, 0, ?)').bind(id, t.email, nm, now()).run();
      u = (await DB.prepare('SELECT * FROM users WHERE id = ?').bind(id).first<UserRow>())!;
    }
    const admin = isAdmin(env, u);
    if (admin !== !!u.verified) { await DB.prepare('UPDATE users SET verified = ? WHERE id = ?').bind(admin ? 1 : 0, u.id).run(); u = { ...u, verified: admin ? 1 : 0 }; }
    return startSession(DB, u);
  }
  if (area === 'auth' && a1 === 'logout' && m === 'POST') {
    const tok = tokenFrom(req);
    if (tok) await DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(await sha(tok)).run();
    return J({ ok: true }, 200, { 'set-cookie': cookie('', 0) });
  }

  // GET /api/media/<key>
  if (area === 'media' && m === 'GET') {
    const key = path.slice(1).join('/');
    if (!/^(p|a)\/[A-Za-z0-9_-]+\.(jpg|webp|png)$/.test(key)) return err(404, 'not found');
    const o = await MEDIA.get(key);
    if (!o) return err(404, 'not found');
    return new Response(o.body, { headers: { 'content-type': o.httpMetadata?.contentType ?? 'image/jpeg', 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff' } });
  }

  const me = await currentUser(env, req);
  // POST /api/admin/import-featured: the developer's 9 launch photos (public/community) become real posts of his own account, once.
  if (area === 'admin' && a1 === 'import-featured' && m === 'POST') {
    if (!me || !isAdmin(env, me)) return err(403, 'admin only');
    let added = 0;
    for (const f of FEATURED) {
      const id = `su-${f.n}`;
      if (await DB.prepare('SELECT 1 FROM posts WHERE id = ?').bind(id).first()) continue;
      const u = new URL(`/community/su-${f.n}.webp`, req.url);
      const r = await (env.ASSETS ? env.ASSETS.fetch(new Request(u)) : fetch(u)).catch(() => null);
      if (!r || !r.ok) continue;
      const key = `p/${id}.webp`;
      await MEDIA.put(key, await r.arrayBuffer(), { httpMetadata: { contentType: 'image/webp' } });
      await DB.prepare('INSERT INTO posts (id, user_id, species, caught_on, place, lake, img_key, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
        .bind(id, me.id, f.species, f.date, 'Halbinsel Au', 'Zürichsee', key, f.order).run();
      added++;
    }
    return J({ added });
  }

  // /api/me
  // the phone's push subscription belongs to this account → community notifications (Petri Heil, comments, follows)
  if (area === 'me' && a1 === 'push' && (m === 'PUT' || m === 'DELETE')) {
    if (!me) return err(401, 'not signed in');
    const b = (await req.json().catch(() => ({}))) as { endpoint?: string };
    if (!b.endpoint || String(b.endpoint).length > 1000) return err(400, 'endpoint');
    const pid = await pushId(String(b.endpoint));
    await DB.prepare('UPDATE push_subs SET user_id = ? WHERE id = ?').bind(m === 'PUT' ? me.id : null, pid).run().catch(() => undefined);
    return J({ ok: true });
  }
  // nDSG/DSGVO: everything stored about me, as a file
  if (area === 'me' && a1 === 'export' && m === 'GET') {
    if (!me) return err(401, 'not signed in');
    const q = async (sql: string, ...b: unknown[]) => (await DB.prepare(sql).bind(...b).all()).results;
    const { google_sub: _g, pay_fp: _f, ...user } = me as UserRow & Record<string, unknown>;
    const data = {
      exported: new Date().toISOString(), user,
      posts: await q('SELECT id, species, caught_on, place, lake, caption, length_cm, weight_g, method, cond, kind, created FROM posts WHERE user_id = ?', me.id),
      comments: await q('SELECT id, post_id, body, created FROM comments WHERE user_id = ?', me.id),
      petriHeil: await q('SELECT post_id, created FROM likes WHERE user_id = ?', me.id),
      following: await q('SELECT f.followee AS user_id, u.name, f.created FROM follows f JOIN users u ON u.id = f.followee WHERE f.follower = ?', me.id),
      blocked: await q('SELECT blocked AS user_id, created FROM blocks WHERE blocker = ?', me.id),
      reports: await q('SELECT post_id, created FROM reports WHERE user_id = ?', me.id).catch(() => []),
      gifts: await q('SELECT code, at, until FROM gift_uses WHERE user_id = ?', me.id),
      wallet: await q('SELECT amount_rp, kind, created, available_at FROM ledger WHERE user_id = ?', me.id),
      orders: await q('SELECT * FROM orders WHERE user_id = ?', me.id).catch(() => []),
      messages: await q('SELECT chat_id, body, created FROM chat_msgs WHERE user_id = ?', me.id).catch(() => []),
      kit: (me as UserRow & { kit?: string | null }).kit ? JSON.parse(String((me as UserRow & { kit?: string | null }).kit)) : null,
    };
    return new Response(JSON.stringify(data, null, 2), { headers: { 'content-type': 'application/json; charset=utf-8', 'content-disposition': 'attachment; filename="bisszyt-daten.json"', 'cache-control': 'no-store' } });
  }
  // the angler's own rods (and later other personal lists), so they appear on every device he signs in on
  if (area === 'me' && a1 === 'kit' && (m === 'GET' || m === 'PUT')) {
    if (!me) return err(401, 'not signed in');
    if (m === 'GET') { const r = await DB.prepare('SELECT kit FROM users WHERE id = ?').bind(me.id).first<{ kit: string | null }>(); return J({ kit: r?.kit ? JSON.parse(r.kit) : null }); }
    const b = (await req.json().catch(() => null)) as { rods?: unknown } | null;
    const rods = (Array.isArray(b?.rods) ? b!.rods : []).slice(0, 30).flatMap((x) => {
      const o = x as Record<string, unknown>;
      const name = clean(o.name, 60); if (!name) return [];
      const n = (v: unknown) => (typeof v === 'number' && v > 0 && v <= 500 ? Math.round(v) : undefined);
      return [{ id: clean(o.id, 40) || rid(8), name, castMinG: n(o.castMinG), castMaxG: n(o.castMaxG), lengthCm: n(o.lengthCm) && n(o.lengthCm)! >= 100 ? n(o.lengthCm) : undefined }];
    });
    await DB.prepare('UPDATE users SET kit = ? WHERE id = ?').bind(JSON.stringify({ rods }), me.id).run();
    return J({ ok: true });
  }
  if (area === 'me' && a1 === 'terms' && m === 'PUT') {
    if (!me) return err(401, 'not signed in');
    await DB.prepare('UPDATE users SET terms_at = COALESCE(terms_at, ?) WHERE id = ?').bind(now(), me.id).run();
    return J({ ok: true });
  }
  if (area === 'me') {
    if (!me) return err(401, 'not signed in');
    if (m === 'GET') return J({ user: publicUser(me, true), admin: isAdmin(env, me), sub: subOf(me) });
    if (m === 'PUT') {
      const ct = req.headers.get('content-type') ?? '';
      let photoKey = me.photo_key;
      let b: Record<string, unknown>;
      if (ct.includes('multipart/form-data')) {
        const fd = await req.formData();
        b = Object.fromEntries([...fd.entries()].filter(([, v]) => typeof v === 'string'));
        if (fd.get('photo')) {
          const img = await readImage(fd.get('photo'), imgMax);
          if (typeof img === 'string') return err(400, img);
          const k = `a/${me.id}-${rid(4)}.${img.type.split('/')[1] === 'jpeg' ? 'jpg' : img.type.split('/')[1]}`;
          await MEDIA.put(k, img.buf, { httpMetadata: { contentType: img.type } });
          if (me.photo_key) await MEDIA.delete(me.photo_key).catch(() => undefined);
          photoKey = k;
        }
      } else b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
      if ((b.removePhoto === 'true' || b.removePhoto === true) && photoKey && photoKey === me.photo_key) {
        await MEDIA.delete(photoKey).catch(() => undefined); photoKey = null;
      }
      const name = clean(b.name, 60) || me.name;
      const phone = clean(b.phone, 20);
      if (phone && !/^\+?[0-9 ()-]{6,20}$/.test(phone)) return err(400, 'phone');
      const show = b.showPhone === true || b.showPhone === 'true' ? 1 : 0;
      const showMail = b.showEmail === true || b.showEmail === 'true' ? 1 : 0;
      await DB.prepare('UPDATE users SET name = ?, phone = ?, show_phone = ?, show_email = ?, spot = ?, photo_key = ? WHERE id = ?')
        .bind(name, phone || null, show, showMail, clean(b.spot, 80) || null, photoKey, me.id).run();
      const u = (await DB.prepare('SELECT * FROM users WHERE id = ?').bind(me.id).first<UserRow>())!;
      return J({ user: publicUser(u, true) });
    }
    if (m === 'DELETE') {
      const keys = (await DB.prepare('SELECT img_key FROM posts WHERE user_id = ?').bind(me.id).all<{ img_key: string }>()).results.map((r) => r.img_key);
      if (me.photo_key) keys.push(me.photo_key);
      if (keys.length) await MEDIA.delete(keys).catch(() => undefined);
      await DB.batch([
        DB.prepare('DELETE FROM reports WHERE user_id = ? OR post_id IN (SELECT id FROM posts WHERE user_id = ?)').bind(me.id, me.id),
        DB.prepare('DELETE FROM likes WHERE user_id = ? OR post_id IN (SELECT id FROM posts WHERE user_id = ?)').bind(me.id, me.id),
        DB.prepare('DELETE FROM comment_reports WHERE user_id = ? OR comment_id IN (SELECT id FROM comments WHERE user_id = ? OR post_id IN (SELECT id FROM posts WHERE user_id = ?))').bind(me.id, me.id, me.id),
        DB.prepare('DELETE FROM comments WHERE user_id = ? OR post_id IN (SELECT id FROM posts WHERE user_id = ?)').bind(me.id, me.id),
        DB.prepare('DELETE FROM posts WHERE user_id = ?').bind(me.id),
        DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(me.id),
        DB.prepare('DELETE FROM gift_uses WHERE user_id = ?').bind(me.id),
        DB.prepare('DELETE FROM follows WHERE follower = ? OR followee = ?').bind(me.id, me.id),
        DB.prepare('UPDATE push_subs SET user_id = NULL WHERE user_id = ?').bind(me.id),
        DB.prepare('DELETE FROM blocks WHERE blocker = ? OR blocked = ?').bind(me.id, me.id),
        DB.prepare('DELETE FROM chat_msgs WHERE chat_id IN (SELECT id FROM chats WHERE a = ? OR b = ?)').bind(me.id, me.id),
        DB.prepare('DELETE FROM chat_state WHERE chat_id IN (SELECT id FROM chats WHERE a = ? OR b = ?)').bind(me.id, me.id),
        DB.prepare('DELETE FROM chats WHERE a = ? OR b = ?').bind(me.id, me.id),
        DB.prepare('DELETE FROM users WHERE id = ?').bind(me.id),
      ]);
      return J({ ok: true }, 200, { 'set-cookie': cookie('', 0) });
    }
    return err(405, 'method');
  }

  // posts with author, like/comment counts and whether I liked it
  const FEED = `SELECT p.*, u.name AS u_name, u.photo_key AS u_photo, u.verified AS u_verified,
    (SELECT COUNT(*) FROM likes l WHERE l.post_id = p.id) AS n_likes,
    (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id AND c.hidden = 0) AS n_comments,
    (SELECT COUNT(*) FROM likes l2 WHERE l2.post_id = p.id AND l2.user_id = ?) AS liked,
    ${PB_SQL} AS pb
    FROM posts p JOIN users u ON u.id = p.user_id`;
  const NB = ` AND p.user_id NOT IN (SELECT blocked FROM blocks WHERE blocker = ?) AND p.user_id NOT IN (SELECT blocker FROM blocks WHERE blocked = ?)`;
  const myId = me?.id ?? '';
  const out = (p: FeedRow) => ({ ...postOut(p), likes: p.n_likes, comments: p.n_comments, liked: !!p.liked, pb: !!p.pb, author: { id: p.user_id, name: p.u_name, photo: media(p.u_photo), verified: !!p.u_verified } });

  // /api/u/<id> public profile with posts
  // search anglers by name (2+ letters); people who blocked each other never find each other
  if (area === 'u' && !a1 && m === 'GET') {
    const q = clean(new URL(req.url).searchParams.get('q'), 40).toLowerCase().replace(/[%_]/g, '');
    if (q.length < 2) return J({ users: [] });
    const rows = (await DB.prepare(`SELECT u.id, u.name, u.photo_key, u.verified, u.spot, (SELECT COUNT(*) FROM posts p WHERE p.user_id = u.id AND p.hidden = 0) AS posts
      FROM users u WHERE lower(u.name) LIKE ? AND u.id NOT IN (SELECT blocked FROM blocks WHERE blocker = ?) AND u.id NOT IN (SELECT blocker FROM blocks WHERE blocked = ?)
      ORDER BY (lower(u.name) LIKE ?) DESC, posts DESC LIMIT 20`).bind(`%${q}%`, myId, myId, `${q}%`).all<{ id: string; name: string; photo_key: string | null; verified: number; spot: string | null; posts: number }>()).results;
    return J({ users: rows.map((u) => ({ id: u.id, name: u.name, photo: media(u.photo_key), verified: !!u.verified, spot: u.spot, posts: u.posts })) });
  }
  if (area === 'u' && a1 && (a2 === 'follow' || a2 === 'block') && (m === 'POST' || m === 'DELETE')) {
    if (!me) return err(401, 'not signed in');
    if (a1 === me.id) return err(400, 'self');
    if (!(await DB.prepare('SELECT 1 FROM users WHERE id = ?').bind(a1).first())) return err(404, 'not found');
    if (a2 === 'follow') {
      if (m === 'POST') await DB.prepare('INSERT OR IGNORE INTO follows (follower, followee, created) VALUES (?, ?, ?)').bind(me.id, a1, now()).run();
      else await DB.prepare('DELETE FROM follows WHERE follower = ? AND followee = ?').bind(me.id, a1).run();
      return J({ following: m === 'POST' });
    }
    if (m === 'POST') await DB.batch([
      DB.prepare('INSERT OR IGNORE INTO blocks (blocker, blocked, created) VALUES (?, ?, ?)').bind(me.id, a1, now()),
      DB.prepare('DELETE FROM follows WHERE (follower = ? AND followee = ?) OR (follower = ? AND followee = ?)').bind(me.id, a1, a1, me.id),
    ]);
    else await DB.prepare('DELETE FROM blocks WHERE blocker = ? AND blocked = ?').bind(me.id, a1).run();
    return J({ blocked: m === 'POST' });
  }
  if (area === 'u' && a1 && !a2 && m === 'GET') {
    const u = await DB.prepare('SELECT * FROM users WHERE id = ?').bind(a1).first<UserRow>();
    if (!u) return err(404, 'not found');
    const blocked = me ? !!(await DB.prepare('SELECT 1 FROM blocks WHERE blocker = ? AND blocked = ?').bind(me.id, u.id).first()) : false;
    const blockedMe = me ? !!(await DB.prepare('SELECT 1 FROM blocks WHERE blocker = ? AND blocked = ?').bind(u.id, me.id).first()) : false;
    const posts = blocked || blockedMe ? [] : (await DB.prepare(`${FEED} WHERE p.user_id = ? AND p.hidden = 0 ORDER BY p.created DESC LIMIT 60`).bind(myId, u.id).all<FeedRow>()).results;
    const c = await DB.prepare('SELECT (SELECT COUNT(*) FROM follows WHERE followee = ?) AS fr, (SELECT COUNT(*) FROM follows WHERE follower = ?) AS fg, (SELECT COUNT(*) FROM follows WHERE follower = ? AND followee = ?) AS me_f').bind(u.id, u.id, myId, u.id).first<{ fr: number; fg: number; me_f: number }>();
    return J({ user: publicUser(u, me?.id === u.id), posts: posts.map(out), followers: c?.fr ?? 0, followingN: c?.fg ?? 0, following: !!c?.me_f, blocked });
  }

  // /api/activity — what happened around me (Petri Heil, comments, new followers); PUT marks it read
  // /api/chats — direct messages (requests, accept/decline, mute; blocks and "who may write" respected)
  if (area === 'chats') return chat(req, DB, me ? { id: me.id, name: me.name } : null, path.slice(1), J, err, (env as { PUSH_SUBJECT?: string }).PUSH_SUBJECT || 'mailto:humansuat@gmail.com');
  if (area === 'activity') {
    if (!me) return err(401, 'not signed in');
    if (m === 'PUT') { await DB.prepare('UPDATE users SET seen_activity = ? WHERE id = ?').bind(now(), me.id).run(); return J({ ok: true }); }
    // D1 allows only a few terms per compound SELECT → two queries of three, merged here
    type ARow = { kind: string; created: number; actor: string; post_id: string | null; img_key: string | null; body: string | null; name: string; photo_key: string | null; verified: number };
    const wrap = (inner: string) => `SELECT * FROM (${inner}) a JOIN users u ON u.id = a.actor WHERE a.actor NOT IN (SELECT blocked FROM blocks WHERE blocker = ?1) ORDER BY a.created DESC LIMIT 60`;
    const [r1, r2] = await Promise.all([
      DB.prepare(wrap(`SELECT 'like' AS kind, l.created, l.user_id AS actor, p.id AS post_id, p.img_key, NULL AS body FROM likes l JOIN posts p ON p.id = l.post_id WHERE p.user_id = ?1 AND l.user_id != ?1
        UNION ALL SELECT 'comment', c.created, c.user_id, p.id, p.img_key, c.body FROM comments c JOIN posts p ON p.id = c.post_id WHERE p.user_id = ?1 AND c.user_id != ?1 AND c.hidden = 0
        UNION ALL SELECT 'follow', f.created, f.follower, NULL, NULL, NULL FROM follows f WHERE f.followee = ?1`)).bind(me.id).all<ARow>(),
      DB.prepare(wrap(`SELECT 'reply' AS kind, c.created, c.user_id AS actor, p.id AS post_id, p.img_key, c.body FROM comments c JOIN comments mine ON mine.id = c.parent_id JOIN posts p ON p.id = c.post_id
          WHERE mine.user_id = ?1 AND c.user_id != ?1 AND p.user_id != ?1 AND c.hidden = 0
        UNION ALL SELECT 'mention', c.created, c.user_id, p.id, p.img_key, c.body FROM comments c JOIN posts p ON p.id = c.post_id
          WHERE c.user_id != ?1 AND p.user_id != ?1 AND c.hidden = 0 AND ?2 != '' AND instr(lower(c.body), '@' || ?2) > 0
          AND (c.parent_id IS NULL OR c.parent_id NOT IN (SELECT id FROM comments WHERE user_id = ?1))
        UNION ALL SELECT 'post', p.created, p.user_id, p.id, p.img_key, p.caption FROM posts p WHERE p.hidden = 0 AND p.created > ?3 AND p.user_id IN (SELECT followee FROM follows WHERE follower = ?1)`)).bind(me.id, firstName(me.name), now() - 7 * 86400e3).all<ARow>(),
    ]);
    const rows = [...r1.results, ...r2.results].sort((x, y) => y.created - x.created).slice(0, 60);
    const seen = me.seen_activity ?? 0;
    return J({ unseen: rows.filter((r) => r.created > seen).length, items: rows.map((r) => ({ kind: r.kind, created: r.created, post: r.post_id ? { id: r.post_id, img: media(r.img_key) } : null, body: r.body ? r.body.slice(0, 120) : null, actor: { id: r.actor, name: r.name, photo: media(r.photo_key), verified: !!r.verified } })) });
  }

  // /api/comments/<id> (delete own / report)
  if (area === 'comments' && a1) {
    if (!me) return err(401, 'not signed in');
    const c = await DB.prepare('SELECT * FROM comments WHERE id = ?').bind(a1).first<{ id: string; user_id: string; post_id: string }>();
    if (!c) return err(404, 'not found');
    if (m === 'DELETE') {
      const owner = await DB.prepare('SELECT user_id FROM posts WHERE id = ?').bind(c.post_id).first<{ user_id: string }>();
      if (c.user_id !== me.id && owner?.user_id !== me.id && !isAdmin(env, me)) return err(403, 'forbidden');
      await DB.batch([DB.prepare('DELETE FROM comment_reports WHERE comment_id = ?').bind(a1), DB.prepare('DELETE FROM comments WHERE id = ?').bind(a1)]);
      return J({ ok: true });
    }
    if (m === 'POST' && a2 === 'report') {
      const had = await DB.prepare('SELECT 1 FROM comment_reports WHERE comment_id = ? AND user_id = ?').bind(a1, me.id).first();
      if (!had) await DB.batch([
        DB.prepare('INSERT INTO comment_reports (comment_id, user_id) VALUES (?, ?)').bind(a1, me.id),
        DB.prepare('UPDATE comments SET reports = reports + 1, hidden = CASE WHEN reports + 1 >= 3 OR ? = 1 THEN 1 ELSE hidden END WHERE id = ?').bind(isAdmin(env, me) ? 1 : 0, a1),
      ]);
      return J({ ok: true });
    }
    return err(405, 'method');
  }

  // /api/posts
  // /api/league?month=YYYY-MM&lake=… — monthly table of shared catches (rules in league.ts, shown in the app)
  if (area === 'league' && m === 'GET') {
    const u = new URL(req.url);
    const cur = zurichMonth(now());
    const ym = /^\d{4}-\d{2}$/.test(u.searchParams.get('month') ?? '') ? u.searchParams.get('month')! : cur;
    const lakeQ = clean(u.searchParams.get('lake'), 40);
    const [from, to] = monthRange(ym);
    const rows = (await DB.prepare(`SELECT p.id, p.user_id, p.species, p.length_cm, p.created, p.img_key, u.name AS u_name, u.photo_key AS u_photo
      FROM posts p JOIN users u ON u.id = p.user_id
      WHERE p.hidden = 0 AND (p.kind IS NULL OR p.kind = 'catch') AND p.created >= ? AND p.created < ?${lakeQ ? ' AND p.lake = ?' : ''}${NB}`)
      .bind(...[from, to, ...(lakeQ ? [lakeQ] : []), myId, myId]).all<LeaguePost>()).results;
    const lk = (await DB.prepare(`SELECT l.post_id AS id, COUNT(*) AS n FROM likes l JOIN posts p ON p.id = l.post_id
      WHERE l.user_id != p.user_id AND p.created >= ? AND p.created < ? GROUP BY l.post_id`).bind(from, to).all<{ id: string; n: number }>()).results;
    const table = leagueTable(rows, new Map(lk.map((x) => [x.id, x.n])), media);
    const mine = me ? table.find((r) => r.id === me.id) ?? null : null;
    return J({ month: ym, current: ym === cur, endsAt: to, rules: LEAGUE_RULES, table: table.slice(0, 50), me: mine, players: table.length, biggest: biggest(rows, media).slice(0, 6) });
  }

  if (area === 'posts') {
    if (!a1 && m === 'GET') {
      const q = new URL(req.url).searchParams;
      const before = Number(q.get('before')) || now() + 1;
      const lake = clean(q.get('lake'), 40);
      const species = clean(q.get('species'), 40);
      const following = q.get('feed') === 'following' && me;
      // "Für dich": the whole of Switzerland, ranked — fresh first, then my lake, my target fish, people I follow and Petri Heil.
      if (q.get('feed') === 'foryou' && !lake && !species) {
        const off = Math.max(0, Math.min(600, Number(q.get('offset')) || 0));
        const myLake = clean(q.get('myLake'), 40), tg = (q.get('targets') ?? '').split(',').map((x) => clean(x, 40)).filter(Boolean).slice(0, 12);
        const rows = (await DB.prepare(`SELECT * FROM (${FEED} WHERE p.hidden = 0${NB}) x ORDER BY
            (100.0 / (1 + (? - x.created) / 86400000.0)) + x.n_likes * 4 + x.n_comments * 3
            + CASE WHEN x.lake = ? THEN 25 ELSE 0 END
            + CASE WHEN x.species IN (SELECT value FROM json_each(?)) THEN 15 ELSE 0 END
            + CASE WHEN x.user_id IN (SELECT followee FROM follows WHERE follower = ?) THEN 30 ELSE 0 END DESC, x.created DESC LIMIT 30 OFFSET ?`)
          .bind(myId, myId, myId, now(), myLake, JSON.stringify(tg), myId, off).all<FeedRow>()).results;
        return J({ posts: rows.map(out) });
      }
      const where = [' AND p.created < ?', lake ? ' AND p.lake = ?' : '', species ? ' AND p.species = ?' : '', following ? ' AND p.user_id IN (SELECT followee FROM follows WHERE follower = ?)' : ''].join('');
      const rows = (await DB.prepare(`${FEED} WHERE p.hidden = 0${NB}${where} ORDER BY p.created DESC LIMIT 30`)
        .bind(...[myId, myId, myId, before, ...(lake ? [lake] : []), ...(species ? [species] : []), ...(following ? [myId] : [])]).all<FeedRow>()).results;
      return J({ posts: rows.map(out) });
    }
    // "Wo beisst es gerade?": today's shared catches per lake (no spots, only counts per species)
    if (a1 === 'today' && m === 'GET') {
      const rows = (await DB.prepare(`SELECT lake, species, COUNT(*) AS n, MAX(created) AS last FROM posts
        WHERE hidden = 0 AND COALESCE(kind, 'catch') = 'catch' AND caught_on = ? AND lake IS NOT NULL AND lake != '' GROUP BY lake, species`).bind(zurichDay()).all<{ lake: string; species: string; n: number; last: number }>()).results;
      const by = new Map<string, { lake: string; n: number; last: number; species: Record<string, number> }>();
      for (const r of rows) { const g = by.get(r.lake) ?? { lake: r.lake, n: 0, last: 0, species: {} }; g.n += r.n; g.last = Math.max(g.last, r.last); g.species[r.species] = r.n; by.set(r.lake, g); }
      return J({ day: zurichDay(), lakes: [...by.values()].sort((a, b) => b.n - a.n || b.last - a.last) });
    }
    // "Beste Köder": shared catches with a bait kind per species at one lake (last 365 days; counts only, no spots or people)
    if (a1 === 'baits' && m === 'GET') {
      const lake = clean(new URL(req.url).searchParams.get('lake'), 40);
      if (!lake) return err(400, 'lake');
      const rows = (await DB.prepare(`SELECT species, bait, COUNT(*) AS n FROM posts WHERE hidden = 0 AND COALESCE(kind, 'catch') = 'catch'
        AND lake = ? AND bait IS NOT NULL AND created > ? GROUP BY species, bait`).bind(lake, now() - 365 * 86400e3).all<{ species: string; bait: string; n: number }>()).results;
      const total = await DB.prepare(`SELECT COUNT(*) AS n FROM posts WHERE hidden = 0 AND COALESCE(kind, 'catch') = 'catch' AND lake = ? AND created > ?`).bind(lake, now() - 365 * 86400e3).first<{ n: number }>();
      return J({ lake, catches: total?.n ?? 0, rows: rows.filter((r) => isBait(r.bait)) });
    }
    // the week's favourites: most "Petri Heil" in the last 7 days
    if (a1 === 'top' && m === 'GET') {
      const rows = (await DB.prepare(`SELECT * FROM (${FEED} WHERE p.hidden = 0${NB} AND p.created > ? AND COALESCE(p.kind, 'catch') = 'catch') WHERE n_likes > 0 ORDER BY n_likes DESC, created DESC LIMIT 6`).bind(myId, myId, myId, now() - 7 * 86400e3).all<FeedRow>()).results;
      return J({ posts: rows.map(out) });
    }
    if (a1 && !a2 && m === 'GET') {
      const p = await DB.prepare(`${FEED} WHERE p.id = ? AND p.hidden = 0${NB}`).bind(myId, a1, myId, myId).first<FeedRow>();
      return p ? J({ post: out(p) }) : err(404, 'not found');
    }
    if (!a1 && m === 'POST') {
      if (!me) return err(401, 'not signed in');
      if (!me.terms_at) return err(428, 'terms');
      const today = await DB.prepare('SELECT COUNT(*) AS n FROM posts WHERE user_id = ? AND created > ?').bind(me.id, now() - 86400e3).first<{ n: number }>();
      if ((today?.n ?? 0) >= 20) return err(429, 'daily limit');
      const fd = await req.formData();
      // a question ("Frag die Community") has no photo: the text is the post, answers are comments
      const question = fd.get('kind') === 'q';
      const img = question ? null : await readImage(fd.get('photo'), imgMax);
      if (typeof img === 'string') return err(400, img);
      const species = clean(fd.get('species'), 40);
      const caught = clean(fd.get('caughtOn'), 10);
      if (!species) return err(400, 'species');
      if (!/^\d{4}-\d{2}(-\d{2})?$/.test(caught) || caught > new Date(now() + 86400e3).toISOString().slice(0, 10)) return err(400, 'date');
      const len = Number(fd.get('lengthCm'));
      const lengthCm = Number.isFinite(len) && len >= 3 && len <= 250 ? Math.round(len) : null;
      const wg = Number(fd.get('weightG'));
      const weightG = Number.isFinite(wg) && wg >= 10 && wg <= 100000 ? Math.round(wg) : null; // 10 g – 100 kg
      const caption = clean(fd.get('caption'), 500);
      if (caption && offensive(caption)) return err(422, 'offensive');
      if (question && caption.length < 8) return err(400, 'question');
      const method = clean(fd.get('method'), 40) || null;
      const baitIn = clean(fd.get('bait'), 20);
      const bait = isBait(baitIn) ? baitIn : null;
      // conditions at the moment of the catch (sent by the app only for today's catches): numbers only
      let cond: string | null = null;
      try {
        const c = JSON.parse(String(fd.get('cond') ?? 'null')) as Record<string, unknown> | null;
        if (c && typeof c === 'object') {
          const o: Record<string, number> = {};
          for (const k of ['water', 'air', 'wind', 'gust', 'dir', 'pressure', 'cloud']) { const v = Number(c[k]); if (Number.isFinite(v) && Math.abs(v) < 2000) o[k] = Math.round(v * 10) / 10; }
          if (Object.keys(o).length) cond = JSON.stringify(o);
        }
      } catch { /* ignore */ }
      const id = rid(10);
      let key = '';
      if (img) {
        key = `p/${id}.${img.type.split('/')[1] === 'jpeg' ? 'jpg' : img.type.split('/')[1]}`;
        await MEDIA.put(key, img.buf, { httpMetadata: { contentType: img.type } });
      }
      await DB.prepare('INSERT INTO posts (id, user_id, species, caught_on, place, lake, img_key, created, caption, length_cm, method, cond, kind, bait, weight_g) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .bind(id, me.id, species, caught, clean(fd.get('place'), 80) || null, clean(fd.get('lake'), 40) || null, key, now(), caption || null, question ? null : lengthCm, question ? null : method, question ? null : cond, question ? 'q' : 'catch', question ? null : bait, question ? null : weightG).run();
      const p = (await DB.prepare(`${FEED} WHERE p.id = ?`).bind(me.id, id).first<FeedRow>())!;
      return J({ post: out(p) }, 201);
    }
    if (a1 && a2 === 'like' && m === 'POST') {
      if (!me) return err(401, 'not signed in');
      const p = await DB.prepare('SELECT id FROM posts WHERE id = ? AND hidden = 0').bind(a1).first();
      if (!p) return err(404, 'not found');
      const had = await DB.prepare('SELECT 1 FROM likes WHERE post_id = ? AND user_id = ?').bind(a1, me.id).first();
      if (had) await DB.prepare('DELETE FROM likes WHERE post_id = ? AND user_id = ?').bind(a1, me.id).run();
      else await DB.prepare('INSERT OR IGNORE INTO likes (post_id, user_id, created) VALUES (?, ?, ?)').bind(a1, me.id, now()).run();
      const n = await DB.prepare('SELECT COUNT(*) AS n FROM likes WHERE post_id = ?').bind(a1).first<{ n: number }>();
      return J({ liked: !had, likes: n?.n ?? 0 });
    }
    if (a1 && a2 === 'comments' && m === 'GET') {
      const rows = (await DB.prepare(`SELECT c.id, c.body, c.created, c.user_id, c.parent_id, u.name, u.photo_key, u.verified FROM comments c JOIN users u ON u.id = c.user_id
        WHERE c.post_id = ? AND c.hidden = 0 AND c.user_id NOT IN (SELECT blocked FROM blocks WHERE blocker = ?) ORDER BY c.created ASC LIMIT 200`).bind(a1, myId).all<{ id: string; body: string; created: number; user_id: string; parent_id: string | null; name: string; photo_key: string | null; verified: number }>()).results;
      return J({ comments: rows.map((c) => ({ id: c.id, body: c.body, created: c.created, parent: c.parent_id ?? null, mine: c.user_id === me?.id, author: { id: c.user_id, name: c.name, photo: media(c.photo_key), verified: !!c.verified } })) });
    }
    if (a1 && a2 === 'comments' && m === 'POST') {
      if (!me) return err(401, 'not signed in');
      const p = await DB.prepare('SELECT id FROM posts WHERE id = ? AND hidden = 0').bind(a1).first();
      if (!p) return err(404, 'not found');
      const b = (await req.json().catch(() => ({}))) as { body?: string; parent?: string };
      const body = clean(b.body, 500);
      const parent = b.parent ? (await DB.prepare('SELECT id FROM comments WHERE id = ? AND post_id = ?').bind(clean(b.parent, 20), a1).first<{ id: string }>())?.id ?? null : null;
      if (!body) return err(400, 'empty');
      if (!me.terms_at) return err(428, 'terms');
      if (offensive(body)) return err(422, 'offensive');
      const today = await DB.prepare('SELECT COUNT(*) AS n FROM comments WHERE user_id = ? AND created > ?').bind(me.id, now() - 86400e3).first<{ n: number }>();
      if ((today?.n ?? 0) >= 100) return err(429, 'daily limit');
      const id = rid(10);
      await DB.prepare('INSERT INTO comments (id, post_id, user_id, body, created, parent_id) VALUES (?, ?, ?, ?, ?, ?)').bind(id, a1, me.id, body, now(), parent).run();
      return J({ comment: { id, body, created: now(), parent, mine: true, author: { id: me.id, name: me.name, photo: media(me.photo_key), verified: !!me.verified } } }, 201);
    }
    if (a1 && a2 === 'report' && m === 'POST') {
      if (!me) return err(401, 'not signed in');
      const p = await DB.prepare('SELECT id FROM posts WHERE id = ?').bind(a1).first();
      if (!p) return err(404, 'not found');
      const had = await DB.prepare('SELECT 1 FROM reports WHERE post_id = ? AND user_id = ?').bind(a1, me.id).first();
      if (!had) {
        await DB.batch([
          DB.prepare('INSERT INTO reports (post_id, user_id, created) VALUES (?, ?, ?)').bind(a1, me.id, now()),
          // hidden automatically after 3 reports, or at once when the developer reports it
          DB.prepare('UPDATE posts SET reports = reports + 1, hidden = CASE WHEN reports + 1 >= 3 OR ? = 1 THEN 1 ELSE hidden END WHERE id = ?').bind(isAdmin(env, me) ? 1 : 0, a1),
        ]);
      }
      return J({ ok: true });
    }
    if (a1 && !a2 && m === 'DELETE') {
      if (!me) return err(401, 'not signed in');
      const p = await DB.prepare('SELECT * FROM posts WHERE id = ?').bind(a1).first<PostRow>();
      if (!p) return err(404, 'not found');
      if (p.user_id !== me.id && !isAdmin(env, me)) return err(403, 'forbidden');
      if (p.img_key) await MEDIA.delete(p.img_key).catch(() => undefined);
      await DB.batch([
        DB.prepare('DELETE FROM reports WHERE post_id = ?').bind(a1), DB.prepare('DELETE FROM likes WHERE post_id = ?').bind(a1),
        DB.prepare('DELETE FROM comment_reports WHERE comment_id IN (SELECT id FROM comments WHERE post_id = ?)').bind(a1), DB.prepare('DELETE FROM comments WHERE post_id = ?').bind(a1),
        DB.prepare('DELETE FROM posts WHERE id = ?').bind(a1),
      ]);
      return J({ ok: true });
    }
  }
  return err(404, 'not found');
}

/** "PB": the longest shared catch of this species by this angler — only once he has shared at least two measured ones. */
export const PB_SQL = `(CASE WHEN p.length_cm IS NOT NULL
      AND p.length_cm >= (SELECT MAX(p2.length_cm) FROM posts p2 WHERE p2.user_id = p.user_id AND p2.species = p.species AND p2.hidden = 0)
      AND (SELECT COUNT(*) FROM posts p3 WHERE p3.user_id = p.user_id AND p3.species = p.species AND p3.hidden = 0 AND p3.length_cm IS NOT NULL) >= 2
      THEN 1 ELSE 0 END)`;
interface PostRow { id: string; user_id: string; species: string; caught_on: string; place: string | null; lake: string | null; img_key: string; created: number; hidden: number; reports: number; caption: string | null; length_cm: number | null; weight_g?: number | null; method?: string | null; cond?: string | null; kind?: string | null }
interface FeedRow extends PostRow { u_name: string; u_photo: string | null; u_verified: number; n_likes: number; n_comments: number; liked: number; pb?: number }
const postOut = (p: PostRow, u?: UserRow) => ({
  id: p.id, species: p.species, caughtOn: p.caught_on, place: p.place, lake: p.lake, img: media(p.img_key), created: p.created, caption: p.caption ?? null, lengthCm: p.length_cm ?? null, weightG: p.weight_g ?? null,
  kind: p.kind === 'q' ? 'q' : 'catch', method: p.method ?? null, cond: (() => { try { return p.cond ? JSON.parse(p.cond) as Record<string, number> : null; } catch { return null; } })(),
  ...(u ? { author: { id: u.id, name: u.name, photo: media(u.photo_key), verified: !!u.verified } } : {}),
});
