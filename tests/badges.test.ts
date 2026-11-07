import { describe, expect, it } from 'vitest';
import { badges, records } from '../src/lib/badges';
import type { Catch } from '../src/services/journal';

const c = (o: Partial<Catch>): Catch => ({ id: Math.random().toString(36), t: Date.parse('2026-06-01T10:00:00Z'), species: 'Egli', count: 1, lengthCm: null, weightG: null, technique: '', bait: '', note: '', spotId: 'a', spotName: 'Au', lat: null, lng: null, wind: null, windDir: null, airTemp: null, waterTemp: null, pressure: null, ...o });
describe('badges', () => {
  it('rewards variety, records and honest blank days', () => {
    const list = [c({ lengthCm: 31 }), c({ species: 'Hecht', lengthCm: 65 }), c({ species: 'Zander', t: Date.parse('2026-06-02T04:30:00Z') }), ...Array(5).fill(0).map((_, i) => c({ species: 'Yok', count: 0, t: Date.parse(`2026-06-1${i}T12:00:00Z`) }))];
    const b = Object.fromEntries(badges(list).map((x) => [x.id, x]));
    expect(b.first!.got).toBe(true);
    expect(b.species3!.got).toBe(true);
    expect(b.bigEgli!.got).toBe(true);
    expect(b.bigHecht!.got).toBe(false);
    expect(b.early!.got).toBe(true); // 06:30 in Zürich
    expect(b.honest!.got).toBe(true);
    expect(b.days10!.progress).toEqual([7, 10]);
  });
  it('personal record per species', () => {
    const r = records([c({ lengthCm: 20 }), c({ lengthCm: 28 }), c({ species: 'Hecht', lengthCm: 55 })]);
    expect(r.find((x) => x.species === 'Egli')!.lengthCm).toBe(28);
    expect(r).toHaveLength(2);
  });
});
