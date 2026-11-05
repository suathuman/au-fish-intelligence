import { useState } from 'react';
import { useI18n, DICTS } from '../i18n';
import type { TKey } from '../i18n/tr';
import { inClosedSeason, type LegalRule } from '../fishing/rules';
import type { Lake } from '../fishing/lakes';
import { IcChevron } from './icons';

const dm = (s: string) => s.split('-').reverse().join('.');

/** Full, sourced rule sheet for one lake: species table, hours, licence, gear, sources and open points. */
export function LakeRules({ lake }: { lake: Lake }) {
  const { t } = useI18n();
  const [open, setOpen] = useState<number | null>(null);
  const now = Date.now();
  const spName = (r: LegalRule) => (`sp.${r.species}` in DICTS.tr ? `${t(`sp.${r.species}` as TKey)}` : r.label ?? r.species);
  const status = (r: LegalRule) => (r.conflict ? { c: 'c-dikkat', x: t('lr.conflict') } : r.protectedAllYear ? { c: 'c-kotu', x: t('leg.protected') } : r.closed && inClosedSeason(r, now) ? { c: 'c-kotu', x: t('lr.closedNow') } : { c: 'c-iyi', x: t('leg.open') });
  return (
    <div className="lr">
      <p className="lr-auth">{lake.part ? `${lake.part} · ` : ''}{lake.authority} · {lake.stand}</p>
      {lake.oldText && <p className="pn-note">{t('lr.oldText', { stand: lake.stand })}</p>}
      <ul className="lr-tab">
        {lake.rules.map((r, i) => {
          const st = status(r);
          return (
            <li key={i}>
              <button className="lr-row" onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i}>
                <span className="lr-sp"><b>{spName(r)}</b>{r.label && r.label !== r.species ? <i>{r.label}</i> : null}</span>
                <span className="lr-v">{r.protectedAllYear ? t('rules.protected') : [r.minSizeCm ? `${r.minSizeCm} cm` : t('lr.noMin'), r.closed ? `${dm(r.closed.from)}–${dm(r.closed.to)}` : t('lr.noClosed'), r.dailyLimit != null ? t('lr.perDay', { n: r.dailyLimit }) : lake.limitsStated ? t('lr.noLimit') : t('leg.limitNA')].join(' · ')}</span>
                <span className={`chip ${st.c}`}>{st.x}</span>
                <IcChevron size={14} className={`g-chev ${open === i ? 'up' : ''}`} />
              </button>
              {open === i && (
                <div className="lr-src">
                  {r.note && <p>{r.note}</p>}
                  {r.quote && <blockquote>«{r.quote}»</blockquote>}
                  {r.sourceUrl && <a href={r.sourceUrl} target="_blank" rel="noreferrer">{t('lr.source')}{r.sourceDate ? ` · ${r.sourceDate}` : ''}</a>}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <dl className="lr-dl">
        <dt>{t('lr.hours')}</dt><dd>{lake.hoursText ?? t('lr.hoursNA')}{lake.hoursKnown ? <span className="muted"> · {t('lr.hoursApp')}</span> : null}</dd>
        <dt>{t('lr.free')}</dt><dd>{lake.free.allowed === true ? t('lr.freeYes') : lake.free.allowed === false ? t('lr.freeNo') : t('lr.freeNA')}{lake.free.detail ? <span className="muted"> — {lake.free.detail}</span> : null}</dd>
        <dt>{t('lr.patent')}</dt><dd>{lake.patent || '—'}{lake.buyUrl ? <> · <a href={lake.buyUrl} target="_blank" rel="noreferrer">{t('lr.buy')}</a></> : null}</dd>
        <dt>SaNa</dt><dd>{lake.sana === true ? t('lr.sanaYes') : lake.sana === false ? t('lr.sanaNo') : t('lr.sanaNA')}</dd>
        {lake.gear && <><dt>{t('lr.gear')}</dt><dd>{lake.gear}</dd></>}
      </dl>
      {lake.unverified.length > 0 && (
        <details className="lr-open"><summary>{t('lr.open', { n: lake.unverified.length })}</summary><ul>{lake.unverified.map((u, i) => <li key={i}>{u}</li>)}</ul></details>
      )}
      <details className="lr-open"><summary>{t('lr.sources', { n: lake.sources.length })}</summary>
        <ul>{lake.sources.map((s, i) => <li key={i}><a href={s.url} target="_blank" rel="noreferrer">{s.title}</a>{s.date ? <span className="muted"> · {s.date}</span> : null}</li>)}</ul>
      </details>
      <p className="pn-legend">{t('lr.disclaimer')}</p>
    </div>
  );
}
