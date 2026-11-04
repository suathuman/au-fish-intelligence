/** The user's own tackle (optional). Stored on-device only. */
export interface Rod { id: string; name: string }
const KEY = 'aufish:rods';

export function listRods(): Rod[] {
  try { const r = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return Array.isArray(r) ? r.filter((x) => x && typeof x.id === 'string' && typeof x.name === 'string') : []; } catch { return []; }
}
function save(list: Rod[]) { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* storage blocked */ } }
export function addRod(name: string): Rod | null {
  const n = name.trim().slice(0, 60);
  if (!n) return null;
  const r = { id: crypto.randomUUID(), name: n };
  save([...listRods(), r]);
  return r;
}
export function removeRod(id: string) { save(listRods().filter((r) => r.id !== id)); }
