import SwissBadge from './SwissBadge';
import { useState } from 'react';
import { useApp } from '../hooks/useData';
import { useI18n } from '../i18n';
import LangPicker from './LangPicker';
import { findLake } from '../region/region';
import { nearestShore } from '../region/geometry';
import { IcLocate, IcMap, IcCheck } from './icons';

const KEY = 'aufish:welcomed';
export const welcomed = () => { try { return localStorage.getItem(KEY) === '1'; } catch { return true; } };
const done = () => { try { localStorage.setItem(KEY, '1'); } catch { /* ignore */ } };

/** First-run sheet: what the app does, and pick a region (GPS → nearest lake shore, or the map). */
export default function Welcome({ onMap, onClose }: { onMap: () => void; onClose: () => void }) {
  const app = useApp();
  const { t } = useI18n();
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const useGps = () => {
    if (!navigator.geolocation) { setMsg(t('m.noGeo')); return; }
    setBusy(true); setMsg(t('m.locating'));
    navigator.geolocation.getCurrentPosition(async (p) => {
      const { latitude: lat, longitude: lng } = p.coords;
      const f = await findLake(lat, lng).catch(() => null);
      setBusy(false);
      if (!f) { setMsg(t('w.noLakeNear')); return; }
      // snap to the nearest bank so the spot is on the shore, not in a car park
      const s = f.d > 30 ? nearestShore(f.lake.poly, lat, lng) : { lat, lng };
      const spot = { id: `s-${Date.now().toString(36)}`, name: t('m.autoName', { lake: f.lake.name }), lat: +s.lat.toFixed(6), lng: +s.lng.toFixed(6), cantonChecked: true, fav: true };
      app.addSpot(spot); app.selectSpot(spot.id);
      done(); onClose();
    }, (e) => { setBusy(false); setMsg(e.code === 1 ? t('m.geoDenied') : t('m.geoErr', { e: e.message })); }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 });
  };

  return (
    <div className="sheet-bg welcome-bg">
      <div className="sheet welcome" role="dialog" aria-label={t('w.title')}>
        <div className="w-top"><span className="w-brand"><img src="/icons/icon.svg" alt="" width="34" height="34" />Bisszyt</span><LangPicker compact /></div>
        <SwissBadge />
        <h2>{t('w.title')}</h2>
        <p className="w-lead">{t('w.lead')}</p>
        <ul className="w-list">
          {(['w.b1', 'w.b2', 'w.b3', 'w.b4'] as const).map((k) => <li key={k}><IcCheck size={16} /><span>{t(k)}</span></li>)}
        </ul>
        <button className="btn w-btn" onClick={useGps} disabled={busy}><IcLocate size={18} /> {t('w.gps')}</button>
        <button className="btn-ghost w-btn" onClick={() => { done(); onMap(); }}><IcMap size={18} /> {t('w.map')}</button>
        <button className="linkbtn w-skip" onClick={() => { done(); onClose(); }}>{t('w.skip')}</button>
        {msg && <p className="small muted">{msg}</p>}
        <p className="pn-legend">{t('w.honest')}</p>
      </div>
    </div>
  );
}
