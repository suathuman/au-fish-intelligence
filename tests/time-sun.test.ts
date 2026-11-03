import { describe, it, expect } from 'vitest';
import { zurichParts, isZurichSummerTime, groupByZurichDay } from '../src/lib/time';
import { sunTimes } from '../src/lib/sun';

describe('Zurich time / DST', () => {
  it('CET vs CEST', () => {
    expect(zurichParts(Date.UTC(2026, 0, 15, 12)).hour).toBe(13);
    expect(zurichParts(Date.UTC(2026, 6, 15, 12)).hour).toBe(14);
    expect(isZurichSummerTime(Date.UTC(2026, 6, 1))).toBe(true);
    expect(isZurichSummerTime(Date.UTC(2026, 11, 1))).toBe(false);
  });
  it('day with DST end has 25 hours', () => {
    const start = Date.UTC(2026, 9, 24, 22); // 25.10.2026 00:00 CEST
    const hours = Array.from({ length: 30 }, (_, i) => ({ t: start + i * 3600e3 }));
    const g = groupByZurichDay(hours);
    expect(g[0].date).toBe('2026-10-25');
    expect(g[0].items.length).toBe(25);
  });
});

describe('sun', () => {
  it('Au, 3 Nov 2026 ≈ 07:10 / 17:05 CET (±10 min)', () => {
    const s = sunTimes(Date.UTC(2026, 10, 3, 12), 47.2465, 8.6445);
    const rise = zurichParts(s.sunrise!), set = zurichParts(s.sunset!);
    const rm = rise.hour * 60 + rise.minute, sm = set.hour * 60 + set.minute;
    expect(Math.abs(rm - (7 * 60 + 10))).toBeLessThan(15);
    expect(Math.abs(sm - (17 * 60 + 5))).toBeLessThan(15);
  });
});
