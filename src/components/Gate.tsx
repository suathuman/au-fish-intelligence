import { ten } from '../lib/ratings';
import { useEffect, useMemo, useState } from 'react';
import { useI18n } from '../i18n';
import { useApp } from '../hooks/useData';
import { communityConfig, entitled, getMe, onMe } from '../services/community';
import { groupDays, ranges, rangeTxt, useBestByHour } from './day';
import { dayScore } from '../fishing/engine';
import { zurichDateKey } from '../lib/time';
import Plans from './Plans';
import { RedeemCode } from './Codes';
import { SignIn } from '../features/Community';
import { previewOver } from '../lib/journey';
import { activeDays, firstName, useProfile } from '../lib/profile';

/**
 * Paywall gate (only when the host turns PAYWALL on and billing is configured): no free tier, everyone starts
 * the 7-day trial after signing in. Value first: the gate opens with today's real best window for the chosen spot.
 */
export default function Gate() {
  const { t } = useI18n();
  const app = useApp();
  const best = useBestByHour();
  const [on, setOn] = useState(false);
  const [, force] = useState(0);
  useEffect(() => { communityConfig().then((c) => setOn(!!c.paywall)); return onMe(() => force((x) => x + 1)); }, []);
  // the next good window: still today if one is ahead, otherwise tomorrow (never a 0/100 at night)
  const today = useMemo(() => {
    const now = Date.now();
    const days = groupDays(best);
    for (const [i, key] of [zurichDateKey(now), zurichDateKey(now + 86400e3)].entries()) {
      const d = days.find((x) => x.date === key);
      if (!d) continue;
      const ahead = d.items.filter((x) => x.t + 3600e3 > now);
      const win = ranges(ahead, (h) => !h.blocked && h.score >= 65)[0];
      if (win || i === 1) return { tomorrow: i === 1, score: Math.round(dayScore(d.items.map((x) => x.s)).score), win: win ? rangeTxt(win) : null };
    }
    return null;
  }, [best]);
  const p = useProfile();
  const [signIn, setSignIn] = useState(false);
  if (!on || !previewOver() || (getMe() && entitled())) return null;
  const name = firstName(p);
  return (
    <div className="gate" role="dialog" aria-label={t('pro.title')}>
      <div className="gate-in">
        <p className="gate-kicker">{name ? t('gate.kickerName', { name }) : t('gate.kicker')}</p>
        <p className="small gate-used">{t('trial.used', { n: activeDays() })}{app.catches.length ? ` ${t('trial.catches', { n: app.catches.length })}` : ''} {t('gate.keep')}</p>
        {today && <div className="gate-live"><span>{app.spot.name}{today.tomorrow ? ` · ${t('gate.tomorrow')}` : ''}</span><b>{today.win ? t('gate.window', { w: today.win }) : t('gate.noWindow')}</b><span className="small">{t('gate.score', { n: ten(today.score) })}</span></div>}
        <Plans />
        <details className="gate-code"><summary>{t('gift.have')}</summary><RedeemCode onNeedSignIn={() => setSignIn(true)} /></details>
        {signIn && <SignIn onDone={() => setSignIn(false)} onClose={() => setSignIn(false)} />}
      </div>
    </div>
  );
}
