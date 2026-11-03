import { useMemo } from 'react';
import { useApp } from '../hooks/useData';
import { useI18n } from '../i18n';
import { Card, SourceLine, WindArrow, fmt, useAge } from '../components/ui';
import { gustSafety } from '../lib/wind';
import { fmtTime, zurichDateKey } from '../lib/time';
import { latestValid, maxGustSince } from '../services/meteoswiss';
import { moonPhaseIndex } from '../lib/moon';
import { dayScore, windWindows } from '../fishing/engine';
import { dirKey, faceKey, rateGust, rateWind, scoreLevel, dayTitleKey } from '../lib/ratings';
import { useBestByHour, groupDays, useDayName, dayShort, daySummary, DayTimeline, daySlots, SlotCard, Chip, spKey, slotWeather, RainChip } from '../components/day';
import { DepthProfile } from '../components/sheets';
import { IcAlert, IcMoon, IcTarget, IcChevron } from '../components/icons';
import type { TKey } from '../i18n/tr';

export default function Dashboard({ goFish }: { goFish: () => void }) {
  const app = useApp();
  const { t } = useI18n();
  const age = useAge();
  const dayName = useDayName();
  const f = app.forecast.data;
  const best = useBestByHour();
  const days = useMemo(() => groupDays(best).slice(0, 7), [best]);
  const hoursByDay = useMemo(() => groupDays(f?.hours ?? []), [f]);
  const sel = days.find((d) => d.date === app.selDay) ?? days[0];
  const selHours = hoursByDay.find((d) => d.date === sel?.date)?.items ?? [];
  const ds = sel ? dayScore(sel.items.map((b) => b.s)) : null;
  const top = sel ? [...sel.items].filter((b) => !b.blocked).sort((a, b) => b.score - a.score)[0] : null;
  const dayScores = days.map((d) => ({ date: d.date, score: dayScore(d.items.map((b) => b.s)).score }));
  const bestDay = dayScores.reduce<(typeof dayScores)[number] | null>((a, d) => (!a || d.score > a.score ? d : a), null);
  const o = app.obs.data ? latestValid(app.obs.data) : null;
  const gust1h = app.obs.data ? maxGustSince(app.obs.data, 3600e3) : null;
  const moon = moonPhaseIndex(Date.parse((sel?.date ?? zurichDateKey(Date.now())) + 'T22:00:00Z'));
  const next12 = (f?.hours ?? []).filter((h) => h.t >= Date.now() - 3600e3 && h.t < Date.now() + 12 * 3600e3);
  const danger = next12.find((h) => gustSafety(h.windGust) === 'tehlike' || (h.weatherCode ?? 0) >= 95);
  const windows = useMemo(() => (f ? windWindows(f.hours.filter((x) => x.t >= Date.now() - 3600e3)).slice(0, 4) : []), [f]);
  const dayWx = slotWeather(selHours.filter((h) => h.t >= Date.now() - 3600e3).length ? selHours.filter((h) => h.t >= Date.now() - 3600e3) : selHours);
  const kmh = t('u.kmh');

  return (
    <div className="stack">
      {danger && (
        <div className="alert alert-tehlike">
          <IcAlert size={18} />
          <div>
            {t('d.danger', { time: fmtTime(danger.t), what: (danger.weatherCode ?? 0) >= 95 ? t('d.dangerStorm') : t('d.dangerGust', { v: danger.windGust?.toFixed(0) ?? '' }) })}
            <div className="small">{t('d.dangerNote')}</div>
          </div>
        </div>
      )}

      {sel && ds && (
        <section className="hero-card">
          <div className="hero-top">
            <div>
              <div className="eyebrow">{dayName(sel.date)} · {dayShort(sel.date)}</div>
              <div className="hero-title">{t(dayTitleKey(ds.score))}</div>
              <div className="hero-sub">{daySummary(t, sel.items, selHours)}</div>
            </div>
            <div className={`ring xl r-${scoreLevel(ds.score, false)}`}><b>{ds.score}</b><small>/100</small></div>
          </div>
          <DayTimeline date={sel.date} items={sel.items} onHour={app.setSelT} />
          <div className="hero-meta">
            <span>{top ? <><IcTarget size={14} /> {t('d.bestHour', { time: fmtTime(top.t), species: t(spKey(top.species)) })}</> : '—'}</span>
            <span><IcMoon size={14} /> {t(`moon.${moon}` as TKey)}</span>
          </div>
          <div className="hero-chips chips2">
            <RainChip wx={dayWx} />
            <Chip level={rateWind(dayWx.wMax).level}>{t('q.wind')} {dayWx.wMin?.toFixed(0)}–{dayWx.wMax?.toFixed(0)} {kmh}</Chip>
            <Chip level="yok">{t(dayWx.sky)} · {dayWx.tMin?.toFixed(0)}–{dayWx.tMax?.toFixed(0)}°</Chip>
          </div>
          <div className="legend"><i className="l-iyi" />{t('d.legend.good')} <i className="l-orta" />{t('d.legend.ok')} <i className="l-kotu" />{t('d.legend.weak')} <i className="l-yok" />{t('d.legend.none')}</div>
        </section>
      )}

      <section className="days">
        <div className="sec-h"><h3>{t('d.week')}</h3>{bestDay && <span className="pill">{t('d.bestDay', { day: dayName(bestDay.date) })}</span>}</div>
        {days.map((d, k) => (
          <button key={d.date} className={`dayrow ${d.date === sel?.date ? 'on' : ''}`} onClick={() => app.setSelDay(d.date)}>
            <div className="dr-l"><b>{dayName(d.date)}</b><span>{dayShort(d.date)}</span></div>
            <div className="dr-m"><DayTimeline date={d.date} items={d.items} compact /></div>
            <div className={`dr-s t-${scoreLevel(dayScores[k].score, false)}`}>{dayScores[k].score}{bestDay?.date === d.date && <i />}</div>
          </button>
        ))}
      </section>

      {sel && (
        <section>
          <div className="sec-h"><h3>{t('d.hourly', { day: dayName(sel.date) })}</h3><button className="btn-ghost small" onClick={goFish}>{t('d.bySpecies')} <IcChevron size={14} /></button></div>
          <div className="slots">{daySlots(sel.date, selHours, sel.items).map((s) => <SlotCard key={s.id} slot={s} onOpen={app.setSelT} />)}</div>
        </section>
      )}

      <Card title={t('d.now')} kind={o ? 'MEASURED' : 'UNAVAILABLE'}>
        {o ? (
          <div className="now">
            <WindArrow dir={o.windDir} size={40} />
            <div>
              <div className="val">{o.windDir != null && (o.windSpeed ?? 0) >= 4 ? t(dirKey(o.windDir)) : t('dir.variable')} · {fmt(o.windSpeed, 0)} {kmh}</div>
              <div className="chips2">
                <Chip level={rateWind(o.windSpeed).level}>{t('q.wind')} {t(rateWind(o.windSpeed).label)}</Chip>
                <Chip level={rateGust(Math.max(o.windGust ?? 0, gust1h ?? 0)).level}>{t('q.gust')} {fmt(Math.max(o.windGust ?? 0, gust1h ?? 0), 0)}</Chip>
                <Chip level="yok">{t('q.air')} {fmt(o.temperature, 1)} °C</Chip>
                <Chip level="yok">{t('q.water')} {fmt(app.waterTempAt(Date.now()), 1, ' °C')}</Chip>
              </div>
              <div className="muted small">{t('d.nowMeasured', { time: fmtTime(o.t), age: age(o.t) })}</div>
            </div>
          </div>
        ) : <p className="muted">{t('d.noObs')}</p>}
      </Card>

      <Card title={t('d.depth')} kind={app.geo ? 'MEASURED' : 'UNAVAILABLE'}>
        <DepthProfile />
        <p className="note">{t('d.depthNote', { level: app.levelValue.toFixed(2), src: app.levelIsLive ? t('d.levelLive') : t('d.levelNominal'), dir: app.geo?.shoreFacing != null ? t(faceKey(app.geo.shoreFacing)) : '—' })}</p>
      </Card>

      {windows.length > 0 && (
        <Card title={t('d.windows')} kind="FORECAST">
          {windows.map((w) => (
            <button key={w.start} className="row rowbtn" onClick={() => { app.setSelDay(zurichDateKey(w.start)); app.setSelT(w.start); }}>
              <span>{dayName(zurichDateKey(w.start))} · {fmtTime(w.start)}–{fmtTime(w.end)}</span>
              <span className="muted"><WindArrow dir={w.dir} size={13} /> {w.avgWind.toFixed(0)} {kmh}</span>
            </button>
          ))}
          <p className="note">{t('d.windowsNote')}</p>
        </Card>
      )}

      <details className="sources">
        <summary>{t('d.sources')}</summary>
        <SourceLine name="Open-Meteo" {...app.forecast} />
        <SourceLine name="MeteoSwiss WAE" {...app.obs} />
        <SourceLine name="Alplakes" {...app.lake} />
        <SourceLine name="BAFU" {...app.level} />
      </details>
    </div>
  );
}
