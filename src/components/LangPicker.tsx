import { useEffect, useRef, useState } from 'react';
import { useI18n, LANG_NAMES, LANG_FLAGS, LANG_ORDER } from '../i18n';
import { IcChevron, IcCheck } from './icons';

/** Collapsible language picker with flags; the first-run default follows the phone's language. */
export default function LangPicker({ compact }: { compact?: boolean }) {
  const { lang, setLang, t } = useI18n();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const off = (e: PointerEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', off);
    return () => document.removeEventListener('pointerdown', off);
  }, [open]);
  return (
    <div className={`lp ${compact ? 'lp-c' : ''}`} ref={ref}>
      <button className="lp-btn" onClick={() => setOpen(!open)} aria-expanded={open} aria-haspopup="listbox" aria-label={t('set.lang')}>
        <span className="lp-flag">{LANG_FLAGS[lang]}</span>
        <span className="lp-name">{LANG_NAMES[lang]}</span>
        <IcChevron size={14} className={`g-chev ${open ? 'up' : ''}`} />
      </button>
      {open && (
        <ul className="lp-list" role="listbox" aria-label={t('set.lang')}>
          {LANG_ORDER.map((l) => (
            <li key={l} role="option" aria-selected={l === lang}>
              <button className={l === lang ? 'on' : ''} onClick={() => { setLang(l); setOpen(false); }}>
                <span className="lp-flag">{LANG_FLAGS[l]}</span><span className="lp-name">{LANG_NAMES[l]}</span>{l === lang && <IcCheck size={16} />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
