import { useMemo, useState } from 'react';
import { useApp, FORECAST_DAYS } from '../hooks/useData';
import { useI18n } from '../i18n';
import { SourceLine, WindArrow, fmt } from '../components/ui';
import { fmtTime, zurichParts } from '../lib/time';
import { MODELS, modelLabel, weatherKey } from '../services/openmeteo';
import { WxIcon, blockCode, isNight } from '../components/WxIcon';
import TrendChart from '../components/TrendChart';
import { dirKey, rateGust, rateRain, rateWind } from '../lib/ratings';
import { useBestByHour, groupDays, useDayName, dayShort, daySlots, slotWeather } from '../components/day';
import { IcChevron, IcDrop } from '../components/icons';

/** Weather view in the same calm style as the panel: per day a short summary and four time-of-day rows. */
export default function Forecast() {
  const app = useApp();
  const { t, locale } = useI18n();
  const dayName = useDayName();
  const f = app.forecast.data;
  const best = useBestByHour();
  const days = useMemo(() => groupDays((f?.hours ?? []).filter((h) => h.t >= Date.now() - 3600e3)).slice(0, FORECAST_DAYS), [f]);
  const [open, setOpen] = useState<string | null>(null);
  const [models, setModels] = useState(false);
  const kmh = t('u.kmh');
  if (!f) return <div className="pn"><div className="pn-panel"><SourceLine name="Open-Meteo" {...app.forecast} /></div></div>;

  return (
    <div className="pn">
      <section className="pn-sec">
        <div className="pn-h"><h2>{t('tr.title')}</h2></div>
        <div className="pn-panel"><TrendChart hours={f.hours} /></div>
      </section>
      {days.map((d) => {
        const all = slotWeather(d.items);
        return (
          <section key={d.date} className="pn-sec">
            <div className="pn-h">
              <h2>{dayName(d.date)} <span className="pn-meta">{dayShort(d.date)}</span>{Math.max(...d.items.map((h) => h.modelsWithData ?? 0)) <= 1 && <span className="far-tag" title={t('d.farNote')}>{t('d.farTag')}</span>}</h2>
              <span className="pn-meta fc-sky">{(() => { const day = d.items.filter((h) => { const hr = zurichParts(h.t).hour; return hr >= 7 && hr < 19; }); const hs = day.length ? day : d.items; const c = blockCode(hs); return <WxIcon code={c} night={!day.length && isNight(hs[0].t, app.spot.lat, app.spot.lng)} size={22} title={t(weatherKey(c))} />; })()}{all.tMin?.toFixed(0)}–{all.tMax?.toFixed(0)}°</span>
            </div>
            <div className="fc-sum">
              <div><span className="k">{t('d.statWind')}</span><b className={`t-${rateWind(all.wMax).level}`}>{all.wMin?.toFixed(0)}–{all.wMax?.toFixed(0)}</b></div>
              <div><span className="k">{t('d.statGust')}</span><b className={`t-${rateGust(all.gMax).level}`}>{fmt(all.gMax, 0)}</b></div>
              <div><span className="k">{t('q.rain')}</span><b className={`t-${rateRain(all.maxRain).level}`}>{all.prob != null ? `${all.prob.toFixed(0)}%` : '—'}</b><span className="s">{all.rain.toFixed(1)} mm</span></div>
            </div>
            <ul className="pn-list">
              {daySlots(d.date, d.items, best).map((s) => {
                const wx = slotWeather(s.hours);
                const rw = rateWind(wx.wAvg), rg = rateGust(wx.gMax), rr = rateRain(wx.maxRain);
                const worst = [rw, rg, rr].some((x) => x.level === 'kotu') ? 'kotu' : [rw, rg, rr].some((x) => x.level === 'orta') ? 'orta' : 'iyi';
                return (
                  <li key={s.id}>
                    <div className="pn-row fc-row has-wx">
                      <span className={`dot l-${worst}`} />
                      <WxIcon code={wx.code} night={s.hours.length > 0 && s.hours.every((h) => isNight(h.t + 1800e3, app.spot.lat, app.spot.lng))} size={30} title={t(wx.sky)} />
                      <span className="pn-row-main">
                        <b>{t(s.key)} <span className="slot-r">{s.range}</span></b>
                        <span className="wxline">{t(wx.sky)}, {wx.tMin != null && wx.tMax != null ? (Math.round(wx.tMin) === Math.round(wx.tMax) ? `${Math.round(wx.tMin)}°` : `${Math.round(wx.tMin)}–${Math.round(wx.tMax)}°`) : '—'}</span>
                        <span><WindArrow dir={wx.dir} size={12} /> {wx.dir != null ? t(dirKey(wx.dir)) : t('dir.variable')}, {t(rw.label).toLowerCase()}{rg.level !== 'iyi' ? `, ${locale === 'de' ? t('q.gust') : t('q.gust').toLowerCase()}: ${rg.level === 'yok' ? t('f.noData') : t(rg.label).toLowerCase()}` : ''}</span>
                      </span>
                      <span className="pn-row-wx">
                        <span className={`t-${rw.level}`}>{wx.wMax?.toFixed(0)} <small>{kmh}</small></span>
                        <span className={`t-${rr.level}`}><IcDrop size={11} /> {wx.prob != null ? `${wx.prob.toFixed(0)}%` : '—'}</span>
                      </span>
                    </div>
                  </li>
                );
              })}
              <li>
                <button className="fc-more" onClick={() => setOpen(open === d.date ? null : d.date)} aria-expanded={open === d.date}>
                  {open === d.date ? t('f.hideNumbers') : t('f.numbers')}<IcChevron size={14} className={`g-chev ${open === d.date ? 'up' : ''}`} />
                </button>
                {open === d.date && (
                  <div className="hgrid">
                    <div className="hg th"><span>{t('q.time')}</span><span /><span>{t('q.wind')}</span><span>{t('q.gust')}</span><span>{t('q.rain')}</span><span>°C</span></div>
                    {d.items.map((h) => (
                      <button key={h.t} className="hg" onClick={() => app.setSelT(h.t)}>
                        <span>{fmtTime(h.t)}</span>
                        <WxIcon code={h.weatherCode} night={isNight(h.t, app.spot.lat, app.spot.lng)} size={20} title={t(weatherKey(h.weatherCode))} />
                        <span className={`v-${rateWind(h.windSpeed).level}`}><WindArrow dir={h.windDir} size={12} /> {fmt(h.windSpeed, 0)}</span>
                        <span className={`v-${rateGust(h.windGust).level}`}>{fmt(h.windGust, 0)}</span>
                        <span className={`v-${rateRain(h.precip).level}`}>{fmt(h.precip, 1)}{h.precipProb != null ? <small> {h.precipProb.toFixed(0)}%</small> : null}</span>
                        <span>{fmt(h.temperature, 0)}</span>
                      </button>
                    ))}
                    <p className="note">{t('f.colorNote')}</p>
                  </div>
                )}
              </li>
            </ul>
          </section>
        );
      })}

      <section className="pn-sec">
        <button className="pn-link" onClick={() => setModels(!models)}>{models ? t('f.hideModels') : t('f.models')}</button>
        {models && (
          <div className="pn-panel" style={{ marginTop: 8 }}>
            {f.models.map((m) => <div key={m.model} className="row line"><span>{modelLabel(m.model)}</span><span className="muted">{m.available ? t('f.hours', { n: m.coverageH }) : t('f.noData')}</span></div>)}
            <p className="note">{t('f.modelsNote', { list: MODELS.map((m) => `${m.label} (${m.res})`).join(' → ') })}</p>
          </div>
        )}
        <div style={{ marginTop: 8 }}><SourceLine name="Open-Meteo" {...app.forecast} /></div>
      </section>
    </div>
  );
}
