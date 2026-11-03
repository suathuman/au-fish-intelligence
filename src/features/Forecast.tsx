import { useMemo, useState } from 'react';
import { useApp } from '../hooks/useData';
import { Card, SourceLine, WindArrow, fmt } from '../components/ui';
import { fmtTime } from '../lib/time';
import { MODELS, modelLabel } from '../services/openmeteo';
import { fromTr, rateGust, rateRain, rateWind } from '../lib/ratings';
import { useBestByHour, groupDays, dayName, dayShort, daySlots, slotWeather, Chip } from '../components/day';

/** Weather-first view: each day split into four plain-language slots; numbers on demand. */
export default function Forecast() {
  const app = useApp();
  const f = app.forecast.data;
  const best = useBestByHour();
  const days = useMemo(() => groupDays((f?.hours ?? []).filter((h) => h.t >= Date.now() - 3600e3)), [f]);
  const [open, setOpen] = useState<string | null>(null);
  const [models, setModels] = useState(false);
  if (!f) return <Card title="Hava tahmini" kind="UNAVAILABLE"><SourceLine name="Open-Meteo" {...app.forecast} /></Card>;

  return (
    <div className="stack">
      {days.slice(0, 7).map((d) => {
        const slots = daySlots(d.date, d.items, best);
        const all = slotWeather(d.items);
        return (
          <section key={d.date} className="fday">
            <div className="fday-h">
              <div><b>{dayName(d.date)}</b> <span className="muted">{dayShort(d.date)}</span></div>
              <div className="muted small">{all.sky.text} · {all.tMin?.toFixed(0)}–{all.tMax?.toFixed(0)}°</div>
            </div>
            {slots.map((s) => {
              const wx = slotWeather(s.hours);
              const rw = rateWind(wx.wAvg), rg = rateGust(wx.gMax), rr = rateRain(wx.maxRain);
              return (
                <div key={s.id} className="frow">
                  <span className="frow-t">{s.icon} {s.label.split(' ')[0]}{s.label.includes('sonra') ? ' sonra' : ''}</span>
                  <span className="frow-w"><WindArrow dir={wx.dir} size={16} />{wx.dir != null ? fromTr(wx.dir) : 'Değişken'}</span>
                  <span className="frow-c">
                    <Chip level={rw.level}>{rw.label}</Chip>
                    {rg.level !== 'iyi' && <Chip level={rg.level}>{rg.label}</Chip>}
                    {rr.level !== 'iyi' && <Chip level={rr.level}>{rr.label}</Chip>}
                  </span>
                </div>
              );
            })}
            <button className="linkbtn small" onClick={() => setOpen(open === d.date ? null : d.date)}>{open === d.date ? 'Rakamları gizle ▲' : 'Saatlik rakamlar ▼'}</button>
            {open === d.date && (
              <div className="hgrid">
                <div className="hg th"><span>Saat</span><span>Rüzgar</span><span>Hamle</span><span>Yağış</span><span>°C</span></div>
                {d.items.map((h) => (
                  <button key={h.t} className="hg" onClick={() => app.setSelT(h.t)}>
                    <span>{fmtTime(h.t)}</span>
                    <span className={`v-${rateWind(h.windSpeed).level}`}><WindArrow dir={h.windDir} size={12} /> {fmt(h.windSpeed, 0)}</span>
                    <span className={`v-${rateGust(h.windGust).level}`}>{fmt(h.windGust, 0)}</span>
                    <span className={`v-${rateRain(h.precip).level}`}>{fmt(h.precip, 1)}</span>
                    <span>{fmt(h.temperature, 0)}</span>
                  </button>
                ))}
                <p className="note">Renk: yeşil iyi, sarı orta, kırmızı kötü. Rüzgar/hamle km/s, yağış mm/saat. Satıra dokun → o saatin detayı.</p>
              </div>
            )}
          </section>
        );
      })}

      <button className="linkbtn small" onClick={() => setModels(!models)}>{models ? 'Model bilgisini gizle' : 'Hangi model kullanılıyor?'}</button>
      {models && (
        <Card title="Tahmin modelleri" kind="FORECAST">
          {f.models.map((m) => <div key={m.model} className="row"><span>{modelLabel(m.model)}</span><span className="muted">{m.available ? `${m.coverageH} saat` : 'veri yok'}</span></div>)}
          <p className="note">Her saat için en hassas mevcut model: {MODELS.map((m) => `${m.label} (${m.res})`).join(' → ')}.</p>
        </Card>
      )}
      <SourceLine name="Open-Meteo" {...app.forecast} />
    </div>
  );
}
