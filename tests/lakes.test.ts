import { describe, it, expect } from 'vitest';
import { lakeOf, lakeById } from '../src/fishing/lakes';
import { inClosedSeason } from '../src/fishing/rules';

describe('lakes', () => {
  it('assigns spots to lakes', () => {
    expect(lakeOf(47.250419, 8.648656)?.id).toBe('zurichsee'); // Au pier
    expect(lakeOf(47.215, 8.90)?.id).toBe('obersee');
    expect(lakeOf(47.12, 8.49)?.id).toBe('zugersee');
    expect(lakeOf(47.37, 8.20)).toBeNull();
  });
  it('Zugersee hours (Infoblatt Nov 2025)', () => {
    const z = lakeById('zugersee');
    expect(z.allowed(Date.UTC(2026, 10, 4, 19, 30))).toBe(false); // 20:30 CET in November
    expect(z.allowed(Date.UTC(2026, 10, 4, 12))).toBe(true);
    expect(z.allowed(Date.UTC(2026, 6, 4, 21, 30))).toBe(false); // 23:30 CEST in July
  });
  it('Zugersee Felchen closed season wraps the year end', () => {
    const f = lakeById('zugersee').rules.find((r) => r.species === 'Felchen')!;
    expect(inClosedSeason(f, Date.UTC(2027, 0, 10, 12))).toBe(true);
    expect(inClosedSeason(f, Date.UTC(2026, 10, 10, 12))).toBe(false);
  });
});
