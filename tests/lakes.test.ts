import { describe, it, expect } from 'vitest';
import { lakeOf, lakeById, rulesForRegion, LAKES } from '../src/fishing/lakes';
import { inClosedSeason } from '../src/fishing/rules';

describe('lakes', () => {
  it('assigns spots to lakes', () => {
    expect(lakeOf(47.250419, 8.648656)?.id).toBe('zurichsee'); // Au pier
    expect(lakeOf(47.215, 8.90)?.id).toBe('zurichsee'); // Obersee: same 2025 Ausführungsbestimmungen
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

describe('Swiss rules DB', () => {
  it('every rule row has an official source and a valid closed-season format', () => {
    for (const l of LAKES) for (const r of l.rules) {
      expect(r.sourceUrl, `${l.id} ${r.label}`).toMatch(/^https?:\/\//);
      if (r.closed) { expect(r.closed.from).toMatch(/^\d\d-\d\d$/); expect(r.closed.to).toMatch(/^\d\d-\d\d$/); }
    }
  });
  it('Zürichsee 2025 rules: Äsche protected, Seesaibling 5/day, hours 04–23 summer', () => {
    const z = lakeById('zurichsee');
    expect(z.rules.find((r) => r.species === 'Äsche')!.protectedAllYear).toBe(true);
    expect(z.rules.find((r) => r.species === 'Seesaibling')!.dailyLimit).toBe(5);
    expect(z.allowed(Date.UTC(2026, 6, 4, 2, 30))).toBe(true);   // 04:30 CEST
    expect(z.allowed(Date.UTC(2026, 6, 4, 21, 30))).toBe(false); // 23:30 CEST
  });
  it('maps regions to rule sets by water body and position', () => {
    expect(rulesForRegion({ lake: { gkz: 9073 } }, 46.69, 7.68)?.id).toBe('thunersee');
    expect(rulesForRegion({ lake: { gkz: 9326 } }, 47.66, 9.0)?.id).toBe('bodensee-untersee');
    expect(rulesForRegion({ lake: { gkz: 9326 } }, 47.56, 9.38)?.id).toBe('bodensee-obersee');
    expect(rulesForRegion({ lake: { gkz: 9999 } }, 46.5, 8)).toBeNull();
  });
  it('Bern lakes: no angling 00–05 in summer time', () => {
    const t = lakeById('thunersee');
    expect(t.allowed(Date.UTC(2026, 6, 4, 23, 30))).toBe(false); // 01:30 CEST
    expect(t.allowed(Date.UTC(2026, 6, 4, 20, 30))).toBe(true);  // 22:30 CEST
  });
});
