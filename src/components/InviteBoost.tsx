import { useEffect, useState } from 'react';
import { getMe, onMe, wallet } from '../services/community';
import { SignIn } from '../features/Community';
import { useI18n } from '../i18n';
import { GEAR } from '../data/gear';
import { PLANS } from '../lib/plans';

const REF = 0.15; // functions/lib/billing.ts REF_PCT — 15 % of what an invited friend really pays
const chf = (v: number) => `CHF ${v.toFixed(2)}`;
/** Gear credit per friend and year: monthly plan 12 × 14.90 × 15 % = 26.82; yearly plan 89 × 15 % = 13.35. */
export const perFriendYear = { monthly: Math.round(PLANS.monthly.chf * 12 * REF * 100) / 100, yearly: Math.round(PLANS.yearly.chf * REF * 100) / 100 };

/**
 * "Einladen lohnt sich": a small calculator with real prices — how much gear credit friends bring per year and what
 * that buys (items from the gear list). Honest: only what friends actually pay counts, credit is spent on gear, not paid out.
 */
export default function InviteBoost({ compact }: { compact?: boolean }) {
  const { t } = useI18n();
  const [n, setN] = useState(5);
  const [plan, setPlan] = useState<'monthly' | 'yearly'>('yearly');
  const year = Math.round(n * perFriendYear[plan] * 100) / 100;
  // what that buys: the most expensive single items first, as long as the credit lasts (min. order CHF 30)
  const buys: string[] = [];
  let left = year;
  for (const g of [...GEAR].sort((a, b) => b.chf - a.chf)) { if (g.chf <= left && buys.length < 3) { buys.push(g.name); left -= g.chf; } }
  return (
    <section className={`ib ${compact ? 'ib-c' : ''}`}>
      <b className="ib-t">{t('ib.title')}</b>
      <p className="small">{t('ib.lead', { m: chf(perFriendYear.monthly), y: chf(perFriendYear.yearly) })}</p>
      <div className="ib-calc">
        <div className="ib-n" role="group" aria-label={t('ib.friends')}>
          <button className="icon-btn" onClick={() => setN(Math.max(1, n - 1))} aria-label="−">−</button>
          <span><b className="num">{n}</b> {t('ib.friends')}</span>
          <button className="icon-btn" onClick={() => setN(Math.min(50, n + 1))} aria-label="+">+</button>
        </div>
        <div className="seg ib-plan" role="radiogroup">
          <button role="radio" aria-checked={plan === 'yearly'} className={plan === 'yearly' ? 'on' : ''} onClick={() => setPlan('yearly')}>{t('pro.yearly')}</button>
          <button role="radio" aria-checked={plan === 'monthly'} className={plan === 'monthly' ? 'on' : ''} onClick={() => setPlan('monthly')}>{t('pro.monthly')}</button>
        </div>
        <p className="ib-res"><span className="num">{chf(year)}</span><small>{t('ib.perYear')}</small></p>
        {buys.length > 0 && <p className="small ib-buys">{t('ib.buys')} {buys.join(' · ')}</p>}
      </div>
      <ul className="ib-pts small">
        <li>{t('ib.p1')}</li>
        <li>{t('ib.p2')}</li>
        <li>{t('ib.p3')}</li>
      </ul>
    </section>
  );
}

/** Same calculator with one action: signed in → share my code; signed out → sign in to get a code. */
export function InviteTeaser() {
  const { t } = useI18n();
  const [me, setMe] = useState(getMe());
  const [signIn, setSignIn] = useState(false);
  const [msg, setMsg] = useState('');
  useEffect(() => onMe(() => setMe(getMe())), []);
  const share = async () => {
    try {
      const w = await wallet();
      const text = t('wl.shareText', { name: me?.name.split(/\s+/)[0] ?? '', code: w.code });
      if (navigator.share) await navigator.share({ title: 'Bisszyt', text, url: w.link }); else { await navigator.clipboard.writeText(`${text} ${w.link}`); setMsg(t('share.copied')); }
    } catch { /* closed */ }
  };
  return (
    <div className="ib-wrap">
      <InviteBoost />
      {me ? <button className="btn" onClick={share}>{t('wl.invite')}</button> : <button className="btn" onClick={() => setSignIn(true)}>{t('ib.getCode')}</button>}
      {msg && <p className="small">{msg}</p>}
      {signIn && <SignIn onDone={() => setSignIn(false)} onClose={() => setSignIn(false)} />}
    </div>
  );
}
