import { describe, it, expect } from 'vitest';
import { LEVELS, progress, weekStreak } from '../src/lib/progress';
import type { Catch } from '../src/services/journal';

const c = (t: string, species: string, extra: Partial<Catch> = {}): Catch => ({ id: t + species, t: Date.parse(t), species, count: 1, lengthCm: null, weightG: null, technique: '', bait: '', note: '', spotId: 'x', spotName: 'x', lat: 47, lng: 8.6, wind: null, windDir: null, airTemp: null, waterTemp: null, pressure: null, ...extra } as Catch);

describe('Angler-Level', () => {
  it('a first trip already reaches level 2', () => {
    const p = progress([c('2026-11-10T08:00:00Z', 'Egli', { lengthCm: 24, bait: 'Gummifisch' })], 1);
    // catch 10 + length 3 + bait 2 + new species 30 + record 20 + badge "first" 25 + day 2
    expect(p.points).toBe(92);
    expect(p.level).toBe(2);
    expect(p.next).toBe(LEVELS[2]);
  });
  it('honest blank days count, mass entries on one day do not', () => {
    const many = Array.from({ length: 12 }, (_, i) => c(`2026-11-10T0${i % 10}:00:00Z`, 'Egli'));
    expect(progress(many, 0).by.catch).toBe(50);
    expect(progress([c('2026-11-10T08:00:00Z', 'Yok')], 0).by.blank).toBe(8);
  });
  it('week streak counts weeks in a row, this week may still come', () => {
    const now = Date.parse('2026-11-11T12:00:00Z'); // Wednesday
    const list = [c('2026-11-03T08:00:00Z', 'Egli'), c('2026-10-28T08:00:00Z', 'Egli'), c('2026-10-14T08:00:00Z', 'Egli')];
    expect(weekStreak(list, now)).toBe(2);
    expect(weekStreak([...list, c('2026-11-10T08:00:00Z', 'Yok')], now)).toBe(3);
  });
});
