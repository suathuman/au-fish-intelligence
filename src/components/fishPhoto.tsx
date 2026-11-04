import { useEffect, useState } from 'react';

/** Photos fetched by .github/workflows/fish.yml from Wikimedia Commons (free licences only, with credits). */
export interface Credit { file: string; title: string; author: string; licence: string; licenceUrl: string; source: string }
let cache: Promise<Record<string, Credit>> | null = null;
export function useFishCredits(): Record<string, Credit> {
  const [c, setC] = useState<Record<string, Credit>>({});
  useEffect(() => {
    cache ??= fetch('/fish/credits.json').then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
    cache.then(setC);
  }, []);
  return c;
}

/** Map rule/species names to photo ids. */
export const PHOTO_ID: Record<string, string> = {
  egli: 'egli', zander: 'zander', hecht: 'hecht', Egli: 'egli', Zander: 'zander', Hecht: 'hecht',
  Forelle: 'forelle', Felchen: 'felchen', Seesaibling: 'seesaibling', 'Äsche': 'aesche',
};

export function FishPhoto({ id, credits, className }: { id: string; credits: Record<string, Credit>; className?: string }) {
  const c = credits[PHOTO_ID[id] ?? id];
  if (!c) return <span className={`fish-ph empty ${className ?? ''}`} aria-hidden="true" />;
  return <img className={`fish-ph ${className ?? ''}`} src={`/fish/${c.file}`} alt="" loading="lazy" decoding="async" />;
}
export const PHOTO_BY_RULE: Record<string, string> = {
  Trüsche: 'truesche', Rotauge: 'rotauge', Rotfeder: 'rotfeder', Brachsmen: 'brachsmen', Schleie: 'schleie', Karpfen: 'karpfen',
  Alet: 'alet', Hasel: 'hasel', Laube: 'laube', Kaulbarsch: 'kaulbarsch', Wels: 'wels', Barbe: 'barbe', Sonnenbarsch: 'sonnenbarsch',
};
Object.assign(PHOTO_ID, PHOTO_BY_RULE);
