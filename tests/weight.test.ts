import { describe, expect, it } from 'vitest';
import { gramsOf } from '../src/features/Community';
import { fishable } from '../src/components/day';
import type { LegalRule } from '../src/fishing/rules';

describe('post weight', () => {
  it('reads kg with comma or dot and refuses nonsense', () => {
    expect(gramsOf('1,2')).toBe(1200);
    expect(gramsOf('0.35')).toBe(350);
    expect(gramsOf('')).toBeNull();
    expect(gramsOf('abc')).toBeNull();
    expect(gramsOf('250')).toBeNull();
    expect(gramsOf('0')).toBeNull();
  });
});

describe('fishable', () => {
  const rule = (o: Partial<LegalRule>): LegalRule => ({ species: 'Egli', ...o } as LegalRule);
  it('needs a known rule, open season and no protection', () => {
    expect(fishable({ rules: [] }, 'egli', Date.parse('2026-11-10T12:00:00Z'))).toBe(false);
    expect(fishable(null, 'egli', Date.now())).toBe(false);
    expect(fishable({ rules: [rule({})] }, 'egli', Date.parse('2026-11-10T12:00:00Z'))).toBe(true);
    expect(fishable({ rules: [rule({ protectedAllYear: true })] }, 'egli', Date.parse('2026-11-10T12:00:00Z'))).toBe(false);
    expect(fishable({ rules: [rule({ closed: { from: '11-01', to: '12-31' } })] }, 'egli', Date.parse('2026-11-10T12:00:00Z'))).toBe(false);
    expect(fishable({ rules: [rule({ closed: { from: '04-01', to: '05-31' } })] }, 'egli', Date.parse('2026-11-10T12:00:00Z'))).toBe(true);
  });
});
