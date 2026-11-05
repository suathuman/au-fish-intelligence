/**
 * DERIVED: best shore positions on the selected lake for one forecast hour.
 * Candidates = shoreline every ~120 m within `radiusM` of the anchors + OSM piers/fishing spots on that lake.
 * Each candidate is scored with the same engine as saved spots, using its own shore orientation and fetch
 * (VECTOR25 outline) and, where swissBATHY3D exists, the depth within casting range. Access/permission unknown.
 */
import type { MultiPoly } from '../region/geometry';
import { shoreGeo, nearestShore, project, inWater, waterAlong } from '../region/geometry';
import type { Bathy } from '../services/bathy';
import { spotGeo } from '../services/bathy';
import type { MergedHour } from '../services/openmeteo';
import { scoreHour, type Score } from './engine';
import type { SpeciesId } from './rules';
import { sunTimes } from '../lib/sun';
import { distanceM } from '../services/spots';

export interface Candidate { lat: number; lng: number; kind: 'shore' | 'pier' | 'fishing'; name?: string | null; depth: number | null; facing: number | null; score: Score; distM: number }

/** Shoreline samples with the outward (water-side) normal of the local shore segment as facing. */
export function shorelinePoints(mp: MultiPoly, anchors: { lat: number; lng: number }[], radiusM: number, stepM = 120) {
  const out: { lat: number; lng: number; facing: number | null }[] = [];
  for (const p of mp) {
    const ring = p[0];
    let next = 0; // metres until the next sample along the ring
    for (let i = 1; i < ring.length; i++) {
      const [x0, y0] = ring[i - 1], [x1, y1] = ring[i];
      const P = project(y0, x0);
      const L = Math.hypot(P.x(x1), P.y(y1));
      let pos = next;
      while (pos <= L) {
        const f = L ? pos / L : 0;
        const pt = { lat: y0 + (y1 - y0) * f, lng: x0 + (x1 - x0) * f };
        if (anchors.some((a) => distanceM(a.lat, a.lng, pt.lat, pt.lng) <= radiusM)) {
          // segment bearing → the two normals; keep the one that points onto the water
          const brg = (Math.atan2(P.x(x1), P.y(y1)) * 180) / Math.PI;
          const Q = project(pt.lat, pt.lng);
          let facing: number | null = null;
          for (const nb of [brg + 90, brg - 90]) {
            const r = (nb * Math.PI) / 180;
            if (inWater(mp, Q.lat(Math.cos(r) * 15), Q.lng(Math.sin(r) * 15))) { facing = (nb + 360) % 360; break; }
          }
          out.push({ ...pt, facing });
        }
        pos += stepM;
      }
      next = pos - L;
    }
  }
  return out;
}

export function bestSpots(opts: {
  poly: MultiPoly; hour: MergedHour; prev3: number | null; species: SpeciesId; anchors: { lat: number; lng: number }[];
  bathy: Bathy | null; level: number; waterTemp: number | null; osm: { lat: number; lng: number; kind: 'pier' | 'fishing'; name?: string | null }[];
  allowed?: (ms: number) => boolean; radiusM?: number; exclude?: { lat: number; lng: number }[];
}): Candidate[] {
  const { poly, hour, species, anchors } = opts;
  const radius = opts.radiusM ?? 4000;
  const sun = sunTimes(hour.t, anchors[0].lat, anchors[0].lng);
  const cands: { lat: number; lng: number; kind: Candidate['kind']; name?: string | null }[] = [ // OSM piers / fishing spots
    ...opts.osm.filter((o) => anchors.some((a) => distanceM(a.lat, a.lng, o.lat, o.lng) <= radius) && nearestShore(poly, o.lat, o.lng).d < 40),
  ];
  const shore = shorelinePoints(poly, anchors, radius).filter((p) => p.facing != null);
  const out: Candidate[] = [];
  const all = [...cands.map((c) => ({ ...c, g: shoreGeo(poly, c.lat, c.lng) })),
    ...shore.map((p) => ({ lat: p.lat, lng: p.lng, kind: 'shore' as const, name: null, g: { shoreFacing: p.facing, fetchFor: (d: number) => waterAlong(poly, p.lat, p.lng, d) } }))];
  for (const c of all) {
    const g = c.g;
    if (g.shoreFacing == null) continue;
    const bg = opts.bathy && opts.bathy.grids.length ? spotGeo(opts.bathy, c.lat, c.lng, opts.level, 60) : null;
    const depth = bg?.maxDepthNear ?? null;
    const score = scoreHour(species, {
      hour, prevPressure3h: opts.prev3, prevPressure24h: null, sunrise: sun.sunrise, sunset: sun.sunset, waterTemp: opts.waterTemp, waterTrendPerDay: null,
      spot: { maxDepthNear: depth, shoreFacing: g.shoreFacing, fetchFor: g.fetchFor }, allowed: opts.allowed,
    });
    out.push({ lat: c.lat, lng: c.lng, kind: c.kind, name: c.name, depth, facing: g.shoreFacing, score, distM: Math.min(...anchors.map((a) => distanceM(a.lat, a.lng, c.lat, c.lng))) });
  }
  // best first (piers win ties: they reach deeper water), spread ≥ 350 m apart, not on top of saved spots
  // best score first; on equal scores the closer spot wins, then piers (reach deeper water), then depth
  out.sort((a, b) => b.score.score - a.score.score || Math.round(a.distM / 500) - Math.round(b.distM / 500) || Number(b.kind !== 'shore') - Number(a.kind !== 'shore') || (b.depth ?? 0) - (a.depth ?? 0));
  const picked: Candidate[] = [];
  for (const o of out) {
    if (picked.some((p) => distanceM(p.lat, p.lng, o.lat, o.lng) < 350)) continue;
    if ((opts.exclude ?? []).some((s) => distanceM(s.lat, s.lng, o.lat, o.lng) < 120)) continue;
    picked.push(o);
    if (picked.length >= 6) break;
  }
  return picked;
}
