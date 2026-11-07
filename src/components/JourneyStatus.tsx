import { useEffect, useState } from 'react';
import { useI18n } from '../i18n';
import { communityConfig, entitled, getMe, getSub, onMe } from '../services/community';
import { PREVIEW_DAYS, previewLeft, previewOver } from '../lib/journey';
import { activeDays } from '../lib/profile';
import { PLANS, TRIAL_DAYS, chf } from '../lib/plans';

/**
 * "So läuft's bei Bisszyt" — the three phases in plain words, with where the angler is right now:
 *  1 kennenlernen (usage days 1–3, everything open, no account, no card)  2 test (7 days Pro, CHF 0 today)  3 plan (or nothing).
 * Shown only when the paywall is really on, so it never announces something that does not happen.
 */
export default function JourneyStatus({ compact }: { compact?: boolean }) {
  const { t } = useI18n();
  const [on, setOn] = useState(false);
  const [, force] = useState(0);
  useEffect(() => { communityConfig().then((c) => setOn(!!c.paywall)); return onMe(() => force((x) => x + 1)); }, []);
  if (!on) return null;
  const sub = getSub();
  const phase = getMe() && entitled() ? (sub.status === 'trial' ? 2 : 3) : previewOver() ? 2 : 1;
  const left = previewLeft();
  const day = Math.min(activeDays() || 1, PREVIEW_DAYS);
  const steps = [
    { t: t('js.1t', { n: PREVIEW_DAYS }), b: phase === 1 ? (left <= 1 ? t('js.1last') : t('js.1now', { d: day, n: PREVIEW_DAYS, left })) : t('js.1b') },
    { t: t('js.2t', { n: TRIAL_DAYS }), b: t('js.2b') },
    { t: t('js.3t'), b: t('js.3b', { y: chf(PLANS.yearly.chf), m: chf(PLANS.yearly.perMonth) }) },
  ];
  return (
    <section className={`js ${compact ? 'js-c' : ''}`} aria-label={t('js.title')}>
      <b>{t('js.title')}</b>
      <ol>{steps.map((s, i) => <li key={i} className={i + 1 === phase ? 'now' : i + 1 < phase ? 'done' : ''}><b>{s.t}</b><span className="small">{s.b}</span></li>)}</ol>
    </section>
  );
}
