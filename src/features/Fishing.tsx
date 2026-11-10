import { useEffect, useMemo, useState } from 'react';
import { useApp, FORECAST_DAYS } from '../hooks/useData';
import { useI18n } from '../i18n';
import type { TKey } from '../i18n/tr';
import { Card } from '../components/ui';
import { SPECIES_TR, dayScore } from '../fishing/engine';
import type { SpeciesId } from '../fishing/rules';
import { TECHNIQUES } from '../fishing/tackle';
import { fmtTime } from '../lib/time';
import { scoreLevel, scoreKey, ten } from '../lib/ratings';
import BestBaits from '../components/BestBaits';
import Guide from './Guide';
import { artSrc, useArt } from '../components/fishPhoto';
import { IcBook, IcSunrise } from '../components/icons';
import SwissBadge from '../components/SwissBadge';
import { Rules } from './More';
import { useBestByHour, groupDays, useDayName, dayShort, DayTimeline, ranges, rangeTxt, spKey, spNameKey, useLakeSpecies } from '../components/day';

export type GuideView = 'days' | 'rigs' | 'baits' | 'knots' | 'guide' | 'rules';
/** Lets other pages open the Ratgeber on a given view (and rig). Read once when the Ratgeber mounts. */
let pending: { v: GuideView; rig?: string } | null = null;
export const setGuideStart = (v: GuideView, rig?: string) => { pending = { v, rig }; window.dispatchEvent(new CustomEvent('aufish-guide', { detail: pending })); };

export default function Fishing() {
  const app = useApp();
  const { t } = useI18n();
  const dayName = useDayName();
  const present = useLakeSpecies();
  const [pick, setSp] = useState<SpeciesId>('egli');
  // only species documented for this lake; fall back to the first one when the lake changes
  const sp: SpeciesId = present.includes(pick) ? pick : present[0] ?? 'egli';
  const [view, setView] = useState<GuideView>(() => pending?.v ?? 'rigs');
  const [rigOpen, setRigOpen] = useState<string | null>(() => pending?.rig ?? null);
  useEffect(() => {
    pending = null;
    const on = (e: Event) => { const d = (e as CustomEvent<{ v: GuideView; rig?: string }>).detail; setView(d.v); setRigOpen(d.rig ?? null); pending = null; };
    window.addEventListener('aufish-guide', on); return () => window.removeEventListener('aufish-guide', on);
  }, []);
  const art = useArt();
  const list = useBestByHour(sp);
  const days = useMemo(() => groupDays(list).slice(0, FORECAST_DAYS), [list]);
  const n = app.personal.n[SPECIES_TR[sp]] ?? 0;

  // picture tiles, like the Fishbrain guide: the picture says what is behind it, the label stays short
  const TILE: Record<GuideView, { img?: string; ic?: JSX.Element; k: TKey }> = {
    rigs: { img: artSrc(art, 'rig', 'dropshot') ?? undefined, k: 'sg.tackle' },
    baits: { img: artSrc(art, 'bait', 'shad') ?? undefined, k: 'bb.tab' },
    guide: { img: artSrc(art, 'fish', 'egli') ?? undefined, k: 'sg.fish' },
    knots: { img: artSrc(art, 'gear', 'hook') ?? undefined, k: 'kn.tab' },
    rules: { ic: <IcBook size={26} />, k: 'mo.rules' },
    days: { ic: <IcSunrise size={26} />, k: 'fi.tabHours' },
  };
  const switcher = (
    <div className="gv-tiles" role="tablist">
      {(['rigs', 'baits', 'guide', 'knots', 'rules', 'days'] as const).map((v) => (
        <button key={v} role="tab" aria-selected={view === v} className={`gv-tile ${view === v ? 'on' : ''} ${TILE[v].img ? '' : 'ic'}`} onClick={() => setView(v)}>
          <span className={`gv-pic gv-${v}`}>{TILE[v].img ? <img src={TILE[v].img} alt="" /> : TILE[v].ic}</span>
          <span className="gv-l">{t(TILE[v].k)}</span>
        </button>
      ))}
    </div>
  );
  if (view === 'guide') return <div className="stack">{switcher}<Guide only="fish" /></div>;
  if (view === 'baits') return <div className="stack">{switcher}<BestBaits /></div>;
  if (view === 'rigs') return <div className="stack">{switcher}<Guide only="rigs" startRig={rigOpen} /></div>;
  if (view === 'knots') return <div className="stack">{switcher}<Guide only="knots" /></div>;
  if (view === 'rules') return <div className="stack">{switcher}<SwissBadge /><Rules /></div>;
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
              {s.bestT == null ? <span className="badge b-yok">{t('score.blocked')}</span> : <span className={`badge b-${scoreLevel(s.score, false)}`}>{t(scoreKey(s.score, false))} · {ten(s.score)}</span>}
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
