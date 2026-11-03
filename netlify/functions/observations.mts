import { SMN_URL, parseSmnCsv } from '../../src/services/meteoswiss';
import { json, upstream } from '../lib/http';
import { withLastGood } from '../lib/cache';

/** GET /api/observations → last ~24 h of MeteoSwiss SMN WAE 10-min values (MEASURED). */
export default async () => {
  try {
    const r = await withLastGood('obs-wae', 4 * 60e3, async () => {
      const obs = parseSmnCsv(await (await upstream(SMN_URL('wae', 'now'))).text());
      if (!obs.length) throw new Error('empty CSV');
      return obs.filter((o) => o.t >= Date.now() - 24 * 3600e3);
    });
    return json({ source: 'MeteoSchweiz SwissMetNet WAE (OGD)', station: 'WAE', fetchedAt: r.savedAt, stale: r.stale, error: r.error, observations: r.data }, 200, 120);
  } catch (e) {
    return json({ error: String(e instanceof Error ? e.message : e) }, 502);
  }
};
