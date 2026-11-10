import { useEffect, useState } from 'react';
import { useI18n } from '../i18n';
import { getSub, manageSub, onMe } from '../services/community';
import { PLANS, chf } from '../lib/plans';

/** The promised reminder: from 2 days before the trial ends, a banner says when it ends and what it will cost. */
export default function TrialBanner() {
  const { t, locale } = useI18n();
  const [, force] = useState(0);
  useEffect(() => onMe(() => force((x) => x + 1)), []);
  const s = getSub();
  // a gift ends: say so 5 days before, so nobody is surprised (no card was ever asked for)
  if (s.status === 'gift' && s.until && s.until - Date.now() < 5 * 86400e3 && s.until > Date.now()) {
    return <div className="banner trial-b" role="status"><span>{t('gift.ends', { day: new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long' }).format(s.until) })}</span></div>;
  }
  if (s.status !== 'trial' || !s.until) return null;
  const left = s.until - Date.now();
  if (left > 2 * 86400e3 || left < 0) return null;
  const day = new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long' }).format(s.until);
  const price = s.plan === 'monthly' ? `${chf(PLANS.monthly.chf)} / ${t('pro.month')}` : s.plan === 'season' ? `${chf(PLANS.season.chf)} / ${t('pro.months3')}` : `${chf(PLANS.yearly.chf)} / ${t('pro.year')}`;
  return (
    <div className="banner trial-b" role="status">
      <span>{t('trial.ends', { day, price })}</span>
      <button onClick={() => manageSub().catch(() => undefined)}>{t('pro.manage')}</button>
    </div>
  );
}
