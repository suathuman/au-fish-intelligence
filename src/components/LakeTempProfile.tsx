import { useEffect, useState } from 'react';
import { useApp } from '../hooks/useData';
import { useI18n } from '../i18n';
import { loadSource, type Loaded } from '../services/fetcher';
import { parseProfile, thermocline, depthsInBand, type LakeProfile } from '../services/alplakes';
import { TEMP_PREF } from '../fishing/engine';
import { spKey } from './day';
import { fmtTime } from '../lib/time';
import type { SpeciesId } from '../fishing/rules';

/**
 * Water temperature from the surface to the bottom (Eawag Alplakes 3D model, MODELLED) at the model cell nearest the spot,
 * with the thermocline and the depth band each species likes. Only for lakes with a 3D model.
 */
export default function LakeTempProfile() {
  const app = useApp();
  const { t } = useI18n();
  const wm = app.region?.waterModel;
  const [st, setSt] = useState<Loaded<LakeProfile> | null>(null);
  const s = app.spot;
  useEffect(() => {
    if (!wm || wm.kind !== '3d') { setSt(null); return; }
    let live = true;
    loadSource(`prof-${s.id}`, `/api/lake?profile=1&lat=${s.lat.toFixed(4)}&lng=${s.lng.toFixed(4)}&model=${wm.model}&key=${wm.key}`,
      (j) => parseProfile((j as { raw: unknown }).raw), false, 1).then((r) => live && setSt(r)).catch(() => undefined);
    return () => { live = false; };
  }, [s.id, s.lat, s.lng, wm?.kind, wm && 'model' in wm ? wm.model : '', wm?.key]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!wm || wm.kind !== '3d') return <p className="small muted">{t('lp.no3d')}</p>;
  const p = st?.data;
  if (!p) return <p className="small muted">{st?.status === 'error' ? t('lp.err') : t('lp.loading')}</p>;

  const maxD = p.points[p.points.length - 1]!.depth;
  const temps = p.points.map((x) => x.temp);
  const lo = Math.floor(Math.min(...temps)) - 1, hi = Math.ceil(Math.max(...temps)) + 1;
  const W = 320, H = 220, L = 34, R = 10, T = 12, B = 26;
  const X = (v: number) => L + ((v - lo) / (hi - lo)) * (W - L - R);
  const Y = (d: number) => T + (d / maxD) * (H - T - B);
  const path = p.points.map((x, i) => `${i ? 'L' : 'M'}${X(x.temp).toFixed(1)},${Y(x.depth).toFixed(1)}`).join(' ');
  const tc = thermocline(p);
  const at = (d: number) => p.points.reduce((a, x) => (Math.abs(x.depth - d) < Math.abs(a.depth - d) ? x : a));
  const top = p.points[0]!, bottom = p.points[p.points.length - 1]!;
  const sp: SpeciesId = app.target !== 'all' ? app.target : 'egli';
  const [plo, phi] = TEMP_PREF[sp];
  const band = depthsInBand(p, plo, phi);
  const ticks = [0, Math.round(maxD / 4), Math.round(maxD / 2), Math.round((maxD * 3) / 4), Math.round(maxD)];

  return (
    <div className="lp">
      <svg viewBox={`0 0 ${W} ${H}`} className="lp-svg" role="img" aria-label={t('lp.aria', { top: top.temp.toFixed(1), bottom: bottom.temp.toFixed(1), d: bottom.depth.toFixed(0) })}>
        {/* species band */}
        {plo < hi && phi > lo && <rect x={X(Math.max(plo, lo))} y={T} width={X(Math.min(phi, hi)) - X(Math.max(plo, lo))} height={H - T - B} className="lp-band" />}
        {ticks.map((d) => <g key={d}><line x1={L} x2={W - R} y1={Y(d)} y2={Y(d)} className="lp-grid" /><text x={L - 6} y={Y(d) + 4} className="lp-ax" textAnchor="end">{d}</text></g>)}
        {[lo + 1, Math.round((lo + hi) / 2), hi - 1].map((v) => <text key={v} x={X(v)} y={H - 8} className="lp-ax" textAnchor="middle">{v}°</text>)}
        {tc && <line x1={L} x2={W - R} y1={Y(tc.depth)} y2={Y(tc.depth)} className="lp-tc" />}
        <path d={path} className="lp-line" />
      </svg>
      <p className="small">{t('lp.sum', { top: top.temp.toFixed(1), mid: at(Math.min(10, maxD)).temp.toFixed(1), midD: Math.round(at(Math.min(10, maxD)).depth), bottom: bottom.temp.toFixed(1), d: bottom.depth.toFixed(0) })}</p>
      <p className="small">{tc ? t('lp.tc', { d: tc.depth.toFixed(0) }) : t('lp.mixed')}</p>
      <p className="small"><b>{t(spKey(sp))}</b> · {t('lp.pref', { lo: plo, hi: phi })} {band.length ? t('lp.band', { r: band.map(([a, b]) => `${Math.round(a)}–${Math.round(b)} m`).join(', ') }) : t('lp.noBand')}</p>
      <p className="note">{t('lp.note', { time: fmtTime(p.t) })}</p>
    </div>
  );
}
