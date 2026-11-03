export const json = (body: unknown, status = 200, maxAge = 0) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': maxAge ? `public, max-age=${maxAge}` : 'no-store' },
  });

export async function upstream(url: string, timeoutMs = 15000): Promise<Response> {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const r = await fetch(url, { signal: ctl.signal, headers: { 'user-agent': 'au-fish-intelligence/1.0 (+netlify)' } });
    if (!r.ok) throw new Error(`upstream HTTP ${r.status}`);
    return r;
  } finally {
    clearTimeout(t);
  }
}
