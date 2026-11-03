import { useMemo } from 'react';
import { useApp } from '../hooks/useData';
import { Card, SourceLine, WindArrow, fmt } from '../components/ui';
import { gustSafety } from '../lib/wind';
import { fmtTime, ageTr, zurichDateKey } from '../lib/time';
import { latestValid, maxGustSince } from '../services/meteoswiss';
import { sunTimes } from '../lib/sun';
import { moonPhaseTr } from '../lib/moon';
import { SPECIES_TR, dayScore, windWindows } from '../fishing/engine';
import { fromTr, rateGust, rateWind, scoreLevel, SCORE_TR } from '../lib/ratings';
import { useBestByHour, groupDays, dayName, dayShort, daySummary, DayTimeline, daySlots, SlotCard, Chip } from '../components/day';
import { DepthProfile } from '../components/sheets';

export default function Dashboard({ goFish }: { goFish: () => void }) {
  const app = useApp();
  const f = app.forecast.data;
  const best = useBestByHour();
  const days = useMemo(() => groupDays(best).slice(0, 7), [best]);
  const hoursByDay = useMemo(() => groupDays(f?.hours ?? []), [f]);
  const sel = days.find((d) => d.date === app.selDay) ?? days[0];
  const selHours = hoursByDay.find((d) => d.date === sel?.date)?.items ?? [];
  const ds = sel ? dayScore(sel.items.map((b) => b.s)) : null;
  const top = sel ? [...sel.items].filter((b) => !b.blocked).sort((a, b) => b.score - a.score)[0] : null;
  const bestDay = days.reduce<{ date: string; score: number } | null>((a, d) => {
    const s = dayScore(d.items.map((b) => b.s)).score;
    return !a || s > a.score ? { date: d.date, score: s } : a;
  }, null);
  const o = app.obs.data ? latestValid(app.obs.data) : null;
  const gust1h = app.obs.data ? maxGustSince(app.obs.data, 3600e3) : null;
  const sun = sunTimes(Date.parse((sel?.date ?? zurichDateKey(Date.now())) + 'T12:00:00Z'), app.spot.lat, app.spot.lng);
  const moon = moonPhaseTr(Date.parse((sel?.date ?? zurichDateKey(Date.now())) + 'T22:00:00Z'));
  const next12 = (f?.hours ?? []).filter((h) => h.t >= Date.now() - 3600e3 && h.t < Date.now() + 12 * 3600e3);
  const danger = next12.find((h) => gustSafety(h.windGust) === 'tehlike' || (h.weatherCode ?? 0) >= 95);
  const windows = useMemo(() => (f ? windWindows(f.hours.filter((x) => x.t >= Date.now() - 3600e3)).slice(0, 4) : []), [f]);

  return (
    <div className="stack">
      {danger && (
        <div className="alert alert-tehlike">
          ⚠ {fmtTime(danger.t)} civarı {(danger.weatherCode ?? 0) >= 95 ? 'gök gürültülü fırtına' : `tehlikeli hamle (${danger.windGust?.toFixed(0)} km/s)`} bekleniyor.
          <div className="small">Uygulama uyarısıdır; resmi fırtına uyarı ışıklarını takip et.</div>
        </div>
      )}

      {sel && ds && (
        <section className="hero-card">
          <div className="hero-top">
            <div>
              <div className="eyebrow">{dayName(sel.date)} · {dayShort(sel.date)}</div>
              <div className="hero-title">{SCORE_TR(ds.score, false)} bir gün</div>
              <div className="hero-sub">{daySummary(sel.items, selHours)}</div>
            </div>
            <div className={`ring xl r-${scoreLevel(ds.score, false)}`}><b>{ds.score}</b><small>/100</small></div>
          </div>
          <DayTimeline date={sel.date} items={sel.items} onHour={app.setSelT} />
          <div className="hero-meta">
            <span>{top ? `🎯 En iyi saat ${fmtTime(top.t)} · ${SPECIES_TR[top.species]}` : '—'}</span>
            <span>{moon.icon} {moon.name}</span>
          </div>
          <div className="legend"><i className="l-iyi" />İyi <i className="l-orta" />Orta <i className="l-kotu" />Zayıf <i className="l-yok" />Uygun değil / gece</div>
        </section>
      )}

      <section className="days">
        <div className="sec-h"><h3>7 gün</h3>{bestDay && <span className="pill">En iyi gün: {dayName(bestDay.date)}</span>}</div>
        {days.map((d) => {
          const s = dayScore(d.items.map((b) => b.s)).score;
          return (
            <button key={d.date} className={`dayrow ${d.date === sel?.date ? 'on' : ''}`} onClick={() => app.setSelDay(d.date)}>
              <div className="dr-l"><b>{dayName(d.date)}</b><span>{dayShort(d.date)}</span></div>
              <div className="dr-m"><DayTimeline date={d.date} items={d.items} compact /></div>
              <div className={`dr-s t-${scoreLevel(s, false)}`}>{s}{bestDay?.date === d.date && <i>★</i>}</div>
            </button>
          );
        })}
      </section>

      {sel && (
        <section>
          <div className="sec-h"><h3>{dayName(sel.date)} saat saat</h3><button className="btn-ghost small" onClick={goFish}>Türlere göre ›</button></div>
          <div className="slots">
            {daySlots(sel.date, selHours, sel.items).map((s) => <SlotCard key={s.id} slot={s} onOpen={app.setSelT} />)}
          </div>
        </section>
      )}

      <Card title="Şu an iskelede" kind={o ? 'MEASURED' : 'UNAVAILABLE'}>
        {o ? (
          <div className="now">
            <WindArrow dir={o.windDir} size={44} />
            <div>
              <div className="val">{o.windDir != null ? fromTr(o.windDir) : '—'} · {fmt(o.windSpeed, 0)} km/s</div>
              <div className="chips2">
                <Chip level={rateWind(o.windSpeed).level}>Rüzgar {rateWind(o.windSpeed).label}</Chip>
                <Chip level={rateGust(Math.max(o.windGust ?? 0, gust1h ?? 0)).level}>Hamle {fmt(Math.max(o.windGust ?? 0, gust1h ?? 0), 0)}</Chip>
                <Chip level="yok">{fmt(o.temperature, 1)} °C</Chip>
                <Chip level="yok">Su {fmt(app.waterTempAt(Date.now()), 1, ' °C')}</Chip>
              </div>
              <div className="muted small">Ölçüm {fmtTime(o.t)} ({ageTr(o.t)}) · Wädenswil istasyonu</div>
            </div>
          </div>
        ) : <p className="muted">Ölçüm şu an alınamadı.</p>}
      </Card>

      <Card title="İskeleden göle derinlik" kind={app.geo ? 'MEASURED' : 'UNAVAILABLE'}>
        <DepthProfile />
        <p className="note">swisstopo swissBATHY3D (2014), göl seviyesi {app.levelValue.toFixed(2)} m {app.levelIsLive ? '(BAFU, canlı)' : '(nominal)'}. Profil kıyının baktığı yön boyunca: {app.geo?.shoreFacing != null ? fromTr(app.geo.shoreFacing).replace(/dan$|den$|tan$|ten$/, '') : '—'}.</p>
      </Card>

      {windows.length > 0 && (
        <Card title="Rahat rüzgar aralıkları" kind="FORECAST">
          {windows.map((w) => (
            <button key={w.start} className="row rowbtn" onClick={() => { app.setSelDay(zurichDateKey(w.start)); app.setSelT(w.start); }}>
              <span>{dayName(zurichDateKey(w.start))} {fmtTime(w.start)}–{fmtTime(w.end)}</span>
              <span className="muted"><WindArrow dir={w.dir} size={13} /> {w.avgWind.toFixed(0)} km/s</span>
            </button>
          ))}
          <p className="note">4–20 km/s rüzgar, hamle 35 altı, kuru, en az 2 saat.</p>
        </Card>
      )}

      <div className="grid2 mini">
        <div className="tile"><span>☀ Doğuş</span><b>{sun.sunrise ? fmtTime(sun.sunrise) : '—'}</b></div>
        <div className="tile"><span>🌙 Batış</span><b>{sun.sunset ? fmtTime(sun.sunset) : '—'}</b></div>
      </div>

      <details className="sources">
        <summary>Veri kaynakları ve güncellik</summary>
        <SourceLine name="Open-Meteo" {...app.forecast} />
        <SourceLine name="MeteoSwiss WAE" {...app.obs} />
        <SourceLine name="Alplakes (su)" {...app.lake} />
        <SourceLine name="BAFU seviye" {...app.level} />
      </details>
    </div>
  );
}
