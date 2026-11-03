import { useMemo, useState } from 'react';
import { useApp } from '../hooks/useData';
import { useI18n } from '../i18n';
import { Card, SourceLine, WindArrow, fmt } from '../components/ui';
import { fmtTime } from '../lib/time';
import { MODELS, modelLabel } from '../services/openmeteo';
import { dirKey, rateGust, rateRain, rateWind } from '../lib/ratings';
import { useBestByHour, groupDays, useDayName, dayShort, daySlots, slotWeather, Chip, RainChip } from '../components/day';

/** Weather-first view: each day in four plain-language time blocks; numbers on demand. */
export default function Forecast() {
  const app = useApp();
  const { t } = useI18n();
  const dayName = useDayName();
  const f = app.forecast.data;
  const best = useBestByHour();
  const days = useMemo(() => groupDays((f?.hours ?? []).filter((h) => h.t >= Date.now() - 3600e3)), [f]);
  const [open, setOpen] = useState<string | null>(null);
  const [models, setModels] = useState(false);
  if (!f) return <Card title={t('f.title')} kind="UNAVAILABLE"><SourceLine name="Open-Meteo" {...app.forecast} /></Card>;

  return (
    <div className="stack">
      {days.slice(0, 7).map((d) => {
        const all = slotWeather(d.items);
        return (
          <section key={d.date} className="fday">
            <div className="fday-h">
              <div><b>{dayName(d.date)}</b> <span className="muted">{dayShort(d.date)}</span></div>
              <div className="muted small">{t(all.sky)} · {all.tMin?.toFixed(0)}–{all.tMax?.toFixed(0)}°</div>
            </div>
            <div className="fday-rain small muted">{t('f.dayRain', { mm: all.rain.toFixed(1), p: all.prob != null ? all.prob.toFixed(0) : '—' })}</div>
            {daySlots(d.date, d.items, best).map((s) => {
              const wx = slotWeather(s.hours);
              const rw = rateWind(wx.wAvg), rg = rateGust(wx.gMax);
              return (
                <div key={s.id} className="frow">
                  <span className="frow-t">{t(s.key)}<span className="slot-r">{s.range}</span></span>
                  <span className="frow-w"><WindArrow dir={wx.dir} size={15} />{wx.dir != null ? t(dirKey(wx.dir)) : t('dir.variable')}</span>
                  <span className="frow-c">
                    <Chip level={rw.level}>{t(rw.label)} · {wx.wMax?.toFixed(0)}</Chip>
                    {rg.level !== 'iyi' && <Chip level={rg.level}>{t('q.gust')} {t(rg.label)}</Chip>}
                    <RainChip wx={wx} />
                  </span>
                </div>
              );
            })}
            <button className="linkbtn small" onClick={() => setOpen(open === d.date ? null : d.date)}>{open === d.date ? t('f.hideNumbers') : t('f.numbers')}</button>
            {open === d.date && (
              <div className="hgrid">
                <div className="hg th"><span>{t('q.time')}</span><span>{t('q.wind')}</span><span>{t('q.gust')}</span><span>{t('q.rain')}</span><span>°C</span></div>
                {d.items.map((h) => (
                  <button key={h.t} className="hg" onClick={() => app.setSelT(h.t)}>
                    <span>{fmtTime(h.t)}</span>
                    <span className={`v-${rateWind(h.windSpeed).level}`}><WindArrow dir={h.windDir} size={12} /> {fmt(h.windSpeed, 0)}</span>
                    <span className={`v-${rateGust(h.windGust).level}`}>{fmt(h.windGust, 0)}</span>
                    <span className={`v-${rateRain(h.precip).level}`}>{fmt(h.precip, 1)}{h.precipProb != null ? <small> {h.precipProb.toFixed(0)}%</small> : null}</span>
                    <span>{fmt(h.temperature, 0)}</span>
                  </button>
                ))}
                <p className="note">{t('f.colorNote')}</p>
              </div>
            )}
          </section>
        );
      })}

      <button className="linkbtn small" onClick={() => setModels(!models)}>{models ? t('f.hideModels') : t('f.models')}</button>
      {models && (
        <Card title={t('f.modelsTitle')} kind="FORECAST">
          {f.models.map((m) => <div key={m.model} className="row"><span>{modelLabel(m.model)}</span><span className="muted">{m.available ? t('f.hours', { n: m.coverageH }) : t('f.noData')}</span></div>)}
          <p className="note">{t('f.modelsNote', { list: MODELS.map((m) => `${m.label} (${m.res})`).join(' → ') })}</p>
        </Card>
      )}
      <SourceLine name="Open-Meteo" {...app.forecast} />
    </div>
  );
}
