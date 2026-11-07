import { describe, it, expect } from 'vitest';
import { scoreHour } from '../src/fishing/engine';
import { inClosedSeason, LEGAL_RULES, withinFishingHours } from '../src/fishing/rules';
import { TECHNIQUES } from '../src/fishing/tackle';
import type { MergedHour } from '../src/services/openmeteo';

const hour = (o: Partial<MergedHour>): MergedHour => ({
  t: Date.UTC(2026, 10, 3, 10), temperature: 10, apparent: 8, humidity: 80, precip: 0, precipProb: 10, weatherCode: 3, cloud: 80,
  pressure: 1015, windSpeed: 8, windDir: 240, windGust: 15, source: 'ecmwf_ifs', windSpread: 2, modelsWithData: 2,
  perModelWind: {}, perModelGust: {}, perModelDir: {}, ...o,
});
const base = { prevPressure3h: 1015, prevPressure24h: 1015, sunrise: null, sunset: null, waterTemp: 14, waterTrendPerDay: null };

describe('fishing engine', () => {
  it('blocks thunderstorms and dangerous gusts', () => {
    expect(scoreHour('egli', { ...base, hour: hour({ weatherCode: 95 }) }).blocked).toBe(true);
    expect(scoreHour('egli', { ...base, hour: hour({ windGust: 70 }) }).score).toBe(0);
  });
  it('blocks outside fishing hours (02:00 local)', () => {
    expect(scoreHour('zander', { ...base, hour: hour({ t: Date.UTC(2026, 10, 3, 1) }) }).blocked).toBe(true);
  });
  it('is bounded and explainable', () => {
    const s = scoreHour('egli', { ...base, hour: hour({}) });
    expect(s.score).toBeGreaterThanOrEqual(0);
    expect(s.score).toBeLessThanOrEqual(100);
    expect(s.factors.length).toBeGreaterThan(2);
  });
  it('missing water temp is neutral, not invented', () => {
    const s = scoreHour('egli', { ...base, waterTemp: null, hour: hour({}) });
    expect(s.factors.find((f) => f.key === 'water')!.delta).toBe(0);
  });
});

describe('rules & tackle', () => {
  it('Felchen closed season 20.11–31.12', () => {
    const fel = LEGAL_RULES.find((r) => r.species === 'Felchen')!;
    expect(inClosedSeason(fel, Date.UTC(2026, 10, 25))).toBe(true);
    expect(inClosedSeason(fel, Date.UTC(2026, 10, 3))).toBe(false);
  });
  it('fishing hours', () => {
    expect(withinFishingHours(4, true)).toBe(true);
    expect(withinFishingHours(4, false)).toBe(false);
  });
  it('every technique has a method group and a sane weight range', () => {
    for (const t of TECHNIQUES) { expect(t.group, t.id).toBeTruthy(); expect(t.weightG[0] < t.weightG[1], t.id).toBe(true); }
  });
});

import { dayScore, windWindows } from '../src/fishing/engine';
describe('engine v2', () => {
  it('onshore wind scores higher than offshore', () => {
    const spot = { maxDepthNear: 12, shoreFacing: 0 }; // shore faces north (deep water to the north)
    const on = scoreHour('zander', { ...base, spot, hour: hour({ windDir: 10, windSpeed: 12 }) });
    const off = scoreHour('zander', { ...base, spot, hour: hour({ windDir: 190, windSpeed: 12 }) });
    expect(on.score).toBeGreaterThan(off.score);
  });
  it('dayScore weighs the best window and a 6-hour session', () => {
    const mk = (score: number, blocked = false) => ({ species: 'egli' as const, t: score, score, blocked, factors: [] });
    // top3 = 70, six-hour mean = (80+70+60+10+0+0)/6 = 36.7 → 0.6·70 + 0.4·36.7 = 56.7
    expect(dayScore([mk(80), mk(70), mk(60), mk(10), ...Array.from({ length: 20 }, () => mk(99, true))]).score).toBe(57);
    expect(dayScore([80, 80, 80, 80, 80, 80].map((x) => mk(x))).score).toBe(80);
    // a full day (24 hours) with one good hour stays low; the evening of today with one hour left is judged on that hour
    const full = [mk(80), ...Array.from({ length: 23 }, () => mk(0, true))];
    expect(dayScore(full).score).toBe(53);
    expect(dayScore([mk(80), mk(0, true), mk(0, true)]).score).toBe(80);
  });
  it('steady rain lowers the hour, drizzle does not', () => {
    const base = { prevPressure3h: null, prevPressure24h: null, sunrise: null, sunset: null, waterTemp: null, waterTrendPerDay: null, allowed: () => true };
    const t = Date.UTC(2026, 10, 6, 12);
    const dry = scoreHour('egli', { ...base, hour: hour({ t, windSpeed: 6, windGust: 10, weatherCode: 3, precip: 0 }) }).score;
    const drizzle = scoreHour('egli', { ...base, hour: hour({ t, windSpeed: 6, windGust: 10, weatherCode: 61, precip: 0.3 }) }).score;
    const rain = scoreHour('egli', { ...base, hour: hour({ t, windSpeed: 6, windGust: 10, weatherCode: 63, precip: 3 }) }).score;
    const shower = scoreHour('egli', { ...base, hour: hour({ t, windSpeed: 6, windGust: 10, weatherCode: 81, precip: 1.5 }) }).score;
    expect(drizzle).toBe(dry);
    expect(rain).toBeLessThan(dry - 7);
    expect(shower).toBeLessThan(dry - 5);
  });
  it('windWindows finds contiguous comfortable hours', () => {
    const t0 = Date.UTC(2026, 10, 3, 8);
    const hs = [8, 10, 12, 30, 9, 9].map((w, i) => hour({ t: t0 + i * 3600e3, windSpeed: w, windGust: w * 1.5, weatherCode: 3 }));
    const ws = windWindows(hs);
    expect(ws.length).toBe(2);
    expect(ws[0].hours).toBe(3);
  });
});

describe('2026-11-04 Au regression (owner report: strong chop, no fish)', () => {
  // WAE measured 13–15 km/h from NE (30–40°), gusts 24–27, overcast, 6 °C; fetch from Au toward NE ≈ 1.7 km (swissBATHY3D).
  const spot = { maxDepthNear: 18, shoreFacing: 35, fetchFor: () => 1700 };
  const h = hour({ t: Date.UTC(2026, 10, 4, 13), windSpeed: 14, windGust: 26, windDir: 35, cloud: 90, temperature: 6 });
  it('does not call these conditions "very good"', () => {
    for (const sp of ['egli', 'zander', 'hecht'] as const) {
      const s = scoreHour(sp, { ...base, spot, hour: h });
      expect(s.score).toBeLessThan(65);
      expect(s.factors.some((f) => f.key === 'waves' && f.delta < 0)).toBe(true);
      expect(s.factors.some((f) => f.key === 'onshore' && f.delta > 0)).toBe(false);
    }
  });
  it('calm onshore breeze is still rewarded', () => {
    const s = scoreHour('egli', { ...base, spot, hour: hour({ windSpeed: 6, windGust: 10, windDir: 35 }) });
    expect(s.factors.some((f) => f.key === 'onshore' && f.delta > 0)).toBe(true);
  });
});
