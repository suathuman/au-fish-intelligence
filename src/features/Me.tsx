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
import { IcCamera, IcChevron, IcFish, IcGear, IcStar } from '../components/icons';
import { openQuickCatch } from '../components/QuickCatch';
import { SwissFlag } from '../components/SwissBadge';
import { LEVELS, POINT_RULES, progress, weekStreak } from '../lib/progress';
import { BIG } from '../lib/badges';
import { FishPhoto, useFishCredits } from '../components/fishPhoto';
import { SPECIES, speciesInLake } from '../fishing/species';
import { spNameKey } from '../components/day';

type View = 'log' | 'gear';
const BADGE_PTS = POINT_RULES.find(([k]) => k === 'badge')?.[1] ?? 0;
const BADGE_IC: Record<string, string> = { first: '🎣', fish10: '🐟', fish50: '🏆', species3: '🧭', species5: '🌈', days10: '📅', days30: '🗓️', early: '🌅', late: '🌙', honest: '🙌', photos: '📸' };
const BIG_SP: Record<string, string> = { bigEgli: 'Egli', bigHecht: 'Hecht', bigZander: 'Zander' };

/** "Du": the angler's own page — who he is, his numbers, his Fangbuch and gear. Settings behind the gear button. */
export default function Me({ onSettings, onShare }: { onSettings: () => void; onShare: (d: Draft) => void }) {
  const { t } = useI18n();
  const app = useApp();
  const p = useProfile();
  const { badge } = useCustom();
  const [v, setV] = useState<View>('log');
  const [info, setInfo] = useState<null | 'points' | 'life' | 'badges'>(null);
  const credits = useFishCredits();
  const real = app.catches.filter((c) => c.species !== 'Yok');
  const fish = real.reduce((a, c) => a + Math.max(1, c.count || 1), 0);
  const species = new Set(real.filter((c) => c.species !== 'Diğer').map((c) => c.species)).size;
  const got = badges(app.catches).filter((b) => b.got);
  const shown = badge && got.some((b) => b.id === badge) ? badge : null;
  const name = p?.name?.trim() || '';
  const pr = progress(app.catches, activeDays());
  const streak = weekStreak(app.catches);
  const pct = pr.next ? Math.round(((pr.points - pr.levelMin) / (pr.next - pr.levelMin)) * 100) : 100;
  const caught = new Set(real.map((c) => c.species));
  const allBadges = badges(app.catches);
  const badgeHow = (id: string, need: number) => {
    if (BIG_SP[id]) return t('bdh.big', { fish: t(spNameKey(BIG_SP[id]!)), cm: BIG[BIG_SP[id]!]! });
    if (id === 'first' || id.startsWith('fish')) return need === 1 ? t('bdh.catch1') : t('bdh.catch', { n: need });
    if (id.startsWith('species')) return t('bdh.species', { n: need });
    if (id.startsWith('days')) return t('bdh.days', { n: need });
    if (id === 'early' || id === 'late' || id === 'honest' || id === 'photos') return t(`bdh.${id}` as TKey, { n: need });
    return t(`bd.${id}.d` as TKey);
  };
  const lakeList = speciesInLake(app.lakeInfo?.id ?? null).list.filter((x) => x.status !== 'listed');
  const life = (lakeList.length ? lakeList : SPECIES).map((x) => x.rule).filter((r, i, a) => a.indexOf(r) === i);
  const nextBadge = badges(app.catches).filter((b) => !b.got).sort((x, y) => y.progress[0] / y.progress[1] - x.progress[0] / x.progress[1])[0];
  const initials = name ? name.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase() : '';
  return (
    <div className="stack me">
      <button className="icon-btn me-gear" onClick={onSettings} aria-label={t('set.title')}><IcGear size={20} /></button>
      <section className="me-head">
        <div className="me-av" aria-hidden="true">
          {p?.photo ? <img src={p.photo} alt="" /> : initials ? <span>{initials}</span> : <IcCamera size={26} />}
        </div>
        <div className="me-id">
          <h2>{name || t('me.anon')}</h2>
          <p className="muted">{shown ? <span className="me-bd"><IcStar size={13} /> {t(`bd.${shown}` as TKey)}</span> : (p?.spot || (app.spot.builtin ? t('spot.main') : app.spot.name))}</p>
          <p className="me-ch"><SwissFlag size={14} /> {t('ch.country')}</p>
        </div>
      </section>
      {/* numbers like Fishbrain: label above, big figure, no boxes */}
      <div className="me-nums">
        <button onClick={() => setInfo('points')}><span>{t('me.fish')}</span><b>{fish}</b></button>
        <button onClick={() => setInfo('life')}><span>{t('me.species')}</span><b>{species}<small>/{life.length}</small></b></button>
        <button onClick={() => setInfo('badges')}><span>{t('me.badges')}</span><b>{got.length}</b></button>
        <button onClick={() => setInfo('points')}><span>{t('me.days')}</span><b>{activeDays()}</b></button>
      </div>
      <div className="me-pills">
        <button className="me-pill main" onClick={() => openQuickCatch()}>{t('me.log')}</button>
        <button className="me-pill" onClick={onSettings}>{t('me.edit')}</button>
      </div>
      {/* level, species list, streak: small swipe cards, one line each */}
      <div className="me-cards">
        <button className="me-card" onClick={() => setInfo('badges')}>
          <span className="me-card-h"><span className="me-lv">{pr.level}</span><b>{t(`lv.${pr.level}` as TKey)}</b><IcChevron size={16} /></span>
          <span className="me-bar" aria-hidden="true"><i style={{ width: `${pct}%` }} /></span>
          <small>{pr.next ? t('lv.toNext', { n: pr.next - pr.points }) : t('lv.max')}</small>
        </button>
        <button className="me-card" onClick={() => setInfo('life')}>
          <span className="me-card-h"><IcFish size={20} /><b>{t('lv.lifeT')}</b><IcChevron size={16} /></span>
          <small>{t('me.lifeLine', { n: caught.size, of: life.length })}</small>
        </button>
        <button className="me-card" onClick={() => setInfo('points')}>
          <span className="me-card-h"><span className="me-fire">🔥</span><b>{t('me.streakT')}</b><IcChevron size={16} /></span>
          <small>{streak > 0 ? t(streak === 1 ? 'lv.streak1' : 'lv.streak', { n: streak }) : t('me.streakNone')}</small>
        </button>
        {nextBadge && (
          <button className="me-card" onClick={() => setInfo('badges')}>
            <span className="me-card-h"><IcStar size={18} /><b>{t(`bd.${nextBadge.id}` as TKey)}</b><IcChevron size={16} /></span>
            <small>{t('lv.nextBadge', { b: t(`bd.${nextBadge.id}` as TKey), n: nextBadge.progress[1] - nextBadge.progress[0] })}</small>
          </button>
        )}
      </div>
      <div className="utabs" role="tablist">
        <button role="tab" aria-selected={v === 'log'} className={v === 'log' ? 'on' : ''} onClick={() => setV('log')}>{t('mo.journal')}</button>
        <button role="tab" aria-selected={v === 'gear'} className={v === 'gear' ? 'on' : ''} onClick={() => setV('gear')}>{t('mo.tackle')}</button>
      </div>
      {v === 'log' ? <Journal onShare={onShare} /> : <Tackle />}
      {info && (
        <div className="sheet-bg" onClick={() => setInfo(null)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={info === 'life' ? t('lv.lifeT') : t('lv.howT')}>
            <div className="grab" />
            {info === 'badges' ? (
              <>
                <h2>{t('bd.sheetT')}</h2>
                <p className="small muted">{t('bd.sheetB', { n: BADGE_PTS })}</p>
                <ul className="bd-grid2">
                  {allBadges.map((b) => (
                    <li key={b.id} className={b.got ? 'got' : ''}>
                      <span className="bd2-ic">{BIG_SP[b.id] ? <FishPhoto id={BIG_SP[b.id]!} credits={credits} /> : BADGE_IC[b.id] ?? '★'}</span>
                      <b>{t(`bd.${b.id}` as TKey)}</b>
                      <small>{badgeHow(b.id, b.progress[1])}</small>
                      <span className="bd2-bar"><i style={{ width: `${Math.round((b.progress[0] / b.progress[1]) * 100)}%` }} /></span>
                      <small className="bd2-n">{b.got ? '✓' : `${b.progress[0]}/${b.progress[1]}`}</small>
                    </li>
                  ))}
                </ul>
                <h3 className="bd-h">{t('lv.ladder')}</h3>
                <ol className="lv-ladder">
                  {LEVELS.map((min, i) => (
                    <li key={i} className={i + 1 === pr.level ? 'here' : i + 1 < pr.level ? 'done' : ''}>
                      <span className="me-lv">{i + 1}</span><b>{t(`lv.${i + 1}` as TKey)}</b>
                      <small>{i + 1 === pr.level ? t('lv.here') : t('lv.pts', { n: min })}</small>
                    </li>
                  ))}
                </ol>
                <button className="pn-link" onClick={() => setInfo('points')}>{t('lv.howT')} ›</button>
              </>
            ) : info === 'points' ? (
              <>
                <h2>{t('lv.howT')}</h2>
                <p className="small muted">{t('lv.howB')}</p>
                <ul className="me-rules">{POINT_RULES.map(([k, n]) => <li key={k}><span>{t(`pt.${k}` as TKey)}</span><b>+{n}</b><small>{pr.by[k]}</small></li>)}</ul>
                <p className="pn-legend">{t('lv.fair')}</p>
              </>
            ) : (
              <>
                <h2>{t('lv.lifeT')}</h2>
                <p className="small muted">{t('lv.lifeB', { n: caught.size, of: life.length })}</p>
                <ul className="me-life">{life.map((r) => <li key={r} className={caught.has(r) ? 'got' : ''}><FishPhoto id={SPECIES.find((x) => x.rule === r)?.id ?? r} credits={credits} /><span>{t(spNameKey(r))}</span></li>)}</ul>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
