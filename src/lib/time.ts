import { TIMEZONE } from '../config/location';

/** All canonical timestamps are UTC ISO strings / epoch ms. Display is always Europe/Zurich. */

const partsFmt = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

export interface ZurichParts {
  date: string; // YYYY-MM-DD in Zurich
  hour: number;
  minute: number;
}

export function zurichParts(ms: number): ZurichParts {
  const p = Object.fromEntries(partsFmt.formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour), minute: Number(p.minute) };
}

export function zurichDateKey(ms: number): string {
  return zurichParts(ms).date;
}

const timeFmt = new Intl.DateTimeFormat('tr-TR', { timeZone: TIMEZONE, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const dayFmt = new Intl.DateTimeFormat('tr-TR', { timeZone: TIMEZONE, weekday: 'short', day: 'numeric', month: 'short' });
const longFmt = new Intl.DateTimeFormat('tr-TR', {
  timeZone: TIMEZONE, weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

export const fmtTime = (ms: number) => timeFmt.format(new Date(ms));
export const fmtDay = (ms: number) => dayFmt.format(new Date(ms));
export const fmtLong = (ms: number) => longFmt.format(new Date(ms));

/** Human age string in Turkish, e.g. "12 dk önce". */
export function ageTr(ms: number, now = Date.now()): string {
  const s = Math.max(0, Math.round((now - ms) / 1000));
  if (s < 60) return 'az önce';
  const m = Math.round(s / 60);
  if (m < 60) return `${m} dk önce`;
  const h = Math.round(m / 60);
  if (h < 48) return `${h} sa önce`;
  return `${Math.round(h / 24)} gün önce`;
}

/** Group hourly UTC timestamps into Zurich calendar days (handles 23/25-hour DST days naturally). */
export function groupByZurichDay<T extends { t: number }>(items: T[]): { date: string; items: T[] }[] {
  const map = new Map<string, T[]>();
  for (const it of items) {
    const k = zurichDateKey(it.t);
    if (!map.has(k)) map.set(k, []);
    map.get(k)!.push(it);
  }
  return [...map.entries()].map(([date, its]) => ({ date, items: its }));
}

/** Index of the hourly slot that contains `now` (floor to hour), or the nearest future slot. */
export function currentHourIndex(times: number[], now = Date.now()): number {
  if (!times.length) return -1;
  for (let i = times.length - 1; i >= 0; i--) if (times[i] <= now) return i;
  return 0;
}

/** Is Zurich observing summer time (CEST) at this instant? */
export function isZurichSummerTime(ms: number): boolean {
  const name = new Intl.DateTimeFormat('en-US', { timeZone: TIMEZONE, timeZoneName: 'short' })
    .formatToParts(new Date(ms))
    .find((p) => p.type === 'timeZoneName')?.value ?? '';
  return name.includes('+2') || name === 'CEST';
}
