import { describe, it, expect } from 'vitest';
import { computeVerification } from '../src/services/verify';
import type { Observation } from '../src/services/meteoswiss';

describe('verification', () => {
  it('compares forecast hour with mean of 10-min obs', () => {
    const T = Date.UTC(2026, 10, 3, 12);
    const obs: Observation[] = [10, 20, 30, 40, 50, 60].map((m, i) => ({
      station: 'WAE', t: T - 60 * 60e3 + m * 60e3, temperature: 8, humidity: 80, pressure: 960, windSpeed: 10 + i, windGust: 20, windDir: 250, precip10: 0,
    }));
    const r = computeVerification([{ issuedAt: T - 3 * 3600e3, forecast: [{ t: T, w: { ecmwf_ifs: 15 }, g: { ecmwf_ifs: 25 }, d: { ecmwf_ifs: 240 } }] }], obs);
    const row = r.find((x) => x.model === 'ecmwf_ifs')!;
    expect(row.bucket).toBe('0–6 sa');
    expect(row.speed.bias).toBeCloseTo(2.5);
    expect(row.gust.bias).toBe(5);
    expect(row.dir.mae).toBe(10);
  });
});
