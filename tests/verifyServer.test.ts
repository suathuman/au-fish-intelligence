import { describe, expect, it, vi } from 'vitest';
import { createRequire } from 'node:module';
import type { D1 } from '../functions/lib/community';
import { health, snapshot, verification } from '../functions/lib/verify';

const { DatabaseSync } = createRequire(import.meta.url)('node:sqlite') as { DatabaseSync: new (f: string) => { prepare(q: string): { get(...a: never[]): unknown; all(...a: never[]): unknown[]; run(...a: never[]): unknown } } };
function d1(): D1 {
  const db = new DatabaseSync(':memory:');
  const stmt = (q: string, args: unknown[] = []) => ({
    bind: (...v: unknown[]) => stmt(q, v),
    first: async () => (db.prepare(q).get(...(args as never[])) ?? null) as never,
    all: async () => ({ results: db.prepare(q).all(...(args as never[])) as never[] }),
    run: async () => db.prepare(q).run(...(args as never[])),
  });
  return { prepare: (q: string) => stmt(q), batch: async (s) => Promise.all(s.map((x) => x.run())) } as D1;
}
const h0 = Math.floor(Date.now() / 3600e3) * 3600 - 6 * 3600;
const series = (f: (i: number) => number) => Array.from({ length: 120 }, (_, i) => f(i));
const forecast = { latitude: 47.25, longitude: 8.65, elevation: 406, hourly: {
  time: series((i) => h0 + i * 3600), temperature_2m_ecmwf_ifs: series(() => 9), wind_speed_10m_ecmwf_ifs: series(() => 6),
  wind_direction_10m_ecmwf_ifs: series(() => 230), wind_gusts_10m_ecmwf_ifs: series(() => 15), weather_code_ecmwf_ifs: series(() => 2),
  pressure_msl_ecmwf_ifs: series(() => 1015), cloud_cover_ecmwf_ifs: series(() => 50), precipitation_ecmwf_ifs: series(() => 0) } };
let calls = 0;
vi.stubGlobal('fetch', async (url: string) => {
  calls++;
  if (String(url).startsWith('https://api.open-meteo.com/')) return new Response(JSON.stringify(forecast));
  throw new Error('offline ' + url); // station and lake model unreachable in the test
});

describe('server data check and verification history (D1)', () => {
  const env = { DB: d1() };
  it('answers the health check on the spot when nothing is stored, and says what failed', async () => {
    const r = await health(env); const h = await r.json() as { ok: boolean; checks: { id: string; ok: boolean }[]; errors: { obs: string | null } };
    expect(r.status).toBe(200);
    expect(h.checks.length).toBeGreaterThan(0);
    expect(h.errors.obs).toContain('offline');
    expect(h.ok).toBe(false); // the station was unreachable: never reported as fine
  });
  it('stores the hourly snapshot and serves the stored check afterwards', async () => {
    const s = await snapshot(env.DB);
    expect(s.errors.forecast).toBeNull();
    const before = calls;
    const h = await (await health(env)).json() as { checkedAt: number };
    expect(h.checkedAt).toBe(s.checkedAt);
    expect(calls).toBe(before); // served from D1, no new upstream calls
  });
  it('reports the real counts; with no observations there is no invented accuracy', async () => {
    const v = await (await verification(env)).json() as { snapshots: number; observations: number; result: unknown[] };
    expect(v.snapshots).toBe(1);
    expect(v.observations).toBe(0);
    expect(JSON.stringify(v.result)).not.toContain('NaN');
  });
  it('is a 404 without a database', async () => expect((await verification({})).status).toBe(404));
});
