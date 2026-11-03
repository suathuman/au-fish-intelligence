import { linearErrors, directionErrors, leadBucket, type ErrorStats } from '../lib/metrics';
import { CALM_THRESHOLD_KMH } from '../lib/wind';
import type { Observation } from './meteoswiss';
import { MODELS, type ModelId } from './openmeteo';

export interface FcSnapshot {
  issuedAt: number;
  forecast?: { t: number; w: Partial<Record<ModelId, number | null>>; g: Partial<Record<ModelId, number | null>>; d: Partial<Record<ModelId, number | null>> }[];
}

export interface VerifyRow {
  model: ModelId;
  bucket: string;
  speed: ErrorStats;
  gust: ErrorStats;
  dir: ErrorStats;
}

/**
 * Compare each forecast hour with the WAE hourly observation: mean of 10-min speeds in (t−60 min, t],
 * max gust in that window, direction of the last 10-min value. Observations at a land station:
 * results describe agreement with WAE, not with the harbour itself.
 */
export function hourlyObs(obs: Observation[], t: number) {
  const win = obs.filter((o) => o.t > t - 3600e3 && o.t <= t);
  const sp = win.map((o) => o.windSpeed).filter((x): x is number => x != null);
  const gu = win.map((o) => o.windGust).filter((x): x is number => x != null);
  const last = [...win].reverse().find((o) => o.windDir != null);
  if (sp.length < 3) return null; // require ≥ 30 min of data
  return { speed: sp.reduce((a, b) => a + b, 0) / sp.length, gust: gu.length ? Math.max(...gu) : null, dir: last?.windDir ?? null };
}

export function computeVerification(snaps: FcSnapshot[], obs: Observation[]): VerifyRow[] {
  const sorted = [...obs].sort((a, b) => a.t - b.t);
  const acc = new Map<string, { s: [number | null, number | null][]; g: [number | null, number | null][]; d: { fDir: number | null; oDir: number | null; oSpeed: number | null }[] }>();
  const obsCache = new Map<number, ReturnType<typeof hourlyObs>>();
  for (const snap of snaps) {
    for (const fh of snap.forecast ?? []) {
      if (fh.t <= snap.issuedAt) continue;
      if (!obsCache.has(fh.t)) obsCache.set(fh.t, hourlyObs(sorted, fh.t));
      const o = obsCache.get(fh.t);
      if (!o) continue;
      const bucket = leadBucket((fh.t - snap.issuedAt) / 3600e3);
      for (const m of MODELS) {
        const k = `${m.id}|${bucket}`;
        if (!acc.has(k)) acc.set(k, { s: [], g: [], d: [] });
        const a = acc.get(k)!;
        a.s.push([fh.w[m.id] ?? null, o.speed]);
        a.g.push([fh.g[m.id] ?? null, o.gust]);
        a.d.push({ fDir: fh.d[m.id] ?? null, oDir: o.dir, oSpeed: o.speed });
      }
    }
  }
  return [...acc.entries()]
    .map(([k, a]) => {
      const [model, bucket] = k.split('|') as [ModelId, string];
      return { model, bucket, speed: linearErrors(a.s), gust: linearErrors(a.g), dir: directionErrors(a.d, CALM_THRESHOLD_KMH) };
    })
    .filter((r) => r.speed.n > 0);
}
