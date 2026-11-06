import { useApp } from '../hooks/useData';
import { useI18n } from '../i18n';
import { SPECIES_TR } from '../fishing/engine';
import { inClosedSeason, type SpeciesId } from '../fishing/rules';
import { advise, type Rated } from '../fishing/advice';
import type { TKey } from '../i18n/tr';
import { useState } from 'react';
import { setForTech, lineTotal } from '../data/gear';
import { SetSheet, chf2 } from './GearShop';
import { sunTimes } from '../lib/sun';
import { fmtTime } from '../lib/time';
import { spKey, useLakeSpecies } from './day';

const dm = (s: string) => s.split('-').reverse().join('.');

/** Tackle for one species at one hour: legal status and rig adapted to wind, depth, light and water temperature. */
export default function BiteCard({ t0, species }: { t0: number; species?: SpeciesId | null }) {
  const app = useApp();
  const { t } = useI18n();
  const f = app.forecast.data;
  const present = useLakeSpecies();
  const [shop, setShop] = useState(false);
  const h = f?.hours.find((x) => x.t === t0);
  if (!f || !h) return null;
  const ranked = present.map((sp) => app.scores[sp].find((x) => x.t === t0)).filter((x): x is NonNullable<typeof x> => !!x).sort((a, b) => b.score - a.score);
  if (!ranked.length) return null;
  const cur = ranked.find((r) => r.species === species) ?? ranked[0];
  const sun = sunTimes(t0, app.spot.lat, app.spot.lng);
  const isDark = !!(sun.sunrise && sun.sunset && (t0 < sun.sunrise - 30 * 60e3 || t0 > sun.sunset + 30 * 60e3));
  const isTwilight = !!(sun.sunrise && sun.sunset && Math.min(Math.abs(t0 - sun.sunrise), Math.abs(t0 - sun.sunset)) <= 90 * 60e3);
  const adv = advise({ species: cur.species, hour: h, isDark, isTwilight, depthNear: app.geo?.maxDepthNear ?? null, waterTemp: app.waterTempAt(t0) });
  const alts = adv.ranked.slice(1).filter((a) => a.fit >= 50).slice(0, 3);
  const weak = adv.ranked.slice(1).filter((a) => a.fit < 50);
  const top = (a: Rated) => [...a.reasons].filter((x) => x.d > 0).sort((x, y) => y.d - x.d)[0] ?? null;
  const neg = (a: Rated) => [...a.reasons].filter((x) => x.d < 0).sort((x, y) => x.d - y.d)[0] ?? null;
  const fitCls = (n: number) => (n >= 70 ? 'c-iyi' : n >= 50 ? 'c-orta' : 'c-kotu');
  const lake = app.lakeInfo;
  const RULES = lake?.rules ?? [];
  const legal = (name: string) => RULES.find((r) => r.species === name);
  const legalText = (name: string) => {
    const r = legal(name);
    if (!r) return { cls: 'c-yok', txt: lake ? t('leg.unknown') : t('leg.lakeNone') };
    if (r.protectedAllYear) return { cls: 'c-kotu', txt: t('leg.protected') };
    if (inClosedSeason(r, t0) && r.closed) return { cls: 'c-kotu', txt: t('leg.closed', { from: dm(r.closed.from), to: dm(r.closed.to) }) };
    const parts = [t('leg.open')];
    if (r.minSizeCm) parts.push(t('leg.min', { cm: r.minSizeCm }));
    parts.push(r.dailyLimit ? t('leg.limit', { n: r.dailyLimit }) : lake?.limitsStated === false ? t('leg.limitNA') : t('leg.noLimit'));
    return { cls: 'c-iyi', txt: parts.join(', ') };
  };

  return (
    <section className="pn-sec" data-tour="tackle">
      <div className="pn-h"><h2>{t('bite.tackleFor', { species: t(spKey(cur.species)) })}</h2><span className="pn-meta">{t('bite.at', { time: fmtTime(t0) })}</span></div>
      <div className="pn-list">
        <div className="bite-body">
          <div className="bite-legal"><span className={`chip ${legalText(SPECIES_TR[cur.species]).cls}`}>{legalText(SPECIES_TR[cur.species]).txt}</span></div>
          {adv.fit < 45 && <p className="small tk-none">{t('tk.noneGood')}</p>}
          <div className="bite-rig">
            <div className="row"><b>{t(adv.techKey)}</b><span className={`chip ${fitCls(adv.fit)}`}>{t('tk.fit', { n: adv.fit })}</span></div>
            <dl>
              <dt>{t('q.weight')}</dt><dd>{t('adv.weight', { lo: adv.weightG[0], hi: adv.weightG[1] })}</dd>
              <dt>{t('q.colour')}</dt><dd>{t(adv.colourKey)}</dd>
              <dt>{t('q.speed')}</dt><dd>{t(adv.speedKey)}</dd>
              <dt>{t('q.leader')}</dt><dd>{t(adv.leaderKey)}</dd>
            </dl>
            <p className="small muted">{t(`techS.${adv.techniqueId}` as TKey)}</p>
            <p className="small muted">{t(`techR.${adv.techniqueId}` as TKey)}</p>
            <p className="small">{t('bite.rodGeneric', { range: `${adv.weightG[0]}–${adv.weightG[1]}` })}</p>
          </div>
          <details className="bite-why">
            <summary>{t('bite.why')}</summary>
            {adv.reasons.map((r) => <p key={r.key} className="small">{t(r.key, r.vars)}</p>)}
          </details>
          {alts.length > 0 && (
            <div className="tk-alt">
              <b className="small">{t('tk.alts')}</b>
              <ul>{alts.map((a) => <li key={a.tech.id}><span>{t(`tech.${a.tech.id}` as TKey)}</span><span className="muted small">{a.tech.weightG[0]}–{a.tech.weightG[1]} g</span><span className={`chip ${fitCls(a.fit)}`}>{a.fit}</span>{top(a) && <p className="small muted">{t(top(a)!.key, top(a)!.vars)}</p>}</li>)}</ul>
            </div>
          )}
          {weak.length > 0 && (
            <details className="bite-why">
              <summary>{t('tk.weak', { n: weak.length })}</summary>
              <ul className="tk-weak">{weak.map((a) => <li key={a.tech.id}><b className="small">{t(`tech.${a.tech.id}` as TKey)}</b> <span className="small muted">{neg(a) ? t(neg(a)!.key, neg(a)!.vars) : ''}</span></li>)}</ul>
            </details>
          )}
          {(() => { const st = setForTech(adv.techniqueId); return st ? <><button className="btn-ghost tk-shop" onClick={() => setShop(true)}>{t('shop.openSet', { v: chf2(lineTotal(st.items)) })}</button>{shop && <SetSheet set={st} onClose={() => setShop(false)} />}</> : null; })()}
          <p className="small tk-free">{adv.natural === 'worm' ? t('tk.freeNatural') : t('tk.freeArtificial')}</p>
          {lake && (lake.free.detail || lake.gear) && (
            <details className="bite-why">
              <summary>{t('tk.lakeGear', { lake: lake.name })}</summary>
              {lake.free.detail && <p className="small"><b>{t('lr.free')}:</b> {lake.free.detail}</p>}
              {lake.gear && <p className="small"><b>{t('lr.gear')}:</b> {lake.gear}</p>}
            </details>
          )}
        </div>
      </div>
      <p className="pn-legend">{lake ? t('leg.noteLake', { lake: lake.name, stand: lake.stand }) : t('leg.lakeNoneCH')}</p>
    </section>
  );
}
