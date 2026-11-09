import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { shoreGeo, inWater, nearestShore, waterAlong } from '../src/region/geometry';
import { levelStationFor, simstratKey } from '../src/region/catalog';

const lake = (gkz: number) => JSON.parse(readFileSync(`public/meta/lake/${gkz}.json`, 'utf8'));

describe('lake geometry from VECTOR25 outlines', () => {
  const z = lake(9050);
  it('Au ship landing is on the shore of Zürichsee', () => {
    const d = nearestShore(z.poly, 47.250419, 8.648656).d;
    expect(d).toBeLessThan(80);
  });
  it('mid-lake point is water, Wädenswil town is land', () => {
    expect(inWater(z.poly, 47.27, 8.62)).toBe(true);
    expect(inWater(z.poly, 47.228, 8.672)).toBe(false);
  });
  it('fetch from Au toward NE is a few km (lake width), toward NW is long', () => {
    const g = shoreGeo(z.poly, 47.250419, 8.648656);
    const ne = g.fetchFor(35), nw = g.fetchFor(315);
    console.log('Au facing', g.shoreFacing?.toFixed(0), 'fetch NE', ne, 'NW', nw, 'shore', g.distToWater.toFixed(0));
    expect(ne).toBeGreaterThan(1000);
    expect(ne).toBeLessThan(5000);
    expect(nw).toBeGreaterThan(ne);
  });
  it('Thunersee: Spiez shore faces the lake', () => {
    const t = lake(9073);
    const g = shoreGeo(t.poly, 46.6905, 7.6815);
    console.log('Spiez facing', g.shoreFacing?.toFixed(0), 'fetch from NW', waterAlong(t.poly, 46.6905, 7.6815, 315));
    expect(g.shoreFacing).not.toBeNull();
  });
});

describe('catalog', () => {
  it('level station per lake', () => {
    expect(levelStationFor(9050, 47.25, 8.65)?.id).toBe('2209');
    expect(levelStationFor(9050, 47.22, 8.93)?.id).toBe('2014');
    expect(levelStationFor(9073, 46.7, 7.7)?.id).toBe('2093');
    expect(levelStationFor(9326, 47.66, 9.0)?.id).toBe('2043');
    expect(levelStationFor(9326, 47.65, 9.185)?.id).toBe('2032'); // Kreuzlingen is on the Obersee, not the Untersee
  });
  it('simstrat sub-basins', () => {
    expect(simstratKey(9326, 47.66, 9.0)).toBe('lowerconstance');
    expect(simstratKey(9073, 46.7, 7.7)).toBe('thun');
  });
});

import { bestSpots, shorelinePoints } from '../src/fishing/bestSpots';
describe('best shore spots (outline only)', () => {
  const z = lake(9050);
  const hour = { t: Date.UTC(2026, 10, 4, 13), temperature: 6, apparent: 2, humidity: 80, precip: 0, precipProb: 0, weatherCode: 3, cloud: 90, pressure: 965,
    windSpeed: 14, windDir: 35, windGust: 26, source: 'x', windSpread: 2, modelsWithData: 2, perModelWind: {}, perModelGust: {}, perModelDir: {} } as never;
  it('samples the shoreline around an anchor', () => {
    const pts = shorelinePoints(z.poly, [{ lat: 47.2504, lng: 8.6487 }], 3000);
    expect(pts.length).toBeGreaterThan(30);
    expect(pts.length).toBeLessThan(200);
  });
  it('in onshore NE wind, prefers shores sheltered from it', () => {
    const t0 = performance.now();
    const r = bestSpots({ poly: z.poly, hour, prev3: 965, species: 'egli', anchors: [{ lat: 47.2504, lng: 8.6487 }], bathy: null, level: 405.3, waterTemp: 13, osm: [] });
    console.log('best', r.length, 'in', Math.round(performance.now() - t0), 'ms', r.map((c) => `${c.score.score}@${c.facing?.toFixed(0)}°`).join(' '));
    expect(r.length).toBeGreaterThan(2);
    expect(r[0].score.factors.some((f) => f.key === 'waves' && f.delta < 0)).toBe(false);
  });
});

describe('geometry edge cases (audit 2026-11-04)', () => {
  const sq: [number, number][] = [[8.60, 47.20], [8.62, 47.20], [8.62, 47.22], [8.60, 47.22], [8.60, 47.20]]; // ~1.5 km × 2.2 km lake
  const mp = [[sq]];
  it('spot inland of the west shore faces east and has no fetch from the west', () => {
    const g = shoreGeo(mp, 47.21, 8.596); // ~300 m west of the shore
    expect(Math.abs(((g.shoreFacing ?? 0) - 90 + 540) % 360 - 180)).toBeLessThan(20);
    expect(g.fetchFor(270)).toBe(0);
    expect(g.fetchFor(90)).toBeGreaterThan(1300);
  });
  it('pin exactly on the shoreline', () => {
    const g = shoreGeo(mp, 47.21, 8.60);
    expect(Math.abs(((g.shoreFacing ?? 0) - 90 + 540) % 360 - 180)).toBeLessThan(20);
    expect(g.fetchFor(270)).toBe(0);
  });
  it('Zürichsee: 470 m inland near Au has no 20 km fetch toward land', () => {
    const z = lake(9050);
    const g = shoreGeo(z.poly, 47.247, 8.644);
    expect(g.fetchFor(180)).toBeLessThan(500);
    expect(g.fetchFor(225)).toBeLessThan(500);
  });
});

describe('Bodensee-Untersee (own VECTOR25 feature)', () => {
  it('Untersee gkz 10014 gets the Untersee rules, model and level', async () => {
    const { rulesForRegion } = await import('../src/fishing/lakes');
    expect(rulesForRegion({ lake: { gkz: 10014 } }, 47.668, 8.985)?.id).toBe('bodensee-untersee');
    expect(rulesForRegion({ lake: { gkz: 9326 } }, 47.566, 9.38)?.id).toBe('bodensee-obersee');
    expect(simstratKey(10014, 47.668, 8.985)).toBe('lowerconstance');
    expect(levelStationFor(10014, 47.668, 8.985)?.id).toBe('2043');
  });
});
