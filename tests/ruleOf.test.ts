import { describe, it, expect } from 'vitest';
import { ruleOf, type LegalRule } from '../src/fishing/rules';
import DB from '../src/data/rulesCH.json';

const lake = (id: string) => (DB as unknown as { lakes: { id: string; rules: LegalRule[] }[] }).lakes.find((l) => l.id === id)!;

describe('ruleOf: one strict rule when a lake regulates several kinds under one name', () => {
  it('Vierwaldstättersee Felchen: largest size, season covering all fishable kinds, protected kind named', () => {
    const r = ruleOf(lake('vierwaldstaettersee').rules, 'Felchen')!;
    expect(r.minSizeCm).toBe(30);
    expect(r.closed).toEqual({ from: '10-01', to: '12-25' });
    expect(r.protectedAllYear).toBeFalsy();
    expect(r.note).toContain('Edelfisch');
    expect(r.note).toContain('ganzjährig geschützt');
  });
  it('Walensee Felchen keeps the stated minimum size of the larger kind', () => {
    expect(ruleOf(lake('walensee').rules, 'Felchen')!.minSizeCm).toBe(28);
  });
  it('a single rule is returned as it is; an unknown species gives nothing', () => {
    const z = lake('zurichsee').rules;
    expect(ruleOf(z, 'Forelle')).toBe(z.find((r) => r.species === 'Forelle'));
    expect(ruleOf(z, 'Einhorn')).toBeUndefined();
    expect(ruleOf(null, 'Egli')).toBeUndefined();
  });
  it('a season running over new year is merged as one stretch', () => {
    const a = { species: 'X', nameTr: 'X', minSizeCm: 20, dailyLimit: 5, verified: true, closed: { from: '11-15', to: '01-10' } };
    const b = { ...a, minSizeCm: 25, dailyLimit: 3, closed: { from: '12-01', to: '02-15' } };
    const r = ruleOf([a, b], 'X')!;
    expect(r.closed).toEqual({ from: '11-15', to: '02-15' });
    expect(r.minSizeCm).toBe(25);
    expect(r.dailyLimit).toBe(3);
  });
});
