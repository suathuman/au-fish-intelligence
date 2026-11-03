import { getStore } from '@netlify/blobs';
import { json } from '../lib/http';
import { vapid, subKey, send, type Sub } from '../lib/push';
import { translate } from '../../src/i18n/core';

/**
 * GET  /api/push            → { publicKey }
 * POST /api/push {subscription, prefs}   → store
 * POST /api/push?test=1 {subscription}   → send test notification
 * DELETE /api/push {endpoint}            → remove
 */
export default async (req: Request) => {
  try {
    const k = await vapid();
    if (req.method === 'GET') return json({ publicKey: k.publicKey });
    const body = (await req.json().catch(() => ({}))) as { subscription?: Sub['subscription']; prefs?: Sub['prefs']; endpoint?: string };
    const store = getStore('push');
    if (req.method === 'DELETE') {
      if (body.endpoint) await store.delete(await subKey(body.endpoint));
      return json({ ok: true });
    }
    if (!body.subscription?.endpoint) return json({ error: 'subscription missing' }, 400);
    const key = await subKey(body.subscription.endpoint);
    const prev = (await store.get(key, { type: 'json' })) as Sub | null;
    const sub: Sub = { subscription: body.subscription, prefs: body.prefs ?? prev?.prefs ?? { storm: true, daily: true }, createdAt: prev?.createdAt ?? Date.now(), lastStorm: prev?.lastStorm, lastDaily: prev?.lastDaily };
    await store.setJSON(key, sub);
    if (new URL(req.url).searchParams.get('test')) {
      const ok = await send(key, sub, { title: 'AU Fish', body: translate(sub.prefs.lang ?? 'tr', 'push.test'), tag: 'test' });
      return json({ ok });
    }
    return json({ ok: true });
  } catch (e) {
    return json({ error: String(e instanceof Error ? e.message : e) }, 500);
  }
};
