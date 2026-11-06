import { useEffect, useState } from 'react';
import { useI18n } from '../i18n';
import { claimRef, getMe, onMe, wallet, type Wallet as W } from '../services/community';
import { IcShare } from './icons';

const chf = (rp: number) => `CHF ${(rp / 100).toFixed(2)}`;

/** Invite + wallet: own code and link, 15 % of every payment of invited friends, spent on gear. */
export default function Wallet() {
  const { t } = useI18n();
  const [me, setMe] = useState(getMe());
  const [w, setW] = useState<W | null>(null);
  const [code, setCode] = useState('');
  const [msg, setMsg] = useState('');
  useEffect(() => onMe(() => setMe(getMe())), []);
  useEffect(() => { if (me) wallet().then(setW).catch(() => setW(null)); else setW(null); }, [me]);
  if (!me || !w) return null;
  const share = async () => {
    const text = t('wl.shareText', { name: me.name.split(/\s+/)[0] ?? '', code: w.code });
    try { if (navigator.share) await navigator.share({ title: 'AU Fish', text, url: w.link }); else { await navigator.clipboard.writeText(`${text} ${w.link}`); setMsg(t('share.copied')); } } catch { /* closed */ }
  };
  const claim = async () => {
    try { await claimRef(code); setMsg(t('wl.claimed')); setW(await wallet()); } catch (e) { setMsg(t(`wl.e.${(e as Error).message}` as never) || t('wl.e.code')); }
  };
  const toMin = Math.max(0, w.minOrderRp - w.availableRp);
  return (
    <section className="wal">
      <div className="wal-h"><b>{t('wl.title')}</b><span className="wal-bal">{chf(w.availableRp)}</span></div>
      <p className="small">{t('wl.pitch')}</p>
      <div className="wal-code"><span className="small muted">{t('wl.yourCode')}</span><b>{w.code}</b><button className="btn share-btn" onClick={share}><IcShare size={16} /> {t('wl.invite')}</button></div>
      <div className="wal-stats">
        <div><b>{w.activeFriends}</b><span>{t('wl.active')}</span></div>
        <div><b>{chf(w.monthlyRp)}</b><span>{t('wl.perMonth')}</span></div>
        <div><b>{chf(w.pendingRp)}</b><span>{t('wl.pending')}</span></div>
      </div>
      <div className="gs-bar"><i style={{ width: `${Math.min(100, (w.availableRp / w.minOrderRp) * 100)}%` }} /></div>
      <p className="small">{toMin > 0 ? t('wl.toOrder', { v: chf(toMin) }) : t('wl.canOrder')}</p>
      {w.friends.length > 0 && <ul className="wal-fr">{w.friends.map((f, i) => <li key={i}><span>{f.name}</span><span className={`chip ${f.status === 'active' ? 'c-iyi' : f.status === 'trial' ? 'c-orta' : 'c-yok'}`}>{t(`wl.st.${f.status}` as never)}</span></li>)}</ul>}
      {w.canClaim && (
        <div className="wal-claim"><input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder={t('wl.codePh')} maxLength={16} aria-label={t('wl.codePh')} /><button className="btn-ghost" onClick={claim}>{t('wl.redeem')}</button></div>
      )}
      {msg && <p className="small">{msg}</p>}
      <p className="pn-legend">{t('wl.rules')}</p>
    </section>
  );
}
