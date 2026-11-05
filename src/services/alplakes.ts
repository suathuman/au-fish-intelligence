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
