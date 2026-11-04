import { ALPLAKES_BASE, alplakesTime } from '../../src/services/alplakes';
import { LAKE_MODEL_POINT } from '../../src/config/location';
import { json, upstream } from '../lib/http';
import { withLastGood } from '../lib/cache';

/** GET /api/lake?lat&lng&depth → Alplakes water temperature (3D point model or Simstrat 1D lake model), −24 h … +5 d (MODELLED). */
export default async (req: Request) => {
  const q = new URL(req.url).searchParams;
  const depth = Math.min(30, Math.max(0, Number(q.get('depth') ?? 1) || 1));
  const lat = Number(q.get('lat') ?? LAKE_MODEL_POINT.lat);
  const lng = Number(q.get('lng') ?? LAKE_MODEL_POINT.lng);
  const model = (['delft3d-flow', 'mitgcm', 'simstrat'] as const).find((m) => m === q.get('model')) ?? 'delft3d-flow';
  const lakeKey = q.get('key') ?? 'zurich';
  if (!/^[a-z]{3,45}$/.test(lakeKey)) return json({ error: 'unsupported lake' }, 400); // Alplakes lake keys are lowercase ascii
  if (!(lat > 45.8 && lat < 47.9 && lng > 5.9 && lng < 10.6)) return json({ error: 'outside range' }, 400);
  const key = model === 'simstrat' ? `lake1d-${lakeKey}-${depth}` : `lake-${lat.toFixed(3)}-${lng.toFixed(3)}-${depth}${lakeKey === 'zurich' ? '' : '-' + lakeKey}`;
  try {
    const r = await withLastGood(key, 2 * 3600e3, async () => {
      const now = Date.now();
      const start = Math.floor((now - 24 * 3600e3) / 10800e3) * 10800e3;
      const span = `${alplakesTime(start)}/${alplakesTime(start + 6 * 86400e3)}`;
      const url = model === 'simstrat'
        ? `${ALPLAKES_BASE}/simulations/1d/point/simstrat/${lakeKey}/${span}/${depth}` // lake-wide 1D model
        : `${ALPLAKES_BASE}/simulations/point/${model}/${lakeKey}/${span}/${depth}/${lat}/${lng}`;
      return (await upstream(url, 9000)).json();
    });
    return json({ source: `Eawag Alplakes ${model} (${lakeKey})`, fetchedAt: r.savedAt, stale: r.stale, raw: r.data }, 200, 900);
  } catch (e) {
    return json({ error: String(e instanceof Error ? e.message : e) }, 502);
  }
};
