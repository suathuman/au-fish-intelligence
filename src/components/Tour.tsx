import { useEffect, useLayoutEffect, useState } from 'react';
import { useI18n } from '../i18n';
import type { TKey } from '../i18n/tr';
import { markTourDone } from '../lib/journey';
import { enablePush, isStandalone, pushSupported } from '../services/push';
import { firstName, useProfile } from '../lib/profile';
import { useApp } from '../hooks/useData';

/** First-run tour over the live panel: one highlighted part at a time, short and skippable. */
const STEPS: { sel: string; t: TKey; b: TKey }[] = [
  { sel: '[data-tour="score"]', t: 'tour.1t', b: 'tour.1b' },
  { sel: '[data-tour="time"]', t: 'tour.2t', b: 'tour.2b' },
  { sel: '[data-tour="tackle"]', t: 'tour.3t', b: 'tour.3b' },
  { sel: '[data-tour="depth"]', t: 'tour.4t', b: 'tour.4b' },
  { sel: '[data-tour="tab-diger"]', t: 'tour.5t', b: 'tour.5b' },
  { sel: '', t: 'tour.6t', b: 'tour.6b' },
];

export default function Tour({ onDone }: { onDone: () => void }) {
  const { t, lang } = useI18n();
  const p = useProfile();
  const app = useApp();
  const steps = STEPS.filter((s) => !s.sel || document.querySelector(s.sel));
  const [i, setI] = useState(0);
  const [box, setBox] = useState<DOMRect | null>(null);
  const [note, setNote] = useState('');
  const s = steps[Math.min(i, steps.length - 1)]!;
  const last = i >= steps.length - 1;

  useLayoutEffect(() => {
    if (!s.sel) { setBox(null); return; }
    const el = document.querySelector(s.sel);
    if (!el) { setBox(null); return; }
    if (!s.sel.includes('tab-')) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    const upd = () => setBox(el.getBoundingClientRect());
    upd(); const id = setInterval(upd, 120); const off = setTimeout(() => clearInterval(id), 900);
    window.addEventListener('resize', upd); window.addEventListener('scroll', upd, true);
    return () => { clearInterval(id); clearTimeout(off); window.removeEventListener('resize', upd); window.removeEventListener('scroll', upd, true); };
  }, [s.sel]);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape') end(); }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); });

  const end = () => { markTourDone(); onDone(); };
  const notif = async () => {
    try { await enablePush({ storm: true, daily: true, lang, name: firstName(p) || undefined, spot: app.spot.name, lat: app.spot.lat, lng: app.spot.lng }); end(); }
    catch { setNote(t('tour.notifFail')); }
  };
  const canPush = pushSupported() && (isStandalone() || !/iPhone|iPad/.test(navigator.userAgent));
  const pad = 6;
  const below = box ? box.bottom + 16 < window.innerHeight * 0.55 : false;
  return (
    <div className="tour" role="dialog" aria-modal="true" aria-label={t(s.t)}>
      {box ? <div className="tour-hole" style={{ top: box.top - pad, left: box.left - pad, width: box.width + pad * 2, height: box.height + pad * 2 }} />
        : <div className="tour-dim" />}
      <div className={`tour-card ${box && below ? 'tour-low' : ''}`} style={box && below ? { top: Math.min(box.bottom + 14, window.innerHeight - 260) } : undefined}>
        <span className="tour-n">{i + 1} / {steps.length}</span>
        <b>{i === 0 && firstName(p) ? t('tour.hi', { name: firstName(p) }) + ' ' : ''}{t(s.t)}</b>
        <p>{last && /iPhone|iPad/.test(navigator.userAgent) && !isStandalone() ? t('tour.home') : t(s.b)}</p>
        {note && <p className="small">{note}</p>}
        <div className="tour-b">
          {!last && <button className="linkbtn" onClick={end}>{t('tour.skip')}</button>}
          {last && canPush && <button className="btn-ghost" onClick={end}>{t('tour.later')}</button>}
          {last && canPush ? <button className="btn" onClick={notif}>{t('tour.notif')}</button>
            : <button className="btn" onClick={() => (last ? end() : setI(i + 1))}>{last ? t('tour.done') : t('tour.next')}</button>}
        </div>
      </div>
    </div>
  );
}
