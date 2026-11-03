import { useMemo, useState } from 'react';
import type { AppData } from '../hooks/useData';
import { Card, SourceLine, WindArrow, fmt } from '../components/ui';
import { fmtDay, fmtTime, groupByZurichDay } from '../lib/time';
import { MODELS, modelLabel, weatherTextTr } from '../services/openmeteo';
import { compassShort, gustSafety } from '../lib/wind';

export default function Forecast({ data }: { data: AppData }) {
  const f = data.forecast.data;
  const days = useMemo(() => (f ? groupByZurichDay(f.hours.filter((h) => h.t >= Date.now() - 3600e3)) : []), [f]);
  const [d, setD] = useState(0);
  const [cmp, setCmp] = useState(false);
  if (!f) return <Card title="7 günlük tahmin" kind="UNAVAILABLE"><SourceLine name="Open-Meteo" {...data.forecast} /></Card>;
  const day = days[Math.min(d, days.length - 1)];

  return (
    <div className="stack">
      <div className="chips">
        {days.map((x, k) => (
          <button key={x.date} className={k === d ? 'on' : ''} onClick={() => setD(k)}>{fmtDay(x.items[0].t)}</button>
        ))}
      </div>
      <Card title="Saatlik" kind="FORECAST" right={<button className="btn-ghost small" onClick={() => setCmp(!cmp)}>{cmp ? 'Özet' : 'Modeller'}</button>}>
        <div className="table">
          <div className="tr th">
            <span>Saat</span>
            {cmp ? MODELS.map((m) => <span key={m.id}>{m.label}</span>) : <><span>Rüzgar</span><span>Hamle</span><span>°C</span><span>Yağış</span><span>Kaynak</span></>}
          </div>
          {day?.items.map((h) => (
            <div key={h.t} className={`tr g-${gustSafety(h.windGust)}`}>
              <span>{fmtTime(h.t)}</span>
              {cmp ? (
                MODELS.map((m) => (
                  <span key={m.id}>
                    {h.perModelWind[m.id] != null ? <><WindArrow dir={h.perModelDir[m.id] ?? null} size={14} /> {fmt(h.perModelWind[m.id], 0)}/{fmt(h.perModelGust[m.id], 0)}</> : <span className="muted">—</span>}
                  </span>
                ))
              ) : (
                <>
                  <span><WindArrow dir={h.windDir} size={14} /> {fmt(h.windSpeed, 0)} {h.windDir != null ? compassShort(h.windDir) : ''}</span>
                  <span>{fmt(h.windGust, 0)}</span>
                  <span>{fmt(h.temperature, 0)}</span>
                  <span title={weatherTextTr(h.weatherCode).text}>{fmt(h.precip, 1)}</span>
                  <span className="muted small">{modelLabel(h.source)}</span>
                </>
              )}
            </div>
          ))}
        </div>
        <p className="note">km/s · yön = rüzgarın geldiği yön; ok esiş yönünü gösterir. ECMWF 90 sa sonrası 3-saatlik, hamle = önceki 3 sa maks.</p>
      </Card>
      <Card title="Model durumu" kind="FORECAST">
        {f.models.map((m) => (
          <div key={m.model} className="row">
            <span>{modelLabel(m.model)}</span>
            <span className={m.available ? '' : 'muted'}>{m.available ? `${m.coverageH} saat veri` : 'Veri yok (UNAVAILABLE)'}</span>
          </div>
        ))}
        <p className="note">Her saat için öncelik: ICON-CH1 → ICON-CH2 → ECMWF. Rüzgar hızı, yön ve hamle aynı modelden alınır.</p>
      </Card>
      <SourceLine name="Open-Meteo" {...data.forecast} />
    </div>
  );
}
