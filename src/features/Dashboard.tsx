import { useMemo } from 'react';
import { useApp } from '../hooks/useData';
import { Card, SourceLine, WindArrow, fmt } from '../components/ui';
import { compassLong, compassShort, gustSafety, windBand, WIND_BAND_TR } from '../lib/wind';
import { fmtTime, fmtDay, ageTr, groupByZurichDay } from '../lib/time';
import { latestValid, maxGustSince } from '../services/meteoswiss';
import { modelLabel, weatherTextTr } from '../services/openmeteo';
import { sunTimes } from '../lib/sun';
import { scoreLabelTr, SPECIES_TR, ALL_SPECIES, dayScore, windWindows } from '../fishing/engine';

export default function Dashboard({ goFish }: { goFish: () => void }) {
  const app = useApp();
  const f = app.forecast.data;
  const h = f && app.hourIdx >= 0 ? f.hours[app.hourIdx] : null;
  const isNow = app.selT == null;
  const o = app.obs.data ? latestValid(app.obs.data) : null;
  const gust1h = app.obs.data ? maxGustSince(app.obs.data, 3600e3) : null;
  const wt = h ? app.waterTempAt(h.t) : null;
  const sun = sunTimes(h?.t ?? Date.now(), app.spot.lat, app.spot.lng);
  const safety = gustSafety(Math.max(h?.windGust ?? 0, isNow ? gust1h ?? 0 : 0) || null);

  const days = useMemo(() => {
    const per = ALL_SPECIES.map((sp) => groupByZurichDay(app.scores[sp]).map((d) => ({ date: d.date, sp, t0: d.items[0].t, ...dayScore(d.items) })));
    const byDate = new Map<string, { date: string; t0: number; best: { sp: string; score: number; bestT: number | null } }>();
    for (const list of per) for (const d of list) {
      const cur = byDate.get(d.date);
      if (!cur || d.score > cur.best.score) byDate.set(d.date, { date: d.date, t0: d.t0, best: { sp: d.sp, score: d.score, bestT: d.bestT } });
    }
    return [...byDate.values()].slice(0, 7);
  }, [app.scores]);
  const bestDay = days.reduce<(typeof days)[number] | null>((a, d) => (!a || d.best.score > a.best.score ? d : a), null);
  const windows = useMemo(() => (f ? windWindows(f.hours.filter((x) => x.t >= Date.now() - 3600e3)).slice(0, 6) : []), [f]);

  return (
    <div className="stack">
      {safety !== 'ok' && (
        <div className={`alert alert-${safety}`}>
          {safety === 'tehlike' ? '⚠ Tehlikeli hamleler — kıyıda/iskelede durma, ertele.' : '⚠ Kuvvetli hamleler.'}
          <div className="small">Uygulama eşiği (≥40 / ≥55 km/s), resmi uyarı değil. Göldeki fırtına uyarı ışıklarına dikkat et.</div>
        </div>
      )}

      {bestDay && (
        <Card title="7 günün en iyi günü" kind="HEURISTIC">
          <div className="best" onClick={() => bestDay.best.bestT && app.setSelT(bestDay.best.bestT)}>
            <div className={`ring big r${Math.floor(bestDay.best.score / 25)}`}>{bestDay.best.score}</div>
            <div>
              <div className="val">{fmtDay(bestDay.t0)}</div>
              <div>{SPECIES_TR[bestDay.best.sp as keyof typeof SPECIES_TR]} · en iyi saat {bestDay.best.bestT ? fmtTime(bestDay.best.bestT) : '—'}</div>
              <div className="muted small">Dokun → o saati seç</div>
            </div>
          </div>
          <div className="week">
            {days.map((d) => (
              <button key={d.date} className={`wd ${d === bestDay ? 'on' : ''}`} onClick={() => d.best.bestT && app.setSelT(d.best.bestT)}>
                <span>{fmtDay(d.t0).split(' ')[0]}</span>
                <i className={`bar r${Math.floor(d.best.score / 25)}`} style={{ height: `${Math.max(8, d.best.score)}%` }} />
                <b>{d.best.score}</b>
              </button>
            ))}
          </div>
        </Card>
      )}

      {isNow && (
        <Card title="Şu an rüzgar · WAE istasyonu" kind={o ? 'MEASURED' : 'UNAVAILABLE'}>
          {o ? (
            <div className="hero">
              <div className="hero-dir"><WindArrow dir={o.windDir} size={56} /></div>
              <div>
                <div className="big">{fmt(o.windSpeed, 0)} <small>km/s</small></div>
                <div>Hamle {fmt(o.windGust, 0)} · son 1 sa maks {fmt(gust1h, 0)}</div>
                <div className="muted small">{o.windDir != null ? `${compassLong(o.windDir)} (${o.windDir.toFixed(0)}°)` : 'Yön yok'} · {fmtTime(o.t)} ({ageTr(o.t)}) · {fmt(o.temperature, 1)} °C</div>
              </div>
            </div>
          ) : <p className="muted">İstasyon verisi şu an alınamadı — tahmin kullanılıyor.</p>}
          <p className="note">Wädenswil kara istasyonu (Au'ya birkaç km). Göl üzerindeki rüzgar farklı olabilir.</p>
        </Card>
      )}

      <Card title={isNow ? 'Bu saat · tahmin' : `${fmtDay(h?.t ?? 0)} ${h ? fmtTime(h.t) : ''} · tahmin`} kind={h ? 'FORECAST' : 'UNAVAILABLE'} right={h && <span className="pill">{modelLabel(h.source)}</span>}>
        {h ? (
          <div className="grid2">
            <div><div className="lbl">Rüzgar</div><div className="val"><WindArrow dir={h.windDir} /> {fmt(h.windSpeed, 0)} km/s</div><div className="muted small">{h.windDir != null && compassShort(h.windDir)} · {h.windSpeed != null && WIND_BAND_TR[windBand(h.windSpeed)]}</div></div>
            <div><div className="lbl">Hamle</div><div className="val">{fmt(h.windGust, 0)} km/s</div><div className="muted small">model farkı {h.windSpread != null ? `±${(h.windSpread / 2).toFixed(0)}` : '—'}</div></div>
            <div><div className="lbl">Hava</div><div className="val">{fmt(h.temperature, 1)} °C</div><div className="muted small">{weatherTextTr(h.weatherCode).text} · his {fmt(h.apparent, 0)}°</div></div>
            <div><div className="lbl">Yağış</div><div className="val">{fmt(h.precip, 1)} mm</div><div className="muted small">olasılık {fmt(h.precipProb, 0, '%')}</div></div>
            <div><div className="lbl">Su (model, ~1 m)</div><div className="val">{fmt(wt, 1, ' °C')}</div><div className="muted small">{app.waterTrend != null ? `24 sa: ${app.waterTrend > 0 ? '+' : ''}${app.waterTrend.toFixed(1)} °C` : app.lake.status === 'loading' ? 'yükleniyor…' : 'veri yok'}</div></div>
            <div><div className="lbl">Basınç</div><div className="val">{fmt(h.pressure, 0)} hPa</div><div className="muted small">bulut {fmt(h.cloud, 0, '%')}</div></div>
          </div>
        ) : <p className="muted">Tahmin yok.</p>}
      </Card>

      {h && (
        <Card title="Balık skoru" kind="HEURISTIC" right={<button className="btn-ghost small" onClick={goFish}>Detay ›</button>}>
          <div className="scores">
            {ALL_SPECIES.map((sp) => {
              const s = app.scores[sp].find((x) => x.t === h.t);
              return (
                <div key={sp} className="score">
                  <div className={`ring r${s ? Math.floor(s.score / 25) : 0}`}>{!s ? '—' : s.blocked ? '✕' : s.score}</div>
                  <div>{SPECIES_TR[sp]}</div>
                  <div className="muted small">{s ? scoreLabelTr(s.score, s.blocked) : '—'}</div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      <Card title="En iyi rüzgar aralıkları (7 gün)" kind="FORECAST">
        {windows.length ? windows.map((w) => (
          <button key={w.start} className="row rowbtn" onClick={() => app.setSelT(w.start)}>
            <span>{fmtDay(w.start)} {fmtTime(w.start)}–{fmtTime(w.end)}</span>
            <span><WindArrow dir={w.dir} size={14} /> {w.avgWind.toFixed(0)} km/s · hamle ≤{w.maxGust.toFixed(0)}</span>
          </button>
        )) : <p className="muted small">Uygun aralık bulunamadı.</p>}
        <p className="note">Kriter: rüzgar 4–20 km/s, hamle &lt; 35, yağış &lt; 2 mm/sa, gök gürültüsü yok, yasal saat içinde, en az 2 saat.</p>
      </Card>

      <div className="grid2">
        <Card title="Nokta" kind={app.geo ? 'DERIVED' : 'UNAVAILABLE'}>
          <div className="small"><b>{app.spot.name}</b></div>
          <div className="small">Atış mesafesinde (60 m) maks: {app.geo?.maxDepthNear != null ? `${app.geo.maxDepthNear.toFixed(0)} m` : '≥5 m yok / veri yok'}</div>
          <div className="small">Kıyı {app.geo?.shoreFacing != null ? `${compassLong(app.geo.shoreFacing)} yönüne bakıyor` : 'yönü bilinmiyor'}</div>
          <div className="muted small">{app.bathyState === 'loading' ? 'Derinlik yükleniyor…' : app.bathyState === 'none' ? 'Derinlik verisi henüz yok' : 'swissBATHY3D 2014'}</div>
        </Card>
        <Card title="Güneş · Göl" kind="DERIVED">
          <div className="small">↑ {sun.sunrise ? fmtTime(sun.sunrise) : '—'} · ↓ {sun.sunset ? fmtTime(sun.sunset) : '—'}</div>
          <div className="small">Göl seviyesi {app.levelValue.toFixed(2)} m</div>
          <div className="muted small">{app.levelIsLive ? `BAFU ölçüm${app.level.data?.time ? ' · ' + fmtTime(Date.parse(app.level.data.time)) : ''}` : 'nominal değer (doğrulanmadı)'}</div>
        </Card>
      </div>

      <div className="sources">
        <SourceLine name="Open-Meteo" {...app.forecast} />
        <SourceLine name="MeteoSwiss WAE" {...app.obs} />
        <SourceLine name="Alplakes" {...app.lake} />
        <SourceLine name="BAFU seviye" {...app.level} />
      </div>
    </div>
  );
}
