/** Colour theme: stored per device; `?theme=` in the URL overrides (used for previews). */
export type Theme = 'classic' | 'alpine' | 'lagoon' | 'sunset' | 'glacier';
export const THEMES: Theme[] = ['alpine', 'lagoon', 'sunset', 'glacier', 'classic'];
const KEY = 'aufish:theme';
const META: Record<Theme, string> = { classic: '#081621', alpine: '#f2f6fb', lagoon: '#05262c', sunset: '#16112a', glacier: '#eaf4f1' };

export function initialTheme(): Theme {
  try {
    const q = new URLSearchParams(location.search).get('theme') as Theme | null;
    if (q && (THEMES as string[]).includes(q)) return q;
    const s = localStorage.getItem(KEY) as Theme | null;
    if (s && (THEMES as string[]).includes(s)) return s;
  } catch { /* storage blocked */ }
  return 'alpine';
}

export function applyTheme(t: Theme, save = false) {
  const el = document.documentElement;
  if (t === 'classic') delete el.dataset.theme; else el.dataset.theme = t;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', META[t]);
  if (save) try { localStorage.setItem(KEY, t); } catch { /* ignore */ }
}
