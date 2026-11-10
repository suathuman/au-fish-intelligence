import { useEffect, useState } from 'react';
import { useApp } from '../hooks/useData';
import { useI18n } from '../i18n';
import { bestSpots, type Candidate } from '../fishing/bestSpots';
import type { MergedHour } from '../services/openmeteo';
import type { SpeciesId } from '../fishing/rules';
import { scoreLevel, compassKey, ten } from '../lib/ratings';
import { spKey } from './day';
import { IcNav } from './icons';
import { navUrl } from '../lib/nav';
import { distanceM } from '../services/spots';

const distTxt = (m: number) => (m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1)} km`);
let osmP: Promise<{ lat: number; lng: number; kind: 'pier' | 'fishing'; name?: string | null }[]> | null = null;
const loadOsm = () => (osmP ??= fetch('/meta/osm.json').then((r) => r.json()).then((j) => j.spots).catch(() => { osmP = null; return []; }));

/** Best shore positions on this lake for the chosen hour (derived: outline + depth map + forecast). */
export default function PotentialSpots({ hour, species }: { hour: MergedHour | null; species: SpeciesId }) {
  const app = useApp();
  const { t } = useI18n();
  const [list, setList] = useState<Candidate[] | null>(null);
  const lake = app.region?.lake;
  const anchors = [app.spot, ...app.spots.filter((s) => s.fav && s.id !== app.spot.id && distanceM(s.lat, s.lng, app.spot.lat, app.spot.lng) < 15000)];
  const key = `${lake?.gkz}|${anchors.map((s) => s.id).join()}|${hour?.t}|${species}|${app.bathy?.grids.length}|${app.levelValue}`;
  useEffect(() => {
    if (!lake || !hour) { setList([]); return; }
    setList(null);
    let live = true;
    const id = setTimeout(() => {
      loadOsm().then((osm) => {
        if (!live) return;
        const i = app.forecast.data?.hours.findIndex((h) => h.t === hour.t) ?? -1;
        const bsr = (bestSpots({
          poly: lake.poly, hour, prev3: i >= 3 ? app.forecast.data!.hours[i - 3].pressure : null, species, anchors,
          bathy: app.bathy, level: app.levelValue, waterTemp: app.waterTempAt(hour.t), osm, allowed: app.lakeInfo?.allowed, exclude: app.spots,
        })); setList(bsr);
      });
    }, 80);
    return () => { live = false; clearTimeout(id); };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  const go = (c: Candidate) => {
    const nm = c.name || (c.kind === 'pier' ? t('bs.pier') : t('bs.shore', { lake: lake?.name ?? '' }));
    const s = { id: `p-${Date.now().toString(36)}`, name: nm, lat: +c.lat.toFixed(6), lng: +c.lng.toFixed(6), cantonChecked: true };
    app.addSpot(s);
    app.selectSpot(s.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (!lake) return null;
  return (
    <section className="pn-sec">
      <div className="pn-h"><h2>{t('bs.title')}</h2><span className="pn-meta">{t(spKey(species))}</span></div>
      {list == null ? <p className="pn-legend">{t('pot.calc')}</p> : !list.length ? <p className="pn-legend">{t('bs.none')}</p> : (
        <ul className="pn-list">
          {list.map((c) => {
            const lvl = scoreLevel(c.score.score, c.score.blocked);
            const why = c.score.factors.filter((f) => ['waves', 'onshore', 'depth'].includes(f.key)).sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))[0];
            return (
              <li key={`${c.lat},${c.lng}`} className="pot-li">
                <button className="pn-row pot-row" onClick={() => go(c)} aria-label={t('pot.go')}>
                  <span className={`dot l-${lvl}`} />
                  <span className="pn-row-main">
                    <b>{c.name || (c.kind === 'pier' ? t('bs.pier') : t('bs.shoreShort'))}{c.depth != null ? ` · ${t('bs.depth', { d: c.depth.toFixed(0) })}` : ''}</b>
                    <span>{distTxt(c.distM)} · {t('bs.faces', { dir: c.facing != null ? t(compassKey(c.facing)) : '—' })}{why ? ` · ${t(why.label)}` : ''}</span>
                  </span>
                  <span className={`pn-badge b-${lvl}`}>{c.score.blocked ? '—' : ten(c.score.score)}</span>
                </button>
                <a className="nav-btn" href={navUrl(c.lat, c.lng)} target="_blank" rel="noreferrer" aria-label={t('nav.go')} title={t('nav.go')}><IcNav size={18} /></a>
              </li>
            );
          })}
        </ul>
      )}
      <p className="pn-legend">{t('bs.note')}</p>
    </section>
  );
}
