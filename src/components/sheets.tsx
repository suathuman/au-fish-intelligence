import { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../hooks/useData';
import { useI18n } from '../i18n';
import { useLakeSpecies } from './day';
import type { SpeciesId } from '../fishing/rules';
import { fmtDay, fmtTime } from '../lib/time';
import { dirKey, ratePressureTrend, rateGust, rateRain, rateWind, windSide, scoreLevel, scoreKey, type Rated, ten } from '../lib/ratings';
import { modelLabel } from '../services/openmeteo';
import { bottomAt, offsetPoint } from '../services/bathy';
import { WindArrow, fmt } from './ui';
import { Chip, spKey } from './day';
import { IcClose } from './icons';

/** Bottom sheet with everything about one hour, in plain language. */
export function HourSheet() {
  const app = useApp();
  const { t } = useI18n();
  const [sp, setSp] = useState<SpeciesId | null>(null);
  const present = useLakeSpecies();
  const f = app.forecast.data;
  if (app.selT == null || !f) return null;
  const i = f.hours.findIndex((h) => h.t === app.selT);
  if (i < 0) return null;
  const h = f.hours[i];
  const scores = present.map((s) => app.scores[s].find((x) => x.t === h.t)).filter((x): x is NonNullable<typeof x> => !!x);
  const best = scores.length ? scores.reduce((a, b) => (b.score > a.score ? b : a)) : null;
  const shown = scores.find((x) => x.species === (sp ?? best?.species)) ?? best;
  const d3 = h.pressure != null && f.hours[i - 3]?.pressure != null ? h.pressure - f.hours[i - 3].pressure! : null;
  const wt = app.waterTempAt(h.t);
  const side = windSide(h.windDir, app.geo?.shoreFacing ?? null, h.windSpeed);
  const kmh = t('u.kmh');
  const rows: [string, string, Rated][] = [
    [t('q.wind'), `${fmt(h.windSpeed, 0)} ${kmh}`, rateWind(h.windSpeed)],
    [t('q.gust'), `${fmt(h.windGust, 0)} ${kmh}`, rateGust(h.windGust)],
    [t('q.rain'), `${fmt(h.precip, 1)} mm${h.precipProb != null ? ` · ${h.precipProb.toFixed(0)} %` : ''}`, rateRain(h.precip)],
    [t('q.pressure'), `${fmt(h.pressure, 0)} hPa${d3 != null ? ` (${d3 > 0 ? '+' : ''}${d3.toFixed(1)})` : ''}`, ratePressureTrend(d3)],
  ];
  const close = () => { app.setSelT(null); setSp(null); };
  return (
    <div className="sheet-bg" onClick={close}>
      <div className="sheet" onClick={(e) => e.stopPropagation()} role="dialog">
        <div className="grab" />
        <div className="row"><h2>{fmtDay(h.t)} · {fmtTime(h.t)}</h2><button className="icon-btn" onClick={close} aria-label={t('h.close')}><IcClose /></button></div>
        <div className="sheet-wind">
          <WindArrow dir={h.windDir} size={36} />
          <div>
            <div className="val">{h.windDir != null && (h.windSpeed ?? 0) >= 4 ? t(dirKey(h.windDir)) : t('dir.variable')}</div>
            {side && <div className="small muted">{t('h.windIs', { side: t(side) })}</div>}
          </div>
        </div>
        {rows.map(([k, v, r]) => (
          <div key={k} className="row line"><span className="muted">{k}</span><span className="rv">{v} <Chip level={r.level}>{t(r.label)}</Chip></span></div>
        ))}
        <div className="row line"><span className="muted">{t('q.air')}</span><span>{fmt(h.temperature, 0)}° · {t('q.feels', { v: fmt(h.apparent, 0) })} · {t('q.cloud', { v: fmt(h.cloud, 0) })}</span></div>
        <div className="row line"><span className="muted">{t('q.waterModel')}</span><span>{wt != null ? `${wt.toFixed(1)} °C ${app.waterIsExtrapolated(h.t) ? t('h.lastModel') : ''}` : t('f.noData')}</span></div>

        <div className="seg" style={{ marginTop: 14 }}>
          {scores.map((s) => (
            <button key={s.species} className={shown?.species === s.species ? 'on' : ''} onClick={() => setSp(s.species)}>
              {t(spKey(s.species))} <b className={`t-${scoreLevel(s.score, s.blocked)}`}>{s.blocked ? '—' : ten(s.score)}</b>
            </button>
          ))}
        </div>
        {shown && (
          <div className="factors">
            <div className="small muted" style={{ margin: '10px 0 4px' }}>{t('h.why', { label: t(scoreKey(shown.score, shown.blocked)) })}</div>
            {shown.factors.filter((x) => x.delta !== 0).map((x) => (
              <div key={x.key} className="factor">
                <span className={`fd ${x.delta > 0 ? 'pos' : 'neg'}`}>{x.delta === -100 ? '!' : x.delta > 0 ? '+' : '−'}</span>
                <span><b>{t(x.label)}</b> · {t(x.detail, x.vars)}</span>
              </div>
            ))}
          </div>
        )}
        <p className="note">{t('h.model', { m: modelLabel(h.source) })}</p>
      </div>
    </div>
  );
}

/** Depth profile straight out from the spot toward deep water (swissBATHY3D 2014). */
export function DepthProfile() {
  const app = useApp();
  const { t } = useI18n();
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
  if (!prof || !prof.some((p) => p.depth != null && p.depth > 0)) return <p className="muted small">{app.bathyState === 'loading' ? t('p.loading') : t('p.none')}</p>;
  const maxD = Math.max(10, ...prof.map((p) => p.depth ?? 0));
  const W = 320, H = 150, x = (d: number) => 24 + (d / 150) * (W - 34), y = (dep: number) => 16 + (dep / maxD) * (H - 36);
  const valid = prof.filter((p) => p.depth != null) as { d: number; depth: number }[];
  const first = valid[0];
  const path = valid.length ? `M${x(first.d)},${y(0)} ` + valid.map((p) => `L${x(p.d)},${y(p.depth)}`).join(' ') + ` L${x(valid[valid.length - 1].d)},${y(maxD)} L${x(first.d)},${y(maxD)} Z` : '';
  const at = (m: number) => valid.reduce<{ d: number; depth: number } | null>((a, p) => (!a || Math.abs(p.d - m) < Math.abs(a.d - m) ? p : a), null);
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="profile" role="img">
        <defs><linearGradient id="wg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#43c6ff" stopOpacity=".5" /><stop offset="1" stopColor="#081a33" stopOpacity=".95" /></linearGradient></defs>
        <line x1={x(0)} x2={x(150)} y1={y(0)} y2={y(0)} className="wl" />
        {first && first.d > 0 && <rect x={x(0)} y={y(0)} width={x(first.d) - x(0)} height={6} className="shallow" />}
        <path d={path} fill="url(#wg)" stroke="#8fe0ff" strokeWidth="1.3" />
        {[30, 50, 100].map((m) => {
          const p = at(m);
          return p ? (
            <g key={m}>
              <line x1={x(m)} x2={x(m)} y1={y(0)} y2={y(p.depth)} className="mk-l" />
              <circle cx={x(m)} cy={y(p.depth)} r="3" fill="#fff" />
              <text x={x(m) + 5} y={y(p.depth) - 5} className="pl">{p.depth.toFixed(0)} m</text>
              <text x={x(m)} y={H - 4} textAnchor="middle" className="ax">{m} m</text>
            </g>
          ) : null;
        })}
        <text x={x(0)} y={11} className="ax">{t('p.jetty')}</text>
        <text x={W - 6} y={11} textAnchor="end" className="ax">{t('p.lake')} →</text>
      </svg>
      <DepthTopView maxD={maxD} />
      <div className="small depthfacts">
        {at(30) && <div>{t('p.light', { d: at(30)!.depth.toFixed(0) })}</div>}
        {at(50) && <div>{t('p.heavy', { d: at(50)!.depth.toFixed(0) })}</div>}
        {first && first.d > 0 && <div className="muted">{t('p.shallow', { m: first.d })}</div>}
      </div>
    </div>
  );
}

/**
 * Bird's-eye view of the lake bed around the spot (north up, ±200 m), drawn from the same swissBATHY3D grid as the profile:
 * every pixel is a real grid value, nothing is interpolated beyond the grid. Grey = no survey data (shore or shallower than ~5 m).
 */
function DepthTopView({ maxD }: { maxD: number }) {
  const app = useApp();
  const { t } = useI18n();
  const ref = useRef<HTMLCanvasElement>(null);
  const R = 200, N = 100; // metres around the spot, samples per side
  useEffect(() => {
    const c = ref.current; const b = app.bathy;
    if (!c || !b) return;
    const ctx = c.getContext('2d'); if (!ctx) return;
    const W = c.width, cell = W / N;
    const cs = getComputedStyle(c);
    ctx.clearRect(0, 0, W, W);
    const mPerLat = 111320, mPerLng = 111320 * Math.cos((app.spot.lat * Math.PI) / 180);
    const shade = (d: number) => { const k = Math.min(1, Math.max(0, d / Math.max(10, maxD))); const l = 88 - k * 66; return `hsl(${196 + k * 18} 75% ${l}%)`; };
    for (let iy = 0; iy < N; iy++) for (let ix = 0; ix < N; ix++) {
      const dx = (ix + 0.5) / N * 2 * R - R, dy = R - (iy + 0.5) / N * 2 * R;
      const e = bottomAt(b, app.spot.lat + dy / mPerLat, app.spot.lng + dx / mPerLng);
      const d = e ? app.levelValue - e.elev : null;
      ctx.fillStyle = d != null && d > 0 ? shade(d) : cs.getPropertyValue('--dt-none') || '#d9dee3';
      ctx.fillRect(ix * cell, iy * cell, cell + 0.6, cell + 0.6);
    }
    const px = (m: number) => (m / (2 * R)) * W, cx = W / 2;
    // the profile line (same direction as the chart above) with 30 / 50 / 100 m marks
    if (app.geo?.shoreFacing != null) {
      const a = (app.geo.shoreFacing * Math.PI) / 180, ex = Math.sin(a), ey = -Math.cos(a);
      ctx.strokeStyle = '#ff6a2b'; ctx.lineWidth = 2.5; ctx.setLineDash([6, 4]);
      ctx.beginPath(); ctx.moveTo(cx, cx); ctx.lineTo(cx + ex * px(150), cx + ey * px(150)); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = '#ff6a2b'; ctx.font = `600 ${Math.round(W / 26)}px system-ui, sans-serif`;
      // labels beside the line, 30 m on the other side so the close marks never overlap
      const nx = -ey, ny = ex;
      for (const m of [30, 50, 100]) {
        const x = cx + ex * px(m), y = cx + ey * px(m), side = m === 30 ? -1 : 1;
        ctx.beginPath(); ctx.arc(x, y, W / 90, 0, 7); ctx.fill();
        const tw = ctx.measureText(`${m} m`).width, lx = x + nx * side * W / 22 - (side < 0 ? tw : 0) * (nx < 0 ? 0 : 1) + (side > 0 && nx < 0 ? -tw : 0);
        ctx.fillText(`${m} m`, lx, y + ny * side * W / 22 + W / 70);
      }
    }
    // the spot
    ctx.fillStyle = '#ff6a2b'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cx, W / 45, 0, 7); ctx.fill(); ctx.stroke();
    // north + 50 m scale
    ctx.fillStyle = '#0b2a33'; ctx.font = `700 ${Math.round(W / 24)}px system-ui, sans-serif`; ctx.fillText('N ↑', W / 40, W / 16);
    ctx.fillRect(W - px(50) - W / 30, W - W / 22, px(50), 3);
    ctx.font = `600 ${Math.round(W / 30)}px system-ui, sans-serif`; ctx.fillText('50 m', W - px(50) - W / 30, W - W / 16);
  }, [app.bathy, app.spot, app.geo, app.levelValue, maxD]);
  if (!app.bathy) return null;
  return (
    <figure className="dt">
      <canvas ref={ref} width={640} height={640} className="dt-c" role="img" aria-label={t('p.topT')} />
      <figcaption className="small muted"><b>{t('p.topT')}</b> · {t('p.topB', { d: Math.round(Math.max(10, maxD)) })}</figcaption>
    </figure>
  );
}
