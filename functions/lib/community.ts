/**
 * Accounts + community posts on Cloudflare (D1 for data, R2 for photos).
 * Everything is off (`/api/auth/config` → enabled:false) until the owner binds DB + MEDIA and sets GOOGLE_CLIENT_ID.
 *
 * Privacy by design:
 *  - exact coordinates of a catch are never stored, only the place name the angler types or picks;
 *  - phone number is shown to others only when the user switched it on;
 *  - users can delete their account and all posts (also an App Store requirement).
 */

import { billing } from './billing';

// ---- minimal Cloudflare binding types (no extra dependency) ----
export interface D1Stmt { bind(...v: unknown[]): D1Stmt; first<T = Record<string, unknown>>(): Promise<T | null>; all<T = Record<string, unknown>>(): Promise<{ results: T[] }>; run(): Promise<unknown> }
export interface D1 { prepare(q: string): D1Stmt; batch(s: D1Stmt[]): Promise<unknown> }
export interface R2Obj { body: ReadableStream; httpMetadata?: { contentType?: string } }
export interface R2 { put(k: string, v: ArrayBuffer, o?: { httpMetadata?: { contentType?: string } }): Promise<unknown>; get(k: string): Promise<R2Obj | null>; delete(k: string | string[]): Promise<void> }
export interface Env { DB?: D1; MEDIA?: R2; GOOGLE_CLIENT_ID?: string; ADMIN_EMAILS?: string; JWKS_URL?: string;
  STRIPE_SECRET_KEY?: string; STRIPE_WEBHOOK_SECRET?: string; STRIPE_PRICE_YEARLY?: string; STRIPE_PRICE_MONTHLY?: string; PAYWALL?: string; APP_URL?: string }

export const J = (body: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra } });
export const err = (status: number, error: string) => J({ error }, status);

export const now = () => Date.now();
const b64url = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b instanceof Uint8Array ? b : new Uint8Array(b)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromB64url = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));
export const rid = (n = 16) => b64url(crypto.getRandomValues(new Uint8Array(n)));
const sha = async (s: string) => b64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
export const clean = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, max) : '');

export const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, google_sub TEXT UNIQUE, email TEXT, name TEXT NOT NULL, photo_key TEXT, phone TEXT, show_phone INTEGER NOT NULL DEFAULT 0, spot TEXT, verified INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL,
  ref_code TEXT UNIQUE, referred_by TEXT, stripe_customer TEXT UNIQUE, sub_status TEXT NOT NULL DEFAULT 'none', sub_plan TEXT, sub_until INTEGER);
CREATE TABLE IF NOT EXISTS ledger (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, amount_rp INTEGER NOT NULL, kind TEXT NOT NULL, source TEXT, friend_id TEXT, created INTEGER NOT NULL, available_at INTEGER NOT NULL, UNIQUE (kind, source, user_id));
CREATE INDEX IF NOT EXISTS ledger_user ON ledger(user_id);
CREATE TABLE IF NOT EXISTS orders (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, items TEXT NOT NULL, total_rp INTEGER NOT NULL, address TEXT NOT NULL, status TEXT NOT NULL, created INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL, created INTEGER NOT NULL, expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS posts (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, species TEXT NOT NULL, caught_on TEXT NOT NULL, place TEXT, lake TEXT, img_key TEXT NOT NULL, created INTEGER NOT NULL, hidden INTEGER NOT NULL DEFAULT 0, reports INTEGER NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS posts_created ON posts(created DESC);
CREATE INDEX IF NOT EXISTS posts_user ON posts(user_id, created DESC);
CREATE TABLE IF NOT EXISTS reports (post_id TEXT NOT NULL, user_id TEXT NOT NULL, created INTEGER NOT NULL, PRIMARY KEY (post_id, user_id));
`;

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

export interface UserRow { id: string; google_sub: string | null; email: string | null; name: string; photo_key: string | null; phone: string | null; show_phone: number; spot: string | null; verified: number; created: number;
  ref_code?: string | null; referred_by?: string | null; stripe_customer?: string | null; sub_status?: string; sub_plan?: string | null; sub_until?: number | null }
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
  phone: self || u.show_phone ? u.phone : null, ...(self ? { email: u.email, showPhone: !!u.show_phone } : {}),
});

// ---------------- images ----------------
const IMG_TYPES = ['image/jpeg', 'image/webp', 'image/png'];
const MAX_IMG = 3 * 1024 * 1024;
async function readImage(f: FormDataEntryValue | null): Promise<{ buf: ArrayBuffer; type: string } | string> {
  if (!f || typeof f === 'string') return 'photo missing';
  const file = f as File;
  if (!IMG_TYPES.includes(file.type)) return 'photo type';
  if (file.size > MAX_IMG) return 'photo too large';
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
  const enabled = !!(env.DB && env.MEDIA && env.GOOGLE_CLIENT_ID);
  const billingOn = !!(env.STRIPE_SECRET_KEY && env.STRIPE_PRICE_YEARLY && env.STRIPE_PRICE_MONTHLY);
  if (area === 'auth' && a1 === 'config') return J({ enabled, google: enabled ? env.GOOGLE_CLIENT_ID : null, billing: enabled && billingOn, paywall: enabled && billingOn && env.PAYWALL === 'on' });
  if (!enabled) return err(503, 'community not enabled on this host yet');
  const DB = env.DB!, MEDIA = env.MEDIA!;
  if (!schemaReady) { await DB.batch(SCHEMA.split(';').map((q) => q.trim()).filter(Boolean).map((q) => DB.prepare(q))); schemaReady = true; }
  const m = req.method;
  if (['wallet', 'referral', 'billing', 'orders', 'admin'].includes(area ?? '')) return billing(req, env, path);

  // POST /api/auth/google {credential}
  if (area === 'auth' && a1 === 'google' && m === 'POST') {
    const body = (await req.json().catch(() => ({}))) as { credential?: string };
    let c: GoogleClaims;
    try { c = await verifyGoogle(String(body.credential ?? ''), env.GOOGLE_CLIENT_ID!, env.JWKS_URL); } catch { return err(401, 'sign-in failed'); }
    let u = await DB.prepare('SELECT * FROM users WHERE google_sub = ?').bind(c.sub).first<UserRow>();
    const email = c.email_verified ? c.email ?? null : null;
    if (!u) {
      const id = rid(9);
      await DB.prepare('INSERT INTO users (id, google_sub, email, name, show_phone, verified, created) VALUES (?, ?, ?, ?, 0, 0, ?)').bind(id, c.sub, email, clean(c.name, 60) || 'Angler', now()).run();
      u = (await DB.prepare('SELECT * FROM users WHERE id = ?').bind(id).first<UserRow>())!;
    }
    const admin = isAdmin(env, { ...u, email });
    if (admin !== !!u.verified || (email && email !== u.email)) {
      await DB.prepare('UPDATE users SET verified = ?, email = ? WHERE id = ?').bind(admin ? 1 : 0, email ?? u.email, u.id).run();
      u = { ...u, verified: admin ? 1 : 0, email: email ?? u.email };
    }
    const tok = rid(32);
    await DB.prepare('INSERT INTO sessions (token_hash, user_id, created, expires) VALUES (?, ?, ?, ?)').bind(await sha(tok), u.id, now(), now() + SESSION_DAYS * 86400e3).run();
    return J({ user: publicUser(u, true), token: tok }, 200, { 'set-cookie': cookie(tok, SESSION_DAYS * 86400) });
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

  // /api/me
  if (area === 'me') {
    if (!me) return err(401, 'not signed in');
    if (m === 'GET') return J({ user: publicUser(me, true), admin: isAdmin(env, me), sub: { status: me.sub_status ?? 'none', plan: me.sub_plan ?? null, until: me.sub_until ?? null } });
    if (m === 'PUT') {
      const ct = req.headers.get('content-type') ?? '';
      let photoKey = me.photo_key;
      let b: Record<string, unknown>;
      if (ct.includes('multipart/form-data')) {
        const fd = await req.formData();
        b = Object.fromEntries([...fd.entries()].filter(([, v]) => typeof v === 'string'));
        if (fd.get('photo')) {
          const img = await readImage(fd.get('photo'));
          if (typeof img === 'string') return err(400, img);
          const k = `a/${me.id}-${rid(4)}.${img.type.split('/')[1] === 'jpeg' ? 'jpg' : img.type.split('/')[1]}`;
          await MEDIA.put(k, img.buf, { httpMetadata: { contentType: img.type } });
          if (me.photo_key) await MEDIA.delete(me.photo_key).catch(() => undefined);
          photoKey = k;
        }
      } else b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
      const name = clean(b.name, 60) || me.name;
      const phone = clean(b.phone, 20);
      if (phone && !/^\+?[0-9 ()-]{6,20}$/.test(phone)) return err(400, 'phone');
      const show = b.showPhone === true || b.showPhone === 'true' ? 1 : 0;
      await DB.prepare('UPDATE users SET name = ?, phone = ?, show_phone = ?, spot = ?, photo_key = ? WHERE id = ?')
        .bind(name, phone || null, show, clean(b.spot, 80) || null, photoKey, me.id).run();
      const u = (await DB.prepare('SELECT * FROM users WHERE id = ?').bind(me.id).first<UserRow>())!;
      return J({ user: publicUser(u, true) });
    }
    if (m === 'DELETE') {
      const keys = (await DB.prepare('SELECT img_key FROM posts WHERE user_id = ?').bind(me.id).all<{ img_key: string }>()).results.map((r) => r.img_key);
      if (me.photo_key) keys.push(me.photo_key);
      if (keys.length) await MEDIA.delete(keys).catch(() => undefined);
      await DB.batch([
        DB.prepare('DELETE FROM reports WHERE user_id = ? OR post_id IN (SELECT id FROM posts WHERE user_id = ?)').bind(me.id, me.id),
        DB.prepare('DELETE FROM posts WHERE user_id = ?').bind(me.id),
        DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(me.id),
        DB.prepare('DELETE FROM users WHERE id = ?').bind(me.id),
      ]);
      return J({ ok: true }, 200, { 'set-cookie': cookie('', 0) });
    }
    return err(405, 'method');
  }

  // /api/u/<id> public profile with posts
  if (area === 'u' && a1 && m === 'GET') {
    const u = await DB.prepare('SELECT * FROM users WHERE id = ?').bind(a1).first<UserRow>();
    if (!u) return err(404, 'not found');
    const posts = (await DB.prepare('SELECT * FROM posts WHERE user_id = ? AND hidden = 0 ORDER BY created DESC LIMIT 60').bind(u.id).all<PostRow>()).results;
    return J({ user: publicUser(u, me?.id === u.id), posts: posts.map((p) => postOut(p, u)) });
  }

  // /api/posts
  if (area === 'posts') {
    if (!a1 && m === 'GET') {
      const before = Number(new URL(req.url).searchParams.get('before')) || now() + 1;
      const rows = (await DB.prepare(`SELECT p.*, u.name AS u_name, u.photo_key AS u_photo, u.verified AS u_verified FROM posts p JOIN users u ON u.id = p.user_id
        WHERE p.hidden = 0 AND p.created < ? ORDER BY p.created DESC LIMIT 30`).bind(before).all<PostRow & { u_name: string; u_photo: string | null; u_verified: number }>()).results;
      return J({ posts: rows.map((p) => ({ ...postOut(p), author: { id: p.user_id, name: p.u_name, photo: media(p.u_photo), verified: !!p.u_verified } })) });
    }
    if (!a1 && m === 'POST') {
      if (!me) return err(401, 'not signed in');
      const today = await DB.prepare('SELECT COUNT(*) AS n FROM posts WHERE user_id = ? AND created > ?').bind(me.id, now() - 86400e3).first<{ n: number }>();
      if ((today?.n ?? 0) >= 20) return err(429, 'daily limit');
      const fd = await req.formData();
      const img = await readImage(fd.get('photo'));
      if (typeof img === 'string') return err(400, img);
      const species = clean(fd.get('species'), 40);
      const caught = clean(fd.get('caughtOn'), 10);
      if (!species) return err(400, 'species');
      if (!/^\d{4}-\d{2}(-\d{2})?$/.test(caught)) return err(400, 'date');
      const id = rid(10);
      const key = `p/${id}.${img.type.split('/')[1] === 'jpeg' ? 'jpg' : img.type.split('/')[1]}`;
      await MEDIA.put(key, img.buf, { httpMetadata: { contentType: img.type } });
      await DB.prepare('INSERT INTO posts (id, user_id, species, caught_on, place, lake, img_key, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
        .bind(id, me.id, species, caught, clean(fd.get('place'), 80) || null, clean(fd.get('lake'), 40) || null, key, now()).run();
      const p = (await DB.prepare('SELECT * FROM posts WHERE id = ?').bind(id).first<PostRow>())!;
      return J({ post: postOut(p, me) }, 201);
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
      await MEDIA.delete(p.img_key).catch(() => undefined);
      await DB.batch([DB.prepare('DELETE FROM reports WHERE post_id = ?').bind(a1), DB.prepare('DELETE FROM posts WHERE id = ?').bind(a1)]);
      return J({ ok: true });
    }
  }
  return err(404, 'not found');
}

interface PostRow { id: string; user_id: string; species: string; caught_on: string; place: string | null; lake: string | null; img_key: string; created: number; hidden: number; reports: number }
const postOut = (p: PostRow, u?: UserRow) => ({
  id: p.id, species: p.species, caughtOn: p.caught_on, place: p.place, lake: p.lake, img: media(p.img_key), created: p.created,
  ...(u ? { author: { id: u.id, name: u.name, photo: media(u.photo_key), verified: !!u.verified } } : {}),
});
