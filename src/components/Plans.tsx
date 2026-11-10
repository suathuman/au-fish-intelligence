import { gearById } from '../data/gear';
import { useEffect, useState } from 'react';
import { communityConfig, getMe, getSub, manageSub, onMe, startTrial } from '../services/community';
import { SignIn } from '../features/Community';
import SwissBadge from './SwissBadge';
import { useI18n } from '../i18n';
import type { TKey } from '../i18n/tr';
import { IcCheck } from './icons';
import { FOUNDER_SEATS, PLANS, SHOW_STRIKE, TRIAL_DAYS, chf, savingPct, seasonPct, seasonVsMonthly, yearlyVsMonthly, type PlanId } from '../lib/plans';
import { firstName, useProfile } from '../lib/profile';

const FEATURES: TKey[] = ['pro.f.ch', 'pro.f.days', 'pro.f.water', 'pro.f.best', 'pro.f.tackle', 'pro.f.map', 'pro.f.log', 'pro.f.community', 'pro.f.noads'];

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
        <p className="small muted">{t('pro.sub', { n: TRIAL_DAYS })}</p>
      </div>
      {/* layout B: billed amount on the left (always visible), per-month figure large on the right */}
      <div className="pro-plans pro-b" role="radiogroup" aria-label={t('pro.title')}>
        <button role="radio" aria-checked={plan === 'yearly'} className={`pro-plan ${plan === 'yearly' ? 'on' : ''}`} onClick={() => setPlan('yearly')}>
          <span className="pro-save">{t('pro.saveP', { p: savingPct })}</span>
          <span className="pro-l"><b>{t('pro.yearly')}</b><span>{t('pro.billedY', { v: chf(PLANS.yearly.chf) })}</span>{SHOW_STRIKE && <s>{chf(yearlyVsMonthly)}</s>}</span>
          <span className="pro-r">{chf(PLANS.yearly.perMonth)}<small> / {t('pro.mo')}</small></span>
        </button>
        {(!on || cfg.season) && (
          <button role="radio" aria-checked={plan === 'season'} className={`pro-plan ${plan === 'season' ? 'on' : ''}`} onClick={() => setPlan('season')}>
            <span className="pro-save alt">{t('pro.saveP', { p: seasonPct })}</span>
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
      <p className="pro-value">{t('pro.value', { m: `CHF ${(PLANS.yearly.chf / 12).toFixed(2)}`, p: `CHF ${gearById('shad-box').chf.toFixed(2)}` })}</p>
      <ul className="pro-feat">{FEATURES.map((k) => <li key={k}><IcCheck size={16} /><span>{t(k)}</span></li>)}</ul>
      <ol className="pro-tl">
        <li><b>{t('pro.tl.today')}</b><span>{t('pro.tl.todayB')}</span></li>
        <li><b>{t('pro.tl.day5')}</b><span>{t('pro.tl.day5B')}</span></li>
        <li><b>{t('pro.tl.day7')}</b><span>{t('pro.tl.day7B', { v: plan === 'yearly' ? `${chf(PLANS.yearly.chf)} / ${t('pro.year')}` : plan === 'season' ? `${chf(PLANS.season.chf)} / ${t('pro.months3')}` : `${chf(PLANS.monthly.chf)} / ${t('pro.month')}` })}</span></li>
      </ol>
      {on && (sub.status === 'trial' || sub.status === 'active' || sub.status === 'past_due')
        ? <button className="btn pro-cta" onClick={() => manageSub().catch(() => setErr(t('pro.fail')))}>{t('pro.manage')}</button>
        : <button className="btn pro-cta" disabled={!on || busy} aria-describedby="pro-soon" onClick={go}>{t('pro.cta', { n: TRIAL_DAYS })}</button>}
      {err && <p className="alert alert-dikkat small">{err}</p>}
      {!on && <p id="pro-soon" className="pn-legend">{t('pro.soon')}</p>}
      {signIn && (cfg.google || cfg.email) && <SignIn onDone={() => { setSignIn(false); }} onClose={() => setSignIn(false)} />}
      <p className="pn-legend">{t('pro.terms', { n: TRIAL_DAYS })}</p>
    </div>
  );
}
