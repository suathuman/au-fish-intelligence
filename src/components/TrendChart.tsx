import { useMemo, useRef, useState } from 'react';
import type { MergedHour } from '../services/openmeteo';
import { useI18n } from '../i18n';
import { fmtTime, fmtWeekdayShort, zurichParts } from '../lib/time';

/**
 * Next 72 hours as two small charts on one time axis (never a dual y-axis):
 * pressure (hPa) — a falling line before a front is visible at a glance — and wind + gusts (km/h).
 * Tap or drag to read the exact values of an hour.
 */
const W = 360, PADL = 34, PADR = 8, HP = 70, HW = 86;

export default function TrendChart({ hours }: { hours: MergedHour[] }) {
  const { t } = useI18n();
  const hs = useMemo(() => hours.filter((h) => h.t >= Date.now() - 3600e3).slice(0, 72), [hours]);
  const [i, setI] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  if (hs.length < 6) return null;
  const n = hs.length;
  const x = (k: number) => PADL + (k / (n - 1)) * (W - PADL - PADR);

  const pr = hs.map((h) => h.pressure);
  const pv = pr.filter((v): v is number => v != null);
  const pMin = Math.floor(Math.min(...pv) - 1), pMax = Math.ceil(Math.max(...pv) + 1);
  const yp = (v: number) => 8 + (1 - (v - pMin) / Math.max(1, pMax - pMin)) * (HP - 16);

  const wv = hs.flatMap((h) => [h.windSpeed, h.windGust]).filter((v): v is number => v != null);
  const wMax = Math.max(20, Math.ceil(Math.max(...wv, 0) / 10) * 10);
  const yw = (v: number) => 8 + (1 - v / wMax) * (HW - 16);

  const path = (vals: (number | null)[], y: (v: number) => number) => {
    let d = '', pen = false;
    vals.forEach((v, k) => { if (v == null) { pen = false; return; } d += `${pen ? 'L' : 'M'}${x(k).toFixed(1)},${y(v).toFixed(1)}`; pen = true; });
    return d;
  };
  // day boundaries (local midnight) with weekday labels
  const days = hs.map((h, k) => ({ k, p: zurichParts(h.t) })).filter((d) => d.p.hour === 0);

  const pick = (clientX: number) => {
    const r = svgRef.current?.getBoundingClientRect();
    if (!r) return;
    const px = ((clientX - r.left) / r.width) * W;
    setI(Math.max(0, Math.min(n - 1, Math.round(((px - PADL) / (W - PADL - PADR)) * (n - 1)))));
  };
  const cur = i != null ? hs[i] : null;
  const gridW = [0, wMax / 2, wMax];

  return (
    <div className="trend">
      <div className="trend-read" aria-live="polite">
        {cur ? <>
          <b>{fmtWeekdayShort(cur.t)} {fmtTime(cur.t)}</b>
          <span>{t('q.pressure')} {cur.pressure != null ? `${cur.pressure.toFixed(0)} hPa` : '—'}</span>
          <span>{t('q.wind')} {cur.windSpeed != null ? cur.windSpeed.toFixed(0) : '—'}</span>
          <span>{t('q.gust')} {cur.windGust != null ? cur.windGust.toFixed(0) : '—'} {t('u.kmh')}</span>
        </> : <span className="muted">{t('tr.hint')}</span>}
      </div>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${HP + HW + 22}`} className="trend-svg" role="img" aria-label={t('tr.title')}
        onPointerDown={(e) => { (e.target as Element).setPointerCapture?.(e.pointerId); pick(e.clientX); }}
        onPointerMove={(e) => { if (e.buttons || e.pointerType === 'mouse') pick(e.clientX); }}
        onPointerLeave={(e) => { if (e.pointerType === 'mouse') setI(null); }}>
        {/* pressure panel */}
        {[pMin, pMax].map((v) => <g key={v}><line x1={PADL} x2={W - PADR} y1={yp(v)} y2={yp(v)} className="tr-grid" /><text x={PADL - 4} y={yp(v) + 3} className="tr-ax" textAnchor="end">{v}</text></g>)}
        <path d={path(pr, yp)} className="tr-p" />
        {/* wind panel */}
        <g transform={`translate(0 ${HP})`}>
          {gridW.map((v) => <g key={v}><line x1={PADL} x2={W - PADR} y1={yw(v)} y2={yw(v)} className="tr-grid" /><text x={PADL - 4} y={yw(v) + 3} className="tr-ax" textAnchor="end">{v}</text></g>)}
          <path d={path(hs.map((h) => h.windGust), yw)} className="tr-g" />
          <path d={path(hs.map((h) => h.windSpeed), yw)} className="tr-w" />
        </g>
        {/* time axis */}
        {days.map((d) => <g key={d.k}><line x1={x(d.k)} x2={x(d.k)} y1={4} y2={HP + HW - 6} className="tr-day" /><text x={x(d.k) + 3} y={HP + HW + 12} className="tr-ax">{fmtWeekdayShort(hs[d.k].t)}</text></g>)}
        {cur && i != null && <g>
          <line x1={x(i)} x2={x(i)} y1={4} y2={HP + HW - 6} className="tr-x" />
          {cur.pressure != null && <circle cx={x(i)} cy={yp(cur.pressure)} r={4} className="tr-dot-p" />}
          {cur.windSpeed != null && <circle cx={x(i)} cy={HP + yw(cur.windSpeed)} r={4} className="tr-dot-w" />}
        </g>}
      </svg>
      <div className="trend-leg"><span><i className="lg-p" />{t('q.pressure')} (hPa)</span><span><i className="lg-w" />{t('q.wind')}</span><span><i className="lg-g" />{t('q.gust')} ({t('u.kmh')})</span></div>
    </div>
  );
}
