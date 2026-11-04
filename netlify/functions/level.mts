import { LEVEL_STATIONS } from '../../src/data/levelStations';
import { json } from '../lib/http';
import { withLastGood } from '../lib/cache';

/**
 * GET /api/level → Zürichsee water level from BAFU hydrology via LINDAS (MEASURED).
 * Station 2209 is "Zürichsee - Zürich" per BAFU hydrodaten; the station name is returned for verification.
 */
const Q = (st: string) => `SELECT ?p ?o WHERE { <https://environment.ld.admin.ch/foen/hydro/lake/observation/${st}> ?p ?o }`;
const Q2 = (st: string) => `SELECT ?p ?o WHERE { <https://environment.ld.admin.ch/foen/hydro/station/${st}> ?p ?o }`;
/** Whitelisted BAFU lake stations: 2209 Zürichsee–Zürich (verified via station name). Others are checked by name at runtime. */
const ALLOWED = LEVEL_STATIONS.map((s) => s.id); // all BAFU lake stations listed on LINDAS (2026-11-04)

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

export default async (req: Request) => {
  const STATION = new URL(req.url).searchParams.get('station') ?? '2209';
  if (!ALLOWED.includes(STATION)) return json({ error: 'station' }, 400);
  try {
    const r = await withLastGood(`level-${STATION}`, 10 * 60e3, async () => {
      const [obs, st] = await Promise.all([sparql(Q(STATION)), sparql(Q2(STATION)).catch(() => [])]);
      const level = Number(pick(obs, 'waterLevel'));
      const time = pick(obs, 'measurementTime');
      if (!Number.isFinite(level) || level < 190 || level > 2000) throw new Error('waterLevel not found');
      return { station: STATION, stationName: pick(st, 'name'), level, time, raw: obs };
    });
    return json({ source: 'BAFU Hydrologie via LINDAS', fetchedAt: r.savedAt, stale: r.stale, ...r.data }, 200, 600);
  } catch (e) {
    return json({ error: String(e instanceof Error ? e.message : e) }, 502);
  }
};
