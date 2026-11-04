import { useEffect, useState } from 'react';
import { useApp } from '../hooks/useData';
import { useI18n } from '../i18n';
import { findPotential, type Potential } from '../fishing/potential';
import { lakeOf } from '../fishing/lakes';
import { NOMINAL_BY_LAKE } from '../services/bathy';
import type { MergedHour } from '../services/openmeteo';
import type { SpeciesId } from '../fishing/rules';
import { scoreLevel } from '../lib/ratings';
import { spKey } from './day';
import { IcChevron } from './icons';

const distTxt = (m: number) => (m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1)} km`);

/** Promising shore spots around favourites (derived from bathymetry, computed after first paint). */
export default function PotentialSpots({ hour, species }: { hour: MergedHour | null; species: SpeciesId }) {
  const app = useApp();
  const { t } = useI18n();
  const [list, setList] = useState<Potential[] | null>(null);
  const favs = app.spots.filter((s) => s.fav);
  const key = `${favs.map((s) => s.id).join()}|${hour?.t}|${species}|${app.bathyState}`;
  useEffect(() => {
    if (!app.bathy || !hour || !favs.length) { setList([]); return; }
    setList(null);
    const id = setTimeout(() => {
      const lvl = (lat: number, lng: number) => { const l = lakeOf(lat, lng); return l?.id === app.lakeInfo?.id ? app.levelValue : NOMINAL_BY_LAKE[l?.id ?? 'zurichsee']; };
      const i = app.forecast.data?.hours.findIndex((h) => h.t === hour.t) ?? -1;
      setList(findPotential(app.bathy!, app.spots, lvl, hour, i >= 3 ? app.forecast.data!.hours[i - 3].pressure : null, species));
    }, 60);
    return () => clearTimeout(id);
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  const go = (p: Potential) => {
    const s = { id: `p-${Date.now().toString(36)}`, name: t('pot.name', { near: p.nearName }), lat: +p.lat.toFixed(6), lng: +p.lng.toFixed(6), cantonChecked: false };
    app.addSpot(s);
    app.selectSpot(s.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <section className="pn-sec">
      <div className="pn-h"><h2>{t('pot.title')}</h2><span className="pn-meta">{t(spKey(species))}</span></div>
      {!favs.length ? <p className="pn-legend">{t('pot.needFav')}</p> : list == null ? <p className="pn-legend">{t('pot.calc')}</p> : !list.length ? <p className="pn-legend">{t('pot.none')}</p> : (
        <ul className="pn-list">
          {list.map((p) => (
            <li key={`${p.lat},${p.lng}`}>
              <button className="pn-row pot-row" onClick={() => go(p)} aria-label={t('pot.go')}>
                <span className={`dot l-${scoreLevel(p.score.score, p.score.blocked)}`} />
                <span className="pn-row-main"><b>{t('pot.depth', { depth: p.depth.toFixed(0) })}</b><span>{t('pot.row', { near: p.nearName === app.spots[0]?.name ? t('spot.main') : p.nearName, d: distTxt(p.distM) })}</span></span>
                <IcChevron size={16} className="muted" />
                <span className={`pn-badge b-${scoreLevel(p.score.score, p.score.blocked)}`}>{p.score.blocked ? '—' : p.score.score}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="pn-legend">{t('pot.note')}</p>
    </section>
  );
}
