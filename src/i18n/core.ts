/** React-free translation core (shared with server functions). */
import { tr, type TKey } from './tr';
import { de } from './de';
import { en } from './en';
import { it } from './it';
import { fr } from './fr';
import { pt } from './pt';
import { sq } from './sq';
import { es } from './es';
import { sh } from './sh';

export type Lang = 'tr' | 'de' | 'en' | 'it' | 'fr' | 'pt' | 'sq' | 'es' | 'sh';
export const DICTS: Record<Lang, Record<TKey, string>> = { tr, de, en, it, fr, pt, sq, es, sh };
export type Vars = Record<string, string | number>;

export function translate(lang: Lang, k: TKey, v?: Vars): string {
  const s = DICTS[lang]?.[k] ?? en[k] ?? tr[k] ?? k;
  return v ? s.replace(/\{(\w+)\}/g, (_, n: string) => (v[n] != null ? String(v[n]) : `{${n}}`)) : s;
}
