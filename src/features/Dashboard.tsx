import { weatherKey } from '../services/openmeteo';
import { WxIcon, blockCode, isNight, kindOf } from '../components/WxIcon';
import { Fragment, useMemo, useState, type ReactNode } from 'react';
import { inWindow, markSeen, useCustom, type BlockId } from '../lib/custom';
import Customize from '../components/Customize';
import { badges } from '../lib/badges';
import { useApp, FORECAST_DAYS } from '../hooks/useData';
import { dismissProfileAsk, firstName, shouldAskProfile, useProfile } from '../lib/profile';
import { useI18n } from '../i18n';
import { SourceLine, WindArrow, fmt, useAge } from '../components/ui';
import { gustSafety } from '../lib/wind';
import { fmtTime, fmtWeekdayShort, zurichDateKey } from '../lib/time';
import { latestValid, maxGustSince } from '../services/meteoswiss';
import { moonPhaseIndex } from '../lib/moon';
import { dayScore } from '../fishing/engine';
import { rateGust, rateRain, rateWind, scoreLevel, scoreKey, dayTitleKey, ten } from '../lib/ratings';
import { useLakeSpecies, useBestByHour, groupDays, useDayName, dayShort, daySummary, DayTimeline, daySlots, slotWeather, spKey, tempRange, ranges, rangeTxt } from '../components/day';
import { DepthProfile } from '../components/sheets';
import LakeTempProfile from '../components/LakeTempProfile';
import { MonthTasks, TodayForYou } from '../components/Personal';
import TargetCard from '../components/TargetCard';
import BiteCard from '../components/BiteCard';
import NowPicks from '../components/NowPicks';
import type { GuideView } from './Fishing';
import type { RigId } from '../fishing/species';
import { HealthLine } from '../components/Health';
import { RegionFacts } from '../components/RegionCard';
import { usePresenceVerified } from '../components/day';
import PotentialSpots from '../components/PotentialSpots';
import TrialInvite from '../components/TrialInvite';
import NotifAsk from '../components/NotifAsk';
import { GiftClaim } from '../components/Codes';
import { TargetRules } from '../components/Angler';
import { TEMP_PREF } from '../fishing/engine';
import type { MergedHour } from '../services/openmeteo';
import { currentHourIndex, zurichParts } from '../lib/time';
import { IcAlert, IcChevron, IcDrop, IcWind } from '../components/icons';
import type { TKey } from '../i18n/tr';

/**
 * Panel — one calm column, Apple-Weather style: a verdict sentence first, then "now", then the day,
 * then the week. Details live one tap away in the hour sheet.
 */
const avgCloud = (hs: MergedHour[]) => { const c = hs.map((h) => h.cloud).filter((x): x is number => x != null); return c.length ? c.reduce((a, b) => a + b, 0) / c.length : null; };

export default function Dashboard({ goFish, onDays }: { goFish: (v?: GuideView, rig?: RigId) => void; onDays?: () => void }) {
  const app = useApp();
  const { t } = useI18n();
  const custom = useCustom();
  const age = useAge();
  const dayName = useDayName();
  const f = app.forecast.data;
  const best = useBestByHour();
  const present = useLakeSpecies();
  const presenceOk = usePresenceVerified();
  const tgt = app.target !== 'all' && present.includes(app.target) ? app.target : null;
  const days = useMemo(() => groupDays(best).slice(0, FORECAST_DAYS), [best]);
  const hoursByDay = useMemo(() => groupDays(f?.hours ?? []), [f]);
  // days carried by one model only (ECMWF, beyond the ICON-CH2 horizon): less certain, will change as they come closer
  const farDays = useMemo(() => new Set(hoursByDay.filter((d) => d.items.length && Math.max(...d.items.map((h) => h.modelsWithData ?? 0)) <= 1).map((d) => d.date)), [hoursByDay]);
  const sel = days.find((d) => d.date === app.selDay) ?? days[0];
  const selHours = hoursByDay.find((d) => d.date === sel?.date)?.items ?? [];
  const ds = sel ? dayScore(sel.items.map((b) => b.s)) : null;
  // sky of the selected day (daytime, or what is left of today) — drives the hero gradient in the themes
  const heroSky = useMemo(() => {
    const hs = selHours.filter((h) => { const hr = zurichParts(h.t).hour; return hr >= 7 && hr < 19 && h.t >= Date.now() - 3600e3; });
    const use = hs.length ? hs : selHours;
    const k = kindOf(blockCode(use));
    const night = use.length > 0 && isNight(use[0].t, app.spot.lat, app.spot.lng) && !hs.length;
    return night && (k === 'clear' || k === 'partly') ? 'night' : k;
  }, [selHours, app.spot.lat, app.spot.lng]);
  const top = sel ? [...sel.items].filter((b) => !b.blocked).sort((a, b) => b.score - a.score)[0] : null;
  // null = no allowed hour left on that day (e.g. today after the night ban starts) — shown as '—', never as a fake 0
  const dayScores = days.map((d) => { const x = dayScore(d.items.map((b) => b.s)); return x.bestT == null ? null : x.score; });
  const bestIdx = dayScores.indexOf(Math.max(...dayScores.map((x) => x ?? -1), -1));
  const dsc = (x: number | null) => (x == null ? 'none' : scoreLevel(x, false));
  const o = app.obs.data ? latestValid(app.obs.data) : null;
  const gust1h = app.obs.data ? maxGustSince(app.obs.data, 3600e3) : null;
  const moon = moonPhaseIndex(Date.parse((sel?.date ?? zurichDateKey(Date.now())) + 'T22:00:00Z'));
  const danger = (f?.hours ?? []).find((h) => h.t >= Date.now() - 3600e3 && h.t < Date.now() + 12 * 3600e3 && (gustSafety(h.windGust) === 'tehlike' || (h.weatherCode ?? 0) >= 95));
  const upcoming = selHours.filter((h) => h.t >= Date.now() - 3600e3);
  const wx = slotWeather(upcoming.length ? upcoming : selHours);
  const isToday = sel?.date === zurichDateKey(Date.now());

  // "Now" strip: measured wind if today, else the day's forecast summary.
  // rain measured at the station in the last hour (10-minute sums); null when the station has no rain gauge
  const rainObs = (app.obs.data ?? []).filter((x) => x.t > Date.now() - 3600e3 && x.precip10 != null);
  const rain1h = isToday && rainObs.length >= 3 ? rainObs.reduce((a, x) => a + (x.precip10 ?? 0), 0) : null;
  const nowWind = isToday && o ? o.windSpeed : wx.wAvg;
  const nowDir = isToday && o ? o.windDir : wx.dir;
  const nowGust = isToday && o ? (o.windGust == null && gust1h == null ? null : Math.max(o.windGust ?? 0, gust1h ?? 0)) : wx.gMax;
  const water = app.waterTempAt(isToday ? Date.now() : Date.parse((sel?.date ?? '') + 'T12:00:00Z'));

  const blocks: Record<BlockId, ReactNode> = {
    today: null,
    target: <>{sel && app.region?.lake && <TargetCard date={sel.date} target={tgt} onPick={(sp) => app.setTarget(sp)} />}</>,
    bite: <>{f && sel && <BiteCard t0={isToday ? f.times[currentHourIndex(f.times)] : (top?.t ?? sel.items[0].t)} species={tgt} />}</>,
    depth: <details className="pn-sec pn-fold" open data-tour="depth">
        <summary className="pn-h"><h2>{t('d.depth')}</h2><IcChevron size={16} className="g-chev" /></summary>
        <div className="pn-panel"><DepthProfile /></div>
      </details>,
    temp: <>{app.region?.waterModel?.kind === '3d' && (
        <details className="pn-sec pn-fold">
          <summary className="pn-h"><h2>{t('lp.title')}</h2><IcChevron size={16} className="g-chev" /></summary>
          <div className="pn-panel"><LakeTempProfile /></div>
        </details>
      )}</>,
    tasks: <MonthTasks compact />,
    hourly: <>{sel && (
        <section className="pn-sec">
          <div className="pn-h"><h2>{t('d.hourly')}</h2><button className="pn-link" onClick={() => goFish('days')}>{t('d.bySpecies')}<IcChevron size={14} /></button></div>
          <ul className="pn-list">
            {daySlots(sel.date, selHours, sel.items).map((s) => {
              const w = slotWeather(s.hours);
              const past = s.hours.every((h) => h.t + 3600e3 < Date.now());
              const ok = s.best.filter((b) => !b.blocked);
              const tp = ok.length ? ok.reduce((a, b) => (b.score > a.score ? b : a)) : null;
              const lvl = past || !tp ? 'yok' : scoreLevel(tp.score, false);
              return (
                <li key={s.id}>
                  <button className={`pn-row has-wx ${past ? 'past' : ''}`} onClick={() => tp && app.setSelT(tp.t)} disabled={!tp}>
                    <span className={`dot l-${lvl}`} />
                    <WxIcon code={w.code} night={s.hours.length > 0 && s.hours.every((h) => isNight(h.t + 1800e3, app.spot.lat, app.spot.lng))} size={30} title={t(w.sky)} />
                    <span className="pn-row-main">
                      <b>{t(s.key)}</b>
                      <span>{s.range}{tp && !past ? `, ${t('slot.bestAt', { species: t(spKey(tp.species)), time: fmtTime(tp.t) })}` : ''}</span>
                      <span className="wxline">{t(w.sky)}, {tempRange(w)}, {t('q.cloud', { v: fmt(avgCloud(s.hours), 0) })}</span>
                    </span>
                    <span className="pn-row-wx">
                      <span className={`t-${rateWind(w.wAvg).level}`}><WindArrow dir={w.dir} size={13} />{w.wMax?.toFixed(0)}</span>
                      <span className={`t-${rateRain(w.maxRain).level}`}>{w.prob != null ? `${w.prob.toFixed(0)}%` : '—'}</span>
                    </span>
                    <span className={`pn-badge b-${lvl}`}>{past ? t('slot.past') : tp ? ten(tp.score) : '—'}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}</>,
    spots: <PotentialSpots hour={(top ? f?.hours.find((h) => h.t === top.t) : null) ?? f?.hours[app.hourIdx] ?? null} species={top?.species ?? present[0] ?? 'egli'} />,
  };

  return (
    <div className="pn">
      <Hello />
      {!custom.hidden.includes('today') && <TodayForYou />}
      <GiftClaim />
      <TrialInvite />
      <NotifAsk />
      {danger && (
        <div className="pn-alert">
          <IcAlert size={18} />
          <span>{t('d.danger', { time: fmtTime(danger.t), what: (danger.weatherCode ?? 0) >= 95 ? t('d.dangerStorm') : t('d.dangerGust', { v: danger.windGust?.toFixed(0) ?? '' }) })}</span>
        </div>
      )}

      <nav className="pn-days" aria-label={t('d.week')}>
        {days.map((d, k) => (
          <button key={d.date} className={`pn-dchip ${d.date === sel?.date ? 'on' : ''} ${farDays.has(d.date) ? 'far' : ''}`} onClick={() => app.setSelDay(d.date)}>
            <span className="n">{k === 0 ? t('day.today') : k === 1 ? t('day.tomorrow') : fmtWeekdayShort(Date.parse(d.date + 'T12:00:00Z'))}</span>
            <span className="d">{dayShort(d.date)}</span>
            {(() => { const dh = (hoursByDay.find((x) => x.date === d.date)?.items ?? []).filter((h) => { const hr = zurichParts(h.t).hour; return hr >= 7 && hr < 19; }); const all = hoursByDay.find((x) => x.date === d.date)?.items ?? []; const hs = dh.length ? dh : all; const c = blockCode(hs); return <WxIcon code={c} night={!dh.length && hs.length > 0 && isNight(hs[0].t, app.spot.lat, app.spot.lng)} size={22} title={t(weatherKey(c))} />; })()}
            <span className={`sc t-${dsc(dayScores[k])}`}>{dayScores[k] == null ? '—' : ten(dayScores[k]!)}{k === bestIdx && <i />}</span>
            {(() => {
              // best window of the day (≥ 65), the one holding the day's best hour
              const good = ranges(d.items, (h) => !h.blocked && h.score >= 65);
              const bestT = d.items.filter((h) => !h.blocked).sort((a, b) => b.score - a.score)[0]?.t;
              const bh = bestT != null ? zurichParts(bestT).hour : null;
              const win = good.find((r) => bh != null && bh >= r.from && bh < r.to) ?? good[0];
              return <span className="win">{win ? rangeTxt(win) : '\u00a0'}</span>;
            })()}
            {(() => {
              // daytime weather (07–19) so a rainy or gusty day is visible before tapping it
              const dh = (hoursByDay.find((x) => x.date === d.date)?.items ?? []).filter((h) => { const hr = zurichParts(h.t).hour; return hr >= 7 && hr < 19; });
              const mm = dh.reduce((a, h) => a + (h.precip ?? 0), 0), g = Math.max(0, ...dh.map((h) => h.windGust ?? 0));
              return <span className="wx">{g >= 30 ? <><IcWind size={11} />{g.toFixed(0)}</> : mm >= 0.3 ? <><IcDrop size={11} />{mm < 10 ? mm.toFixed(1) : mm.toFixed(0)}</> : <>&nbsp;</>}</span>;
            })()}
          </button>
        ))}
        {onDays && <button className="pn-dchip pn-dmore" onClick={onDays}><span className="n">{t('d.allDays')}</span><IcChevron size={18} /></button>}
      </nav>

      <div className="pn-target" role="group" aria-label={t('tg.label')}>
        <span>{t('tg.label')}</span>
        {(['all', ...present] as const).map((x) => (
          <button key={x} className={app.target === x || (x === 'all' && !present.includes(app.target as never)) ? 'on' : ''} onClick={() => app.setTarget(x)}>{x === 'all' ? t('tg.all') : t(spKey(x))}</button>
        ))}
      </div>
      {app.region && (!presenceOk || !app.lakeInfo) && (
        <p className="pn-note">{!app.region.lake ? t('d.noteNoLake') : !app.lakeInfo ? t('d.noteNoRules', { lake: app.region.lake.name }) : app.lakeInfo.rules.length === 0 ? t('d.noteNoSpecies', { lake: app.region.lake.name }) : t('d.noteSpecies')}</p>
      )}

      {sel && ds && (
        <section className="pn-hero" data-tour="score" data-sky={heroSky}>
          <p className="pn-day">{dayName(sel.date)}, {dayShort(sel.date)}</p>
          {farDays.has(sel.date) && <p className="pn-far">{t('d.farNote')}</p>}
          <p className="pn-scale">{t('d.scale')}</p>
          <div className="pn-verdict">
            {ds.bestT == null
              ? <h1 className="v-none">{isToday ? t('d.dayOver') : t('d.dayClosed')}</h1>
              : <><h1 className={`v-${scoreLevel(ds.score, false)}`}>{t(dayTitleKey(ds.score, sel.items.filter((b) => !b.blocked && b.score >= 65).length))}</h1>
                <span className={`pn-score s-${scoreLevel(ds.score, false)}`}>{ten(ds.score)}<small>/10</small></span></>}
          </div>
          <p className="pn-sum">{daySummary(t, sel.items, selHours)}{top ? `. ${t('d.bestHour', { time: fmtTime(top.t), species: t(spKey(top.species)) })}` : ''}</p>
          <WindowLine items={sel.items} top={top} />

          {top && (() => {
            const pos = top.s.factors.filter((x) => x.delta > 0).sort((a, b) => b.delta - a.delta).slice(0, 3);
            const neg = top.s.factors.filter((x) => x.delta < 0 && x.delta > -100).sort((a, b) => a.delta - b.delta).slice(0, 1);
            return (
              <details className="pn-why">
                <summary>{t('why.title')}</summary>
                <p>{t('why.best', { species: t(spKey(top.species)), time: fmtTime(top.t) })}</p>
                <ul>{pos.map((x) => <li key={x.key} className="pos">{t(x.detail, x.vars)}</li>)}{neg.map((x) => <li key={x.key} className="neg">{t('why.minus')}{t(x.detail, x.vars)}</li>)}</ul>
                <p className="pn-legend pn-legend-hero"><i className="l-iyi" />{t('d.legend.good')}<i className="l-orta" />{t('d.legend.ok')}<i className="l-kotu" />{t('d.legend.weak')}<i className="l-yok" />{t('d.legend.none')}</p>
              </details>
            );
          })()}

          <div className="pn-tl" data-tour="time"><DayTimeline date={sel.date} items={sel.items} onHour={app.setSelT} /></div>

          <div className="pn-now">
            <div className="pn-stat">
              <span className="k">{t('d.statWind')}</span>
              <span className={`v t-${rateWind(nowWind).level}`}><WindArrow dir={nowDir} size={15} />{fmt(nowWind, 0)}</span>
              <span className="s" title={t('rng.wind')}>{t(rateWind(nowWind).label)}</span>
            </div>
            <div className="pn-stat">
              <span className="k">{t('d.statGust')}</span>
              <span className={`v t-${rateGust(nowGust).level}`}>{fmt(nowGust, 0)}</span>
              <span className="s" title={t('rng.gust')}>{t(rateGust(nowGust).label)}</span>
            </div>
            <div className="pn-stat">
              <span className="k">{t('q.rain')}</span>
              {rain1h != null
                ? <><span className={`v t-${rateRain(rain1h).level}`}>{rain1h.toFixed(1)}<small>mm</small></span>
                  <span className="s">{rain1h >= 0.1 ? t('d.rainNow') : t('d.dryNow')}</span></>
                : <><span className={`v t-${rateRain(wx.maxRain).level}`}>{wx.prob != null ? wx.prob.toFixed(0) : '—'}<small>%</small></span>
                  <span className="s" title={wx.maxRain >= 0.1 ? t('rng.rainMax', { max: wx.maxRain.toFixed(1) }) : t('rng.rain')}>{wx.rain.toFixed(1)} mm</span></>}
            </div>
            <div className="pn-stat">
              <span className="k">{t('q.water')}</span>
              <span className="v">{fmt(water, 1)}<small>°C</small></span>
              <span className="s" title={tgt ? t('rng.water', { lo: TEMP_PREF[tgt][0], hi: TEMP_PREF[tgt][1] }) : undefined}>{t(`moon.${moon}` as TKey)}</span>
            </div>
          </div>
          {isToday && o && app.region?.station && <p className="pn-foot">{t('d.nowMeasured', { time: fmtTime(o.t), age: age(o.t), station: app.region.station.name, km: app.region.station.distKm.toFixed(0) })}{rain1h != null && wx.rain >= 0.1 ? ` · ${t('d.rainDay', { mm: wx.rain.toFixed(1), p: wx.prob != null ? wx.prob.toFixed(0) : '—' })}` : ''}</p>}
        </section>
      )}

      {sel && <NowPicks onOpen={(v, rig) => goFish(v, rig)} at={isToday ? null : top?.t ?? null} dayLabel={isToday ? undefined : dayName(sel.date)} />}
      {sel && <TargetRules t0={isToday ? Date.now() : sel.items[0].t} compact />}
      {custom.order.filter((id) => !custom.hidden.includes(id) && id !== 'today').map((id) => <Fragment key={id}>{blocks[id]}</Fragment>)}
      <CustomizeHint />


      <details className="pn-src">
        <summary>{t('d.sources')}</summary>
        <HealthLine />
        {app.region && <RegionFacts r={app.region} compact />}
        <SourceLine name="Open-Meteo" {...app.forecast} />
        {app.region?.station && <SourceLine name={`MeteoSwiss ${app.region.station.abbr}`} {...app.obs} />}
        {app.region?.waterModel && <SourceLine name="Alplakes" {...app.lake} />}
        {app.region?.level && <SourceLine name={`BAFU ${app.region.level.name}`} {...app.level} />}
        <p className="small muted">{t('kind.HEURISTIC')}: {t(scoreKey(ds?.score ?? 0, false))} · {t('g.ownRules')}</p>
      </details>
    </div>
  );
}

/** Greets the angler by name (once a profile exists) and, after a few days of use, offers to create one. */
function Hello() {
  const { t } = useI18n();
  const p = useProfile();
  const [ask, setAsk] = useState(() => shouldAskProfile());
  const h = zurichParts(Date.now()).hour;
  const k = h >= 5 && h < 11 ? 'gr.m' : h >= 11 && h < 17 ? 'gr.d' : h >= 17 && h < 22 ? 'gr.e' : 'gr.n';
  const bd = useShownBadge();
  const hello = p?.name ? <p className="pn-hello">{t(k, { name: firstName(p) })}{bd && <span className="pn-bd"> ★ {t(`bd.${bd}` as TKey)}</span>}</p> : null;
  if (!ask) return hello;
  return (<>{hello}
    <div className="pn-ask">
      <div><b>{t('pf.askT')}</b><p className="small">{t('pf.askB')}</p></div>
      <div className="pn-ask-b">
        <button className="btn" onClick={() => { setAsk(false); document.querySelector<HTMLButtonElement>('.top-r .icon-btn:last-child')?.click(); }}>{t('pf.create')}</button>
        <button className="btn-ghost" onClick={() => { dismissProfileAsk(); setAsk(false); }}>{t('pf.later')}</button>
      </div>
    </div></>
  );
}

/** "In deinen Zeiten": the best hour inside the angler's own time slots (Mein Bisszyt), when he set some. */
function WindowLine({ items, top }: { items: { t: number; score: number; species: import('../fishing/rules').SpeciesId; blocked: boolean }[]; top: { t: number } | null }) {
  const { t } = useI18n();
  const { win } = useCustom();
  if (!win.length || !top) return null;
  if (inWindow(win, zurichParts(top.t).hour)) return <p className="pn-win">✓ {t('cu.inWinYes')}</p>;
  const b = items.filter((x) => !x.blocked && x.t + 3600e3 > Date.now() && inWindow(win, zurichParts(x.t).hour)).sort((a, c) => c.score - a.score)[0];
  return <p className="pn-win">{b ? t('cu.inWin', { time: fmtTime(b.t), species: t(spKey(b.species)), score: ten(b.score) }) : t('cu.inWinNone')}</p>;
}

/** Gentle, one-time invitation to shape the panel; afterwards a small link stays at the end. */
function CustomizeHint() {
  const { t } = useI18n();
  const c = useCustom();
  const [open, setOpen] = useState(false);
  return (
    <>
      {!c.seen ? (
        <div className="pn-ask cu-hint">
          <div><b>{t('cu.hintT')}</b><p className="small">{t('cu.hintB')}</p></div>
          <div className="pn-ask-b">
            <button className="btn" onClick={() => setOpen(true)}>{t('cu.open')}</button>
            <button className="btn-ghost" onClick={markSeen}>{t('pf.later')}</button>
          </div>
        </div>
      ) : <button className="pn-link cu-link" onClick={() => setOpen(true)}>{t('cu.open')}</button>}
      {open && (
        <div className="sheet-bg" onClick={() => { markSeen(); setOpen(false); }}>
          <div className="sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={t('cu.row')}>
            <div className="grab" />
            <div className="row"><h2>{t('cu.row')}</h2><button className="icon-btn" onClick={() => { markSeen(); setOpen(false); }} aria-label={t('h.close')}>✕</button></div>
            <Customize />
          </div>
        </div>
      )}
    </>
  );
}

/** The earned badge the angler chose to show next to his name (only one that is really earned). */
function useShownBadge() {
  const app = useApp();
  const { badge } = useCustom();
  return badge && badges(app.catches).some((b) => b.id === badge && b.got) ? badge : null;
}
