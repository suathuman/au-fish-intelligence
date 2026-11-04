import type { Bathy } from '../services/bathy';
import { bottomAt, spotGeo, fetchM, offsetPoint } from '../services/bathy';
import { distanceM, type Spot } from '../services/spots';
import type { MergedHour } from '../services/openmeteo';
import { scoreHour, type Score } from './engine';
import type { SpeciesId } from './rules';
import { lakeOf } from './lakes';
import { sunTimes } from '../lib/sun';

/**
 * DERIVED candidate shore spots near the user's favourites, found from swissBATHY3D:
 * a point at the edge of surveyed water (≥ ~5 m) whose casting range reaches deep water quickly (drop-off).
 * Shore access, private property and protected zones are NOT known — the UI must say so.
 */
export interface Potential { lat: number; lng: number; nearName: string; distM: number; depth: number; score: Score }

export function findPotential(b: Bathy, spots: Spot[], level: (lat: number, lng: number) => number, hour: MergedHour | null, prev3: number | null, species: SpeciesId, radius = 2500): Potential[] {
  if (!hour) return [];
  const centres = spots.filter((s) => s.fav).slice(0, 6);
  const out: Potential[] = [];
  for (const c of centres) {
    const step = 60;
    for (let dy = -radius; dy <= radius; dy += step) {
      for (let dx = -radius; dx <= radius; dx += step) {
        if (dx * dx + dy * dy > radius * radius) continue;
        const p = offsetPoint(offsetPoint(c.lat, c.lng, 0, dy).lat, offsetPoint(c.lat, c.lng, 0, dy).lng, 90, dx);
        if (!lakeOf(p.lat, p.lng)) continue;
        if (bottomAt(b, p.lat, p.lng)) continue; // we want the shallow/shore side of the survey edge
        // is surveyed water within 40 m? → edge point
        let near = false;
        for (let k = 0; k < 8 && !near; k++) { const q = offsetPoint(p.lat, p.lng, k * 45, 40); near = !!bottomAt(b, q.lat, q.lng); }
        if (!near) continue;
        const lv = level(p.lat, p.lng);
        const geo = spotGeo(b, p.lat, p.lng, lv, 60);
        if (geo.maxDepthNear == null || geo.maxDepthNear < 8) continue;
        out.push({ lat: p.lat, lng: p.lng, nearName: c.name, distM: distanceM(c.lat, c.lng, p.lat, p.lng), depth: geo.maxDepthNear,
          score: scoreHour(species, {
            hour, prevPressure3h: prev3, prevPressure24h: null, ...sunTimes(hour.t, p.lat, p.lng), waterTemp: null, waterTrendPerDay: null,
            spot: { maxDepthNear: geo.maxDepthNear, shoreFacing: geo.shoreFacing, fetchFor: (d) => fetchM(b, p.lat, p.lng, d) },
          }) });
      }
    }
  }
  // best first, keep points at least 400 m apart and away from existing spots
  out.sort((a, b2) => b2.score.score - a.score.score || b2.depth - a.depth);
  const picked: Potential[] = [];
  for (const o of out) {
    if (picked.some((p) => distanceM(p.lat, p.lng, o.lat, o.lng) < 400)) continue;
    if (spots.some((s) => distanceM(s.lat, s.lng, o.lat, o.lng) < 150)) continue;
    picked.push(o);
    if (picked.length >= 5) break;
  }
  return picked;
}
