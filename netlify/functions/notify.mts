import { getStore } from '@netlify/blobs';
import { buildForecastUrl, parseForecast, isThunder } from '../../src/services/openmeteo';
import { AU_HARBOR } from '../../src/config/location';
import { scoreHour } from '../../src/fishing/engine';
import { sunTimes } from '../../src/lib/sun';
import { zurichParts } from '../../src/lib/time';
import { upstream } from '../lib/http';
import { allSubs, send } from '../lib/push';

const SP = ['egli', 'zander', 'hecht'] as const;
const NAME = { egli: 'Egli', zander: 'Zander', hecht: 'Hecht' };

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
  let daily: string | null = null;
  if (local.hour === 19) {
    const tomorrow = zurichParts(now + 86400e3).date;
    const hours = f.hours.map((h, i) => ({ h, i })).filter(({ h }) => zurichParts(h.t).date === tomorrow);
    const sun = sunTimes(now + 86400e3, AU_HARBOR.lat, AU_HARBOR.lng);
    let best: { t: number; score: number; sp: string } | null = null;
    for (const { h, i } of hours) for (const sp of SP) {
      const s = scoreHour(sp, { hour: h, prevPressure3h: f.hours[i - 3]?.pressure ?? null, prevPressure24h: f.hours[i - 24]?.pressure ?? null, sunrise: sun.sunrise, sunset: sun.sunset, waterTemp: null, waterTrendPerDay: null });
      if (!s.blocked && (!best || s.score > best.score)) best = { t: h.t, score: s.score, sp: NAME[sp] };
    }
    if (best) {
      const hr = zurichParts(best.t).hour;
      const lbl = best.score >= 80 ? 'çok iyi' : best.score >= 70 ? 'iyi' : best.score >= 55 ? 'orta' : 'zayıf';
      daily = `Yarın en iyi: ${String(hr).padStart(2, '0')}:00 civarı, ${best.sp} — ${lbl} (${best.score}).`;
    }
  }

  const store = getStore('push');
  let sent = 0;
  for (const { key, sub } of subs) {
    let changed = false;
    if (danger && sub.prefs.storm && (!sub.lastStorm || now - sub.lastStorm > 6 * 3600e3)) {
      const hr = zurichParts(danger.t);
      const what = isThunder(danger.weatherCode) ? 'Gök gürültülü fırtına' : `Tehlikeli hamle ${danger.windGust?.toFixed(0)} km/s`;
      if (await send(key, sub, { title: '⚠ Au: fırtına uyarısı', body: `${what}, ${String(hr.hour).padStart(2, '0')}:00 civarı.`, tag: 'storm' })) { sub.lastStorm = now; changed = true; sent++; }
    }
    if (daily && sub.prefs.daily && sub.lastDaily !== local.date) {
      if (await send(key, sub, { title: '🎣 Yarın Au', body: daily, tag: 'daily' })) { sub.lastDaily = local.date; changed = true; sent++; }
    }
    if (changed) await store.setJSON(key, sub);
  }
  return new Response(`sent ${sent}`);
};

export const config = { schedule: '5 * * * *' };
