import { useState } from 'react';
import { useApp } from '../hooks/useData';
import { DICTS, useI18n } from '../i18n';
import { ALL_SPECIES, SPECIES_TR } from '../fishing/engine';
import { inClosedSeason, type SpeciesId } from '../fishing/rules';
import { advise } from '../fishing/advice';
import { RODS } from '../fishing/tackle';
import { sunTimes } from '../lib/sun';
import { fmtTime } from '../lib/time';
import { scoreLevel, scoreKey } from '../lib/ratings';
import { spKey, spNameKey, useLakeSpecies } from './day';
import { FishPhoto, useFishCredits } from './fishPhoto';

const dm = (s: string) => s.split('-').reverse().join('.');

/** "What's biting here?" — species ranked for one hour, legal status, and adapted tackle advice. */
export default function BiteCard({ t0 }: { t0: number }) {
  const app = useApp();
  const { t } = useI18n();
  const f = app.forecast.data;
  const [sel, setSel] = useState<SpeciesId | null>(null);
  const credits = useFishCredits();
  const present = useLakeSpecies();
  const h = f?.hours.find((x) => x.t === t0);
  if (!f || !h) return null;
  const ranked = present.map((sp) => app.scores[sp].find((x) => x.t === t0)).filter((x): x is NonNullable<typeof x> => !!x).sort((a, b) => b.score - a.score);
  if (!ranked.length) return null;
  const cur = ranked.find((r) => r.species === sel) ?? ranked[0];
  const sun = sunTimes(t0, app.spot.lat, app.spot.lng);
  const isDark = !!(sun.sunrise && sun.sunset && (t0 < sun.sunrise - 30 * 60e3 || t0 > sun.sunset + 30 * 60e3));
  const isTwilight = !!(sun.sunrise && sun.sunset && Math.min(Math.abs(t0 - sun.sunrise), Math.abs(t0 - sun.sunset)) <= 90 * 60e3);
  const adv = advise({ species: cur.species, hour: h, isDark, isTwilight, depthNear: app.geo?.maxDepthNear ?? null, waterTemp: app.waterTempAt(t0) });
  const rod = adv.rodId ? RODS.find((r) => r.id === adv.rodId) : null;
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
  const others = RULES.filter((r) => !ALL_SPECIES.map((s) => SPECIES_TR[s]).includes(r.species));

  return (
    <section className="pn-sec">
      <div className="pn-h"><h2>{t('bite.title')}</h2><span className="pn-meta">{t('bite.at', { time: fmtTime(t0) })}</span></div>
      <div className="pn-list">
        <div className="bite-sp">
          {ranked.map((r) => (
            <button key={r.species} className={`bite-b ${r.species === cur.species ? 'on' : ''}`} onClick={() => setSel(r.species)}>
              <FishPhoto id={r.species} credits={credits} className="sm" />
              <span className="n">{t(spKey(r.species))}</span>
              <span className={`s t-${scoreLevel(r.score, r.blocked)}`}>{r.blocked ? '—' : r.score}</span>
              <span className="l">{t(scoreKey(r.score, r.blocked))}</span>
            </button>
          ))}
        </div>
        <div className="bite-body">
          <div className="bite-legal"><span className={`chip ${legalText(SPECIES_TR[cur.species]).cls}`}>{legalText(SPECIES_TR[cur.species]).txt}</span></div>
          <div className="bite-rig">
            <b>{t(adv.techKey)}</b>
            <dl>
              <dt>{t('q.weight')}</dt><dd>{t('adv.weight', { lo: adv.weightG[0], hi: adv.weightG[1] })}</dd>
              <dt>{t('q.colour')}</dt><dd>{t(adv.colourKey)}</dd>
              <dt>{t('q.speed')}</dt><dd>{t(adv.speedKey)}</dd>
              <dt>{t('q.leader')}</dt><dd>{t(adv.leaderKey)}</dd>
            </dl>
            <p className="small muted">{t(`techS.${adv.techniqueId}` as Parameters<typeof t>[0])}</p>
            <p className="small">{rod ? t('bite.rodYours', { rod: rod.name }) : t('bite.rodGeneric', { range: `${adv.weightG[0]}–${adv.weightG[1]}` })}</p>
          </div>
          <details className="bite-why">
            <summary>{t('bite.why')}</summary>
            {adv.reasons.map((r) => <p key={r.key} className="small">{t(r.key, r.vars)}</p>)}
          </details>
        </div>
        <div className="bite-others">
          <span className="small muted">{t('bite.others')}</span>
          {others.map((r) => { const l = legalText(r.species); return <div key={r.species} className="row small"><span className="oth"><FishPhoto id={r.species} credits={credits} className="xs" />{`sp.${r.species}` in DICTS.tr ? t(spNameKey(r.species)) : r.label ?? r.species}</span><span className={`chip ${l.cls}`}>{l.txt}</span></div>; })}
        </div>
      </div>
      <p className="pn-legend">{lake ? t('leg.noteLake', { lake: lake.name, stand: lake.stand }) : t('leg.lakeNoneCH')}</p>
    </section>
  );
}
