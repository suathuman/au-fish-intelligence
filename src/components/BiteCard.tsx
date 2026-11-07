import { useApp } from '../hooks/useData';
import { useI18n } from '../i18n';
import { SPECIES_TR } from '../fishing/engine';
import type { SpeciesId } from '../fishing/rules';
import { advise, type Rated } from '../fishing/advice';
import { AnglerSheet, FreeSummary, PermitSwitch, effectivePermit, legalStatus } from './Angler';
import { useAngler } from '../lib/angler';
import { listRods } from '../services/rods';
import type { TKey } from '../i18n/tr';
import { useState } from 'react';
import { setForTech, lineTotal } from '../data/gear';
import { SetSheet, chf2 } from './GearShop';
import { sunTimes } from '../lib/sun';
import { fmtTime } from '../lib/time';
import { spKey, useLakeSpecies } from './day';

/** Tackle for one species at one hour: legal status and rig adapted to wind, depth, light and water temperature. */
export default function BiteCard({ t0, species }: { t0: number; species?: SpeciesId | null }) {
  const app = useApp();
  const { t } = useI18n();
  const f = app.forecast.data;
  const present = useLakeSpecies();
  const [shop, setShop] = useState(false);
  const [mine, setMine] = useState(false);
  const angler = useAngler();
  const h = f?.hours.find((x) => x.t === t0);
  if (!f || !h) return null;
  const ranked = present.map((sp) => app.scores[sp].find((x) => x.t === t0)).filter((x): x is NonNullable<typeof x> => !!x).sort((a, b) => b.score - a.score);
  if (!ranked.length) return null;
  const cur = ranked.find((r) => r.species === species) ?? ranked[0];
  const sun = sunTimes(t0, app.spot.lat, app.spot.lng);
  const isDark = !!(sun.sunrise && sun.sunset && (t0 < sun.sunrise - 30 * 60e3 || t0 > sun.sunset + 30 * 60e3));
  const isTwilight = !!(sun.sunrise && sun.sunset && Math.min(Math.abs(t0 - sun.sunrise), Math.abs(t0 - sun.sunset)) <= 90 * 60e3);
  const lake = app.lakeInfo;
  const permit = effectivePermit(lake);
  const rods = listRods();
  const res = advise({ species: cur.species, hour: h, isDark, isTwilight, depthNear: app.geo?.maxDepthNear ?? null, waterTemp: app.waterTempAt(t0) },
    { lakeId: lake?.id, freeAllowed: lake?.free.allowed, permit, methods: angler.methods, rods });
  const top = (a: Rated) => [...a.reasons].filter((x) => x.d > 0).sort((x, y) => y.d - x.d)[0] ?? null;
  const neg = (a: Rated) => [...a.reasons].filter((x) => x.d < 0).sort((x, y) => x.d - y.d)[0] ?? null;
  const fitCls = (n: number) => (n >= 70 ? 'c-iyi' : n >= 50 ? 'c-orta' : 'c-kotu');
  const legal = legalStatus(t, lake, lake?.rules.find((r) => r.species === SPECIES_TR[cur.species]), t0);
  const notFree = res.excluded.filter((e) => e.why === 'free'), unver = res.excluded.filter((e) => e.why === 'unverified');
  const head = (
    <div className="pn-h"><h2>{t('bite.tackleFor', { species: t(spKey(cur.species)) })}</h2><span className="pn-meta">{t('bite.at', { time: fmtTime(t0) })}</span></div>
  );
  const mineBtn = <><button className="linkbtn am-open" onClick={() => setMine(true)}>{t('am.open')}</button>{mine && <AnglerSheet onClose={() => setMine(false)} />}</>;
  if ('none' in res) {
    return (
      <section className="pn-sec" data-tour="tackle">
        {head}
        <div className="pn-list"><div className="bite-body">
          <div className="bite-legal"><span className={`chip ${legal.cls}`}>{legal.txt}</span></div>
          <PermitSwitch lake={lake} />
          <div className="alert alert-dikkat am-none">
            <p className="small"><b>{res.why === 'free' ? t('am.noneFree', { species: t(spKey(cur.species)), lake: lake?.name ?? '' }) : t('am.noneMethod', { species: t(spKey(cur.species)) })}</b></p>
            {res.why === 'free' && lake && <FreeSummary lake={lake} />}
            {res.why === 'free' && cur.species !== 'egli' && <p className="small">{t('am.tryEgli')}</p>}
            {res.why === 'free' && lake?.buyUrl && <a className="small" href={lake.buyUrl} target="_blank" rel="noreferrer">{t('am.buy', { lake: lake.name })}</a>}
          </div>
          {mineBtn}
        </div></div>
        <p className="pn-legend">{lake ? t('leg.noteLake', { lake: lake.name, stand: lake.stand }) : t('leg.lakeNoneCH')}</p>
      </section>
    );
  }
  const adv = res;
  const alts = adv.ranked.slice(1).filter((a) => a.fit >= 50).slice(0, 3);
  const weak = adv.ranked.slice(1).filter((a) => a.fit < 50);
  const myRod = adv.rodId ? rods.find((r) => r.id === adv.rodId) : null;

  return (
    <section className="pn-sec" data-tour="tackle">
      {head}
      <div className="pn-list">
        <div className="bite-body">
          <div className="bite-legal"><span className={`chip ${legal.cls}`}>{legal.txt}</span>{permit && <span className="chip am-chip">{permit === 'patent' ? t('am.withPatent') : t('am.withoutPatent')}</span>}</div>
          <PermitSwitch lake={lake} />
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
            <p className="small">{myRod ? t('am.yourRod', { rod: myRod.name }) : t('bite.rodGeneric', { range: `${adv.weightG[0]}–${adv.weightG[1]}` })}</p>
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
          {permit == null && <p className="small tk-free">{adv.natural === 'worm' ? t('tk.freeNatural') : t('tk.freeArtificial')}</p>}
          {permit === 'free' && lake && <div className="small tk-free"><b>{t('am.freeRulesHere', { lake: lake.name })}</b><FreeSummary lake={lake} /></div>}
          {(notFree.length > 0 || unver.length > 0) && (
            <details className="bite-why">
              <summary>{t('am.hidden', { n: notFree.length + unver.length })}</summary>
              {notFree.length > 0 && <p className="small">{t('am.hiddenFree')}: {notFree.map((e) => t(`tech.${e.tech.id}` as TKey)).join(', ')}</p>}
              {unver.length > 0 && <p className="small">{t('am.hiddenUnverified')}: {unver.map((e) => t(`tech.${e.tech.id}` as TKey)).join(', ')}</p>}
            </details>
          )}
          {mineBtn}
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
