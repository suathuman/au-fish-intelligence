import { describe, it, expect } from 'vitest';
import { BAITS, baitOf, rankBaits } from '../src/lib/baits';
import { de } from '../src/i18n/de';

describe('Beste Köder', () => {
  it('maps free text and techniques to bait kinds', () => {
    expect(baitOf('Gummifisch 7 cm motoroil')).toBe('shad');
    expect(baitOf('Keitech Easy Shiner')).toBe('shad');
    expect(baitOf('Twister gelb')).toBe('twister');
    expect(baitOf('Tauwurm')).toBe('worm');
    expect(baitOf('Maden')).toBe('maggot');
    expect(baitOf('Blinker 15 g')).toBe('spoon');
    expect(baitOf('Mepps Spinner')).toBe('spinner');
    expect(baitOf('', 'e-dropshot')).toBe('shad');
    expect(baitOf('', 'fe-hegene')).toBe('nymph');
    expect(baitOf('???', '')).toBeNull();
  });
  it('ranks per species by real counts only', () => {
    const r = rankBaits([
      { species: 'Hecht', bait: 'shad' }, { species: 'Hecht', bait: 'shad' }, { species: 'Hecht', bait: 'deadbait' },
      { species: 'Egli', bait: 'worm', count: 3 }, { species: 'Egli', bait: null }, { species: 'Yok', bait: 'shad' },
    ]);
    expect(r.map((x) => x.species)).toEqual(['Hecht', 'Egli']);
    expect(r[0]!.baits[0]).toEqual({ k: 'shad', n: 2 });
    expect(r[1]!.n).toBe(3);
  });
  it('every bait kind has a label', () => {
    for (const k of BAITS) expect((de as Record<string, string>)[`bb.k.${k}`], k).toBeTruthy();
  });
});
