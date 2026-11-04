/**
 * Lake-outline geometry (VECTOR25 polygons, WGS84) for any Swiss lake — works without bathymetry.
 * Local equirectangular projection around the spot is accurate to < 0.1 % over a few km.
 */
export type Ring = [number, number][]; // [lng, lat]
export type Poly = Ring[]; // outer + holes (islands)
export type MultiPoly = Poly[];

const R = 6371008.8;
const rad = (d: number) => (d * Math.PI) / 180;

export function project(lat0: number, lng0: number) {
  const kx = R * Math.cos(rad(lat0)) * (Math.PI / 180), ky = R * (Math.PI / 180);
  return { x: (lng: number) => (lng - lng0) * kx, y: (lat: number) => (lat - lat0) * ky, lng: (x: number) => lng0 + x / kx, lat: (y: number) => lat0 + y / ky };
}

function inRing(x: number, y: number, ring: Ring): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Point on open water (inside an outer ring and not inside an island). */
export function inWater(mp: MultiPoly, lat: number, lng: number): boolean {
  for (const p of mp) {
    if (!inRing(lng, lat, p[0])) continue;
    if (p.slice(1).some((h) => inRing(lng, lat, h))) return false;
    return true;
  }
  return false;
}

/** Distance (m) from a point to the nearest shoreline, plus that shore point. */
export function nearestShore(mp: MultiPoly, lat: number, lng: number): { d: number; lat: number; lng: number } {
  const P = project(lat, lng);
  let best = { d: Infinity, x: 0, y: 0 };
  for (const p of mp) for (const ring of p) {
    for (let i = 1; i < ring.length; i++) {
      const ax = P.x(ring[i - 1][0]), ay = P.y(ring[i - 1][1]), bx = P.x(ring[i][0]), by = P.y(ring[i][1]);
      const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy;
      const t = L ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / L)) : 0;
      const cx = ax + t * dx, cy = ay + t * dy, d = Math.hypot(cx, cy);
      if (d < best.d) best = { d, x: cx, y: cy };
    }
  }
  return { d: best.d, lat: P.lat(best.y), lng: P.lng(best.x) };
}

const EPS = 0.5; // m

/** Water intervals [from, to] (m) along a ray, via exact edge intersections (fast for any polygon size). */
export function waterIntervals(mp: MultiPoly, lat: number, lng: number, bearing: number, maxM = 20000): [number, number][] {
  const P = project(lat, lng);
  const dx = Math.sin(rad(bearing)), dy = Math.cos(rad(bearing));
  const ts: number[] = [];
  for (const p of mp) for (const ring of p) {
    for (let i = 1; i < ring.length; i++) {
      const ax = P.x(ring[i - 1][0]), ay = P.y(ring[i - 1][1]), bx = P.x(ring[i][0]), by = P.y(ring[i][1]);
      if ((ax > maxM && bx > maxM) || (ax < -maxM && bx < -maxM) || (ay > maxM && by > maxM) || (ay < -maxM && by < -maxM)) continue; // edge out of reach
      const ex = bx - ax, ey = by - ay, den = dx * ey - dy * ex;
      if (Math.abs(den) < 1e-12) continue;
      const t = (ax * ey - ay * ex) / den, u = (ax * dy - ay * dx) / den;
      if (t > EPS && t <= maxM && u >= 0 && u < 1) ts.push(t);
    }
  }
  ts.sort((a, b) => a - b);
  // start state is sampled just ahead along the ray, so a point exactly on the shoreline is unambiguous
  let wet = inWater(mp, P.lat(dy * EPS), P.lng(dx * EPS)), from = 0;
  const out: [number, number][] = [];
  for (const t of ts) { if (wet) out.push([from, t]); else from = t; wet = !wet; }
  if (wet) out.push([from, maxM]);
  return out;
}

/**
 * Open water along a bearing from a shore spot: allows up to `landGap` m of land before the first water
 * (the angler stands on the bank), bridges narrow spits/islands < 60 m, stops at the far shore.
 */
export function waterAlong(mp: MultiPoly, lat: number, lng: number, bearing: number, maxM = 20000, landGap = 120): number {
  const iv = waterIntervals(mp, lat, lng, bearing, maxM);
  if (!iv.length || iv[0][0] > landGap) return 0;
  let start = iv[0][0], end = iv[0][1];
  for (let i = 1; i < iv.length && iv[i][0] - end < 60; i++) end = iv[i][1];
  return end - start;
}

export interface ShoreGeo {
  /** bearing (°) from the spot toward open water */
  shoreFacing: number | null;
  /** metres of water reachable within a 60 m cast, sampled around the facing direction (0 = land locked) */
  distToWater: number;
  fetchFor: (windFrom: number) => number;
}

/** Shore orientation and fetch for any lake spot from its outline alone. */
export function shoreGeo(mp: MultiPoly, lat0: number, lng0: number): ShoreGeo {
  const ns = nearestShore(mp, lat0, lng0);
  // a spot set a bit inland (parking, path) is evaluated from the nearest bank
  const { lat, lng } = ns.d > 100 && !inWater(mp, lat0, lng0) ? ns : { lat: lat0, lng: lng0 };
  const cache = new Map<number, number>();
  const along = (b: number) => { const k = ((Math.round(b / 5) * 5) % 360 + 360) % 360; if (!cache.has(k)) cache.set(k, waterAlong(mp, lat, lng, k)); return cache.get(k)!; };
  let sx = 0, sy = 0;
  for (let b = 0; b < 360; b += 15) {
    const w = waterAlong(mp, lat, lng, b, 1500); // orientation only needs the near field
    sx += Math.sin(rad(b)) * w; sy += Math.cos(rad(b)) * w;
  }
  const facing = sx || sy ? ((Math.atan2(sx, sy) * 180) / Math.PI + 360) % 360 : null;
  return { shoreFacing: facing, distToWater: ns.d, fetchFor: (windFrom) => along(windFrom) };
}
