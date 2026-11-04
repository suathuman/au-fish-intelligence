import { SMN_URL, parseSmnCsv } from '../../src/services/meteoswiss';
import { json, upstream } from '../lib/http';
import { withLastGood } from '../lib/cache';

/** GET /api/observations?station=XXX → last ~24 h of MeteoSwiss SMN 10-min values (MEASURED). Default WAE (Wädenswil). */
export default async (req: Request) => {
  const st = (new URL(req.url).searchParams.get('station') ?? 'WAE').toUpperCase();
  if (!/^[A-Z0-9]{3}$/.test(st)) return json({ error: 'station' }, 400); // SwissMetNet abbreviations
  try {
    const r = await withLastGood(st === 'WAE' ? 'obs-wae' : `obs-${st}`, 4 * 60e3, async () => {
      const obs = parseSmnCsv(await (await upstream(SMN_URL(st, 'now'))).text());
      if (!obs.length) throw new Error('empty CSV');
      return obs.filter((o) => o.t >= Date.now() - 24 * 3600e3);
    });
    return json({ source: `MeteoSchweiz SwissMetNet ${st} (OGD)`, station: st, fetchedAt: r.savedAt, stale: r.stale, error: r.error, observations: r.data }, 200, 120);
  } catch (e) {
    return json({ error: String(e instanceof Error ? e.message : e) }, 502);
  }
};
