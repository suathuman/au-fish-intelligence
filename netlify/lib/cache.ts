/** Last-good cache, host-agnostic: Netlify Blobs on Netlify, KV/in-memory on Cloudflare (see setStoreImpl). */
export interface LastGoodStore { get(key: string): Promise<unknown | null>; set(key: string, value: unknown): Promise<void> }
let impl: LastGoodStore | null | undefined;
export const setStoreImpl = (s: LastGoodStore | null) => { impl = s; };

async function store(): Promise<LastGoodStore | null> {
  if (impl !== undefined) return impl;
  try {
    const { getStore } = await import('@netlify/blobs');
    const s = getStore('lastgood');
    return { get: (k) => s.get(k, { type: 'json' }), set: (k, v) => s.setJSON(k, v) };
  } catch {
    return null;
  }
}

/** Serve fresh upstream data; on failure fall back to the last good copy (marked stale). */
export async function withLastGood<T>(key: string, maxFreshMs: number, produce: () => Promise<T>): Promise<{ data: T; stale: boolean; savedAt: number; error?: string }> {
  const s = await store();
  if (s) {
    const c = (await s.get(key).catch(() => null)) as { data: T; savedAt: number } | null;
    if (c && Date.now() - c.savedAt < maxFreshMs) return { data: c.data, stale: false, savedAt: c.savedAt };
    try {
      const data = await produce();
      const savedAt = Date.now();
      await s.set(key, { data, savedAt }).catch(() => undefined);
      return { data, stale: false, savedAt };
    } catch (e) {
      if (c) return { data: c.data, stale: true, savedAt: c.savedAt, error: String(e instanceof Error ? e.message : e) };
      throw e;
    }
  }
  return { data: await produce(), stale: false, savedAt: Date.now() };
}
