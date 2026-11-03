import { useMemo, useState } from 'react';
import { useApp } from '../hooks/useData';
import { Card, SourceLine, WindArrow, fmt } from '../components/ui';
import { fmtDay, fmtTime, groupByZurichDay } from '../lib/time';
import { MODELS, modelLabel, weatherTextTr } from '../services/openmeteo';
import { compassShort, gustSafety } from '../lib/wind';

export default function Forecast() {
  const app = useApp();
  const f = app.forecast.data;
  const days = useMemo(() => (f ? groupByZurichDay(f.hours.filter((h) => h.t >= Date.now() - 3600e3)) : []), [f]);
  const [d, setD] = useState(0);
  const [cmp, setCmp] = useState(false);
  if (!f) return <Card title="7 günlük tahmin" kind="UNAVAILABLE"><SourceLine name="Open-Meteo" {...app.forecast} /></Card>;
  const day = days[Math.min(d, days.length - 1)];
  const summary = (items: typeof f.hours) => {
    const w = items.map((h) => h.windSpeed ?? 0), g = items.map((h) => h.windGust ?? 0), t = items.map((h) => h.temperature ?? NaN).filter(Number.isFinite);
    return { wMax: Math.max(...w), gMax: Math.max(...g), tMin: Math.min(...t), tMax: Math.max(...t), rain: items.reduce((a, h) => a + (h.precip ?? 0), 0) };
  };

  return (
    <div className="stack">
      <div className="daygrid">
        {days.map((x, k) => {
          const s = summary(x.items);
          return (
            <button key={x.date} className={`dcell g-${gustSafety(s.gMax)} ${k === d ? 'on' : ''}`} onClick={() => setD(k)}>
              <b>{fmtDay(x.items[0].t)}</b>
              <span>{s.tMin.toFixed(0)}–{s.tMax.toFixed(0)}°</span>
              <span>💨 {s.wMax.toFixed(0)}/{s.gMax.toFixed(0)}</span>
              <span>☂ {s.rain.toFixed(1)}</span>
            </button>
          );
        })}
      </div>
      <Card title={day ? fmtDay(day.items[0].t) : 'Saatlik'} kind="FORECAST" right={<button className="btn-ghost small" onClick={() => setCmp(!cmp)}>{cmp ? 'Özet' : 'Modeller'}</button>}>
        <div className="table">
          <div className={`tr th ${cmp ? 'm4' : ''}`}>
            <span>Saat</span>
            {cmp ? MODELS.map((m) => <span key={m.id}>{m.label}</span>) : <><span>Rüzgar</span><span>Hamle</span><span>°C</span><span>Yağış</span><span>Kaynak</span></>}
          </div>
          {day?.items.map((h) => (
            <button key={h.t} className={`tr trbtn g-${gustSafety(h.windGust)} ${cmp ? 'm4' : ''}`} onClick={() => app.setSelT(h.t)}>
              <span>{fmtTime(h.t)}</span>
              {cmp ? MODELS.map((m) => (
                <span key={m.id}>{h.perModelWind[m.id] != null ? <><WindArrow dir={h.perModelDir[m.id] ?? null} size={13} /> {fmt(h.perModelWind[m.id], 0)}/{fmt(h.perModelGust[m.id], 0)}</> : <span className="muted">—</span>}</span>
              )) : (
                <>
                  <span><WindArrow dir={h.windDir} size={14} /> {fmt(h.windSpeed, 0)} {h.windDir != null ? compassShort(h.windDir) : ''}</span>
                  <span>{fmt(h.windGust, 0)}</span>
                  <span>{fmt(h.temperature, 0)}</span>
                  <span title={weatherTextTr(h.weatherCode).text}>{fmt(h.precip, 1)}</span>
                  <span className="muted small">{modelLabel(h.source)}</span>
                </>
              )}
            </button>
          ))}
        </div>
        <p className="note">km/s · yön = rüzgarın geldiği yön, ok esiş yönünü gösterir. Satıra dokun → Panel o saati gösterir. ECMWF 90 sa sonrası 3-saatlik.</p>
      </Card>
      <Card title="Model durumu" kind="FORECAST">
        {f.models.map((m) => (
          <div key={m.model} className="row"><span>{modelLabel(m.model)}</span><span className={m.available ? '' : 'muted'}>{m.available ? `${m.coverageH} saat veri` : 'Veri yok'}</span></div>
        ))}
        <p className="note">Her saat: ICON-CH1 (1 km) → ICON-CH2 (2 km) → ECMWF (9 km). Hız, yön ve hamle aynı modelden. Tahmin isabeti: Kayıt+ → Güvenilirlik.</p>
      </Card>
      <SourceLine name="Open-Meteo" {...app.forecast} />
    </div>
  );
}
