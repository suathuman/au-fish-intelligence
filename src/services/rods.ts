/** The user's own tackle (optional). Stored on-device only. */
export interface Rod { id: string; name: string; castMinG?: number; castMaxG?: number }
const KEY = 'aufish:rods';

export function listRods(): Rod[] {
  try { const r = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return Array.isArray(r) ? r.filter((x) => x && typeof x.id === 'string' && typeof x.name === 'string') : []; } catch { return []; }
}
function save(list: Rod[]) { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* storage blocked */ } }
const g = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 && v <= 500 ? Math.round(v) : undefined);
export function addRod(name: string, castMinG?: number, castMaxG?: number): Rod | null {
  const n = name.trim().slice(0, 60);
  if (!n) return null;
  let lo = g(castMinG), hi = g(castMaxG);
  if (lo && hi && lo > hi) [lo, hi] = [hi, lo];
  const r: Rod = { id: crypto.randomUUID(), name: n, ...(lo ? { castMinG: lo } : {}), ...(hi ? { castMaxG: hi } : {}) };
  save([...listRods(), r]);
  return r;
}
export function removeRod(id: string) { save(listRods().filter((r) => r.id !== id)); }
