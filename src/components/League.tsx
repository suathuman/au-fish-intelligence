import { useEffect, useState } from 'react';
import { useI18n } from '../i18n';
import type { TKey } from '../i18n/tr';
import { league, type League as L } from '../services/community';
import { spNameKey } from './day';
import { IcClose } from './icons';
import { SwissFlag } from './SwissBadge';

const Avi = ({ name, photo, size = 40 }: { name: string; photo: string | null; size?: number }) =>
  photo ? <img className="cm-avi" src={photo} alt="" style={{ width: size, height: size }} /> : <span className="cm-avi cm-avi-i" style={{ width: size, height: size, fontSize: size * 0.42 }} aria-hidden="true">{name.slice(0, 1).toUpperCase()}</span>;

/**
 * Bisszyt-Liga: who shared the most this month — at this lake or in all of Switzerland. The rules are one tap away,
 * the own position is always visible with the gap to the next place (a small, fair nudge to share the next catch).
 */
export default function League({ lake, onShare, onProfile, onPost }: { lake: string; onShare: () => void; onProfile: (id: string) => void; onPost: (id: string) => void }) {
  const { t, locale } = useI18n();
  const [where, setWhere] = useState<'lake' | 'ch'>(lake ? 'lake' : 'ch');
  const [d, setD] = useState<L | null>(null);
  const [err, setErr] = useState(false);
  const [rules, setRules] = useState(false);
  useEffect(() => { setD(null); setErr(false); league(where === 'lake' ? lake : undefined).then(setD).catch(() => setErr(true)); }, [where, lake]);
  const monthName = d ? new Intl.DateTimeFormat(locale, { month: 'long' }).format(new Date(Date.parse(`${d.month}-15T12:00:00Z`))) : '';
  const daysLeft = d ? Math.max(0, Math.ceil((d.endsAt - Date.now()) / 86400e3)) : 0;
  const me = d?.me ?? null;
  const ahead = me && d ? [...d.table].reverse().find((r) => r.points > me.points) : null;
  const top3 = d?.table.slice(0, 3) ?? [];
  return (
    <section className="lg">
      <div className="lg-head">
        <div>
          <h2>{t('lg.title', { month: monthName })}</h2>
          <p className="small muted">{d ? `${t(daysLeft === 1 ? 'lg.left1' : 'lg.left', { n: daysLeft })} · ${t('lg.players', { n: d.players })}` : t('app.loading')}</p>
        </div>
        <button className="pn-link" onClick={() => setRules(true)}>{t('lg.rulesBtn')}</button>
      </div>
      <div className="chiprow">
        {lake && <button className={where === 'lake' ? 'on' : ''} onClick={() => setWhere('lake')}>{lake}</button>}
        <button className={where === 'ch' ? 'on' : ''} onClick={() => setWhere('ch')}><SwissFlag size={14} /> {t('lg.ch')}</button>
      </div>
      {err && <p className="small muted">{t('lg.err')}</p>}

      {/* own position, always on top */}
      {d && (
        <div className="lg-me">
          {me ? <>
            <span className="lg-rank">{me.rank}.</span>
            <span className="lg-me-t"><b>{t('lg.you', { n: me.points })}</b><small>{ahead ? t('lg.gap', { n: ahead.points - me.points + 1, r: ahead.rank }) : t('lg.lead')}</small></span>
          </> : <span className="lg-me-t"><b>{t('lg.joinT')}</b><small>{t('lg.joinB', { n: d.rules.catch + d.rules.species })}</small></span>}
          <button className="btn lg-share" onClick={onShare}>{t('cm.post')}</button>
        </div>
      )}

      {d && d.table.length === 0 && <p className="small muted lg-empty">{t('lg.empty')}</p>}
      {top3.length > 0 && (
        <div className="lg-podium">
          {[top3[1], top3[0], top3[2]].map((r, i) => r && (
            <button key={r.id} className={`lg-pod p${[2, 1, 3][i]}`} onClick={() => onProfile(r.id)}>
              <span className="lg-medal">{['🥈', '🥇', '🥉'][i]}</span>
              <Avi name={r.name} photo={r.photo} size={[52, 64, 52][i]} />
              <b>{r.name.split(' ')[0]}</b><small>{t('lg.pts', { n: r.points })}</small>
            </button>
          ))}
        </div>
      )}
      {d && d.table.length > 3 && (
        <ol className="lg-list">
          {d.table.slice(3).map((r) => (
            <li key={r.id} className={me?.id === r.id ? 'me' : ''}>
              <button onClick={() => onProfile(r.id)}>
                <span className="lg-rank">{r.rank}.</span><Avi name={r.name} photo={r.photo} size={34} />
                <span className="lg-n"><b>{r.name}</b><small>{t('lg.line', { c: r.catches, s: r.species })}</small></span>
                <b className="lg-p">{r.points}</b>
              </button>
            </li>
          ))}
        </ol>
      )}

      {d && d.biggest.length > 0 && (
        <>
          <h3 className="cm-h">{t('lg.biggest')}</h3>
          <div className="lg-big">
            {d.biggest.map((b) => (
              <button key={b.postId} onClick={() => onPost(b.postId)}>
                {b.img ? <img src={b.img} alt="" loading="lazy" /> : <span className="lg-noimg" />}
                <span className="lg-big-t"><b>{b.cm} cm</b><small>{t(spNameKey(b.species))} · {b.user.name.split(' ')[0]}</small></span>
              </button>
            ))}
          </div>
        </>
      )}

      {rules && d && (
        <div className="sheet-bg" onClick={() => setRules(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={t('lg.rulesT')}>
            <div className="grab" />
            <div className="row"><h2>{t('lg.rulesT')}</h2><button className="icon-btn" onClick={() => setRules(false)} aria-label={t('h.close')}><IcClose /></button></div>
            <ul className="me-rules">
              {([['lg.r.catch', d.rules.catch], ['lg.r.length', d.rules.length], ['lg.r.species', d.rules.species], ['lg.r.like', d.rules.like]] as [TKey, number][]).map(([k, n]) => <li key={k}><span>{t(k, { day: d.rules.perDay, cap: d.rules.likeCap })}</span><b>+{n}</b></li>)}
            </ul>
            <p className="small muted">{t('lg.rulesB')}</p>
          </div>
        </div>
      )}
    </section>
  );
}
