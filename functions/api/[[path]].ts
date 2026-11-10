/**
 * Cloudflare Pages Functions entry for /api/* — reuses the platform-neutral handlers in netlify/functions
 * (they take a standard Request and return a Response). Storage: in-memory per isolate + optional KV binding
 * "KV" for the last-good fallback, with throttled writes to stay inside the free KV write quota.
 * Push notifications: functions/lib/push.ts (D1; hourly run from GitHub Actions). Health check and verification history: functions/lib/verify.ts (D1, written by the same hourly run).
 */
import canton from '../../netlify/functions/canton.mts';
import lake from '../../netlify/functions/lake.mts';
import level from '../../netlify/functions/level.mts';
import observations from '../../netlify/functions/observations.mts';
import { setStoreImpl, type LastGoodStore } from '../../netlify/lib/cache';
import { json } from '../../netlify/lib/http';
import { community, type Env as CEnv } from '../lib/community';
import { maybeRun, push, type PushEnv } from '../lib/push';
import { health, verification } from '../lib/verify';

interface KV { get(k: string, t: 'json'): Promise<unknown>; put(k: string, v: string, o?: { expirationTtl?: number }): Promise<void> }
const mem = new Map<string, { data: unknown; savedAt: number }>();
const lastPut = new Map<string, number>();
const makeStore = (kv?: KV): LastGoodStore => ({
  async get(k) {
    const m = mem.get(k);
    if (m) return m;
    if (!kv) return null;
    const v = (await kv.get(`lg:${k}`, 'json').catch(() => null)) as { data: unknown; savedAt: number } | null;
    if (v) mem.set(k, v);
    return v;
  },
  async set(k, v) {
    mem.set(k, v as { data: unknown; savedAt: number });
    if (!kv) return;
    const now = Date.now();
    if (now - (lastPut.get(k) ?? 0) < 30 * 60e3) return; // ≤ 2 writes/hour/key
    lastPut.set(k, now);
    await kv.put(`lg:${k}`, JSON.stringify(v), { expirationTtl: 7 * 86400 }).catch(() => undefined);
  },
});

const routes: Record<string, (r: Request) => Promise<Response> | Response> = {
  canton, lake, level, observations,
};

const COMMUNITY = new Set(['auth', 'me', 'u', 'posts', 'media', 'wallet', 'referral', 'redeem', 'billing', 'orders', 'admin', 'comments', 'activity', 'chats', 'league']);

export const onRequest = async (ctx: { request: Request; params: { path?: string[] | string }; env: { KV?: KV } & CEnv & PushEnv; waitUntil?: (p: Promise<unknown>) => void }) => {
  setStoreImpl(makeStore(ctx.env.KV));
  // backup scheduler for notifications (GitHub cron is irregular) — never delays the response
  ctx.waitUntil?.(maybeRun(ctx.env).catch(() => undefined));
  const p = ctx.params.path;
  const parts = Array.isArray(p) ? p : p ? [p] : [];
  const name = parts[0];
  if (name && COMMUNITY.has(name)) {
    try { return await community(ctx.request, ctx.env, parts); } catch (e) { return json({ error: String(e instanceof Error ? e.message : e) }, 500); }
  }
  if (name === 'push') {
    try { return await push(ctx.request, ctx.env, parts); } catch (e) { return json({ error: String(e instanceof Error ? e.message : e) }, 500); }
  }
  if (name === 'health' || name === 'verification') {
    try { return await (name === 'health' ? health(ctx.env) : verification(ctx.env)); } catch (e) { return json({ error: String(e instanceof Error ? e.message : e) }, 500); }
  }
  const h = name ? routes[name] : undefined;
  if (!h) return json({ error: 'not found' }, 404);
  try { return await h(ctx.request); } catch (e) { return json({ error: String(e instanceof Error ? e.message : e) }, 500); }
};
