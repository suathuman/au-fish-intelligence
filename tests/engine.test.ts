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
const base = { prevPressure: 1015, sunrise: null, sunset: null, waterTemp: 14 };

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
