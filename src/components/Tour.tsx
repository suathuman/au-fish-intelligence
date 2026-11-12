import { useEffect, useLayoutEffect, useState } from 'react';
import { useI18n } from '../i18n';
import type { TKey } from '../i18n/tr';
import { markTourDone } from '../lib/journey';
import { firstName, useProfile } from '../lib/profile';

/**
 * First-run tour over the live panel: five short steps (three on the panel, the baits tab, the community tab), each one
 * sentence, skippable. The last two only light up the tab. No permission is asked here: notifications are offered from the
 * second day of use (NotifAsk), when the angler has seen what the app is worth.
 */
const STEPS: { sel: string; t: TKey; b: TKey }[] = [
  { sel: '[data-tour="score"]', t: 'tour.1t', b: 'tour.1b' },
  { sel: '[data-tour="time"]', t: 'tour.2t', b: 'tour.2b' },
  { sel: '[data-tour="tackle"]', t: 'tour.3t', b: 'tour.3b' },
  { sel: '[data-tour="pv-koeder"]', t: 'pv.koeder', b: 'tour.4b' },
  { sel: '[data-tour="tab-diger"]', t: 'cm.tab', b: 'tour.5b' },
];

export default function Tour({ onDone }: { onDone: () => void }) {
  const { t } = useI18n();
  const p = useProfile();
  const steps = STEPS.filter((s) => document.querySelector(s.sel));
  const [i, setI] = useState(0);
  const [box, setBox] = useState<DOMRect | null>(null);
  const s = steps[Math.min(i, steps.length - 1)];
  const last = i >= steps.length - 1;
  const sel = s?.sel ?? '';

  useLayoutEffect(() => {
    const el = sel ? document.querySelector(sel) : null;
    if (!el) { setBox(null); return; }
    if (sel.includes('tab-')) { /* fixed bar */ } else if (sel.includes('pv-')) window.scrollTo({ top: 0, behavior: 'smooth' }); else el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    const upd = () => setBox(el.getBoundingClientRect());
    upd(); const id = setInterval(upd, 120); const off = setTimeout(() => clearInterval(id), 900);
    window.addEventListener('resize', upd); window.addEventListener('scroll', upd, true);
    return () => { clearInterval(id); clearTimeout(off); window.removeEventListener('resize', upd); window.removeEventListener('scroll', upd, true); };
  }, [sel]);
  const end = () => { markTourDone(); onDone(); };
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape') end(); }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); });
  useEffect(() => { if (!s) end(); }); // nothing to point at (data never came): no empty overlay
  if (!s) return null;

  const pad = 6;
  const below = box ? box.bottom + 16 < window.innerHeight * 0.55 : false;
  return (
    <div className="tour" role="dialog" aria-modal="true" aria-label={t(s.t)}>
      {box ? <div className="tour-hole" style={{ top: box.top - pad, left: box.left - pad, width: box.width + pad * 2, height: box.height + pad * 2 }} />
        : <div className="tour-dim" />}
      <div className={`tour-card ${box && below ? 'tour-low' : ''}`} style={box && below ? { top: Math.min(box.bottom + 14, window.innerHeight - 220) } : undefined}>
        <span className="tour-n">{i + 1} / {steps.length}</span>
        <b>{i === 0 && firstName(p) ? t('tour.hi', { name: firstName(p) }) + ' ' : ''}{t(s.t)}</b>
        <p>{t(s.b)}</p>
        <div className="tour-b">
          {!last && <button className="linkbtn" onClick={end}>{t('tour.skip')}</button>}
          <button className="btn" onClick={() => (last ? end() : setI(i + 1))}>{last ? t('tour.done') : t('tour.next')}</button>
        </div>
      </div>
    </div>
  );
}
