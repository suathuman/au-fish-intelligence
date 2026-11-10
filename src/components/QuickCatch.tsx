import ShareApp from './ShareApp';
import { firstName, useProfile } from '../lib/profile';
import { speciesInLake } from '../fishing/species';
import { useEffect, useRef, useState } from 'react';
import { useApp } from '../hooks/useData';
import { useI18n } from '../i18n';
import { putCatch } from '../services/journal';
import { currentHourIndex } from '../lib/time';
import { spNameKey } from './day';
import { IcClose, IcFish } from './icons';
import { FishPhoto, useFishCredits } from './fishPhoto';
import { SPECIES as ALL_SP } from '../fishing/species';

const photoId = (rule: string) => ALL_SP.find((x) => x.rule === rule)?.id ?? rule;

const FALLBACK = ['Egli', 'Hecht', 'Zander', 'Forelle', 'Felchen'];
const LAST = 'aufish:last-species';

/** One-tap catch: time, spot and weather are filled in automatically; details can be added later. */
/** Opened by the centre  in the tab bar (event), or by its own floating button where there is no tab bar. */
export const openQuickCatch = () => window.dispatchEvent(new Event('aufish-qc'));
export default function QuickCatch({ fab = true }: { fab?: boolean } = {}) {
  const app = useApp();
  const { t } = useI18n();
  // species documented for this lake (survey or rules, not fully protected), angler-relevant first; max 5 + "other"
  const lakeList = speciesInLake(app.lakeInfo?.id ?? null).list.filter((x) => x.status !== 'listed').map((x) => x.rule).filter((r) => !(app.lakeInfo?.rules.find((q) => q.species === r)?.protectedAllYear));
  const SPECIES = [...(lakeList.length ? lakeList : FALLBACK).slice(0, fab ? 5 : 8), 'Diğer'];
  const [open, setOpen] = useState(false);
  const credits = useFishCredits();
  useEffect(() => { const f = () => setOpen((o) => !o); window.addEventListener('aufish-qc', f); return () => window.removeEventListener('aufish-qc', f); }, []);
  // the button steps aside while scrolling down (it covered scores at the right edge) and returns on scroll up
  const [hide, setHide] = useState(false);
  const lastY = useRef(0);
  useEffect(() => {
    const on = () => { const y = window.scrollY; if (Math.abs(y - lastY.current) > 8) { setHide(y > lastY.current && y > 120); lastY.current = y; } };
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  const [toast, setToast] = useState('');
  const [ok, setOk] = useState(false);
  const prof = useProfile();
  const last = (() => { try { return localStorage.getItem(LAST) ?? 'Egli'; } catch { return 'Egli'; } })();

  const save = async (species: string) => {
    try {
      const f = app.forecast.data;
      const h = f ? f.hours[currentHourIndex(f.times)] : null;
      const now = Date.now();
      await putCatch({
        id: crypto.randomUUID(), t: now, species, count: 1, lengthCm: null, weightG: null, technique: '', bait: '', note: '',
        spotId: app.spot.id, spotName: app.spot.builtin ? t('spot.main') : app.spot.name, lat: app.spot.lat, lng: app.spot.lng,
        wind: h?.windSpeed ?? null, windDir: h?.windDir ?? null, airTemp: h?.temperature ?? null, waterTemp: app.waterTempAt(now), pressure: h?.pressure ?? null,
      });
      try { localStorage.setItem(LAST, species); } catch { /* ignore */ }
      navigator.vibrate?.(25);
      app.reloadCatches();
      setToast(t('qc.saved', { species: t(spNameKey(species)) })); setOk(true);
    } catch (e) {
      setToast(t('qc.failed', { e: e instanceof Error ? e.message : String(e) })); setOk(false);
    }
    setTimeout(() => setToast(''), 7000);
    setOpen(false);
  };

  return (
    <>
      {open && <div className="qc-scrim" onClick={() => setOpen(false)} />}
      {open && fab && (
        <div className="qc-menu">
          {SPECIES.map((s) => <button key={s} className={s === last ? 'on' : ''} onClick={() => save(s)}>{t(spNameKey(s))}</button>)}
        </div>
      )}
      {open && !fab && (
        <div className="qc-sheet" role="dialog" aria-label={t('qc.title')}>
          <div className="grab" />
          <h2>{t('qc.title')}</h2>
          <p className="small muted">{t('qc.sub')}</p>
          <div className="qc-grid">
            {SPECIES.map((s) => (
              <button key={s} className={s === last ? 'on' : ''} onClick={() => save(s)}>
                {s === 'Diğer' ? <span className="fish-ph qc-other">+</span> : <FishPhoto id={photoId(s)} credits={credits} />}
                <span>{t(spNameKey(s))}</span>
              </button>
            ))}
          </div>
        </div>
      )}
      {fab && <button className={`qc-fab ${hide && !open ? 'qc-hide' : ''}`} onClick={() => setOpen(!open)} aria-label={t('qc.button')}>
        {open ? <IcClose size={20} /> : <IcFish size={20} />}<span>{t('qc.button')}</span>
      </button>}
      {toast && <div className="toast qc-toast" role="status"><span>{toast}</span>{ok && <><span className="qc-petri">{firstName(prof) ? t('qc.petri', { name: firstName(prof) }) : t('qc.petri0')}</span><ShareApp compact /></>}</div>}
    </>
  );
}
