import { useEffect, useState } from 'react';
import { useI18n } from '../i18n';
import type { TKey } from '../i18n/tr';
import LangPicker from './LangPicker';
import ThemePicker from './ThemePicker';
import { IcChevron, IcClose } from './icons';
import { Guide, Notify, Reliability, Sources } from '../features/More';
import ProfileEditor from './ProfileEditor';
import Plans from './Plans';
import Customize from './Customize';
import ShareApp from './ShareApp';
import Wallet from './Wallet';
import AdminOrders from './AdminOrders';
import { AdminGifts, GiftStatus, RedeemCode } from './Codes';
import JourneyStatus from './JourneyStatus';
import InviteMath from './InviteMath';
import SwissBadge from './SwissBadge';
import { AnglerRow } from './Angler';
import { communityConfig } from '../services/community';

type Part = 'custom' | 'pro' | 'guide' | 'notify' | 'reliability' | 'sources';
const PARTS: { id: Part; key: TKey }[] = [
  { id: 'custom', key: 'cu.row' },
  { id: 'pro', key: 'pro.row' },
  { id: 'guide', key: 'mo.guide' }, { id: 'notify', key: 'mo.notify' }, { id: 'reliability', key: 'mo.reliability' }, { id: 'sources', key: 'mo.sources' },
];

/** Settings sheet behind the gear icon: language, colour theme and the reference pages. */
export default function Settings({ onClose }: { onClose: () => void }) {
  const { t } = useI18n();
  const [open, setOpen] = useState<Part | null>(null);
  // parts that need a server feature are only listed where the host provides it (no dead buttons)
  const [off, setOff] = useState<Part[]>([]);
  const [support, setSupport] = useState<string | null>(null);
  useEffect(() => { communityConfig().then((c) => setSupport(c.support ?? null)).catch(() => undefined); }, []);
  useEffect(() => {
    let alive = true;
    Promise.all([fetch('/api/push').then((r) => r.ok).catch(() => false), fetch('/api/verification').then((r) => r.ok).catch(() => false)])
      .then(([push, ver]) => { if (alive) setOff([...(push ? [] : ['notify' as Part]), ...(ver ? [] : ['reliability' as Part])]); });
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', esc);
    return () => { alive = false; document.removeEventListener('keydown', esc); };
  }, [onClose]);
  return (
    <div className="sheet-bg" onClick={onClose}>
      <div className="sheet set-sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={t('set.title')}>
        <div className="grab" />
        <div className="row"><h2>{t('set.title')}</h2><button className="icon-btn" onClick={onClose} aria-label={t('h.close')}><IcClose /></button></div>
        <div className="stack">
          <ProfileEditor />
          <AnglerRow />
          <JourneyStatus />
          <GiftStatus />
          <RedeemCode />
          <Wallet />
          <AdminGifts />
          <AdminOrders />
          <div className="set-blk"><span className="thp-l">{t('set.lang')}</span><LangPicker /></div>
          <ThemePicker />
          <ul className="pn-list set-list">
            {PARTS.filter((p) => !off.includes(p.id)).map((p) => (
              <li key={p.id}>
                <button className="set-row" onClick={() => setOpen(open === p.id ? null : p.id)} aria-expanded={open === p.id}>
                  <span>{t(p.key)}</span><IcChevron size={16} className={`g-chev ${open === p.id ? 'up' : ''}`} />
                </button>
                {open === p.id && (
                  <div className="set-body">
                    {p.id === 'custom' && <Customize />}
                    {p.id === 'pro' && <Plans />}
                    {p.id === 'guide' && <Guide />}
                    {p.id === 'notify' && <Notify />}
                    {p.id === 'reliability' && <Reliability />}
                    {p.id === 'sources' && <Sources />}
                  </div>
                )}
              </li>
            ))}
          </ul>
          <InviteMath />
          <ShareApp />
          {support && <a className="set-blk am-row" href={`mailto:${support}?subject=Bisszyt`}><b>{t('set.support')}</b><span className="small muted">{t('set.supportB')} · {support}</span></a>}
          <SwissBadge />
          <a className="pn-legend set-priv" href="/privacy.html" target="_blank" rel="noreferrer">{t('set.privacy')}</a>
        </div>
      </div>
    </div>
  );
}
