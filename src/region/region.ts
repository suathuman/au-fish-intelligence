/**
 * Resolves everything the app needs for ANY point in Switzerland:
 * lake (VECTOR25 outline), shore orientation + fetch, water-temperature model, level station,
 * nearest wind station, depth-map availability. Every field says where it came from.
 */
import { nearestShore, shoreGeo, inWater, type MultiPoly, type ShoreGeo } from './geometry';
import { CATALOG, simstratKey, levelStationFor, type LakeCatalog } from './catalog';
import type { LevelStation } from '../data/levelStations';

export interface LakeIndexEntry { gkz: number; name: string; km2: number | null; maxDepth: number | null; alt: number | null; regulated: boolean; bbox: [number, number, number, number]; center: [number, number] }
export interface LakeShape extends LakeIndexEntry { poly: MultiPoly }
export interface SmnStation { abbr: string; name: string; canton: string; lat: number; lng: number; alt: number | null; pressure: boolean; rain: boolean }

export interface Region {
  lat: number; lng: number;
  lake: LakeShape | null;
  /** metres from the spot to the shoreline of `lake` (negative = spot is on the water) */
  shoreDist: number | null;
  shore: ShoreGeo | null;
  catalog: LakeCatalog;
  waterModel: { kind: '3d'; model: string; key: string } | { kind: '1d'; key: string } | null;
  level: LevelStation | null;
  station: (SmnStation & { distKm: number; dAlt: number | null }) | null;
}

const cache = new Map<string, Promise<unknown>>();
const getJson = <T,>(url: string): Promise<T> => {
  if (!cache.has(url)) cache.set(url, fetch(url).then((r) => { if (!r.ok) throw new Error(`${url} HTTP ${r.status}`); return r.json(); }).catch((e) => { cache.delete(url); throw e; }));
  return cache.get(url) as Promise<T>;
};
export const loadLakeIndex = () => getJson<{ lakes: LakeIndexEntry[]; source: string }>('/meta/lakes.json').then((j) => j.lakes);
export const loadLake = (gkz: number) => getJson<LakeShape>(`/meta/lake/${gkz}.json`);
export const loadStations = () => getJson<{ stations: SmnStation[] }>('/meta/smn.json').then((j) => j.stations);

const PAD = 0.008; // ≈ 600–900 m around a lake's bbox
const km = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) => {
  const x = (b.lng - a.lng) * Math.cos(((a.lat + b.lat) / 2) * (Math.PI / 180)) * 111.32, y = (b.lat - a.lat) * 110.57;
  return Math.hypot(x, y);
};

/** Lake whose shoreline is closest to the point (within 600 m), or null. */
export async function findLake(lat: number, lng: number): Promise<{ lake: LakeShape; d: number } | null> {
  const idx = await loadLakeIndex();
  const cands = idx.filter((l) => lat >= l.bbox[0] - PAD && lat <= l.bbox[2] + PAD && lng >= l.bbox[1] - PAD && lng <= l.bbox[3] + PAD);
  let best: { lake: LakeShape; d: number } | null = null;
  const ctr = (l: LakeIndexEntry) => ((l.bbox[0] + l.bbox[2]) / 2 - lat) ** 2 + ((l.bbox[1] + l.bbox[3]) / 2 - lng) ** 2;
  for (const c of [...cands].sort((a, b) => ctr(a) - ctr(b)).slice(0, 8)) {
    const lake = await loadLake(c.gkz);
    const d = inWater(lake.poly, lat, lng) ? -nearestShore(lake.poly, lat, lng).d : nearestShore(lake.poly, lat, lng).d;
    if (d <= 600 && (!best || d < best.d)) best = { lake, d };
  }
  return best;
}

/**
 * The nearest lake shore from anywhere (home, car, train) up to maxKm away — for "Meinen Standort verwenden".
 * findLake() stays strict (≤ 600 m) for deciding whether a point is AT a lake.
 */
export async function findNearestLake(lat: number, lng: number, maxKm = 40): Promise<{ lake: LakeShape; d: number } | null> {
  const idx = await loadLakeIndex();
  const kmTo = (l: LakeIndexEntry) => {
    // distance to the lake's bounding box (0 inside), in km
    const dy = Math.max(l.bbox[0] - lat, 0, lat - l.bbox[2]) * 111.2;
    const dx = Math.max(l.bbox[1] - lng, 0, lng - l.bbox[3]) * 111.2 * Math.cos((lat * Math.PI) / 180);
    return Math.hypot(dx, dy);
  };
  const cands = idx.map((l) => ({ l, k: kmTo(l) })).filter((x) => x.k <= maxKm).sort((a, b) => a.k - b.k).slice(0, 10);
  let best: { lake: LakeShape; d: number } | null = null;
  for (const c of cands) {
    if (best && c.k * 1000 > best.d) break; // no closer shore possible
    const lake = await loadLake(c.l.gkz);
    const d = inWater(lake.poly, lat, lng) ? 0 : nearestShore(lake.poly, lat, lng).d;
    if (!best || d < best.d) best = { lake, d };
  }
  return best && best.d <= maxKm * 1000 ? best : null;
}

/** Nearest SwissMetNet wind station, preferring similar altitude (lake-level stations read lake wind best). */
export async function nearestStation(lat: number, lng: number, alt: number | null) {
  const st = await loadStations();
  const scored = st.map((s) => {
    const distKm = km({ lat, lng }, s);
    const dAlt = alt != null && s.alt != null ? s.alt - alt : null;
    return { ...s, distKm, dAlt, cost: distKm + (dAlt != null ? Math.max(0, Math.abs(dAlt) - 150) / 25 : 5) };
  }).sort((a, b) => a.cost - b.cost);
  const b = scored[0];
  return b && b.distKm <= 30 ? b : null;
}

export async function resolveRegion(lat: number, lng: number): Promise<Region> {
  const found = await findLake(lat, lng).catch(() => null);
  const lake = found?.lake ?? null;
  const catalog = lake ? CATALOG[lake.gkz] ?? {} : {};
  const m3 = catalog.model3d, s1 = lake ? simstratKey(lake.gkz, lat, lng) : null;
  return {
    lat, lng, lake, shoreDist: found?.d ?? null,
    shore: lake ? shoreGeo(lake.poly, lat, lng) : null,
    catalog,
    waterModel: m3 ? { kind: '3d', model: m3.model, key: m3.key } : s1 ? { kind: '1d', key: s1 } : null,
    level: lake ? levelStationFor(lake.gkz, lat, lng) : null,
    station: await nearestStation(lat, lng, lake?.alt ?? null).catch(() => null),
  };
}
