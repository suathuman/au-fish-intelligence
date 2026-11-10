/** The user's own rods. On the phone, and with the account once signed in (so they show on every device). */
export interface Rod { id: string; name: string; castMinG?: number; castMaxG?: number; lengthCm?: number }
const KEY = 'aufish:rods';
const EVT = 'aufish-rods';

export function listRods(): Rod[] {
  try { const r = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return Array.isArray(r) ? r.filter((x) => x && typeof x.id === 'string' && typeof x.name === 'string') : []; } catch { return []; }
}
function store(list: Rod[]) { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* storage blocked */ } window.dispatchEvent(new Event(EVT)); }
function save(list: Rod[]) {
  store(list);
  // mirror to the account when signed in (silently; the phone keeps its copy either way)
  void import('./community').then((c) => (c.getMe() ? c.putKit(list) : undefined)).catch(() => undefined);
}
export const onRods = (f: () => void) => { window.addEventListener(EVT, f); return () => window.removeEventListener(EVT, f); };
const g = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 && v <= 500 ? Math.round(v) : undefined);
export function addRod(name: string, castMinG?: number, castMaxG?: number, lengthCm?: number): Rod | null {
  const n = name.trim().slice(0, 60);
  if (!n) return null;
  let lo = g(castMinG), hi = g(castMaxG);
  if (lo && hi && lo > hi) [lo, hi] = [hi, lo];
  const len = g(lengthCm);
  const r: Rod = { id: crypto.randomUUID(), name: n, ...(lo ? { castMinG: lo } : {}), ...(hi ? { castMaxG: hi } : {}), ...(len && len >= 100 ? { lengthCm: len } : {}) };
  save([...listRods(), r]);
  return r;
}
export function removeRod(id: string) { save(listRods().filter((r) => r.id !== id)); }

/** After sign-in: rods from the account and from this phone together (same name = same rod), saved to both. */
export async function mergeAccountRods() {
  const c = await import('./community');
  if (!c.getMe()) return;
  const kit = await c.getKit().catch(() => null);
  const remote = (Array.isArray(kit?.rods) ? kit!.rods : []).filter((x): x is Rod => !!x && typeof (x as Rod).name === 'string' && typeof (x as Rod).id === 'string');
  const local = listRods();
  const key = (r: Rod) => r.name.trim().toLowerCase();
  const all = [...remote, ...local.filter((l) => !remote.some((r) => key(r) === key(l)))];
  store(all);
  if (all.length !== remote.length) await c.putKit(all).catch(() => undefined);
}
