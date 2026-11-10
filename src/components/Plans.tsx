import { useEffect, useState } from 'react';
import { communityConfig, getMe, getSub, manageSub, onMe, startTrial } from '../services/community';
import { SignIn } from '../features/Community';
import SwissBadge from './SwissBadge';
import { useI18n } from '../i18n';
import type { TKey } from '../i18n/tr';
import { IcCheck } from './icons';
import { FOUNDER_SEATS, PLANS, SHOW_SAVE, SHOW_STRIKE, TRIAL_DAYS, chf, savingPct, seasonPct, seasonVsMonthly, yearlyVsMonthly, type PlanId } from '../lib/plans';
import { firstName, useProfile } from '../lib/profile';

const FEATURES: TKey[] = ['pro.s.best', 'pro.s.tackle', 'pro.s.rules', 'pro.s.water', 'pro.s.community'];

/** Bisszyt Pro: what it includes, the two plans and the 7-day trial. Purchase opens with store billing. */
export default function Plans() {
  const { t } = useI18n();
  const p = useProfile();
  const [plan, setPlan] = useState<PlanId>('yearly');
  const name = firstName(p);
  const [cfg, setCfg] = useState<{ billing?: boolean; season?: boolean; founderLeft?: number | null; google: string | null; email?: boolean }>({ google: null });
  const [me, setMe] = useState(getMe());
  const [signIn, setSignIn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  useEffect(() => { communityConfig().then(setCfg); return onMe(() => setMe(getMe())); }, []);
  const sub = getSub();
  const on = !!cfg.billing;
  const go = async () => {
    if (!me) return setSignIn(true);
    setBusy(true); setErr('');
    try { await startTrial(plan); } catch { setErr(t('pro.fail')); setBusy(false); }
  };
  return (
    <div className="pro">
      <div className="pro-head">
        <span className="pro-badge">PRO</span> <SwissBadge />
        <h3>{name ? t('pro.titleName', { name }) : t('pro.title')}</h3>
      </div>
      {/* layout B: billed amount on the left (always visible), per-month figure large on the right */}
      <div className="pro-plans pro-b" role="radiogroup" aria-label={t('pro.title')}>
        <button role="radio" aria-checked={plan === 'yearly'} className={`pro-plan ${plan === 'yearly' ? 'on' : ''}`} onClick={() => setPlan('yearly')}>
          <span className="pro-save">{SHOW_SAVE ? t('pro.saveP', { p: savingPct }) : t('pro.bestValue')}</span>
          <span className="pro-l"><b>{t('pro.yearly')}</b><span>{t('pro.billedY', { v: chf(PLANS.yearly.chf) })}</span>{SHOW_STRIKE && <s>{chf(yearlyVsMonthly)}</s>}</span>
          <span className="pro-r">{chf(PLANS.yearly.perMonth)}<small> / {t('pro.mo')}</small></span>
        </button>
        {(!on || cfg.season) && (
          <button role="radio" aria-checked={plan === 'season'} className={`pro-plan ${plan === 'season' ? 'on' : ''}`} onClick={() => setPlan('season')}>
            {SHOW_SAVE && <span className="pro-save alt">{t('pro.saveP', { p: seasonPct })}</span>}
            <span className="pro-l"><b>{t('pro.season')}</b><span>{t('pro.billedS', { v: chf(PLANS.season.chf) })}</span>{SHOW_STRIKE && <s>{chf(seasonVsMonthly)}</s>}</span>
            <span className="pro-r">{chf(PLANS.season.perMonth)}<small> / {t('pro.mo')}</small></span>
          </button>
        )}
        <button role="radio" aria-checked={plan === 'monthly'} className={`pro-plan ${plan === 'monthly' ? 'on' : ''}`} onClick={() => setPlan('monthly')}>
          <span className="pro-l"><b>{t('pro.monthly')}</b><span>{t('pro.billedM')}</span></span>
          <span className="pro-r">{chf(PLANS.monthly.chf)}<small> / {t('pro.mo')}</small></span>
        </button>
      </div>
      {plan === 'yearly' && (
        <p className="pro-founder">
          {t('pro.founder', { n: FOUNDER_SEATS, v: chf(PLANS.yearly.chf) })}
          {on && cfg.founderLeft != null && cfg.founderLeft > 0 && <b> {t('pro.founderLeft', { n: cfg.founderLeft, of: FOUNDER_SEATS })}</b>}
        </p>
      )}
      {on && (sub.status === 'trial' || sub.status === 'active' || sub.status === 'past_due')
        ? <button className="btn pro-cta" onClick={() => manageSub().catch(() => setErr(t('pro.fail')))}>{t('pro.manage')}</button>
        : <button className="btn pro-cta" disabled={!on || busy} aria-describedby="pro-soon" onClick={go}>{t('pro.cta', { n: TRIAL_DAYS })}</button>}
      <p className="pro-trial">{t('pro.trialLine', { n: TRIAL_DAYS, v: plan === 'yearly' ? `${chf(PLANS.yearly.chf)} / ${t('pro.year')}` : plan === 'season' ? `${chf(PLANS.season.chf)} / ${t('pro.months3')}` : `${chf(PLANS.monthly.chf)} / ${t('pro.month')}` })}</p>
      {err && <p className="alert alert-dikkat small">{err}</p>}
      {!on && <p id="pro-soon" className="pn-legend">{t('pro.soon')}</p>}
      {signIn && (cfg.google || cfg.email) && <SignIn onDone={() => { setSignIn(false); }} onClose={() => setSignIn(false)} />}
      <ul className="pro-feat">{FEATURES.map((k) => <li key={k}><IcCheck size={16} /><span>{t(k)}</span></li>)}</ul>
      <details className="pro-terms"><summary>{t('pro.termsT')}</summary><p className="pn-legend">{t('pro.terms', { n: TRIAL_DAYS })}</p></details>
    </div>
  );
}
