import { ruleOf } from '../fishing/rules';
import { ten } from '../lib/ratings';
import { useEffect, useMemo, useState } from 'react';
import { useApp } from '../hooks/useData';
import { useI18n } from '../i18n';
import type { TKey } from '../i18n/tr';
import { advise } from '../fishing/advice';
import { TECHNIQUES } from '../fishing/tackle';
import { RIGS, type RigId } from '../fishing/species';
import { inClosedSeason, type SpeciesId } from '../fishing/rules';
import { SPECIES_TR, seasonOf } from '../fishing/engine';
import { effectivePermit } from './Angler';
import { useAngler } from '../lib/angler';
import { sunTimes } from '../lib/sun';
import { currentHourIndex, fmtTime, zurichParts } from '../lib/time';
import { RigDrawing } from './Rigs';
import { spKey, useLakeSpecies } from './day';
import { useCustom } from '../lib/custom';
import { listRods, onRods, type Rod } from '../services/rods';

const MONTHS = ['mo.1', 'mo.2', 'mo.3', 'mo.4', 'mo.5', 'mo.6', 'mo.7', 'mo.8', 'mo.9', 'mo.10', 'mo.11', 'mo.12'] as const;

/** The species anglers here fish most: shown first when they bite reasonably (ranking bonus, not a fake score). */
const POPULAR: Partial<Record<SpeciesId, number>> = { egli: 15, hecht: 15, zander: 8, forelle: 8 };
/** A rod fits a method when their casting weights overlap. */
export const rodFits = (r: Rod, w: [number, number]) => r.castMinG == null || r.castMaxG == null || (r.castMinG <= w[1] && r.castMaxG >= w[0]);

/**
 * "What fits right now, here": every rig × every species of this lake rated for the current hour
 * (species bite score + how well the rig suits wind, depth, light, water temperature). HEURISTIC, like the score.
 */
export function useRigNow(at?: number | null, opts: { knownRulesOnly?: boolean } = {}) {
  const [rv, setRv] = useState(0);
  useEffect(() => onRods(() => setRv((v) => v + 1)), []);
  const app = useApp();
  const present = useLakeSpecies();
  const angler = useAngler();
  const { kit } = useCustom();
  return useMemo(() => {
    const f = app.forecast.data;
    if (!f) return [];
    const now0 = currentHourIndex(f.times);
    // a chosen day: its best hour is passed in; otherwise now
    const i0 = at != null ? Math.max(0, f.hours.findIndex((h) => h.t >= at)) : now0;
    // now, or — during the night ban / a storm — the next hour where fishing is allowed (within 18 h)
    let i = i0;
    for (let k = i0; k < Math.min(f.hours.length, i0 + 18); k++) {
      const hk = f.hours[k]!;
      if (present.some((sp) => { const s = app.scores[sp]?.find((x) => x.t === hk.t); return s && !s.blocked; })) { i = k; break; }
    }
    const h = f.hours[i];
    if (!h) return [];
    const sun = sunTimes(h.t, app.spot.lat, app.spot.lng);
    const isDark = !!(sun.sunrise && sun.sunset && (h.t < sun.sunrise - 30 * 60e3 || h.t > sun.sunset + 30 * 60e3));
    const isTwilight = !!(sun.sunrise && sun.sunset && Math.min(Math.abs(h.t - sun.sunrise), Math.abs(h.t - sun.sunset)) <= 90 * 60e3);
    const lake = app.lakeInfo;
    const out: { sp: SpeciesId; rig: RigId; tech: string; fit: number; score: number; total: number; t: number; later: boolean; owned: boolean | null }[] = [];
    const rods = listRods().filter((r) => r.castMinG != null && r.castMaxG != null);
    for (const sp of present) {
      const s = app.scores[sp]?.find((x) => x.t === h.t);
      if (!s || s.blocked) continue;
      // never suggest a fish that is closed or protected; for the picks only fish whose rule here is known (and open)
      const rule = ruleOf(lake?.rules, SPECIES_TR[sp]);
      if (rule && (rule.protectedAllYear || inClosedSeason(rule, h.t))) continue;
      if (opts.knownRulesOnly && !rule) continue;
      const res = advise({ species: sp, hour: h, isDark, isTwilight, depthNear: app.geo?.maxDepthNear ?? null, waterTemp: app.waterTempAt(h.t) },
        { lakeId: lake?.id, freeAllowed: lake?.free.allowed, permit: effectivePermit(lake), methods: angler.methods });
      if ('none' in res) continue;
      // tackle box set: the best method he can tie with what he has; only if he has nothing fitting, the overall best (marked)
      // his rods: prefer methods his rods can cast; his tackle box: methods he can tie
      const fitsRod = (r: (typeof res.ranked)[number]) => !rods.length || rods.some((rd) => rodFits(rd, r.tech.weightG));
      const own = kit.length ? res.ranked.find((r) => kit.includes(r.tech.rig) && fitsRod(r)) ?? res.ranked.find((r) => kit.includes(r.tech.rig)) : res.ranked.find(fitsRod);
      const best = own ?? res.ranked[0]!;
      out.push({ sp, rig: best.tech.rig, tech: best.tech.id, fit: best.fit, score: s.score, total: Math.round(0.5 * s.score + 0.5 * best.fit), t: h.t, later: at == null && i !== i0, owned: kit.length ? !!own && kit.includes(own.tech.rig) : null });
    }
    return out.sort((a, b) => b.total + (b.total >= 50 ? POPULAR[b.sp] ?? 0 : 0) - (a.total + (a.total >= 50 ? POPULAR[a.sp] ?? 0 : 0)));
  }, [app.forecast.data, app.scores, app.geo, app.lakeInfo, app.spot, present, angler.methods, app, kit, at, opts.knownRulesOnly, rv]);
}

/** Month strip for one rig: good / ok / quiet season, closed season of the lake marked. */
function SeasonStrip({ rig, species }: { rig: RigId; species: SpeciesId[] }) {
  const { t } = useI18n();
  const app = useApp();
  const now = Number(zurichParts(Date.now()).date.slice(5, 7));
  const techs = TECHNIQUES.filter((x) => x.rig === rig && x.species.some((s) => species.includes(s)));
  const cells = MONTHS.map((_, k) => {
    const m = k + 1;
    const mid = Date.UTC(new Date().getUTCFullYear(), k, 15);
    let best = -99, closed = true;
    for (const tq of techs) for (const sp of tq.species.filter((s) => species.includes(s))) {
      const r = ruleOf(app.lakeInfo?.rules, SPECIES_TR[sp]);
      const isClosed = !!r && (r.protectedAllYear || inClosedSeason(r, mid));
      if (!isClosed) closed = false;
      if (isClosed) continue;
      const v = seasonOf(sp, m).d + (tq.months?.includes(m) ? 6 : 0);
      best = Math.max(best, v);
    }
    const lvl = closed ? 'closed' : best >= 8 ? 'good' : best >= 2 ? 'ok' : 'low';
    return { m, lvl };
  });
  return (
    <div className="rs-strip" role="img" aria-label={t('rg.seasonAria')}>
      {cells.map((c) => <span key={c.m} className={`rs-c rs-${c.lvl} ${c.m === now ? 'now' : ''}`} title={t(MONTHS[c.m - 1]!)}>{t(MONTHS[c.m - 1]!).slice(0, 1).toUpperCase()}</span>)}
    </div>
  );
}

export function RigNow({ onOpen }: { onOpen: (r: RigId) => void }) {
  const { t } = useI18n();
  const list = useRigNow(null, { knownRulesOnly: true }).slice(0, 3);
  if (!list.length) return <p className="small muted">{t('rg.nowNone')}</p>;
  return (
    <section className="rg-now">
      <h3>{t(list[0]!.later ? 'rg.nextT' : 'rg.nowT', { time: fmtTime(list[0]!.t) })}</h3>
      <ul>
        {list.map((x, i) => (
          <li key={x.sp + x.tech}>
            <button onClick={() => onOpen(x.rig)}>
              <span className="rg-rank">{i + 1}</span>
              <RigDrawing id={x.rig} />
              <span className="rg-txt"><b>{t(`tech.${x.tech}` as TKey)}</b><span>{t(spKey(x.sp))} · {t('rg.why', { score: ten(x.score), fit: ten(x.fit) })}</span>{x.owned != null && <span className={x.owned ? 'rg-kit' : 'rg-kit no'}>{t(x.owned ? 'cu.inKit' : 'cu.notInKit')}</span>}</span>
              <span className={`chip ${x.total >= 70 ? 'c-iyi' : x.total >= 55 ? 'c-orta' : 'c-kotu'}`}>{ten(x.total)}</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="pn-legend">{t('rg.nowNote')}</p>
    </section>
  );
}

export function RigList({ open, setOpen, who, notHere = () => false }: { open: string | null; setOpen: (r: RigId | null) => void; who: (r: RigId) => { id: string; rule: string; scored?: SpeciesId }[]; notHere?: (r: RigId) => boolean }) {
  const { t } = useI18n();
  const present = useLakeSpecies();
  const { kit } = useCustom();
  return (
    <ul className="rig-grid">
      {[...RIGS].sort((a, b) => Number(notHere(a)) - Number(notHere(b))).map((rg) => {
        const w = who(rg);
        const away = notHere(rg);
        const scored = w.map((s) => s.scored).filter((x): x is SpeciesId => !!x && present.includes(x));
        const isOpen = open === rg;
        return (
          <li key={rg} id={`rig-${rg}`} className={`rig-card ${isOpen ? 'hl' : ''} ${away ? 'away' : ''}`}>
            <button className="rig-hero" onClick={() => setOpen(isOpen ? null : rg)} aria-expanded={isOpen}>
              <RigDrawing id={rg} big />
              <span className="rig-cap"><b>{t(`rig.${rg}.name` as TKey)}</b>{kit.includes(rg) && <i className="rg-kit">{t('cu.inKit')}</i>}</span>
              <span className="rig-fish">{w.slice(0, 4).map((s) => <span key={s.id}>{t(`sp.${s.rule}` as TKey)}</span>)}{w.length > 4 && <span>+{w.length - 4}</span>}</span>
            </button>
            {isOpen && (
              <div className="rig-t">
                <p>{t(`rig.${rg}.what` as TKey)}</p>
                <p className="rig-parts"><span>{t('rg.parts')}</span> {t(`rig.${rg}.parts` as TKey)}</p>
                <p className="muted">{t(`rig.${rg}.use` as TKey)}</p>
                {away && <p className="rig-away">{t('rg.notHere')}</p>}
                {scored.length > 0 && <><p className="rig-sl">{t('rg.season')}</p><SeasonStrip rig={rg} species={scored} /></>}
              </div>
            )}
          </li>
        );
      })}
      <li className="rs-legend pn-legend rig-legend"><i className="rs-good" />{t('rg.lGood')} <i className="rs-ok" />{t('rg.lOk')} <i className="rs-low" />{t('rg.lLow')} <i className="rs-closed" />{t('rg.lClosed')}</li>
    </ul>
  );
}

/** Knots for beginners. Steps checked against animatedknots.com and takemefishing.org (09.11.2026); links to the animations. */
/** Short videos checked 10.11.2026 on YouTube: length, channel, views and that the knot shown is the one named. */
const KNOTS = [
  { id: 'palomar', url: 'https://www.animatedknots.com/palomar-knot', steps: 6, yt: 'uWw_f7CQQLg', len: '0:48', by: 'Wired2Fish' },
  { id: 'clinch', url: 'https://www.animatedknots.com/improved-clinch-knot', steps: 5, yt: '2YO7JWNdVC0', len: '1:19', by: 'Fishing with Nat' },
  { id: 'uni', url: 'https://www.animatedknots.com/uni-knot', steps: 6, yt: 'IOv8vJqK1H0', len: '1:17', by: 'Fishing with Nat' },
  { id: 'doubleuni', url: 'https://takemefishing.org/blog/june-2019/braid-to-fluorocarbon-knot-steps-for-tying-the-uni-to-uni', steps: 5, yt: 'N6u9VS8lLvI', len: '1:56', by: 'Fishing with Nat' },
] as const;

/** Simple sketch of what the knot connects (not a tying diagram). */
function KnotSketch({ id }: { id: string }) {
  const L = { stroke: 'currentColor', strokeWidth: 2, fill: 'none', strokeLinecap: 'round' as const };
  const eye = <><circle cx="128" cy="30" r="7" {...L} /><path d="M135 30 h14 v14 a8 8 0 0 1 -16 0" {...L} /></>;
  if (id === 'doubleuni') return (
    <svg viewBox="0 0 160 60" className="kn-svg" aria-hidden="true">
      <path d="M6 30 H70" stroke="#e9c46a" strokeWidth="2.5" /><path d="M90 30 H154" stroke="#6fc3e8" strokeWidth="2" />
      {[60, 65, 70, 75].map((x) => <path key={x} d={`M${x} 24 v12`} stroke="#e9c46a" strokeWidth="2" />)}
      {[86, 92].map((x) => <path key={x} d={`M${x} 25 v10`} stroke="#6fc3e8" strokeWidth="2" />)}
    </svg>
  );
  return (
    <svg viewBox="0 0 160 60" className="kn-svg" aria-hidden="true">
      <path d="M6 30 H104" stroke="#6fc3e8" strokeWidth="2" />
      {id === 'palomar' ? <path d="M104 26 q8 -8 16 0 q-8 8 -16 0z M100 24 h6 M100 36 h6" {...L} /> : [100, 104, 108, 112, 116].map((x) => <path key={x} d={`M${x} 24 l3 12`} {...L} />)}
      {eye}
    </svg>
  );
}

export function Knots() {
  const { t } = useI18n();
  const [open, setOpen] = useState<string>('palomar');
  return (
    <div className="kn">
      <p className="small">{t('kn.intro')}</p>
      {KNOTS.map((k) => (
        <details key={k.id} className="kn-card" open={open === k.id} onToggle={(e) => (e.currentTarget as HTMLDetailsElement).open && setOpen(k.id)}>
          <summary><KnotSketch id={k.id} /><span><b>{t(`kn.${k.id}` as TKey)}</b><small>{t(`kn.${k.id}.use` as TKey)}</small></span></summary>
          <ol>{Array.from({ length: k.steps }, (_, i) => <li key={i}>{t(`kn.${k.id}.${i + 1}` as TKey)}</li>)}</ol>
          <p className="small"><b>{t('kn.tip')}</b> {t(`kn.${k.id}.tip` as TKey)}</p>
          <div className="kn-links">
            <a className="btn kn-video" href={`https://www.youtube.com/watch?v=${k.yt}`} target="_blank" rel="noreferrer">▶ {t('kn.video', { len: k.len })}</a>
            <a className="small" href={k.url} target="_blank" rel="noreferrer">{t('kn.anim')}</a>
          </div>
          <p className="pn-legend">{t('kn.videoBy', { by: k.by })}</p>
        </details>
      ))}
      <p className="note">{t('kn.note')}</p>
    </div>
  );
}
