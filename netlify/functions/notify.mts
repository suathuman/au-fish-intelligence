import { getStore } from '@netlify/blobs';
import { buildForecastUrl, parseForecast, isThunder } from '../../src/services/openmeteo';
import { AU_HARBOR } from '../../src/config/location';
import { scoreHour } from '../../src/fishing/engine';
import { sunTimes } from '../../src/lib/sun';
import { zurichParts } from '../../src/lib/time';
import { upstream } from '../lib/http';
import { allSubs, send } from '../lib/push';
import { translate } from '../../src/i18n/core';

const SP = ['egli', 'zander', 'hecht'] as const;
const NAME = { egli: 'Egli', zander: 'Zander', hecht: 'Hecht' } as const;

/**
 * Hourly: (1) storm / dangerous-gust warning for the next 12 h at Au (max once per 6 h),
 * (2) around 19:00 Zurich a summary of tomorrow's best window. Server-side scores omit depth/water data → approximate.
 */
export default async () => {
  const subs = await allSubs();
  if (!subs.length) return new Response('no subs');
  const f = parseForecast(await (await upstream(buildForecastUrl(AU_HARBOR.lat, AU_HARBOR.lng, 3))).json());
  const now = Date.now();
  const next = f.hours.filter((h) => h.t >= now && h.t < now + 12 * 3600e3);
  const danger = next.find((h) => isThunder(h.weatherCode) || (h.windGust ?? 0) >= 55);

  const local = zurichParts(now);
  let daily: { hour: string; sp: 'Egli' | 'Zander' | 'Hecht'; score: number } | null = null;
  if (local.hour === 19) {
    const tomorrow = zurichParts(now + 86400e3).date;
    const hours = f.hours.map((h, i) => ({ h, i })).filter(({ h }) => zurichParts(h.t).date === tomorrow);
    const sun = sunTimes(now + 86400e3, AU_HARBOR.lat, AU_HARBOR.lng);
    let best: { t: number; score: number; sp: string } | null = null;
    for (const { h, i } of hours) for (const sp of SP) {
      const s = scoreHour(sp, { hour: h, prevPressure3h: f.hours[i - 3]?.pressure ?? null, prevPressure24h: f.hours[i - 24]?.pressure ?? null, sunrise: sun.sunrise, sunset: sun.sunset, waterTemp: null, waterTrendPerDay: null });
      if (!s.blocked && (!best || s.score > best.score)) best = { t: h.t, score: s.score, sp: NAME[sp] };
    }
    if (best) daily = { hour: String(zurichParts(best.t).hour).padStart(2, '0'), sp: best.sp as 'Egli' | 'Zander' | 'Hecht', score: best.score };
  }

  const store = getStore('push');
  let sent = 0;
  for (const { key, sub } of subs) {
    let changed = false;
    const L = sub.prefs.lang ?? 'tr';
    if (danger && sub.prefs.storm && (!sub.lastStorm || now - sub.lastStorm > 6 * 3600e3)) {
      const what = isThunder(danger.weatherCode) ? translate(L, 'push.thunder') : translate(L, 'push.gust', { v: danger.windGust?.toFixed(0) ?? '' });
      const body = translate(L, 'push.storm', { what, hour: String(zurichParts(danger.t).hour).padStart(2, '0') });
      if (await send(key, sub, { title: translate(L, 'push.stormTitle'), body, tag: 'storm' })) { sub.lastStorm = now; changed = true; sent++; }
    }
    if (daily && sub.prefs.daily && sub.lastDaily !== local.date) {
      const s = daily.score;
      const label = translate(L, s >= 80 ? 'score.veryGood' : s >= 70 ? 'score.good' : s >= 55 ? 'score.ok' : 'score.weak');
      const body = translate(L, 'push.daily', { hour: daily.hour, species: translate(L, `sp.${daily.sp}`), label, score: s });
      if (await send(key, sub, { title: translate(L, 'push.dailyTitle'), body, tag: 'daily' })) { sub.lastDaily = local.date; changed = true; sent++; }
    }
    if (changed) await store.setJSON(key, sub);
  }
  return new Response(`sent ${sent}`);
};

export const config = { schedule: '5 * * * *' };
