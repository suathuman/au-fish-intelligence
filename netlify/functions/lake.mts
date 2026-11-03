import { lakePointUrl } from '../../src/services/alplakes';
import { LAKE_MODEL_POINT } from '../../src/config/location';
import { json, upstream } from '../lib/http';

/** GET /api/lake?depth=1 → Alplakes Delft3D temperature, −24 h … +5 d (MODELLED). */
export default async (req: Request) => {
  const depth = Math.min(30, Math.max(0, Number(new URL(req.url).searchParams.get('depth') ?? 1) || 1));
  const now = Date.now();
  const start = Math.floor((now - 24 * 3600e3) / 10800e3) * 10800e3;
  const end = start + 6 * 86400e3;
  try {
    const body = await (await upstream(lakePointUrl(start, end, depth, LAKE_MODEL_POINT.lat, LAKE_MODEL_POINT.lng))).json();
    return json({ source: 'Eawag Alplakes Delft3D-Flow (zurich)', fetchedAt: now, raw: body }, 200, 1800);
  } catch (e) {
    return json({ error: String(e instanceof Error ? e.message : e) }, 502);
  }
};
