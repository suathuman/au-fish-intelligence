import { ruleOf } from '../fishing/rules';
import { useApp } from '../hooks/useData';
import { useI18n } from '../i18n';
import type { TKey } from '../i18n/tr';
import { dayScore, SPECIES_TR, TEMP_PREF } from '../fishing/engine';
import { inClosedSeason, type SpeciesId } from '../fishing/rules';
import { fmtTime, zurichParts } from '../lib/time';
import { scoreLevel, scoreKey, ten } from '../lib/ratings';
import { ranges, rangeTxt, spKey, useLakeSpecies, type HourBest } from './day';
import { useAngler } from '../lib/angler';
import { artSrc, useArt } from './fishPhoto';

/**
 * Typical depth (m) by season — general angling rule of thumb for Swiss pre-alpine lakes, NOT measured.
 * [day band, dawn/dusk band]; months 1–12 → season index.
 */
const SEASON_OF = [0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 0]; // winter, spring, summer, autumn
const DEPTH: Record<SpeciesId, [[number, number], [number, number]][]> = {
  egli: [[[12, 30], [8, 20]], [[2, 8], [1, 6]], [[5, 15], [3, 10]], [[6, 18], [3, 10]]],
  zander: [[[15, 30], [10, 20]], [[5, 12], [2, 8]], [[8, 20], [2, 6]], [[8, 20], [3, 8]]],
  hecht: [[[8, 20], [5, 15]], [[1, 4], [1, 3]], [[3, 8], [2, 6]], [[2, 10], [1, 6]]],
  forelle: [[[0, 10], [0, 5]], [[0, 8], [0, 4]], [[10, 25], [5, 15]], [[0, 10], [0, 5]]],
  felchen: [[[15, 40], [10, 30]], [[5, 15], [3, 10]], [[12, 25], [10, 20]], [[10, 25], [8, 20]]],
  alet: [[[3, 10], [2, 8]], [[0, 4], [0, 3]], [[0, 4], [0, 3]], [[1, 6], [0, 4]]],
  rotauge: [[[5, 15], [3, 10]], [[1, 5], [1, 4]], [[2, 8], [1, 5]], [[3, 10], [2, 6]]],
  karpfen: [[[5, 15], [4, 12]], [[1, 4], [1, 3]], [[1, 5], [1, 3]], [[2, 8], [1, 5]]],
  wels: [[[10, 25], [8, 20]], [[2, 8], [1, 5]], [[2, 10], [1, 4]], [[4, 12], [2, 8]]],
  truesche: [[[5, 20], [2, 10]], [[15, 40], [10, 30]], [[20, 50], [15, 40]], [[10, 30], [5, 20]]],
};

/** Per-day analysis for the chosen target fish (or a species comparison when "all" is selected). */
export default function TargetCard({ date, target, onPick }: { date: string; target: SpeciesId | null; onPick: (sp: SpeciesId) => void }) {
  const mine = useAngler().targets;
  const app = useApp();
  const { t } = useI18n();
  const present = useLakeSpecies();
  const art = useArt();
  const lake = app.lakeInfo;
  const dayOf = (sp: SpeciesId): HourBest[] => app.scores[sp]
    .filter((s) => zurichParts(s.t).date === date)
    .map((s) => ({ t: s.t, score: s.score, blocked: s.blocked, species: sp, s }));
  const rule = (sp: SpeciesId) => ruleOf(lake?.rules, SPECIES_TR[sp]) ?? null;
  const legal = (sp: SpeciesId, ms: number): { cls: string; txt: string } => {
    const r = rule(sp);
    if (!r) return { cls: 'c-yok', txt: lake ? t('leg.unknown') : t('leg.lakeNoneCH') };
    if (r.protectedAllYear) return { cls: 'c-kotu', txt: t('leg.protected') };
    if (r.closed && inClosedSeason(r, ms)) return { cls: 'c-kotu', txt: t('leg.closed', { from: r.closed.from.split('-').reverse().join('.'), to: r.closed.to.split('-').reverse().join('.') }) };
    const p = [t('leg.open')];
    if (r.minSizeCm) p.push(t('leg.min', { cm: r.minSizeCm }));
    p.push(r.dailyLimit ? t('leg.limit', { n: r.dailyLimit }) : lake?.limitsStated === false ? t('leg.limitNA') : t('leg.noLimit'));
    return { cls: 'c-iyi', txt: p.join(', ') };
  };
  const noon = Date.parse(date + 'T11:00:00Z');

  // fish that are closed, protected or without a known rule at this lake: own folded list, shown in both views
  const state = (sp: SpeciesId) => { const c = legal(sp, noon).cls; return c === 'c-iyi' ? 'open' : c === 'c-yok' ? 'unknown' : 'closed'; };
  const closed = present.filter((sp) => state(sp) === 'closed');
  const unknown = present.filter((sp) => state(sp) === 'unknown');
  const offRow = (sp: SpeciesId, txt: string, cls: string) => {
    const src = artSrc(art, 'fish', sp);
    return (
      <li key={sp}>
        {src ? <img src={src} alt="" loading="lazy" /> : <span className="ta-off-ph" />}
        <b>{t(spKey(sp))}</b>
        <span className={`chip ${cls}`}>{txt}</span>
      </li>
    );
  };
  const offEl = (closed.length > 0 || unknown.length > 0) ? (
    <details className="ta-off">
      <summary><span>🚫 {t('ta.offTitle')}</span><b>{closed.length + unknown.length}</b></summary>
      {closed.length > 0 && (<><h3>{t('ta.offClosed')}</h3><ul>{closed.map((sp) => offRow(sp, legal(sp, noon).txt, 'c-kotu'))}</ul></>)}
      {unknown.length > 0 && (<><h3>{t('ta.offUnknown')}</h3><ul>{unknown.map((sp) => offRow(sp, t('leg.unknownShort'), 'c-yok'))}</ul><p className="pn-legend">{t('ta.offUnknownNote')}</p></>)}
    </details>
  ) : null;

  if (!target) {
    // comparison: which species is worth targeting on this day?
    const rows = present.map((sp) => {
      const items = dayOf(sp);
      const ds = dayScore(items.map((x) => x.s));
      const good = ranges(items, (h) => !h.blocked && h.score >= 65);
      return { sp, ds, good };
    }).sort((a, b) => (b.ds.bestT == null ? -1 : b.ds.score) - (a.ds.bestT == null ? -1 : a.ds.score))
      // his target fish first (set on first run or in Settings), each group still by score
      .sort((a, b) => Number(mine.includes(SPECIES_TR[b.sp])) - Number(mine.includes(SPECIES_TR[a.sp])));
    if (!rows.length) return null;
    const open = rows.filter((r) => state(r.sp) === 'open');
    return (
      <section className="pn-sec">
        <div className="pn-h"><h2>{t('ta.compare')}</h2></div>
        {open.length > 0 ? (
          <ul className="ta-cmp">
            {open.map(({ sp, ds, good }) => (
              <li key={sp}>
                <button onClick={() => onPick(sp)}>
                  <span className="n">{mine.includes(SPECIES_TR[sp]) && <i className="ta-star" aria-label={t('ta.mine')}>★ </i>}{t(spKey(sp))}</span>
                  <span className="w">{ds.bestT == null ? t('score.blocked') : good.length ? good.slice(0, 2).map(rangeTxt).join(', ') : t('ta.noWindow')}</span>
                  <span className="chip c-iyi">{t('leg.open')}</span>
                  <span className={`s t-${ds.bestT == null ? 'yok' : scoreLevel(ds.score, false)}`}>{ds.bestT == null ? '—' : ten(ds.score)}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : <p className="small muted">{t('ta.noneOpen')}</p>}
        <p className="pn-legend">{t('ta.compareNote')}</p>
        {offEl}
      </section>
    );
  }

  const items = dayOf(target);
  if (!items.length) return null;
  const ds = dayScore(items.map((x) => x.s));
  const peak = [...items].filter((x) => !x.blocked).sort((a, b) => b.score - a.score)[0] ?? null;
  const good = ranges(items, (h) => !h.blocked && h.score >= 65);
  const month = Number(date.slice(5, 7));
  const [dayBand, twiBand] = DEPTH[target][SEASON_OF[month - 1]];
  const reach = app.geo?.maxDepthNear ?? null;
  const wt = app.waterTempAt(peak?.t ?? noon);
  const [lo, hi] = TEMP_PREF[target];
  const pos = peak ? peak.s.factors.filter((x) => x.delta > 0).sort((a, b) => b.delta - a.delta).slice(0, 3) : [];
  const neg = (peak ?? items[0]).s.factors.filter((x) => x.delta < 0).sort((a, b) => a.delta - b.delta).slice(0, 2);
  const lg = legal(target, peak?.t ?? noon);

  return (
    <section className="pn-sec ta">
      <div className="pn-h"><h2>{t('ta.title', { species: t(spKey(target)) })}</h2>
        <span className={`pn-score s-${ds.bestT == null ? 'yok' : scoreLevel(ds.score, false)}`}>{ds.bestT == null ? '—' : ten(ds.score)}</span></div>
      <dl className="ta-dl">
        <dt>{t('ta.verdict')}</dt>
        <dd>{ds.bestT == null ? t('score.blocked') : t(scoreKey(ds.score, false))}{peak ? ` · ${t('ta.peak', { time: fmtTime(peak.t), s: ten(peak.score) })}` : ''}</dd>
        <dt>{t('ta.when')}</dt>
        <dd>{good.length ? good.slice(0, 3).map(rangeTxt).join(', ') : t('ta.noWindow')}</dd>
        <dt>{t('ta.depth')}</dt>
        <dd>{t('ta.depthV', { a: dayBand[0], b: dayBand[1], c: twiBand[0], d: twiBand[1] })}
          {reach != null && <span className={reach >= dayBand[0] ? 'ta-ok' : 'ta-warn'}> · {reach >= dayBand[0] ? t('ta.reachOk', { d: reach.toFixed(0) }) : t('ta.reachNo', { d: reach.toFixed(0) })}</span>}
          {reach == null && <span className="muted"> · {t('ta.reachNA')}</span>}</dd>
        <dt>{t('q.water')}</dt>
        <dd>{wt == null ? t('fd.water.none') : <>{wt.toFixed(1)} °C · <span className={wt >= lo && wt <= hi ? 'ta-ok' : 'ta-warn'}>{wt >= lo && wt <= hi ? t('ta.waterIn', { lo, hi }) : wt < lo ? t('ta.waterCold', { lo, hi }) : t('ta.waterWarm', { lo, hi })}</span></>}</dd>
        <dt>{t('ta.legal')}</dt>
        <dd><span className={`chip ${lg.cls}`}>{lg.txt}</span></dd>
      </dl>
      {(pos.length > 0 || neg.length > 0) && (
        <ul className="ta-why">
          {pos.map((x) => <li key={x.key} className="pos">{t(x.detail as TKey, x.vars)}</li>)}
          {neg.map((x) => <li key={x.key} className="neg">{t(x.detail as TKey, x.vars)}</li>)}
        </ul>
      )}
      <p className="pn-legend">{t('ta.note')}</p>
      {offEl}
    </section>
  );
}
