import { useEffect, useState } from 'react';
import { useI18n } from '../i18n';
import { communityConfig, entitled, getMe, onMe } from '../services/community';
import { inviteDue, markInviteSeen, previewLeft, previewOver } from '../lib/journey';
import { firstName, useProfile, activeDays } from '../lib/profile';
import { useApp } from '../hooks/useData';
import { IcClose } from './icons';
import { PLANS, TRIAL_DAYS, chf } from '../lib/plans';
import Plans from './Plans';

/**
 * Gentle trial invitation during the preview days (from the 2nd usage day, once a day, closable).
 * Only real facts: how many days they used Bisszyt, their own catches, what it costs. Shown only when billing is live.
 */
export default function TrialInvite() {
  const { t } = useI18n();
  const p = useProfile();
  const app = useApp();
  const [on, setOn] = useState(false);
  const [show, setShow] = useState(() => inviteDue() && !previewOver());
  const [open, setOpen] = useState(false);
  const [, force] = useState(0);
  useEffect(() => { communityConfig().then((c) => setOn(!!c.billing)); return onMe(() => force((x) => x + 1)); }, []);
  if (!on || !show || (getMe() && entitled())) return null;
  const name = firstName(p);
  const left = previewLeft();
  const close = () => { markInviteSeen(); setShow(false); };
  return (
    <section className="ti" aria-label={t('trial.inviteT', { name, n: TRIAL_DAYS })}>
      <button className="icon-btn ti-x" onClick={close} aria-label={t('h.close')}><IcClose /></button>
      <b>{name ? t('trial.inviteT', { name, n: TRIAL_DAYS }) : t('trial.inviteT0', { n: TRIAL_DAYS })}</b>
      <p className="small">{t('trial.used', { n: activeDays() })}{app.catches.length ? ` ${t('trial.catches', { n: app.catches.length })}` : ''}</p>
      <p className="small">{t('trial.inviteB', { y: chf(PLANS.yearly.perMonth) })}</p>
      {left > 0 && <p className="pn-legend">{left === 1 ? t('trial.preview1') : t('trial.preview', { n: left })}</p>}
      <button className="btn" onClick={() => { markInviteSeen(); setOpen(true); }}>{t('trial.inviteBtn', { n: TRIAL_DAYS })}</button>
      {open && (
        <div className="sheet-bg" onClick={() => { setOpen(false); setShow(false); }}>
          <div className="sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={t('pro.title')}>
            <div className="grab" />
            <div className="row"><span /><button className="icon-btn" onClick={() => { setOpen(false); setShow(false); }} aria-label={t('h.close')}><IcClose /></button></div>
            <Plans />
          </div>
        </div>
      )}
    </section>
  );
}
