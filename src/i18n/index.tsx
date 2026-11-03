import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import type { TKey } from './tr';
import { setLocale } from '../lib/time';
import { DICTS, translate, type Lang, type Vars } from './core';

export { DICTS, translate, type Lang, type Vars };
export const LOCALES: Record<Lang, string> = { tr: 'tr-TR', de: 'de-CH', en: 'en-GB' };
export const LANG_NAMES: Record<Lang, string> = { tr: 'Türkçe', de: 'Deutsch', en: 'English' };
export type T = (k: TKey, v?: Vars) => string;

const KEY = 'aufish:lang';
function initial(): Lang {
  try {
    const s = localStorage.getItem(KEY) as Lang | null;
    if (s && s in DICTS) return s;
  } catch { /* ignore */ }
  const n = (navigator.language || 'tr').slice(0, 2);
  return n === 'de' ? 'de' : n === 'en' ? 'en' : 'tr';
}

interface Ctx { lang: Lang; setLang: (l: Lang) => void; t: T; locale: string }
const I18n = createContext<Ctx | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setL] = useState<Lang>(() => { const l = initial(); setLocale(LOCALES[l]); return l; });
  const setLang = useCallback((l: Lang) => {
    setLocale(LOCALES[l]);
    document.documentElement.lang = l;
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
