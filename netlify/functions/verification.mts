import { getStore } from '@netlify/blobs';
import { computeVerification, type FcSnapshot } from '../../src/services/verify';
import type { Observation } from '../../src/services/meteoswiss';
import { json } from '../lib/http';

/** GET /api/verification → MAE/RMSE/bias per model & lead bucket vs WAE (last 14 days). */
export default async () => {
  const store = getStore('verification');
  const since = Date.now() - 14 * 86400e3;
  const snaps: FcSnapshot[] = [];
  const obs: Observation[] = [];
  for (const b of (await store.list({ prefix: 'fc/' })).blobs) {
    const s = (await store.get(b.key, { type: 'json' })) as FcSnapshot | null;
    if (s && s.issuedAt >= since) snaps.push(s);
  }
  for (const b of (await store.list({ prefix: 'obs/' })).blobs) {
    if (Number(b.key.slice(4)) < since) continue;
    const o = (await store.get(b.key, { type: 'json' })) as Observation | null;
    if (o) obs.push(o);
  }
  return json({ generatedAt: Date.now(), snapshots: snaps.length, observations: obs.length, result: computeVerification(snaps, obs) }, 200, 600);
};
