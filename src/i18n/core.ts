/** React-free translation core (shared with server functions). */
import { tr, type TKey } from './tr';
import { de } from './de';
import { en } from './en';

export type Lang = 'tr' | 'de' | 'en';
export const DICTS: Record<Lang, Record<TKey, string>> = { tr, de, en };
export type Vars = Record<string, string | number>;

export function translate(lang: Lang, k: TKey, v?: Vars): string {
  const s = DICTS[lang]?.[k] ?? tr[k] ?? k;
  return v ? s.replace(/\{(\w+)\}/g, (_, n: string) => (v[n] != null ? String(v[n]) : `{${n}}`)) : s;
}
