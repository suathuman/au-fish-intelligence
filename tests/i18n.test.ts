import { describe, it, expect } from 'vitest';
import { tr } from '../src/i18n/tr';
import { de } from '../src/i18n/de';
import { en } from '../src/i18n/en';
import { translate } from '../src/i18n/core';

const ph = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');

describe('i18n completeness', () => {
  const keys = Object.keys(tr) as (keyof typeof tr)[];
  for (const [name, d] of [['de', de], ['en', en]] as const) {
    it(`${name}: same keys, non-empty, same placeholders`, () => {
      expect(Object.keys(d).sort()).toEqual([...keys].sort());
      for (const k of keys) {
        expect(d[k].trim().length, `${name}.${k} empty`).toBeGreaterThan(0);
        expect(ph(d[k]), `${name}.${k} placeholders`).toBe(ph(tr[k]));
      }
    });
    it(`${name}: no Turkish characters leaked`, () => {
      for (const k of keys) if (!k.startsWith('sp.')) expect(/[ğıışçöüĞİŞÇ]/.test(d[k].replace(/Ö|ö|ü|Ü/g, '')), `${name}.${k}: ${d[k]}`).toBe(false);
    });
  }
  it('interpolates', () => {
    expect(translate('de', 'time.min', { n: 5 })).toBe('vor 5 Min.');
    expect(translate('en', 'd.bestDay', { day: 'Friday' })).toBe('Best day: Friday');
  });
});
