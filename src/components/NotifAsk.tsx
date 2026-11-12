import { useState } from 'react';
import { useI18n } from '../i18n';
import { useApp } from '../hooks/useData';
import { activeDays, firstName, useProfile } from '../lib/profile';
import { enablePush, isStandalone, pushSupported } from '../services/push';

const KEY = 'aufish:notif-ask';
const DAY = 86400e3;
type St = { n: number; t: number; on?: boolean };
const read = (): St => { try { return JSON.parse(localStorage.getItem(KEY) ?? '') as St; } catch { return { n: 0, t: 0 }; } };
const write = (s: St) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* ignore */ } };
/** From the 2nd usage day; after "not now" once more 14 days later; then only in the settings. Never when already decided in the browser. */
export function notifAskDue(now = Date.now()): boolean {
  const s = read();
  if (s.on || s.n >= 2 || activeDays() < 2 || now - s.t < 14 * DAY) return false;
  try { if (typeof Notification !== 'undefined' && Notification.permission !== 'default') return false; } catch { return false; }
  return true;
}

/**
 * The notification question, asked in our own words first (the system dialog opens only after "yes").
 * iPhone Safari cannot notify from a browser tab: there the card explains "add to home screen" instead.
 */
export default function NotifAsk() {
  const { t, lang } = useI18n();
  const app = useApp();
  const p = useProfile();
  const [show, setShow] = useState(() => notifAskDue());
  const [note, setNote] = useState('');
  if (!show) return null;
  const ios = /iPhone|iPad/.test(navigator.userAgent) && !isStandalone();
  if (!ios && !pushSupported()) return null;
  const later = () => { const s = read(); write({ n: s.n + 1, t: Date.now() }); setShow(false); };
  const yes = async () => {
    try {
      await enablePush({ storm: true, daily: true, lang, name: firstName(p) || undefined, spot: app.spot.name, lat: app.spot.lat, lng: app.spot.lng });
      write({ ...read(), on: true }); setShow(false);
    } catch { setNote(t('tour.notifFail')); write({ n: 2, t: Date.now() }); }
  };
  return (
    <div className="pn-ask na" role="region" aria-label={t('na.t')}>
      <div><b>{t('na.t')}</b><p className="small">{ios ? t('tour.home') : t('na.b')}</p>{note && <p className="small" role="status">{note}</p>}</div>
      <div className="pn-ask-b">
        <button className="btn-ghost" onClick={later}>{ios ? 'OK' : t('tour.later')}</button>
        {!ios && !note && <button className="btn" onClick={yes}>{t('tour.notif')}</button>}
      </div>
    </div>
  );
}
