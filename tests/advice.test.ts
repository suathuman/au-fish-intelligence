import { describe, expect, it } from 'vitest';
import { advise as adviseAny, type Advice, type AnglerCtx } from '../src/fishing/advice';
import type { AdviceInput } from '../src/fishing/advice';
const advise = (i: AdviceInput, w?: AnglerCtx) => { const r = adviseAny(i, w); if ('none' in r) throw new Error('no advice'); return r as Advice; };
import type { MergedHour } from '../src/services/openmeteo';

const hour = (o: Partial<MergedHour> = {}, iso = '2026-11-07T10:00:00Z'): MergedHour =>
  ({ t: Date.parse(iso), windSpeed: 6, windGust: 12, cloud: 30, precip: 0, ...o }) as MergedHour;
const base = { isDark: false, isTwilight: false };

describe('tackle advice ranks every technique against the conditions', () => {
  it('cold water favours slow methods and rates fast lures down', () => {
    const a = advise({ ...base, species: 'egli', hour: hour(), depthNear: 12, waterTemp: 6 });
    expect(['e-dropshot', 'e-carolina', 'e-pose']).toContain(a.techniqueId);
    const sp = a.ranked.find((r) => r.tech.id === 'e-spinner')!;
    expect(sp.fit).toBeLessThan(50);
  });
  it('a shallow spot never recommends a method that needs more depth', () => {
    const a = advise({ ...base, species: 'zander', hour: hour(), depthNear: 2, waterTemp: 12 });
    // every method needs more water here: the advice must say nothing really fits
    expect(a.fit).toBeLessThan(45);
    expect(a.ranked.find((r) => r.tech.id === 'z-jig')!.reasons.some((x) => x.key === 'tk.r.tooShallow')).toBe(true);
  });
  it('strong wind pushes drop shot down and favours heavy bottom rigs', () => {
    const a = advise({ ...base, species: 'egli', hour: hour({ windSpeed: 24 }), depthNear: 10, waterTemp: 10 });
    expect(a.techniqueId).not.toBe('e-dropshot');
    expect(a.ranked.find((r) => r.tech.id === 'e-dropshot')!.fit).toBeLessThan(a.fit);
  });
  it('night zander gets the night wobbler or dead bait, daytime rates the night wobbler down', () => {
    const n = advise({ ...base, isDark: true, species: 'zander', hour: hour({}, '2026-08-07T22:00:00Z'), depthNear: 8, waterTemp: 18 });
    expect(['z-wobbler', 'z-deadbait', 'z-jig']).toContain(n.techniqueId);
    const d = advise({ ...base, species: 'zander', hour: hour({}, '2026-08-07T10:00:00Z'), depthNear: 8, waterTemp: 18 });
    expect(d.ranked.find((r) => r.tech.id === 'z-wobbler')!.fit).toBeLessThan(50);
  });
  it('pike always gets a steel leader', () => {
    expect(advise({ ...base, species: 'hecht', hour: hour(), depthNear: 6, waterTemp: 11 }).leaderKey).toBe('adv.l.steel');
  });

  it('without patent at Zürichsee: only natural bait, never a lure', () => {
    const a = advise({ ...base, species: 'egli', hour: hour(), depthNear: 10, waterTemp: 12 }, { lakeId: 'zurichsee', freeAllowed: true, permit: 'free' });
    expect(['e-pose', 'e-grund']).toContain(a.techniqueId);
    expect(a.ranked.every((r) => r.tech.natural === 'worm')).toBe(true);
    expect(a.excluded.some((e) => e.tech.id === 'e-jig' && e.why === 'free')).toBe(true);
  });
  it('without patent at Bodensee: float only (no ledger)', () => {
    const a = advise({ ...base, species: 'egli', hour: hour(), depthNear: 10, waterTemp: 12 }, { lakeId: 'bodensee-obersee', freeAllowed: true, permit: 'free' });
    expect(a.techniqueId).toBe('e-pose');
  });
  it('Zander without patent: honest "no allowed method" instead of an illegal rig', () => {
    const r = adviseAny({ ...base, species: 'zander', hour: hour(), depthNear: 10, waterTemp: 12 }, { lakeId: 'zurichsee', freeAllowed: true, permit: 'free' });
    expect('none' in r && r.why).toBe('free');
  });
  it('lures not settled in the text (Thunersee) are left out without patent, marked unverified', () => {
    const a = advise({ ...base, species: 'egli', hour: hour(), depthNear: 10, waterTemp: 12 }, { lakeId: 'thunersee', freeAllowed: true, permit: 'free' });
    expect(a.excluded.some((e) => e.why === 'unverified')).toBe(true);
    expect(a.natural).toBe('worm');
  });
  it('with patent: everything; method filter respected; own rod matched by casting weight', () => {
    const a = advise({ ...base, species: 'zander', hour: hour(), depthNear: 10, waterTemp: 12 }, { lakeId: 'zurichsee', freeAllowed: true, permit: 'patent', methods: ['soft'], rods: [{ id: 'r1', castMinG: 10, castMaxG: 40 }] });
    expect(a.techniqueId).toBe('z-jig');
    expect(a.rodId).toBe('r1');
    const n = adviseAny({ ...base, species: 'hecht', hour: hour(), depthNear: 10, waterTemp: 12 }, { methods: ['finesse'] });
    expect('none' in n && n.why).toBe('method');
  });
});
