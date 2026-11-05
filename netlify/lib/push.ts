import { getStore } from '@netlify/blobs';
import webpush from 'web-push';

export interface Sub { subscription: webpush.PushSubscription; prefs: { storm: boolean; daily: boolean; lang?: import('../../src/i18n/core').Lang }; createdAt: number; lastStorm?: number; lastDaily?: string }

/** VAPID keys are generated once and kept in Netlify Blobs (no manual env setup needed). */
export async function vapid() {
  const s = getStore('push');
  let k = (await s.get('vapid', { type: 'json' })) as { publicKey: string; privateKey: string } | null;
  if (!k) {
    k = webpush.generateVAPIDKeys();
    await s.setJSON('vapid', k);
  }
  webpush.setVapidDetails('mailto:noreply@au-fish.invalid', k.publicKey, k.privateKey);
  return k;
}

export const subKey = async (endpoint: string) => {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(endpoint));
  return 'sub/' + [...new Uint8Array(h)].slice(0, 16).map((b) => b.toString(16).padStart(2, '0')).join('');
};

export async function allSubs(): Promise<{ key: string; sub: Sub }[]> {
  const s = getStore('push');
  const out: { key: string; sub: Sub }[] = [];
  for (const b of (await s.list({ prefix: 'sub/' })).blobs) {
    const sub = (await s.get(b.key, { type: 'json' })) as Sub | null;
    if (sub) out.push({ key: b.key, sub });
  }
  return out;
}

export async function send(key: string, sub: Sub, payload: { title: string; body: string; tag?: string }) {
  await vapid();
  try {
    await webpush.sendNotification(sub.subscription, JSON.stringify(payload), { TTL: 6 * 3600 });
    return true;
  } catch (e) {
    const code = (e as { statusCode?: number }).statusCode;
    if (code === 404 || code === 410) await getStore('push').delete(key); // expired subscription
    return false;
  }
}
