import { describe, it, expect } from 'vitest';
import { scoreHour } from '../src/fishing/engine';
import { inClosedSeason, LEGAL_RULES, withinFishingHours } from '../src/fishing/rules';
import { TECHNIQUES, techniqueFitsRod } from '../src/fishing/tackle';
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
  it('every technique fits its rod casting range', () => {
    for (const t of TECHNIQUES) expect(techniqueFitsRod(t), t.id).toBe(true);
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
  it('dayScore averages best 3 unblocked hours', () => {
    const mk = (score: number, blocked = false) => ({ species: 'egli' as const, t: score, score, blocked, factors: [] });
    expect(dayScore([mk(80), mk(70), mk(60), mk(10), mk(99, true)]).score).toBe(70);
  });
  it('windWindows finds contiguous comfortable hours', () => {
    const t0 = Date.UTC(2026, 10, 3, 8);
    const hs = [8, 10, 12, 30, 9, 9].map((w, i) => hour({ t: t0 + i * 3600e3, windSpeed: w, windGust: w * 1.5, weatherCode: 3 }));
    const ws = windWindows(hs);
    expect(ws.length).toBe(2);
    expect(ws[0].hours).toBe(3);
  });
});
