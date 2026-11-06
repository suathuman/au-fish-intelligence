import { useState } from 'react';
import { useI18n } from '../i18n';
import type { TKey } from '../i18n/tr';
import { IcCheck } from './icons';
import { PLANS, TRIAL_DAYS, chf, savingPct, yearlyVsMonthly } from '../lib/plans';
import { firstName, useProfile } from '../lib/profile';

const FEATURES: TKey[] = ['pro.f.ch', 'pro.f.days', 'pro.f.water', 'pro.f.best', 'pro.f.tackle', 'pro.f.map', 'pro.f.log', 'pro.f.community', 'pro.f.noads'];

/** AU Fish Pro: what it includes, the two plans and the 7-day trial. Purchase opens with store billing. */
export default function Plans() {
  const { t } = useI18n();
  const p = useProfile();
  const [plan, setPlan] = useState<'yearly' | 'monthly'>('yearly');
  const name = firstName(p);
  return (
    <div className="pro">
      <div className="pro-head">
        <span className="pro-badge">PRO</span>
        <h3>{name ? t('pro.titleName', { name }) : t('pro.title')}</h3>
        <p className="small muted">{t('pro.sub', { n: TRIAL_DAYS })}</p>
      </div>
      <div className="pro-plans" role="radiogroup" aria-label={t('pro.title')}>
        <button role="radio" aria-checked={plan === 'yearly'} className={`pro-plan ${plan === 'yearly' ? 'on' : ''}`} onClick={() => setPlan('yearly')}>
          <span className="pro-save">−{savingPct}%</span>
          <b>{t('pro.yearly')}</b>
          <span className="pro-price">{chf(PLANS.yearly.chf)}<small> / {t('pro.year')}</small></span>
          <span className="small">{t('pro.perMonth', { v: chf(PLANS.yearly.perMonth) })}</span>
          <span className="small muted">{t('pro.vsMonthly', { v: chf(yearlyVsMonthly) })}</span>
        </button>
        <button role="radio" aria-checked={plan === 'monthly'} className={`pro-plan ${plan === 'monthly' ? 'on' : ''}`} onClick={() => setPlan('monthly')}>
          <b>{t('pro.monthly')}</b>
          <span className="pro-price">{chf(PLANS.monthly.chf)}<small> / {t('pro.month')}</small></span>
          <span className="small muted">{t('pro.flex')}</span>
        </button>
      </div>
      <p className="pro-value">{t('pro.value')}</p>
      <ul className="pro-feat">{FEATURES.map((k) => <li key={k}><IcCheck size={16} /><span>{t(k)}</span></li>)}</ul>
      <button className="btn pro-cta" disabled aria-describedby="pro-soon">{t('pro.cta', { n: TRIAL_DAYS })}</button>
      <p id="pro-soon" className="pn-legend">{t('pro.soon')}</p>
      <p className="pn-legend">{t('pro.terms', { n: TRIAL_DAYS })}</p>
    </div>
  );
}
