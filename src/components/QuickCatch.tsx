import { useState } from 'react';
import { useApp } from '../hooks/useData';
import { putCatch } from '../services/journal';
import { currentHourIndex } from '../lib/time';

const SPECIES = ['Egli', 'Zander', 'Hecht', 'Forelle', 'Felchen', 'Diğer'];
const LAST = 'aufish:last-species';

/** One-tap "Balık tuttum": saves time, spot and weather now; details can be added later in Kayıt+. */
export default function QuickCatch() {
  const app = useApp();
  const [open, setOpen] = useState(false);
  const [toast, setToast] = useState('');
  const last = (() => { try { return localStorage.getItem(LAST) ?? 'Egli'; } catch { return 'Egli'; } })();

  const save = async (species: string) => {
    try {
      const f = app.forecast.data;
      const h = f ? f.hours[currentHourIndex(f.times)] : null;
      const t = Date.now();
      await putCatch({
        id: crypto.randomUUID(), t, species, count: 1, lengthCm: null, weightG: null, technique: '', bait: '', note: '', released: true,
        spotId: app.spot.id, spotName: app.spot.name, lat: app.spot.lat, lng: app.spot.lng,
        wind: h?.windSpeed ?? null, windDir: h?.windDir ?? null, airTemp: h?.temperature ?? null, waterTemp: app.waterTempAt(t), pressure: h?.pressure ?? null,
      });
      try { localStorage.setItem(LAST, species); } catch { /* ignore */ }
      navigator.vibrate?.(30);
      app.reloadCatches();
      setToast(`✓ ${species} kaydedildi — fotoğraf/boy için Kayıt+ › Geçmiş`);
      setTimeout(() => setToast(''), 3500);
    } catch (e) {
      setToast(`Kaydedilemedi: ${e instanceof Error ? e.message : e}`);
    }
    setOpen(false);
  };

  return (
    <>
      {open && (
        <div className="qc-menu">
          {SPECIES.map((s) => <button key={s} className={s === last ? 'on' : ''} onClick={() => save(s)}>{s}</button>)}
        </div>
      )}
      <button className="qc-fab" onClick={() => setOpen(!open)} aria-label="Balık tuttum">{open ? '✕' : '🐟'}<span>Tuttum</span></button>
      {toast && <div className="toast">{toast}</div>}
    </>
  );
}
