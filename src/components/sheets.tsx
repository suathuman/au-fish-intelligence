import { useMemo, useState } from 'react';
import { useApp } from '../hooks/useData';
import { ALL_SPECIES, SPECIES_TR } from '../fishing/engine';
import type { SpeciesId } from '../fishing/rules';
import { fmtDay, fmtTime } from '../lib/time';
import { fromTr, ratePressureTrend, rateGust, rateRain, rateWind, rateWindSide, scoreLevel, SCORE_TR } from '../lib/ratings';
import { bottomAt, offsetPoint } from '../services/bathy';
import { WindArrow, fmt } from './ui';
import { Chip } from './day';

/** Bottom sheet with everything about one hour, in plain language. */
export function HourSheet() {
  const app = useApp();
  const [sp, setSp] = useState<SpeciesId | null>(null);
  const f = app.forecast.data;
  if (app.selT == null || !f) return null;
  const i = f.hours.findIndex((h) => h.t === app.selT);
  if (i < 0) return null;
  const h = f.hours[i];
  const scores = ALL_SPECIES.map((s) => app.scores[s].find((x) => x.t === h.t)).filter(Boolean) as NonNullable<ReturnType<typeof app.scores.egli.find>>[];
  const best = scores.length ? scores.reduce((a, b) => (b.score > a.score ? b : a)) : null;
  const shown = scores.find((x) => x.species === (sp ?? best?.species)) ?? best;
  const d3 = h.pressure != null && f.hours[i - 3]?.pressure != null ? h.pressure - f.hours[i - 3].pressure! : null;
  const wt = app.waterTempAt(h.t);
  const side = rateWindSide(h.windDir, app.geo?.shoreFacing ?? null);
  const rows: [string, string, ReturnType<typeof rateWind>][] = [
    ['Rüzgar', `${fmt(h.windSpeed, 0)} km/s`, rateWind(h.windSpeed)],
    ['Hamle', `${fmt(h.windGust, 0)} km/s`, rateGust(h.windGust)],
    ['Yağış', `${fmt(h.precip, 1)} mm`, rateRain(h.precip)],
    ['Basınç', `${fmt(h.pressure, 0)} hPa${d3 != null ? ` (${d3 > 0 ? '+' : ''}${d3.toFixed(1)} / 3 sa)` : ''}`, ratePressureTrend(d3)],
  ];
  return (
    <div className="sheet-bg" onClick={() => app.setSelT(null)}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="grab" />
        <div className="row"><h2>{fmtDay(h.t)} · {fmtTime(h.t)}</h2><button className="btn-ghost small" onClick={() => app.setSelT(null)}>Kapat</button></div>
        <div className="sheet-wind">
          <WindArrow dir={h.windDir} size={40} />
          <div>
            <div className="val">{h.windDir != null ? fromTr(h.windDir) : '—'} · {fmt(h.windSpeed, 0)} km/s</div>
            {side.text && <div className="small">Rüzgar {side.text}.</div>}
          </div>
        </div>
        {rows.map(([k, v, r]) => (
          <div key={k} className="row line"><span>{k}</span><span>{v} <Chip level={r.level}>{r.label}</Chip></span></div>
        ))}
        <div className="row line"><span>Hava</span><span>{fmt(h.temperature, 0)}° (his {fmt(h.apparent, 0)}°) · bulut %{fmt(h.cloud, 0)}</span></div>
        <div className="row line"><span>Su (model)</span><span>{wt != null ? `${wt.toFixed(1)} °C${app.waterIsExtrapolated(h.t) ? ' (son model değeri)' : ''}` : 'veri yok'}</span></div>

        <div className="seg" style={{ marginTop: 12 }}>
          {scores.map((s) => (
            <button key={s.species} className={shown?.species === s.species ? 'on' : ''} onClick={() => setSp(s.species)}>
              {SPECIES_TR[s.species]} <b className={`t-${scoreLevel(s.score, s.blocked)}`}>{s.blocked ? '✕' : s.score}</b>
            </button>
          ))}
        </div>
        {shown && (
          <div className="factors">
            <div className="small muted" style={{ margin: '8px 0' }}>{SCORE_TR(shown.score, shown.blocked)} — neden?</div>
            {shown.factors.filter((x) => x.delta !== 0).map((x) => (
              <div key={x.key} className="factor">
                <span className={`fd ${x.delta > 0 ? 'pos' : 'neg'}`}>{x.delta === -100 ? 'ENGEL' : x.delta > 0 ? '▲' : '▼'}</span>
                <span><b>{x.labelTr}</b> · {x.detail}</span>
              </div>
            ))}
          </div>
        )}
        <p className="note">Model: {h.source ?? '—'} · Puan sezgiseldir, av garantisi değildir.</p>
      </div>
    </div>
  );
}

/** Depth profile straight out from the spot toward deep water (swissBATHY3D 2014). */
export function DepthProfile() {
  const app = useApp();
  const prof = useMemo(() => {
    if (!app.bathy || app.geo?.shoreFacing == null) return null;
    const pts: { d: number; depth: number | null }[] = [];
    for (let d = 0; d <= 150; d += 5) {
      const p = offsetPoint(app.spot.lat, app.spot.lng, app.geo.shoreFacing, d);
      const b = bottomAt(app.bathy, p.lat, p.lng);
      pts.push({ d, depth: b ? app.levelValue - b.elev : null });
    }
    return pts;
  }, [app.bathy, app.geo, app.spot, app.levelValue]);
  if (!prof) return <p className="muted small">{app.bathyState === 'loading' ? 'Derinlik yükleniyor…' : 'Bu nokta için derinlik profili yok.'}</p>;
  const maxD = Math.max(10, ...prof.map((p) => p.depth ?? 0));
  const W = 320, H = 150, x = (d: number) => 24 + (d / 150) * (W - 34), y = (dep: number) => 14 + (dep / maxD) * (H - 34);
  const valid = prof.filter((p) => p.depth != null) as { d: number; depth: number }[];
  const first = valid[0];
  const path = valid.length ? `M${x(first.d)},${y(0)} ` + valid.map((p) => `L${x(p.d)},${y(p.depth)}`).join(' ') + ` L${x(valid[valid.length - 1].d)},${y(maxD)} L${x(first.d)},${y(maxD)} Z` : '';
  const at = (m: number) => valid.reduce<{ d: number; depth: number } | null>((a, p) => (!a || Math.abs(p.d - m) < Math.abs(a.d - m) ? p : a), null);
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="profile" role="img" aria-label="Derinlik profili">
        <defs>
          <linearGradient id="wg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#3ec7ff" stopOpacity=".55" /><stop offset="1" stopColor="#0a2a55" stopOpacity=".9" /></linearGradient>
        </defs>
        <line x1={x(0)} x2={x(150)} y1={y(0)} y2={y(0)} className="wl" />
        {first && first.d > 0 && <rect x={x(0)} y={y(0)} width={x(first.d) - x(0)} height={8} className="shallow" />}
        <path d={path} fill="url(#wg)" stroke="#7fdcff" strokeWidth="1.5" />
        {[30, 50, 100].map((m) => {
          const p = at(m);
          return p ? (
            <g key={m}>
              <line x1={x(m)} x2={x(m)} y1={y(0)} y2={y(p.depth)} className="mk-l" />
              <circle cx={x(m)} cy={y(p.depth)} r="3.5" fill="#fff" />
              <text x={x(m)} y={y(p.depth) + 14} textAnchor="middle" className="pl">{p.depth.toFixed(0)} m</text>
              <text x={x(m)} y={H - 4} textAnchor="middle" className="ax">{m} m</text>
            </g>
          ) : null;
        })}
        <text x={x(0)} y={10} className="ax">İskele</text>
        <text x={W - 6} y={10} textAnchor="end" className="ax">göl →</text>
      </svg>
      <div className="small">
        {at(30) && <div>🎣 Hafif olta (~30 m atış): dip yaklaşık <b>{at(30)!.depth.toFixed(0)} m</b></div>}
        {at(50) && <div>🎯 Ağır jig (~50 m atış): dip yaklaşık <b>{at(50)!.depth.toFixed(0)} m</b></div>}
        {first && first.d > 0 && <div className="muted">İlk {first.d} m sığ şerit ölçülmemiş (&lt;5 m).</div>}
      </div>
    </div>
  );
}
