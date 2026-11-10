import { useState } from 'react';
import { useI18n } from '../i18n';
import { useApp } from '../hooks/useData';
import { activeDays, useProfile } from '../lib/profile';
import { badges } from '../lib/badges';
import { useCustom } from '../lib/custom';
import type { TKey } from '../i18n/tr';
import Journal from './Journal';
import { Tackle } from './More';
import type { Draft } from './Community';
import { IcCamera, IcStar } from '../components/icons';

type View = 'log' | 'gear';

/** "Du": the angler's own page — who he is, his numbers, his Fangbuch and gear. Settings behind the gear button. */
export default function Me({ onSettings, onShare }: { onSettings: () => void; onShare: (d: Draft) => void }) {
  const { t } = useI18n();
  const app = useApp();
  const p = useProfile();
  const { badge } = useCustom();
  const [v, setV] = useState<View>('log');
  const real = app.catches.filter((c) => c.species !== 'Yok');
  const fish = real.reduce((a, c) => a + Math.max(1, c.count || 1), 0);
  const species = new Set(real.filter((c) => c.species !== 'Diğer').map((c) => c.species)).size;
  const got = badges(app.catches).filter((b) => b.got);
  const shown = badge && got.some((b) => b.id === badge) ? badge : null;
  const name = p?.name?.trim() || '';
  const initials = name ? name.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase() : '';
  return (
    <div className="stack me">
      <section className="me-head">
        <div className="me-av" aria-hidden="true">
          {p?.photo ? <img src={p.photo} alt="" /> : initials ? <span>{initials}</span> : <IcCamera size={26} />}
        </div>
        <div className="me-id">
          <h2>{name || t('me.anon')}</h2>
          <p className="muted">{shown ? <span className="me-bd"><IcStar size={13} /> {t(`bd.${shown}` as TKey)}</span> : (p?.spot || (app.spot.builtin ? t('spot.main') : app.spot.name))}</p>
        </div>
      </section>
      <div className="me-stats">
        <div><b>{fish}</b><span>{t('me.fish')}</span></div>
        <div><b>{species}</b><span>{t('me.species')}</span></div>
        <div><b>{got.length}</b><span>{t('me.badges')}</span></div>
        <div><b>{activeDays()}</b><span>{t('me.days')}</span></div>
      </div>
      {!name && <button className="btn-ghost me-edit" onClick={onSettings}>{t('me.addProfile')}</button>}
      <div className="utabs" role="tablist">
        <button role="tab" aria-selected={v === 'log'} className={v === 'log' ? 'on' : ''} onClick={() => setV('log')}>{t('mo.journal')}</button>
        <button role="tab" aria-selected={v === 'gear'} className={v === 'gear' ? 'on' : ''} onClick={() => setV('gear')}>{t('mo.tackle')}</button>
      </div>
      {v === 'log' ? <Journal onShare={onShare} /> : <Tackle />}
    </div>
  );
}
