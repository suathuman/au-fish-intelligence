import { describe, it, expect } from 'vitest';
import { ALL_SPECIES, SPECIES_TR, TEMP_PREF, scoreHour, seasonOf } from '../src/fishing/engine';
import { TECHNIQUES } from '../src/fishing/tackle';
import { RIGS, scoredInLake } from '../src/fishing/species';
import { maskEmail, maskPhone } from '../src/components/ProfileEditor';
import { PUSH_VARIANTS, pickVariant } from '../src/i18n/pushVariants';
import { cleanSps, DAILY_MAX } from '../functions/lib/push';
import { de } from '../src/i18n/de';
import type { MergedHour } from '../src/services/openmeteo';

const hour = (o: Partial<MergedHour>): MergedHour => ({
  t: Date.UTC(2026, 6, 3, 10), temperature: 20, apparent: 20, humidity: 70, precip: 0, precipProb: 10, weatherCode: 3, cloud: 60,
  pressure: 1015, windSpeed: 8, windDir: 240, windGust: 15, source: 'ecmwf_ifs', windSpread: 2, modelsWithData: 2,
  perModelWind: {}, perModelGust: {}, perModelDir: {}, ...o,
});
const base = { prevPressure3h: 1015, prevPressure24h: 1015, sunrise: null, sunset: null, waterTemp: 14, waterTrendPerDay: null };

describe('all species are scored', () => {
  it('every species has a name, temperature band, 12-month season and at least one technique', () => {
    for (const sp of ALL_SPECIES) {
      expect(SPECIES_TR[sp], sp).toBeTruthy();
      expect(TEMP_PREF[sp][0] < TEMP_PREF[sp][1], sp).toBe(true);
      for (let m = 1; m <= 12; m++) expect(typeof seasonOf(sp, m).d, `${sp} ${m}`).toBe('number');
      expect(TECHNIQUES.some((t) => t.species.includes(sp)), sp).toBe(true);
      const s = scoreHour(sp, { ...base, hour: hour({}) });
      expect(s.score, sp).toBeGreaterThanOrEqual(0);
      expect(s.score, sp).toBeLessThanOrEqual(100);
    }
  });
  it('warm water suits carp better than burbot, cold water the other way round', () => {
    const warm = { ...base, waterTemp: 22, hour: hour({}) }, cold = { ...base, waterTemp: 5, hour: hour({ t: Date.UTC(2026, 0, 10, 10) }) };
    const w = (sp: 'karpfen' | 'truesche', i: typeof warm) => scoreHour(sp, i).factors.find((f) => f.key === 'water')!.delta;
    expect(w('karpfen', warm)).toBeGreaterThan(w('truesche', warm));
    expect(w('truesche', cold)).toBeGreaterThan(w('karpfen', cold));
  });
  it('a lake with a fish survey offers more than Egli and Hecht', () => {
    expect(scoredInLake('zurichsee').length).toBeGreaterThan(4);
    expect(scoredInLake('zurichsee')).toContain('felchen');
  });
  it('every technique points to a rig that has a drawing and a parts line', () => {
    for (const t of TECHNIQUES) {
      expect(RIGS, t.id).toContain(t.rig);
      expect((de as Record<string, string>)[`rig.${t.rig}.parts`], t.rig).toBeTruthy();
      expect((de as Record<string, string>)[`tech.${t.id}`], t.id).toBeTruthy();
    }
  });
});

describe('privacy: profile card never shows full contact data', () => {
  it('masks e-mail and phone', () => {
    expect(maskEmail('humansuat@gmail.com')).toBe('h•••@gmail.com');
    expect(maskPhone('+41 77 259 99 47')).toBe('+41 •• ••• 47');
    expect(maskPhone('077 259 99 47')).toBe('•• ••• 47');
    expect(maskEmail('nope')).toBe('•••');
  });
});

describe('notifications stay calm and warm', () => {
  it('at most two non-storm messages a day', () => expect(DAILY_MAX).toBe(2));
  it('variants keep the same placeholders as the base text', () => {
    for (const [lang, keys] of Object.entries(PUSH_VARIANTS)) for (const [k, list] of Object.entries(keys!)) {
      const want = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join();
      const ph = want(list![0]!);
      for (const v of list!) expect(want(v), `${lang} ${k}`).toBe(ph);
    }
  });
  it('same person + day gives the same text, picked deterministically', () => {
    expect(pickVariant('de', 'push.mornN', 'a|2026-11-09')).toBe(pickVariant('de', 'push.mornN', 'a|2026-11-09'));
    expect(pickVariant('xx', 'push.mornN', 'a')).toBeNull();
  });
  it('species list from the client is cleaned', () => {
    expect(cleanSps(['karpfen', 'evil', 'karpfen', 'wels'])).toBe('["karpfen","wels"]');
    expect(cleanSps('x')).toBeNull();
  });
});
