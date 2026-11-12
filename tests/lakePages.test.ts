import { describe, it, expect } from 'vitest';
// @ts-expect-error plain .mjs build script
import { lakePage, lakePageL, indexPage, hoursDe, seasonDe, dayDe, LANG_OF } from '../scripts/lake-pages.mjs';
import DB from '../src/data/rulesCH.json';

const db = DB as unknown as { lakes: { id: string; name: string; stand: string; rules: { species: string; protectedAllYear: boolean; closed: { from: string; to: string } | null; sourceUrl: string | null }[]; sources: { url: string | null }[] }[]; presence: Record<string, unknown> };

describe('public lake pages', () => {
  it('writes dates and hours in German', () => {
    expect(dayDe('10-01')).toBe('1. Oktober');
    expect(seasonDe({ from: '11-20', to: '12-31' })).toBe('20. November bis 31. Dezember');
    expect(hoursDe({ kind: 'window', summer: [4, 23], winter: [5, 22] })).toContain('04 Uhr bis 23 Uhr');
    expect(hoursDe(null)).toBeNull();
  });
  it('every lake page carries its sources, the date of the text and no raw placeholder', () => {
    for (const l of db.lakes) {
      const html: string = lakePage(l, db.presence[l.id]);
      expect(html, l.id).toContain(`<link rel="canonical" href="https://au-fish-intelligence.pages.dev/see/${l.id}/">`);
      expect(html, l.id).toContain('Stand des gelesenen Textes');
      for (const s of l.sources) if (s.url) expect(html, l.id).toContain(s.url.replace(/&/g, '&amp;'));
      expect(/\bundefined\b|\bNaN\b|>null<|\[object/.test(html), l.id).toBe(false);
      for (const r of l.rules) if (r.closed && !r.protectedAllYear && r.species !== 'Übrige') expect(html, `${l.id} ${r.species}`).toContain(seasonDe(r.closed));
    }
  });
  it('the Zürichsee page states the trout season from the official text', () => {
    const z = db.lakes.find((l) => l.id === 'zurichsee')!;
    expect(lakePage(z, db.presence.zurichsee)).toContain('1. Oktober bis 25. Dezember');
  });
  it('the index links every lake', () => {
    const html: string = indexPage(db.lakes);
    for (const l of db.lakes) expect(html).toContain(`href="/see/${l.id}/"`);
  });
});

describe('French and Italian lake pages', () => {
  it('every lake with a second language exists in the data', async () => {
    const db = (await import('../src/data/rulesCH.json')).default as { lakes: { id: string }[] };
    for (const id of Object.keys(LANG_OF)) expect(db.lakes.some((l) => l.id === id), id).toBe(true);
  });
  it('are written in that language, link both ways and leave no German labels or raw values', async () => {
    const db = (await import('../src/data/rulesCH.json')).default as { lakes: { id: string }[] };
    for (const [id, lang] of Object.entries(LANG_OF) as [string, 'fr' | 'it'][]) {
      const l = db.lakes.find((x) => x.id === id)!;
      const h = lakePageL(l, lang) as string;
      expect(h).toContain(`<html lang="${lang}-CH">`);
      expect(h).toContain(`hreflang="de-CH" href="https://au-fish-intelligence.pages.dev/see/${id}/"`);
      expect(lakePage(l, undefined)).toContain(`hreflang="${lang}-CH"`);
      const table = h.slice(h.indexOf('<tbody>'), h.indexOf('</tbody>'));
      expect(/Forelle|Hecht|Felchen|Seesaibling|Schonzeit|Stück/.test(table.replace(/\([^)]*\)/g, '')), `${id}: ${table.slice(0, 200)}`).toBe(false);
      expect(/undefined|NaN|\[object/.test(h), id).toBe(false);
    }
  });
});
