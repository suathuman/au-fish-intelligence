import { getStore } from '@netlify/blobs';

/** Serve fresh upstream data; on failure fall back to the last good copy (marked stale). */
export async function withLastGood<T>(key: string, maxFreshMs: number, produce: () => Promise<T>): Promise<{ data: T; stale: boolean; savedAt: number; error?: string }> {
  let store: ReturnType<typeof getStore> | null = null;
  try { store = getStore('lastgood'); } catch { store = null; }
  if (store) {
    const c = (await store.get(key, { type: 'json' }).catch(() => null)) as { data: T; savedAt: number } | null;
    if (c && Date.now() - c.savedAt < maxFreshMs) return { data: c.data, stale: false, savedAt: c.savedAt };
    try {
      const data = await produce();
      const savedAt = Date.now();
      await store.setJSON(key, { data, savedAt }).catch(() => undefined);
      return { data, stale: false, savedAt };
    } catch (e) {
      if (c) return { data: c.data, stale: true, savedAt: c.savedAt, error: String(e instanceof Error ? e.message : e) };
      throw e;
    }
  }
  return { data: await produce(), stale: false, savedAt: Date.now() };
}
