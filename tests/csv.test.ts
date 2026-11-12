import { describe, it, expect } from 'vitest';
import { catchesCsv, NO_CATCH, type Catch } from '../src/services/journal';
import { zurichParts } from '../src/lib/time';

const base: Catch = { id: 'a', t: Date.UTC(2026, 10, 8, 16, 5), species: 'Egli', count: 2, lengthCm: 31, weightG: 420, technique: 'Dropshot', bait: 'Gummifisch; 7 cm', note: '=SUMME(A1) "top"', spotId: 's', spotName: 'Halbinsel Au', lat: 47.2, lng: 8.6, wind: 7.4, windDir: 240, airTemp: -1.5, waterTemp: 9.26, pressure: 1012.4 };

describe('catch log as CSV', () => {
  const csv = catchesCsv([{ ...base, id: 'b', t: base.t + 86400e3, species: NO_CATCH, count: 0, hours: 3, note: '', bait: '', technique: '' }, base], zurichParts);
  const lines = csv.replace('\ufeff', '').trim().split('\r\n');
  it('starts with a BOM and a header, oldest entry first', () => {
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(lines[0].split(';')).toHaveLength(19);
    expect(lines).toHaveLength(3);
    expect(lines[1].startsWith('2026-11-08;17:05;Halbinsel Au;Egli;2;31;420;Dropshot;')).toBe(true); // Swiss time (UTC+1 in November)
  });
  it('quotes separators and quotes, and defuses formulas', () => {
    expect(lines[1]).toContain('"Gummifisch; 7 cm"');
    expect(lines[1]).toContain(`"'=SUMME(A1) ""top"""`);
  });
  it('writes decimals with a comma and keeps negative numbers as numbers', () => {
    expect(lines[1]).toContain(';7;240;-1,5;9,3;1012;');
  });
  it('a blank day has no fish, count 0 and the hours fished', () => {
    const c = lines[2].split(';');
    expect(c[3]).toBe(''); expect(c[4]).toBe('0'); expect(c[12]).toBe('3');
  });
});
