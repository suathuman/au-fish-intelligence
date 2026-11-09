import { z } from 'zod';

/**
 * Eawag Alplakes 3D lake model (Delft3D-Flow), lake key "zurich".
 * Verified 2026-11-03: GET https://alplakes-api.eawag.ch/simulations/point/delft3d-flow/zurich/{start}/{end}/{depth}/{lat}/{lng}
 * returns { time[], lat, lng, depth, distance, variables:{ temperature:{data,unit}, u, v } } in 3-hour steps, UTC.
 * MODELLED values — not a measurement at the harbour.
 */
export const ALPLAKES_BASE = 'https://alplakes-api.eawag.ch';

const pad = (n: number) => String(n).padStart(2, '0');
export const alplakesTime = (ms: number) => {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}${pad(d.getUTCHours())}00`;
};

export function lakePointUrl(startMs: number, endMs: number, depthM: number, lat: number, lng: number) {
  return `${ALPLAKES_BASE}/simulations/point/delft3d-flow/zurich/${alplakesTime(startMs)}/${alplakesTime(endMs)}/${depthM}/${lat}/${lng}`;
}

const VarSchema = z.object({ data: z.array(z.number().nullable()), unit: z.string().optional() }).passthrough();
const NumOrObj = z.union([z.number(), z.object({ data: z.number() }).passthrough()]).transform((v) => (typeof v === 'number' ? v : v.data));
export const LakePointSchema = z.object({
  time: z.array(z.string()),
  lat: z.number().optional(), // absent for Simstrat 1D (lake-wide)
  lng: z.number().optional(),
  // Alplakes returned plain numbers until Nov 2026, now { data, unit, description } objects — accept both.
  depth: NumOrObj,
  distance: NumOrObj.optional(),
  variables: z.object({ temperature: VarSchema.optional(), T: VarSchema.optional() }).passthrough(), // 3D: temperature, Simstrat 1D: T
});

export interface LakeSeries {
  model: string;
  gridLat: number | null;
  gridLng: number | null;
  depthM: number;
  distanceM: number | null;
  points: { t: number; temp: number | null }[];
}

export function parseLakePoint(json: unknown): LakeSeries {
  const r = LakePointSchema.parse(json);
  const v = r.variables.temperature ?? r.variables.T;
  if (!v) throw new Error('Alplakes: no temperature variable');
  const temps = v.data;
  return {
    model: r.variables.temperature ? '3d' : 'simstrat',
    gridLat: r.lat ?? null,
    gridLng: r.lng ?? null,
    depthM: r.depth,
    distanceM: r.distance ?? null,
    points: r.time.map((s, i) => ({ t: Date.parse(s.replace(/(\.\d{3})\d+/, '$1')), temp: temps[i] ?? null })).filter((p) => Number.isFinite(p.t)),
  };
}

/** Value at the latest model time ≤ now (nowcast), else first future. */
export function lakeNow(series: LakeSeries, now = Date.now()): { t: number; temp: number } | null {
  const valid = series.points.filter((p) => p.temp != null) as { t: number; temp: number }[];
  if (!valid.length) return null;
  const past = valid.filter((p) => p.t <= now);
  return past.length ? past[past.length - 1] : valid[0];
}

/** Vertical profile (GET /simulations/profile/{model}/{lake}/{time}/{lat}/{lng}, verified 09.11.2026): depth.data[] m from the surface, variables.temperature.data[] °C. */
export interface LakeProfile { t: number; gridLat: number | null; gridLng: number | null; points: { depth: number; temp: number }[] }
const ProfileSchema = z.object({
  time: z.string(),
  lat: z.number().optional(), lng: z.number().optional(),
  depth: z.union([z.array(z.number().nullable()), z.object({ data: z.array(z.number().nullable()) }).passthrough()]),
  variables: z.object({ temperature: VarSchema }).passthrough(),
});
export function parseProfile(json: unknown): LakeProfile {
  const r = ProfileSchema.parse(json);
  const d = Array.isArray(r.depth) ? r.depth : r.depth.data;
  const pts = d.map((depth, i) => ({ depth, temp: r.variables.temperature.data[i] ?? null }))
    .filter((p): p is { depth: number; temp: number } => p.depth != null && p.temp != null && Number.isFinite(p.depth) && Number.isFinite(p.temp) && p.temp > -2 && p.temp < 35)
    .sort((a, b) => a.depth - b.depth);
  if (pts.length < 3) throw new Error('profile: too few values');
  return { t: Date.parse(r.time), gridLat: r.lat ?? null, gridLng: r.lng ?? null, points: pts };
}

/** Thermocline = steepest drop between neighbouring layers when it is ≥ 0.5 °C per metre; null when the lake is mixed (winter). */
export function thermocline(p: LakeProfile): { depth: number; gradient: number } | null {
  let best: { depth: number; gradient: number } | null = null;
  for (let i = 1; i < p.points.length; i++) {
    const a = p.points[i - 1]!, b = p.points[i]!;
    const dz = b.depth - a.depth;
    if (dz <= 0) continue;
    const g = (a.temp - b.temp) / dz;
    if (!best || g > best.gradient) best = { depth: (a.depth + b.depth) / 2, gradient: g };
  }
  return best && best.gradient >= 0.5 ? best : null;
}

/** Depth ranges (m) where the profile lies inside [lo, hi] °C. */
export function depthsInBand(p: LakeProfile, lo: number, hi: number): [number, number][] {
  const out: [number, number][] = [];
  let start: number | null = null, last = 0;
  for (const x of p.points) {
    const inside = x.temp >= lo && x.temp <= hi;
    if (inside && start == null) start = x.depth;
    if (!inside && start != null) { out.push([start, last]); start = null; }
    last = x.depth;
  }
  if (start != null) out.push([start, last]);
  return out;
}
