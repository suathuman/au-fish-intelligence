/** Client for accounts + community posts (/api/auth, /api/me, /api/posts, /api/u). Off until the host enables it. */
export interface Author { id: string; name: string; photo: string | null; verified: boolean }
export interface CPost { id: string; species: string; caughtOn: string; place: string | null; lake: string | null; img: string; created: number; caption?: string | null; lengthCm?: number | null; weightG?: number | null; kind?: 'catch' | 'q'; method?: string | null; bait?: string | null; cond?: Cond | null; likes?: number; comments?: number; liked?: boolean; pb?: boolean; author?: Author }
/** Conditions at the moment of the catch (from the journal entry or, for today's catches, the live data). */
export interface Cond { water?: number; air?: number; wind?: number; gust?: number; dir?: number; pressure?: number }
export interface CComment { id: string; body: string; created: number; parent?: string | null; mine: boolean; author: Author }
export interface Me { id: string; name: string; photo: string | null; spot: string | null; verified: boolean; phone: string | null; email: string | null; showPhone: boolean; showEmail?: boolean; terms?: boolean }
export interface Sub { status: 'none' | 'trial' | 'active' | 'past_due' | 'canceled' | 'gift'; plan: 'yearly' | 'season' | 'monthly' | null; until: number | null }

const TOK = 'aufish:session';
const tok = () => { try { return localStorage.getItem(TOK); } catch { return null; } };
const setTok = (t: string | null) => { try { if (t) localStorage.setItem(TOK, t); else localStorage.removeItem(TOK); } catch { /* ignore */ } };
const EVT = 'aufish-me';

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  const t = tok();
  const r = await fetch(path, { credentials: 'same-origin', ...init, headers: { ...(init.headers ?? {}), ...(t ? { authorization: `Bearer ${t}` } : {}) } });
  const b = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error((b as { error?: string }).error ?? `HTTP ${r.status}`), { status: r.status });
  return b as T;
}

export interface Config { enabled: boolean; google: string | null; email?: boolean; billing?: boolean; paywall?: boolean; featured?: boolean; support?: string | null }
const OFF: Config = { enabled: false, google: null, billing: false, paywall: false };
let cfg: Promise<Config> | null = null;
export const communityConfig = () => (cfg ??= fetch('/api/auth/config').then((r) => (r.ok ? r.json() : OFF)).catch(() => OFF));

let me: Me | null = null;
let sub: Sub = { status: 'none', plan: null, until: null };
let admin = false;
export const isAdminMe = () => admin;
export const getMe = () => me;
export const getSub = () => sub;
export const entitled = () => sub.status === 'trial' || sub.status === 'active' || sub.status === 'past_due' || sub.status === 'gift';
const emit = () => window.dispatchEvent(new Event(EVT));
export const onMe = (f: () => void) => { window.addEventListener(EVT, f); return () => window.removeEventListener(EVT, f); };
export async function loadMe(): Promise<Me | null> {
  if (!tok()) { me = null; return null; }
  try { const r = await call<{ user: Me; sub?: Sub; admin?: boolean }>('/api/me'); me = r.user; sub = r.sub ?? sub; admin = !!r.admin; } catch (e) { if ((e as { status?: number }).status === 401) setTok(null); me = null; }
  emit(); return me;
}
/** Sends a one-time sign-in link. Throws 'many' when rate-limited. */
export async function sendEmailLink(email: string, lang: string, name?: string) {
  const r = await fetch('/api/auth/email', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, lang, name }) });
  if (r.status === 429) throw new Error('many');
  if (!r.ok) throw new Error('fail');
}
/** Finishes sign-in from the link (?login=…). */
export async function signInEmailLink(token: string): Promise<Me> {
  const r = await call<{ user: Me; token: string }>('/api/auth/email/verify', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token }) });
  setTok(r.token); me = r.user;
  const ref = pendingRef();
  if (ref) { try { await redeem(ref); } catch { /* shown in the wallet */ } clearRef(); }
  await loadMe(); return r.user;
}

export async function signInGoogle(credential: string): Promise<Me> {
  const r = await call<{ user: Me; token: string }>('/api/auth/google', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ credential }) });
  setTok(r.token); me = r.user;
  const ref = pendingRef();
  if (ref) { try { await redeem(ref); } catch { /* shown in the wallet */ } clearRef(); }
  await loadMe(); return r.user;
}
/** Download everything the server stores about me (JSON). */
export async function exportData() {
  const t = tok(); const r = await fetch('/api/me/export', { headers: t ? { authorization: `Bearer ${t}` } : {} });
  if (!r.ok) throw new Error('export');
  const url = URL.createObjectURL(await r.blob()); const a = document.createElement('a'); a.href = url; a.download = 'bisszyt-daten.json'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 5000);
}
export async function signOut() { try { await call('/api/auth/logout', { method: 'POST' }); } catch { /* ignore */ } setTok(null); me = null; emit(); }
export async function updateMe(f: { name: string; phone: string; showPhone: boolean; showEmail?: boolean; spot: string; photo?: Blob | null; removePhoto?: boolean }) {
  const fd = new FormData();
  fd.append('name', f.name); fd.append('phone', f.phone); fd.append('showPhone', String(f.showPhone)); fd.append('showEmail', String(!!f.showEmail)); fd.append('spot', f.spot);
  if (f.photo) fd.append('photo', f.photo, 'avatar.jpg');
  else if (f.removePhoto) fd.append('removePhoto', 'true');
  me = (await call<{ user: Me }>('/api/me', { method: 'PUT', body: fd })).user; emit(); return me;
}
export const importFeatured = () => call<{ added: number }>('/api/admin/import-featured', { method: 'POST' });
export async function deleteAccount() { await call('/api/me', { method: 'DELETE' }); setTok(null); me = null; emit(); }
export interface FeedQ { lake?: string; species?: string; following?: boolean; foryou?: { offset: number; myLake?: string; targets?: string[] } }
export const listPosts = (before?: number, f: FeedQ = {}) => {
  const q = new URLSearchParams(); if (before) q.set('before', String(before)); if (f.lake) q.set('lake', f.lake); if (f.species) q.set('species', f.species); if (f.following) q.set('feed', 'following');
  if (f.foryou && !f.lake && !f.species && !f.following) { q.set('feed', 'foryou'); q.set('offset', String(f.foryou.offset)); if (f.foryou.myLake) q.set('myLake', f.foryou.myLake); if (f.foryou.targets?.length) q.set('targets', f.foryou.targets.join(',')); q.delete('before'); }
  const s = q.toString();
  return call<{ posts: CPost[] }>(`/api/posts${s ? `?${s}` : ''}`).then((r) => r.posts);
};
export const toggleLike = (id: string) => call<{ liked: boolean; likes: number }>(`/api/posts/${encodeURIComponent(id)}/like`, { method: 'POST' });
export const listComments = (id: string) => call<{ comments: CComment[] }>(`/api/posts/${encodeURIComponent(id)}/comments`).then((r) => r.comments);
export const addComment = (id: string, body: string, parent?: string | null) => call<{ comment: CComment }>(`/api/posts/${encodeURIComponent(id)}/comments`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ body, parent: parent ?? undefined }) }).then((r) => r.comment);
export interface FoundUser { id: string; name: string; photo: string | null; verified: boolean; spot: string | null; posts: number }
export const searchUsers = (q: string) => call<{ users: FoundUser[] }>(`/api/u?q=${encodeURIComponent(q)}`).then((r) => r.users);
export interface TodayLake { lake: string; n: number; last: number; species: Record<string, number> }
export const todayLakes = () => call<{ day: string; lakes: TodayLake[] }>('/api/posts/today').then((r) => r.lakes);
/** Ties this phone's push subscription to the signed-in account (community notifications). */
export async function linkPush(endpoint: string, on = true) { if (!tok()) return; await call('/api/me/push', { method: on ? 'PUT' : 'DELETE', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ endpoint }) }).catch(() => undefined); }
export const deleteComment = (id: string) => call(`/api/comments/${encodeURIComponent(id)}`, { method: 'DELETE' });
export const reportComment = (id: string) => call(`/api/comments/${encodeURIComponent(id)}/report`, { method: 'POST' });
export interface Profile { user: Me; posts: CPost[]; followers: number; followingN: number; following: boolean; blocked: boolean }
export const userProfile = (id: string) => call<Profile>(`/api/u/${encodeURIComponent(id)}`);
export const setFollow = (id: string, on: boolean) => call<{ following: boolean }>(`/api/u/${encodeURIComponent(id)}/follow`, { method: on ? 'POST' : 'DELETE' });
export const setBlock = (id: string, on: boolean) => call<{ blocked: boolean }>(`/api/u/${encodeURIComponent(id)}/block`, { method: on ? 'POST' : 'DELETE' });
export const topPosts = () => call<{ posts: CPost[] }>('/api/posts/top').then((r) => r.posts);
export const getPost = (id: string) => call<{ post: CPost }>(`/api/posts/${encodeURIComponent(id)}`).then((r) => r.post);
export async function acceptTerms() { await call('/api/me/terms', { method: 'PUT' }); if (me) { me = { ...me, terms: true }; emit(); } }
export interface Activity { kind: 'like' | 'comment' | 'follow' | 'reply' | 'mention' | 'post'; created: number; post: { id: string; img: string } | null; body: string | null; actor: Author }
let unseen = 0;
const AEVT = 'aufish-activity';
export const unseenActivity = () => unseen;
export const onActivity = (f: () => void) => { window.addEventListener(AEVT, f); return () => window.removeEventListener(AEVT, f); };
export async function activity() { const r = await call<{ unseen: number; items: Activity[] }>('/api/activity'); unseen = r.unseen; window.dispatchEvent(new Event(AEVT)); return r.items; }
export async function markActivitySeen() { unseen = 0; window.dispatchEvent(new Event(AEVT)); await call('/api/activity', { method: 'PUT' }).catch(() => undefined); }
/** A shared post link (?post=ID) opened the app: the Community tab shows that post once. */
let shared: string | null = (() => {
  try {
    const u = new URL(location.href); const id = u.searchParams.get('post');
    if (!id) return null;
    u.searchParams.delete('post'); history.replaceState(null, '', u.pathname + u.search + u.hash);
    return /^[A-Za-z0-9_-]{4,40}$/.test(id) ? id : null;
  } catch { return null; }
})();
export const sharedPost = () => shared;
export const takeSharedPost = () => { const s = shared; shared = null; return s; };
/** Open one post in the Community tab (e.g. a catch tapped on the map). */
export const queuePost = (id: string) => { shared = id; };
export const postLink = (id: string) => `${location.origin}/?post=${encodeURIComponent(id)}`;
export async function createPost(p: { photo?: Blob | null; question?: boolean; species: string; caughtOn: string; place: string; lake: string; caption?: string; lengthCm?: number | null; weightG?: number | null; method?: string; bait?: string | null; cond?: Cond | null }) {
  const fd = new FormData();
  if (p.photo && !p.question) fd.append('photo', p.photo, 'catch.jpg');
  if (p.question) fd.append('kind', 'q');
  if (p.bait) fd.append('bait', p.bait);
  fd.append('species', p.species); fd.append('caughtOn', p.caughtOn); fd.append('place', p.place); fd.append('lake', p.lake);
  if (p.caption) fd.append('caption', p.caption); if (p.lengthCm) fd.append('lengthCm', String(p.lengthCm)); if (p.weightG) fd.append('weightG', String(p.weightG));
  if (p.method) fd.append('method', p.method); if (p.cond) fd.append('cond', JSON.stringify(p.cond));
  return (await call<{ post: CPost }>('/api/posts', { method: 'POST', body: fd })).post;
}
export const reportPost = (id: string) => call(`/api/posts/${encodeURIComponent(id)}/report`, { method: 'POST' });
export const deletePost = (id: string) => call(`/api/posts/${encodeURIComponent(id)}`, { method: 'DELETE' });

/** Google Identity Services button (script loaded only when sign-in is enabled). */
declare global { interface Window { google?: { accounts: { id: { initialize(o: { client_id: string; callback: (r: { credential: string }) => void; auto_select?: boolean }): void; renderButton(el: HTMLElement, o: Record<string, unknown>): void } } } } }
let gsi: Promise<void> | null = null;
export function loadGsi(): Promise<void> {
  return (gsi ??= new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = () => res(); s.onerror = () => { gsi = null; rej(new Error('gsi')); };
    document.head.appendChild(s);
  }));
}

// ---------------- referral + wallet + subscription ----------------
const REF = 'aufish:ref';
/** A link like /r/SUAT12 stores the code for sign-up and cleans the address bar. */
export function captureRef() {
  const m = /^\/[rg]\/([A-Za-z0-9-]{4,24})\/?$/.exec(location.pathname);
  if (!m) return;
  try { localStorage.setItem(REF, m[1]!.toUpperCase()); } catch { /* ignore */ }
  history.replaceState(null, '', '/');
}
/** Already signed in and opened a gift/invite link: redeem it right away (errors are shown where codes are entered). */
export async function redeemPending() { const c = pendingRef(); if (!c || !tok()) return; try { await redeem(c); } catch { /* used, expired … */ } clearRef(); await loadMe(); }
export const pendingRef = () => { try { return localStorage.getItem(REF); } catch { return null; } };
export const clearRef = () => { try { localStorage.removeItem(REF); } catch { /* ignore */ } };
export interface Wallet { code: string; link: string; availableRp: number; pendingRp: number; minOrderRp: number; friends: { name: string; status: string }[]; activeFriends: number; monthlyRp: number; canClaim: boolean }
export const wallet = () => call<Wallet>('/api/wallet');
/** Any code: a gift code (months of Pro) or a friend's invite code. */
export const redeem = (code: string) => call<{ kind: 'gift' | 'ref'; months?: number; until?: number }>('/api/redeem', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code }) });
export const checkCode = (code: string) => fetch(`/api/redeem/${encodeURIComponent(code)}`).then((r) => (r.ok ? r.json() : { kind: 'unknown' })).catch(() => ({ kind: 'unknown' })) as Promise<{ kind: 'gift' | 'ref' | 'unknown'; months?: number; valid?: boolean }>;
export interface Gift { code: string; months: number; maxUses: number; uses: number; note: string | null; created: number; expires: number | null }
export const adminGifts = () => call<{ gifts: Gift[] }>('/api/admin/gifts').then((r) => r.gifts);
export const createGifts = (o: { months: number; uses: number; count: number; note: string; days?: number }) => call<{ codes: string[] }>('/api/admin/gifts', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(o) }).then((r) => r.codes);
export const claimRef = (code: string) => call('/api/referral', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code }) });
export async function startTrial(plan: 'yearly' | 'season' | 'monthly') { const r = await call<{ url: string }>('/api/billing/checkout', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ plan }) }); location.href = r.url; }
export async function manageSub() { const r = await call<{ url: string }>('/api/billing/portal', { method: 'POST' }); location.href = r.url; }
export interface Address { name: string; street: string; zip: string; city: string; phone: string }
export const placeOrder = (items: { id: string; qty: number }[], address: Address) => call<{ order: { id: string; totalRp: number }; payUrl?: string }>('/api/orders', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ items, address }) });
export interface AdminOrder { id: string; u_name: string; u_email: string | null; items: { id: string; qty: number }[]; total_rp: number; address: Address; status: string; created: number }
export const setOrderStatus = (id: string, status: 'new' | 'ordered' | 'shipped' | 'cancelled') => call(`/api/admin/orders/${encodeURIComponent(id)}`, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ status }) });
export const adminOrders = () => call<{ orders: AdminOrder[] }>('/api/admin/orders').then((r) => r.orders);

/** "Beste Köder" at one lake: counts of shared catches per species and bait kind (no people, no spots). */
export interface LakeBaits { lake: string; catches: number; rows: { species: string; bait: string; n: number }[] }
const baitCache = new Map<string, { t: number; p: Promise<LakeBaits> }>();
export function lakeBaits(lake: string): Promise<LakeBaits> {
  const c = baitCache.get(lake);
  if (c && Date.now() - c.t < 10 * 60e3) return c.p;
  const p = fetch(`/api/posts/baits?lake=${encodeURIComponent(lake)}`).then((r) => (r.ok ? r.json() : { lake, catches: 0, rows: [] })).catch(() => ({ lake, catches: 0, rows: [] }));
  baitCache.set(lake, { t: Date.now(), p });
  return p;
}

/** Own rods kept with the account (same list on every device). */
export const getKit = () => call<{ kit: { rods?: unknown[] } | null }>('/api/me/kit').then((r) => r.kit);
export const putKit = (rods: unknown[]) => call('/api/me/kit', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ rods }) });

/** Direct messages. */
export interface ChatItem { id: string; status: 'request' | 'open'; mine: boolean; incoming: boolean; last: number; unread: number; muted: boolean; other: { id: string; name: string; photo: string | null }; preview: string; lastMine: boolean }
export interface ChatMsg { id: string; mine: boolean; body: string; t: number }
export type DmPolicy = 'all' | 'follows' | 'none';
export const listChats = () => call<{ dm: DmPolicy; chats: ChatItem[] }>('/api/chats');
export const openChat = (id: string) => call<{ status: 'request' | 'open'; mine: boolean; otherRead: number; msgs: ChatMsg[] }>(`/api/chats/${encodeURIComponent(id)}`);
export const startChat = (to: string, body: string) => call<{ id: string; status: string }>('/api/chats', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ to, body }) });
export const sendMsg = (id: string, body: string) => call(`/api/chats/${encodeURIComponent(id)}/msg`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ body }) });
export const chatAction = (id: string, a: 'accept' | 'decline' | 'mute' | 'unmute') => call(`/api/chats/${encodeURIComponent(id)}/${a === 'unmute' ? 'mute' : a}`, { method: a === 'unmute' ? 'DELETE' : 'POST' });
export const setDmPolicy = (dm: DmPolicy) => call('/api/chats/settings', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ dm }) });

export interface LeagueRowC { id: string; name: string; photo: string | null; points: number; catches: number; species: number; rank: number }
export interface League { month: string; current: boolean; endsAt: number; rules: { catch: number; perDay: number; length: number; species: number; like: number; likeCap: number }; table: LeagueRowC[]; me: LeagueRowC | null; players: number; biggest: { species: string; cm: number; postId: string; img: string | null; user: { id: string; name: string; photo: string | null } }[] }
export const league = (lake?: string, month?: string) => {
  const q = new URLSearchParams(); if (lake) q.set('lake', lake); if (month) q.set('month', month);
  const s = q.toString();
  return call<League>(`/api/league${s ? `?${s}` : ''}`);
};
