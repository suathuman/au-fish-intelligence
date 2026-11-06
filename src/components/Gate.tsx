import { useEffect, useMemo, useState } from 'react';
import { useI18n } from '../i18n';
import { useApp } from '../hooks/useData';
import { communityConfig, entitled, getMe, onMe } from '../services/community';
import { groupDays, ranges, rangeTxt, useBestByHour } from './day';
import { dayScore } from '../fishing/engine';
import { zurichDateKey } from '../lib/time';
import Plans from './Plans';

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
  const today = useMemo(() => {
    const d = groupDays(best).find((x) => x.date === zurichDateKey(Date.now()));
    if (!d) return null;
    const ds = dayScore(d.items.map((x) => x.s));
    const win = ranges(d.items, (h) => !h.blocked && h.score >= 65)[0];
    return { score: Math.round(ds.score), win: win ? rangeTxt(win) : null };
  }, [best]);
  if (!on || (getMe() && entitled())) return null;
  return (
    <div className="gate" role="dialog" aria-label={t('pro.title')}>
      <div className="gate-in">
        <p className="gate-kicker">{t('gate.kicker')}</p>
        {today && <div className="gate-live"><span>{app.spot.name}</span><b>{today.win ? t('gate.window', { w: today.win }) : t('gate.noWindow')}</b><span className="small">{t('gate.score', { n: today.score })}</span></div>}
        <Plans />
      </div>
    </div>
  );
}
