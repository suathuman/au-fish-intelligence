import { ALPLAKES_BASE, alplakesTime } from '../../src/services/alplakes';
import { LAKE_MODEL_POINT } from '../../src/config/location';
import { json, upstream } from '../lib/http';
import { withLastGood } from '../lib/cache';

/** GET /api/lake?lat&lng&depth → Alplakes Delft3D Zürichsee temperature −24 h … +5 d (MODELLED). */
export default async (req: Request) => {
  const q = new URL(req.url).searchParams;
  const depth = Math.min(30, Math.max(0, Number(q.get('depth') ?? 1) || 1));
  const lat = Number(q.get('lat') ?? LAKE_MODEL_POINT.lat);
  const lng = Number(q.get('lng') ?? LAKE_MODEL_POINT.lng);
  const model = q.get('model') === 'mitgcm' ? 'mitgcm' : 'delft3d-flow';
  const lakeKey = ({ zurich: 'zurich', zug: 'zug' } as Record<string, string>)[q.get('key') ?? 'zurich'];
  if (!lakeKey) return json({ error: 'unsupported lake' }, 400);
  if (!(lat > 45.8 && lat < 47.9 && lng > 5.9 && lng < 10.6)) return json({ error: 'outside range' }, 400);
  const key = `lake-${lat.toFixed(3)}-${lng.toFixed(3)}-${depth}${lakeKey === 'zurich' ? '' : '-' + lakeKey}`;
  try {
    const r = await withLastGood(key, 2 * 3600e3, async () => {
      const now = Date.now();
      const start = Math.floor((now - 24 * 3600e3) / 10800e3) * 10800e3;
      return (await upstream(`${ALPLAKES_BASE}/simulations/point/${model}/${lakeKey}/${alplakesTime(start)}/${alplakesTime(start + 6 * 86400e3)}/${depth}/${lat}/${lng}`, 9000)).json();
    });
    return json({ source: `Eawag Alplakes ${model} (${lakeKey})`, fetchedAt: r.savedAt, stale: r.stale, raw: r.data }, 200, 900);
  } catch (e) {
    return json({ error: String(e instanceof Error ? e.message : e) }, 502);
  }
};
