/**
 * MeteoSwiss Open Government Data – SwissMetNet (SMN) 10-minute values.
 * Verified 2026-11-03: https://data.geo.admin.ch/ch.meteoschweiz.ogd-smn/wae/ogd-smn_wae_t_now.csv
 * Separator ';', timestamp 'DD.MM.YYYY HH:MM' (UTC per MeteoSwiss OGD documentation).
 * Licence: open use, source attribution required ("Quelle: MeteoSchweiz").
 *
 * Parameter codes (MeteoSwiss standard):
 *  tre200s0 air temperature 2 m [°C], ure200s0 relative humidity [%], prestas0 station pressure [hPa],
 *  fu3010z0 wind speed 10-min mean [km/h], fu3010z1 gust peak (1 s) [km/h], dkl010z0 wind direction 10-min mean [°],
 *  rre150z0 precipitation 10-min sum [mm]
 */
export const SMN_URL = (station: string, kind: 'now' | 'recent' = 'now') =>
  `https://data.geo.admin.ch/ch.meteoschweiz.ogd-smn/${station.toLowerCase()}/ogd-smn_${station.toLowerCase()}_t_${kind}.csv`;

export interface Observation {
  station: string;
  t: number; // UTC epoch ms (end of 10-min interval)
  temperature: number | null;
  humidity: number | null;
  pressure: number | null;
  windSpeed: number | null;
  windGust: number | null;
  windDir: number | null;
  precip10: number | null;
}

/** Parse 'DD.MM.YYYY HH:MM' as UTC. */
export function parseSmnTime(s: string): number | null {
  const m = /^(\d{2})\.(\d{2})\.(\d{4}) (\d{2}):(\d{2})$/.exec(s.trim());
  if (!m) return null;
  return Date.UTC(+m[3], +m[2] - 1, +m[1], +m[4], +m[5]);
}

const num = (s: string | undefined) => {
  if (s == null || s.trim() === '' || s.trim() === '-') return null;
  const v = Number(s);
  return Number.isFinite(v) ? v : null;
};

export function parseSmnCsv(csv: string): Observation[] {
  const lines = csv.replace(/\r/g, '').split('\n').filter((l) => l.trim());
  if (lines.length < 2) return [];
  const head = lines[0].split(';').map((h) => h.trim());
  const idx = (k: string) => head.indexOf(k);
  const iT = idx('reference_timestamp');
  const iS = idx('station_abbr');
  if (iT < 0 || iS < 0) throw new Error('SMN CSV: unerwartetes Format (Spalten fehlen)');
  const col = (cells: string[], k: string) => {
    const i = idx(k);
    return i >= 0 ? num(cells[i]) : null;
  };
  const out: Observation[] = [];
  for (const line of lines.slice(1)) {
    const c = line.split(';');
    const t = parseSmnTime(c[iT] ?? '');
    if (t == null) continue;
    out.push({
      station: c[iS],
      t,
      temperature: col(c, 'tre200s0'),
      humidity: col(c, 'ure200s0'),
      pressure: col(c, 'prestas0'),
      windSpeed: col(c, 'fu3010z0'),
      windGust: col(c, 'fu3010z1'),
      windDir: col(c, 'dkl010z0'),
      precip10: col(c, 'rre150z0'),
    });
  }
  return out.sort((a, b) => a.t - b.t);
}

/** Latest row that actually contains a wind measurement (rows with only precip are skipped). */
export function latestValid(obs: Observation[]): Observation | null {
  for (let i = obs.length - 1; i >= 0; i--) {
    const o = obs[i];
    if (o.windSpeed != null) return o; // the 'now' strip is about wind; a temperature-only row would show '—' for wind
  }
  return null;
}

/** Max gust over a trailing window (ms) ending at the latest valid observation. */
export function maxGustSince(obs: Observation[], windowMs: number): number | null {
  const last = latestValid(obs);
  if (!last) return null;
  const g = obs.filter((o) => o.t > last.t - windowMs && o.windGust != null).map((o) => o.windGust!);
  return g.length ? Math.max(...g) : null;
}
