import { SMN_URL, parseSmnCsv } from '../../src/services/meteoswiss';
import { json, upstream } from '../lib/http';

/** GET /api/observations → last ~24 h of MeteoSwiss SMN WAE 10-min values (MEASURED). */
export default async () => {
  try {
    const csv = await (await upstream(SMN_URL('wae', 'now'))).text();
    const obs = parseSmnCsv(csv);
    const since = Date.now() - 24 * 3600e3;
    return json({ source: 'MeteoSchweiz SwissMetNet WAE (OGD)', station: 'WAE', fetchedAt: Date.now(), observations: obs.filter((o) => o.t >= since) }, 200, 300);
  } catch (e) {
    return json({ error: String(e instanceof Error ? e.message : e) }, 502);
  }
};
