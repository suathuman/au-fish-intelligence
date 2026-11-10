import { useMemo, useState } from 'react';
import { useApp, FORECAST_DAYS } from '../hooks/useData';
import { useI18n } from '../i18n';
import type { TKey } from '../i18n/tr';
import { Card } from '../components/ui';
import { SPECIES_TR, dayScore } from '../fishing/engine';
import type { SpeciesId } from '../fishing/rules';
import { TECHNIQUES } from '../fishing/tackle';
import { fmtTime } from '../lib/time';
import { scoreLevel, scoreKey } from '../lib/ratings';
import Guide from './Guide';
import { Rules } from './More';
import { useBestByHour, groupDays, useDayName, dayShort, DayTimeline, ranges, rangeTxt, spKey, spNameKey, useLakeSpecies } from '../components/day';

export default function Fishing() {
  const app = useApp();
  const { t } = useI18n();
  const dayName = useDayName();
  const present = useLakeSpecies();
  const [pick, setSp] = useState<SpeciesId>('egli');
  // only species documented for this lake; fall back to the first one when the lake changes
  const sp: SpeciesId = present.includes(pick) ? pick : present[0] ?? 'egli';
  const [view, setView] = useState<'days' | 'rigs' | 'knots' | 'guide' | 'rules'>('days');
  const list = useBestByHour(sp);
  const days = useMemo(() => groupDays(list).slice(0, FORECAST_DAYS), [list]);
  const n = app.personal.n[SPECIES_TR[sp]] ?? 0;

  const switcher = (
    <div className="seg seg-top seg-scroll">
      <button className={view === 'days' ? 'on' : ''} onClick={() => setView('days')}>{t('fi.tabHours')}</button>
      <button className={view === 'rigs' ? 'on' : ''} onClick={() => setView('rigs')}>{t('sg.tackle')}</button>
      <button className={view === 'knots' ? 'on' : ''} onClick={() => setView('knots')}>{t('kn.tab')}</button>
      <button className={view === 'guide' ? 'on' : ''} onClick={() => setView('guide')}>{t('sg.fish')}</button>
      <button className={view === 'rules' ? 'on' : ''} onClick={() => setView('rules')}>{t('mo.rules')}</button>
    </div>
  );
  if (view === 'guide') return <div className="stack">{switcher}<Guide only="fish" /></div>;
  if (view === 'rigs') return <div className="stack">{switcher}<Guide only="rigs" /></div>;
  if (view === 'knots') return <div className="stack">{switcher}<Guide only="knots" /></div>;
  if (view === 'rules') return <div className="stack">{switcher}<Rules /></div>;
  return (
    <div className="stack">
      {switcher}
      <div className="seg seg-scroll">{present.map((s) => <button key={s} className={s === sp ? 'on' : ''} onClick={() => setSp(s)}>{t(spKey(s))}</button>)}</div>

      {days.map((d) => {
        const s = dayScore(d.items.map((b) => b.s));
        const good = ranges(d.items, (h) => !h.blocked && h.score >= 70);
        return (
          <section key={d.date} className="fishday">
            <div className="fd-h">
              <div><b>{dayName(d.date)}</b> <span className="muted">{dayShort(d.date)}</span></div>
              {s.bestT == null ? <span className="badge b-yok">{t('score.blocked')}</span> : <span className={`badge b-${scoreLevel(s.score, false)}`}>{t(scoreKey(s.score, false))} · {s.score}</span>}
            </div>
            <DayTimeline date={d.date} items={d.items} onHour={app.setSelT} />
            <div className="small">
              {good.length ? <>{t('fi.goodHours', { ranges: good.map(rangeTxt).join(', ') })}</> : <span className="muted">{t('fi.noGood')}</span>}
              {s.bestT && <span className="muted"> · {t('fi.peak', { time: fmtTime(s.bestT) })}</span>}
            </div>
          </section>
        );
      })}
      <p className="note">{t('fi.note', { n })} {n >= 20 ? t('fi.learnOn') : t('fi.learnOff')}</p>

      {app.personal.insights.length > 0 && (
        <Card title={t('fi.mine')} kind="HISTORICAL">
          {app.personal.insights.map((x) => <p key={x.species} className="small">{t('fi.insight', { species: t(spNameKey(x.species)), wind: x.wind, slot: t(x.slot), n: x.n })}</p>)}
        </Card>
      )}

      <Card title={t('fi.techniques', { species: t(spKey(sp)) })} kind="HEURISTIC">
        {TECHNIQUES.filter((x) => x.species.includes(sp)).map((x) => (
          <div key={x.id} className="tech">
            <div className="row"><b>{t(`tech.${x.id}` as TKey)}</b><span className="pill">{x.weightG[0]}–{x.weightG[1]} g</span></div>
            <div className="small muted">{t(`techW.${x.id}` as TKey)}</div>
            <div className="small">{t(`techS.${x.id}` as TKey)}</div>
            <div className="muted small">{t(`techR.${x.id}` as TKey)}</div>
          </div>
        ))}
      </Card>
    </div>
  );
}
