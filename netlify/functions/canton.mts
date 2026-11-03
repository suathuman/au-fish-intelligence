import { json, upstream } from '../lib/http';

/** GET /api/canton?lat&lng → canton abbreviation from swisstopo swissBOUNDARIES3D (geo.admin identify). */
export default async (req: Request) => {
  const q = new URL(req.url).searchParams;
  const lat = Number(q.get('lat')), lng = Number(q.get('lng'));
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return json({ error: 'lat/lng' }, 400);
  const u = `https://api3.geo.admin.ch/rest/services/api/MapServer/identify?geometry=${lng},${lat}&geometryType=esriGeometryPoint&sr=4326&layers=all:ch.swisstopo.swissboundaries3d-kanton-flaeche.fill&tolerance=0&returnGeometry=false&imageDisplay=1,1,96&mapExtent=${lng - 0.001},${lat - 0.001},${lng + 0.001},${lat + 0.001}&lang=de`;
  try {
    const j = (await (await upstream(u, 8000)).json()) as { results?: { attributes?: Record<string, unknown> }[] };
    const a = j.results?.[0]?.attributes ?? null;
    const ak = (a?.ak ?? a?.kantonskuerzel ?? null) as string | null;
    return json({ canton: ak, name: (a?.name ?? null) as string | null, attributes: a }, 200, 86400);
  } catch (e) {
    return json({ error: String(e instanceof Error ? e.message : e) }, 502);
  }
};
