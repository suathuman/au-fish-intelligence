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

let LOCALE = 'tr-TR';
let fmts = build(LOCALE);
function build(loc: string) {
  return {
    time: new Intl.DateTimeFormat(loc, { timeZone: TIMEZONE, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }),
    day: new Intl.DateTimeFormat(loc, { timeZone: TIMEZONE, weekday: 'short', day: 'numeric', month: 'short' }),
    long: new Intl.DateTimeFormat(loc, { timeZone: TIMEZONE, weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }),
    weekday: new Intl.DateTimeFormat(loc, { timeZone: TIMEZONE, weekday: 'long' }),
    wshort: new Intl.DateTimeFormat(loc, { timeZone: TIMEZONE, weekday: 'short' }),
    dm: new Intl.DateTimeFormat(loc, { timeZone: TIMEZONE, day: 'numeric', month: 'short' }),
  };
}
/** Switch display locale (called by the i18n provider). All instants stay UTC; display is Europe/Zurich. */
export function setLocale(loc: string) { if (loc !== LOCALE) { LOCALE = loc; fmts = build(loc); } }
export const getLocale = () => LOCALE;

export const fmtTime = (ms: number) => fmts.time.format(new Date(ms));
export const fmtDay = (ms: number) => fmts.day.format(new Date(ms));
export const fmtLong = (ms: number) => fmts.long.format(new Date(ms));
export const fmtWeekday = (ms: number) => fmts.weekday.format(new Date(ms));
export const fmtWeekdayShort = (ms: number) => fmts.wshort.format(new Date(ms)).replace('.', '');
export const fmtDayMonth = (ms: number) => fmts.dm.format(new Date(ms));

/** Age as translation key + n, e.g. { key: 'time.min', n: 12 }. */
export function ageParts(ms: number, now = Date.now()): { key: 'time.now' | 'time.min' | 'time.hour' | 'time.day'; n: number } {
  const s = Math.max(0, Math.round((now - ms) / 1000));
  if (s < 60) return { key: 'time.now', n: 0 };
  const m = Math.round(s / 60);
  if (m < 60) return { key: 'time.min', n: m };
  const h = Math.round(m / 60);
  if (h < 48) return { key: 'time.hour', n: h };
  return { key: 'time.day', n: Math.round(h / 24) };
}

/** Turkish age string (kept for server/tests). */
export function ageTr(ms: number, now = Date.now()): string {
  const a = ageParts(ms, now);
  return a.key === 'time.now' ? 'az önce' : a.key === 'time.min' ? `${a.n} dk önce` : a.key === 'time.hour' ? `${a.n} sa önce` : `${a.n} gün önce`;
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
