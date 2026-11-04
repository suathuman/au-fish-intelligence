/** Network + local cache with explicit staleness. Cached data is always labelled with its fetch time. */
export type SourceStatus = 'live' | 'cached' | 'error' | 'loading';

export interface Loaded<T> {
  data: T | null;
  fetchedAt: number | null;
  status: SourceStatus;
  error?: string;
}

export async function fetchWithTimeout(url: string, timeoutMs = 12000, retries = 1): Promise<Response> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), timeoutMs);
    try {
      const res = await fetch(url, { signal: ctl.signal });
      clearTimeout(timer);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res;
    } catch (e) {
      clearTimeout(timer);
      lastErr = e;
      if (attempt < retries) await new Promise((r) => setTimeout(r, 1000 * 2 ** attempt));
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error(String(lastErr));
}

const KEY = (k: string) => `aufish:cache:${k}`;

export function readCache<T>(key: string): { data: T; fetchedAt: number } | null {
  try {
    const raw = localStorage.getItem(KEY(key));
    return raw ? (JSON.parse(raw) as { data: T; fetchedAt: number }) : null;
  } catch {
    return null;
  }
}

export function writeCache<T>(key: string, data: T, fetchedAt = Date.now()) {
  try {
    localStorage.setItem(KEY(key), JSON.stringify({ data, fetchedAt }));
  } catch {
    /* quota / private mode — ignore, app still works live */
  }
}

/** Fetch → parse → cache; on failure return last cached copy marked 'cached' with the error. */
export async function loadSource<T>(key: string, url: string, parse: (json: unknown) => T, asText = false, retries = 2): Promise<Loaded<T>> {
  try {
    const res = await fetchWithTimeout(url, 15000, retries);
    const body = asText ? await res.text() : await res.json();
    const data = parse(body);
    // our server may answer with its last good copy when the upstream is down: keep that copy's age and mark it
    const b = body as { stale?: boolean; fetchedAt?: number } | null;
    const srvStale = !asText && !!b && typeof b === 'object' && b.stale === true;
    const fetchedAt = !asText && b && typeof b === 'object' && typeof b.fetchedAt === 'number' && b.fetchedAt <= Date.now() ? b.fetchedAt : Date.now();
    writeCache(key, data, fetchedAt);
    return { data, fetchedAt, status: srvStale ? 'cached' : 'live', error: srvStale ? 'upstream unavailable — last good copy' : undefined };
  } catch (e) {
    const c = readCache<T>(key);
    const error = e instanceof Error ? e.message : String(e);
    return c ? { data: c.data, fetchedAt: c.fetchedAt, status: 'cached', error } : { data: null, fetchedAt: null, status: 'error', error };
  }
}
