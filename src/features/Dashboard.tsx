import type { AppData } from '../hooks/useData';
import { Card, SourceLine, WindArrow, fmt } from '../components/ui';
import { compassLong, gustSafety, windBand, WIND_BAND_TR } from '../lib/wind';
import { currentHourIndex, fmtTime, ageTr } from '../lib/time';
import { latestValid, maxGustSince } from '../services/meteoswiss';
import { lakeNow } from '../services/alplakes';
import { modelLabel, weatherTextTr } from '../services/openmeteo';
import { sunTimes } from '../lib/sun';
import { AU_HARBOR } from '../config/location';
import { scoreHour, scoreLabelTr, SPECIES_TR } from '../fishing/engine';
import type { SpeciesId } from '../fishing/rules';

export default function Dashboard({ data }: { data: AppData }) {
  const f = data.forecast.data;
  const i = f ? currentHourIndex(f.times) : -1;
  const h = f && i >= 0 ? f.hours[i] : null;
  const o = data.obs.data ? latestValid(data.obs.data) : null;
  const gust1h = data.obs.data ? maxGustSince(data.obs.data, 3600e3) : null;
  const lk = data.lake.data ? lakeNow(data.lake.data) : null;
  const sun = sunTimes(Date.now(), AU_HARBOR.lat, AU_HARBOR.lng);
  const safety = gustSafety(Math.max(h?.windGust ?? 0, gust1h ?? 0) || null);

  return (
    <div className="stack">
      {safety !== 'ok' && (
        <div className={`alert alert-${safety}`}>
          {safety === 'tehlike' ? '⚠ Tehlikeli hamleler — kıyıda dikkat, balığa çıkmayı ertele.' : '⚠ Kuvvetli hamleler bekleniyor.'}
          <div className="muted small">Uygulama eşiği (≥40 / ≥55 km/s), resmi uyarı değildir. Resmi uyarılar: MeteoSwiss / Sturmwarnung Zürichsee.</div>
        </div>
      )}

      <Card title="Şu an rüzgar · WAE" kind={o ? 'MEASURED' : 'UNAVAILABLE'}>
        {o ? (
          <div className="hero">
            <div className="hero-dir"><WindArrow dir={o.windDir} size={56} /></div>
            <div>
              <div className="big">{fmt(o.windSpeed, 0)} <small>km/s</small></div>
              <div>Hamle {fmt(o.windGust, 0)} · son 1 sa maks {fmt(gust1h, 0)} km/s</div>
              <div className="muted">{o.windDir != null ? `${compassLong(o.windDir)} yönünden (${o.windDir.toFixed(0)}°)` : 'Yön yok'} · {fmtTime(o.t)} ({ageTr(o.t)})</div>
            </div>
          </div>
        ) : <p className="muted">İstasyon verisi alınamadı.</p>}
        <p className="note">Wädenswil kara istasyonu; liman üzerindeki rüzgar farklı olabilir.</p>
      </Card>

      <Card title="Bu saat · tahmin" kind={h ? 'FORECAST' : 'UNAVAILABLE'} right={h && <span className="pill">{modelLabel(h.source)}</span>}>
        {h ? (
          <div className="grid2">
            <div><div className="lbl">Rüzgar</div><div className="val"><WindArrow dir={h.windDir} /> {fmt(h.windSpeed, 0)} km/s</div><div className="muted small">{h.windSpeed != null && WIND_BAND_TR[windBand(h.windSpeed)]}</div></div>
            <div><div className="lbl">Hamle</div><div className="val">{fmt(h.windGust, 0)} km/s</div></div>
            <div><div className="lbl">Hava</div><div className="val">{fmt(h.temperature, 1)} °C</div><div className="muted small">{weatherTextTr(h.weatherCode).text}</div></div>
            <div><div className="lbl">Yağış</div><div className="val">{fmt(h.precip, 1)} mm</div><div className="muted small">olasılık {fmt(h.precipProb, 0, '%')}</div></div>
            <div><div className="lbl">Model farkı</div><div className="val">{h.windSpread != null ? `±${(h.windSpread / 2).toFixed(0)} km/s` : '—'}</div><div className="muted small">{h.modelsWithData} model</div></div>
            <div><div className="lbl">Basınç</div><div className="val">{fmt(h.pressure, 0)} hPa</div></div>
          </div>
        ) : <p className="muted">Tahmin yok.</p>}
      </Card>

      <div className="grid2">
        <Card title="Su" kind={lk ? 'MODELLED' : 'UNAVAILABLE'}>
          <div className="big">{lk ? `${lk.temp.toFixed(1)} °C` : '—'}</div>
          <div className="muted small">{lk ? `Alplakes 3D model, ~1 m · ${fmtTime(lk.t)}` : 'Model verisi alınamadı'}</div>
        </Card>
        <Card title="Güneş" kind="DERIVED">
          <div>↑ {sun.sunrise ? fmtTime(sun.sunrise) : '—'}</div>
          <div>↓ {sun.sunset ? fmtTime(sun.sunset) : '—'}</div>
        </Card>
      </div>

      {h && (
        <Card title="Balık skoru · şimdi" kind="HEURISTIC">
          <div className="scores">
            {(['egli', 'zander', 'hecht'] as SpeciesId[]).map((sp) => {
              const s = scoreHour(sp, { hour: h, prevPressure: f!.hours[i - 3]?.pressure ?? null, sunrise: sun.sunrise, sunset: sun.sunset, waterTemp: lk?.temp ?? null });
              return (
                <div key={sp} className="score">
                  <div className={`ring r${Math.floor(s.score / 25)}`}>{s.blocked ? '✕' : s.score}</div>
                  <div>{SPECIES_TR[sp]}</div>
                  <div className="muted small">{scoreLabelTr(s.score, s.blocked)}</div>
                </div>
              );
            })}
          </div>
          <p className="note">Sezgisel puan — av tahmini değildir. Ayrıntı: Balık sekmesi.</p>
        </Card>
      )}

      <div className="sources">
        <SourceLine name="Open-Meteo" {...data.forecast} />
        <SourceLine name="MeteoSwiss WAE" {...data.obs} />
        <SourceLine name="Alplakes" {...data.lake} />
      </div>
    </div>
  );
}
