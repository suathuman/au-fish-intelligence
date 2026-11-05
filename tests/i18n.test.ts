import { describe, it, expect } from 'vitest';
import { tr } from '../src/i18n/tr';
import { DICTS, translate, type Lang } from '../src/i18n/core';

const ph = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');

describe('i18n completeness', () => {
  const keys = Object.keys(tr) as (keyof typeof tr)[];
  for (const name of Object.keys(DICTS).filter((l) => l !== 'tr') as Lang[]) {
    const d = DICTS[name];
    it(`${name}: same keys, non-empty, same placeholders`, () => {
      expect(Object.keys(d).sort()).toEqual([...keys].sort());
      for (const k of keys) {
        expect(d[k].trim().length, `${name}.${k} empty`).toBeGreaterThan(0);
        expect(ph(d[k]), `${name}.${k} placeholders`).toBe(ph(tr[k]));
      }
    });
    it(`${name}: no Turkish text leaked`, () => {
      // ğ, ı, ş, İ do not occur in any of the other app languages
      for (const k of keys) if (!k.startsWith('sp.')) expect(/[ğıışĞİŞ]/.test(d[k]), `${name}.${k}: ${d[k]}`).toBe(false);
    });
  }
  it('interpolates', () => {
    expect(translate('de', 'time.min', { n: 5 })).toBe('vor 5 Min.');
    expect(translate('it', 'leg.limit', { n: 5 })).toBe('5 al giorno');
  });
});
