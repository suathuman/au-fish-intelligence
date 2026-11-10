import { describe, expect, it } from 'vitest';
import { patterns, matches, patPref, MIN_FISH } from '../src/lib/patterns';
import { challenges } from '../src/lib/challenges';
import { cleanPat, morningNote } from '../functions/lib/push';
import { parseProfile, thermocline, depthsInBand } from '../src/services/alplakes';
import type { Catch } from '../src/services/journal';

// 15:00 Zurich in November = 14:00 UTC
const at = (d: number, hUtc: number) => Date.UTC(2026, 10, d, hUtc, 0);
const c = (o: Partial<Catch>): Catch => ({ id: Math.random().toString(36), t: at(3, 14), species: 'Egli', count: 1, lengthCm: null, weightG: null, technique: '', bait: '', note: '',
  spotId: 'a', spotName: 'A', lat: null, lng: null, wind: 7, windDir: 270, airTemp: null, waterTemp: 11.2, pressure: null, ...o });

describe('own patterns', () => {
  it('needs MIN_FISH catches and only names what clearly stands out', () => {
    expect(patterns([c({}), c({}), c({})])).toEqual([]);
    const list = [...Array(MIN_FISH)].map((_, i) => c({ t: at(i + 1, 14), bait: i < 3 ? 'Easy Shiner' : 'Spinner', color: 'chartreuse', depthM: 7 + (i % 2) }));
    const [p] = patterns(list);
    expect(p!.species).toBe('Egli');
    expect(p!.hour!.v).toBe(3); // 14–18 h Zurich = afternoon
    expect(p!.wind!.v).toBe(1); // 5–10 km/h
    expect(p!.dir!.v).toBe(6); // west
    expect(p!.bait!.v).toBe('Easy Shiner');
    expect(p!.bait!.n).toBe(3);
    expect(p!.color!.v).toBe('chartreuse');
    expect(p!.depth!.v).toEqual([6, 9]);
    expect(p!.water!.v).toEqual([10, 12]);
  });
  it('does not call a spread-out log a pattern', () => {
    const list = [5, 9, 12, 15, 18, 20, 7].map((h, i) => c({ t: at(i + 1, h), wind: i * 4, windDir: i * 50 }));
    const [p] = patterns(list);
    expect(p!.hour).toBeNull();
    expect(p!.wind).toBeNull();
  });
  it('matches a forecast hour and builds the small notification summary', () => {
    const [p] = patterns([...Array(6)].map((_, i) => c({ t: at(i + 1, 14) })));
    expect(matches(p!, { t: at(9, 15), windSpeed: 8, windDir: 265 })).toEqual(['hour', 'wind', 'dir']);
    expect(matches(p!, { t: at(9, 6), windSpeed: 25, windDir: 90 })).toEqual([]);
    expect(patPref([p!])).toEqual({ sp: 'Egli', h: 3, w: 1, d: 6 });
  });
});

describe('monthly tasks', () => {
  it('three per month, rotating, counted from the month only', () => {
    const nov = challenges([], at(9, 12));
    const dec = challenges([], Date.UTC(2026, 11, 5));
    expect(nov.items).toHaveLength(3);
    expect(nov.items.map((x) => x.id)).not.toEqual(dec.items.map((x) => x.id));
    const all = new Set([0, 1, 2].flatMap((k) => challenges([], Date.UTC(2026, k, 10)).items.map((x) => x.id)));
    expect(all.size).toBe(9);
  });
  it('progress never exceeds the goal and old months do not count', () => {
    const now = Date.UTC(2026, 0, 20); // January: (2026*12+1)%3 = 1 → species2, early1, blank1
    const list = [c({ t: Date.UTC(2026, 0, 3), species: 'Egli', bait: 'a' }), c({ t: Date.UTC(2026, 0, 4), species: 'Hecht', bait: 'b' }), c({ t: Date.UTC(2026, 0, 5), species: 'Zander', bait: 'c' }), c({ t: Date.UTC(2025, 11, 30), species: 'Felchen' })];
    const ch = challenges(list, now);
    const sp = ch.items.find((x) => x.id === 'species2')!;
    expect(sp).toMatchObject({ have: 2, need: 2, done: true });
    expect(ch.items.find((x) => x.id === 'blank1')!.done).toBe(false);
  });
});

describe('morning note', () => {
  const row = (o: Record<string, unknown> = {}) => ({ id: 'x', endpoint: 'e', p256dh: 'p', auth: 'a', lang: 'de', name: 'Suat', spot: 'Au', lat: null, lng: null, storm: 1, daily: 1, last_storm: null, last_daily: null, ...o });
  const hours = (score: number) => [{ t: at(9, 14), score, sp: 'egli' as const, wind: 8, dir: 270 }, { t: at(9, 9), score: 40, sp: 'hecht' as const, wind: 2, dir: null }];
  it('says nothing on an ordinary day', () => {
    expect(morningNote(row(), hours(62))).toBeNull();
  });
  it('a clearly good day, by first name', () => {
    // the wording rotates by day (pickVariant), the facts never change
    const m = morningNote(row(), hours(78))!;
    for (const part of ['Suat', 'Egli', '15:00', '8/10']) expect(m).toContain(part);
  });
  it('"your conditions" when the own pattern matches, even on an ok day', () => {
    const pat = cleanPat({ sp: 'Egli', h: 3, w: 1, d: 6 });
    expect(pat).not.toBeNull();
    const m = morningNote(row({ pat }), hours(60))!;
    expect(m).toContain('Suat');
    expect(m).toMatch(/Nachmittag/);
  });
  it('rejects junk in the stored pattern', () => {
    expect(cleanPat({ sp: 'Wal', h: 1, w: 1 })).toBeNull();
    expect(cleanPat({ sp: 'Egli', h: 9, w: 'x', d: null })).toBeNull();
    expect(cleanPat('{"sp":"Egli"}')).toBeNull();
  });
});

describe('lake depth profile', () => {
  const raw = (temps: number[]) => ({ time: '2026-11-08T18:00:00+00:00', lat: 47.25, lng: 8.65, depth: { data: [47.5, 30, 20, 10, 5, 1, null], unit: 'm' }, variables: { temperature: { data: [...temps, null], unit: 'degC' } } });
  it('parses, sorts from the surface down and drops empty layers', () => {
    const p = parseProfile(raw([6.5, 8, 10, 11.5, 11.8, 11.9]));
    expect(p.points[0]).toEqual({ depth: 1, temp: 11.9 });
    expect(p.points.at(-1)).toEqual({ depth: 47.5, temp: 6.5 });
    expect(p.points).toHaveLength(6);
  });
  it('a mixed winter lake has no thermocline; summer has one', () => {
    expect(thermocline(parseProfile(raw([6.5, 8, 10, 11.5, 11.8, 11.9])))).toBeNull();
    const summer = parseProfile(raw([5, 6, 8, 18, 21, 22]));
    expect(thermocline(summer)!.depth).toBe(15);
  });
  it('depth band of a species', () => {
    const p = parseProfile(raw([6.5, 8, 10, 11.5, 11.8, 11.9]));
    expect(depthsInBand(p, 10, 22)).toEqual([[1, 20]]);
  });
});
