import { speciesInLake } from '../fishing/species';
import { useState } from 'react';
import { useApp } from '../hooks/useData';
import { useI18n } from '../i18n';
import { putCatch } from '../services/journal';
import { currentHourIndex } from '../lib/time';
import { spNameKey } from './day';
import { IcClose, IcFish } from './icons';

const FALLBACK = ['Egli', 'Hecht', 'Zander', 'Forelle', 'Felchen'];
const LAST = 'aufish:last-species';

/** One-tap catch: time, spot and weather are filled in automatically; details can be added later. */
export default function QuickCatch() {
  const app = useApp();
  const { t } = useI18n();
  // species documented for this lake (survey or rules, not fully protected), angler-relevant first; max 5 + "other"
  const lakeList = speciesInLake(app.lakeInfo?.id ?? null).list.filter((x) => x.status !== 'listed').map((x) => x.rule).filter((r) => !(app.lakeInfo?.rules.find((q) => q.species === r)?.protectedAllYear));
  const SPECIES = [...(lakeList.length ? lakeList : FALLBACK).slice(0, 5), 'Diğer'];
  const [open, setOpen] = useState(false);
  const [toast, setToast] = useState('');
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
      setToast(t('qc.saved', { species: t(spNameKey(species)) }));
    } catch (e) {
      setToast(t('qc.failed', { e: e instanceof Error ? e.message : String(e) }));
    }
    setTimeout(() => setToast(''), 3500);
    setOpen(false);
  };

  return (
    <>
      {open && <div className="qc-scrim" onClick={() => setOpen(false)} />}
      {open && (
        <div className="qc-menu">
          {SPECIES.map((s) => <button key={s} className={s === last ? 'on' : ''} onClick={() => save(s)}>{t(spNameKey(s))}</button>)}
        </div>
      )}
      <button className="qc-fab" onClick={() => setOpen(!open)} aria-label={t('qc.button')}>
        {open ? <IcClose size={20} /> : <IcFish size={20} />}<span>{t('qc.button')}</span>
      </button>
      {toast && <div className="toast" role="status">{toast}</div>}
    </>
  );
}
