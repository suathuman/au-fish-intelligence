import { linkPush } from './community';
/** Web Push client. On iPhone this only works when the app is opened from the Home Screen (iOS 16.4+). */
export const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
export const isStandalone = () =>
  window.matchMedia?.('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;

const b64ToU8 = (b64: string) => {
  const pad = '='.repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
};

export async function currentSub(): Promise<PushSubscription | null> {
  if (!pushSupported()) return null;
  const reg = await navigator.serviceWorker.ready;
  return reg.pushManager.getSubscription();
}

export interface Prefs { storm: boolean; daily: boolean; social?: boolean; morning?: boolean; sps?: string[]; win?: number[]; pat?: import('../lib/patterns').PatPref; lang?: import('../i18n/core').Lang; name?: string; spot?: string; lat?: number; lng?: number }

export async function enablePush(prefs: Prefs): Promise<void> {
  if (!pushSupported()) throw new Error('unsupported');
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') throw new Error('denied');
  const { publicKey } = (await (await fetch('/api/push')).json()) as { publicKey: string };
  const reg = await navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToU8(publicKey) }));
  const r = await fetch('/api/push', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ subscription: sub.toJSON(), prefs }) });
  if (!r.ok) throw new Error(`server:${r.status}`);
  await linkPush(sub.endpoint);
}

export async function savePrefs(prefs: Prefs) {
  const sub = await currentSub();
  if (sub) { await fetch('/api/push', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ subscription: sub.toJSON(), prefs }) }); await linkPush(sub.endpoint); }
}
/** After sign-in: an existing subscription on this phone starts receiving this account's community notifications. */
export async function linkCurrentSub() { const sub = await currentSub().catch(() => null); if (sub) await linkPush(sub.endpoint); }

export async function testPush(): Promise<boolean> {
  const sub = await currentSub();
  if (!sub) return false;
  const r = await fetch('/api/push?test=1', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ subscription: sub.toJSON() }) });
  return r.ok && ((await r.json()) as { ok: boolean }).ok;
}

export async function disablePush() {
  const sub = await currentSub();
  if (!sub) return;
  await fetch('/api/push', { method: 'DELETE', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ endpoint: sub.endpoint }) }).catch(() => undefined);
  await sub.unsubscribe();
}
