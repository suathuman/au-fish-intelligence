import { getStore } from '@netlify/blobs';
import { json } from '../lib/http';

/** GET /api/health → result of the last scheduled data check (written hourly by snapshot.mts). */
export default async () => {
  const h = await getStore('verification').get('health/latest', { type: 'json' }).catch(() => null);
  return json(h ?? { error: 'no check yet' }, h ? 200 : 404, 300);
};
