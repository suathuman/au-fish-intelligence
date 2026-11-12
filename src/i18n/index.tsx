import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { TKey } from './tr';
import { setLocale } from '../lib/time';
import type { Lang, Vars } from './core';

export type { Lang, Vars };
type Dict = Record<TKey, string>;
/**
 * One language per download: the phone fetches only the dictionary it shows (each is ~100 kB; all nine made the first
 * load at the lake needlessly heavy). The service worker still stores all of them, so switching works offline.
 * Server functions keep using ./core, which holds every language.
 */
const LOADERS: Record<Lang, () => Promise<Dict>> = {
  de: () => import('./de').then((m) => m.de), en: () => import('./en').then((m) => m.en), fr: () => import('./fr').then((m) => m.fr),
  it: () => import('./it').then((m) => m.it), pt: () => import('./pt').then((m) => m.pt), sq: () => import('./sq').then((m) => m.sq),
  es: () => import('./es').then((m) => m.es), sh: () => import('./sh').then((m) => m.sh), tr: () => import('./tr').then((m) => m.tr as Dict),
};
const LANGS = Object.keys(LOADERS) as Lang[];
const loaded: Partial<Record<Lang, Dict>> = {};
const load = async (l: Lang): Promise<Dict> => (loaded[l] ??= await LOADERS[l]());
/** Is this a known text key? (every dictionary has the same keys — enforced by tests) */
export const hasKey = (k: string): boolean => { const d = Object.values(loaded)[0]; return !!d && k in d; };
export function translate(lang: Lang, k: TKey, v?: Vars): string {
  const s = loaded[lang]?.[k] ?? Object.values(loaded)[0]?.[k] ?? k;
  return v ? s.replace(/\{(\w+)\}/g, (_, n: string) => (v[n] != null ? String(v[n]) : `{${n}}`)) : s;
}
export const LOCALES: Record<Lang, string> = { de: 'de-CH', fr: 'fr-CH', it: 'it-CH', en: 'en-GB', pt: 'pt-PT', sq: 'sq-AL', es: 'es-ES', sh: 'hr-HR', tr: 'tr-TR' };
export const LANG_NAMES: Record<Lang, string> = { de: 'Deutsch', fr: 'Français', it: 'Italiano', en: 'English', pt: 'Português', sq: 'Shqip', es: 'Español', sh: 'Bosanski · Hrvatski · Srpski', tr: 'Türkçe' };
export const LANG_FLAGS: Record<Lang, string> = { de: '🇩🇪', fr: '🇫🇷', it: '🇮🇹', en: '🇬🇧', pt: '🇵🇹', sq: '🇦🇱', es: '🇪🇸', sh: '🇧🇦🇭🇷🇷🇸', tr: '🇹🇷' };
/** Order in the picker: German, English, French, Italian on top, then by number of speakers in Switzerland (BFS 2023). */
export const LANG_ORDER: Lang[] = ['de', 'en', 'fr', 'it', 'pt', 'sq', 'es', 'sh', 'tr'];
export type T = (k: TKey, v?: Vars) => string;

const KEY = 'aufish:lang';
function initial(): Lang {
  try {
    const s = localStorage.getItem(KEY) as Lang | null;
    if (s && LANGS.includes(s)) return s;
  } catch { /* ignore */ }
  // first-run default: the phone's language list (e.g. iOS "Preferred Languages"); a language we do not have → English
  const map: Record<string, Lang> = { de: 'de', gsw: 'de', fr: 'fr', it: 'it', en: 'en', pt: 'pt', sq: 'sq', es: 'es', hr: 'sh', sr: 'sh', bs: 'sh', sh: 'sh', cnr: 'sh', tr: 'tr' };
  for (const l of navigator.languages?.length ? navigator.languages : [navigator.language]) {
    const k = (l || '').toLowerCase().split('-')[0];
    if (map[k]) return map[k];
  }
  return 'en';
}

interface Ctx { lang: Lang; setLang: (l: Lang) => void; t: T; locale: string }
const I18n = createContext<Ctx | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setL] = useState<Lang>(() => { const l = initial(); setLocale(LOCALES[l]); document.documentElement.lang = LOCALES[l]; return l; });
  const [ready, setReady] = useState(() => !!loaded[lang]);
  const [failed, setFailed] = useState(false);
  useEffect(() => { if (!loaded[lang]) load(lang).then(() => setReady(true)).catch(() => setFailed(true)); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const setLang = useCallback((l: Lang) => {
    // the texts are fetched first, then the screen switches (no flash of raw keys); offline without a stored copy it stays as it is
    load(l).then(() => {
      setLocale(LOCALES[l]);
      document.documentElement.lang = LOCALES[l];
      try { localStorage.setItem(KEY, l); } catch { /* ignore */ }
      setL(l);
    }).catch(() => undefined);
  }, []);
  const value = useMemo(() => ({ lang, setLang, t: ((k, v) => translate(lang, k, v)) as T, locale: LOCALES[lang] }), [lang, setLang]);
  if (!ready) return failed ? <div className="boot-fail"><p>Bisszyt</p><button className="btn" onClick={() => location.reload()}>↻</button></div> : null;
  return <I18n.Provider value={value}>{children}</I18n.Provider>;
}

export function useI18n(): Ctx {
  const c = useContext(I18n);
  if (!c) throw new Error('I18nProvider missing');
  return c;
}
export type { TKey };
