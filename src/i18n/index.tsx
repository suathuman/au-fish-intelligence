import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import type { TKey } from './tr';
import { setLocale } from '../lib/time';
import { DICTS, translate, type Lang, type Vars } from './core';

export { DICTS, translate, type Lang, type Vars };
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
    if (s && s in DICTS) return s;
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
  const setLang = useCallback((l: Lang) => {
    setLocale(LOCALES[l]);
    document.documentElement.lang = LOCALES[l];
    try { localStorage.setItem(KEY, l); } catch { /* ignore */ }
    setL(l);
  }, []);
  const value = useMemo(() => ({ lang, setLang, t: ((k, v) => translate(lang, k, v)) as T, locale: LOCALES[lang] }), [lang, setLang]);
  return <I18n.Provider value={value}>{children}</I18n.Provider>;
}

export function useI18n(): Ctx {
  const c = useContext(I18n);
  if (!c) throw new Error('I18nProvider missing');
  return c;
}
export type { TKey };
