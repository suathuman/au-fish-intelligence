import { useApp } from '../hooks/useData';
import { useI18n } from '../i18n';
import { SPECIES_TR } from '../fishing/engine';
import { inClosedSeason, type SpeciesId } from '../fishing/rules';
import { advise } from '../fishing/advice';
import { RODS } from '../fishing/tackle';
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
  const h = f?.hours.find((x) => x.t === t0);
  if (!f || !h) return null;
  const ranked = present.map((sp) => app.scores[sp].find((x) => x.t === t0)).filter((x): x is NonNullable<typeof x> => !!x).sort((a, b) => b.score - a.score);
  if (!ranked.length) return null;
  const cur = ranked.find((r) => r.species === species) ?? ranked[0];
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

  return (
    <section className="pn-sec">
      <div className="pn-h"><h2>{t('bite.tackleFor', { species: t(spKey(cur.species)) })}</h2><span className="pn-meta">{t('bite.at', { time: fmtTime(t0) })}</span></div>
      <div className="pn-list">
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
      </div>
      <p className="pn-legend">{lake ? t('leg.noteLake', { lake: lake.name, stand: lake.stand }) : t('leg.lakeNoneCH')}</p>
    </section>
  );
}
