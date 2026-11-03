import { json } from '../lib/http';
import { withLastGood } from '../lib/cache';

/**
 * GET /api/level → Zürichsee water level from BAFU hydrology via LINDAS (MEASURED).
 * Station 2209 is "Zürichsee - Zürich" per BAFU hydrodaten; the station name is returned for verification.
 */
const STATION = '2209';
const Q = `SELECT ?p ?o WHERE { <https://environment.ld.admin.ch/foen/hydro/lake/observation/${STATION}> ?p ?o }`;
const Q2 = `SELECT ?p ?o WHERE { <https://environment.ld.admin.ch/foen/hydro/station/${STATION}> ?p ?o }`;

async function sparql(q: string) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 9000);
  try {
    const r = await fetch('https://lindas.admin.ch/query', {
      method: 'POST', signal: ctl.signal,
      headers: { 'content-type': 'application/x-www-form-urlencoded', accept: 'application/sparql-results+json' },
      body: new URLSearchParams({ query: q }),
    });
    if (!r.ok) throw new Error(`LINDAS HTTP ${r.status}`);
    const j = (await r.json()) as { results: { bindings: { p: { value: string }; o: { value: string } }[] } };
    return j.results.bindings.map((b) => [b.p.value, b.o.value] as const);
  } finally { clearTimeout(t); }
}
const pick = (rows: readonly (readonly [string, string])[], suffix: string) => rows.find(([p]) => p.toLowerCase().endsWith(suffix.toLowerCase()))?.[1] ?? null;

export default async () => {
  try {
    const r = await withLastGood('level-2209', 10 * 60e3, async () => {
      const [obs, st] = await Promise.all([sparql(Q), sparql(Q2).catch(() => [])]);
      const level = Number(pick(obs, 'waterLevel'));
      const time = pick(obs, 'measurementTime');
      if (!Number.isFinite(level) || level < 390 || level > 420) throw new Error('waterLevel not found');
      return { station: STATION, stationName: pick(st, 'name'), level, time, raw: obs };
    });
    return json({ source: 'BAFU Hydrologie via LINDAS', fetchedAt: r.savedAt, stale: r.stale, ...r.data }, 200, 600);
  } catch (e) {
    return json({ error: String(e instanceof Error ? e.message : e) }, 502);
  }
};
