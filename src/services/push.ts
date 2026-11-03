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

export interface Prefs { storm: boolean; daily: boolean }

export async function enablePush(prefs: Prefs): Promise<void> {
  if (!pushSupported()) throw new Error('Bu cihaz/tarayıcı bildirim desteklemiyor.');
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') throw new Error('Bildirim izni verilmedi (Ayarlar → Bildirimler → AU Fish).');
  const { publicKey } = (await (await fetch('/api/push')).json()) as { publicKey: string };
  const reg = await navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToU8(publicKey) }));
  const r = await fetch('/api/push', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ subscription: sub.toJSON(), prefs }) });
  if (!r.ok) throw new Error(`Sunucu kaydı başarısız (HTTP ${r.status})`);
}

export async function savePrefs(prefs: Prefs) {
  const sub = await currentSub();
  if (sub) await fetch('/api/push', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ subscription: sub.toJSON(), prefs }) });
}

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
