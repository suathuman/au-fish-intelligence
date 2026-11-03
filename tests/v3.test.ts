import { describe, it, expect } from 'vitest';
import { rateWind, rateGust, rateRain, windSide, scoreLevel, dirKey } from '../src/lib/ratings';
import { moonPhaseIndex } from '../src/lib/moon';
import { learn, MIN } from '../src/fishing/learn';
import type { Catch } from '../src/services/journal';
import type { MergedHour } from '../src/services/openmeteo';

describe('ratings', () => {
  it('wind/gust/rain bands', () => {
    expect(rateWind(10).level).toBe('iyi');
    expect(rateWind(2).level).toBe('iyi'); // owner preference: calm is good
    expect(rateWind(2).label).toBe('r.wind.calm');
    expect(rateWind(18).level).toBe('orta');
    expect(rateWind(30).level).toBe('kotu');
    expect(rateGust(45).level).toBe('kotu');
    expect(rateRain(0).level).toBe('iyi');
    expect(rateWind(null).level).toBe('yok');
  });
  it('onshore detection and plain directions', () => {
    expect(windSide(10, 0, 10)).toBe('r.side.on');
    expect(windSide(180, 0, 10)).toBe('r.side.off');
    expect(windSide(180, 0, 2)).toBeNull();
    expect(dirKey(315)).toBe('dir.14');
    expect(scoreLevel(72, false)).toBe('iyi');
    expect(scoreLevel(99, true)).toBe('yok');
  });
});

describe('moon', () => {
  it('known full moon 2026-10-26 (±1 day)', () => {
    const idx = [25, 26, 27].map((d) => moonPhaseIndex(Date.UTC(2026, 9, d, 12)));
    expect(idx).toContain(4);
  });
});

describe('personal learning', () => {
  const mk = (i: number, wind: number, hourUtc: number): Catch => ({ id: String(i), t: Date.UTC(2026, 9, 1 + (i % 25), hourUtc), species: 'Egli', count: 1, lengthCm: null, weightG: null, technique: '', bait: '', note: '', released: true, spotId: 'x', spotName: 'x', lat: null, lng: null, wind, windDir: 200, airTemp: null, waterTemp: null, pressure: null });
  const hour = (t: number, w: number) => ({ t, windSpeed: w, windDir: 200 } as unknown as MergedHour);
  it('inactive below minimum', () => {
    const p = learn(Array.from({ length: MIN - 1 }, (_, i) => mk(i, 12, 6)));
    expect(p.factor('Egli', hour(Date.UTC(2026, 10, 5, 6), 12))).toBeNull();
  });
  it('rewards conditions where the user caught fish', () => {
    const list = [...Array.from({ length: 30 }, (_, i) => mk(i, 12, 6)), ...Array.from({ length: 5 }, (_, i) => mk(100 + i, 2, 13))];
    const p = learn(list);
    const good = p.factor('Egli', hour(Date.UTC(2026, 10, 5, 6), 12))!;
    const bad = p.factor('Egli', hour(Date.UTC(2026, 10, 5, 13), 22));
    expect(good.delta).toBeGreaterThan(0);
    expect((bad?.delta ?? 0)).toBeLessThan(good.delta);
    expect(p.insights[0].species).toBe('Egli');
  });
});
