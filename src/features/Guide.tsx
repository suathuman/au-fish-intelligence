import { ruleOf } from '../fishing/rules';
import { useEffect, useState } from 'react';
import { useI18n, hasKey } from '../i18n';
import type { TKey } from '../i18n/tr';
import { inClosedSeason, type LegalRule } from '../fishing/rules';
import { LAKES, lakeById, type LakeId } from '../fishing/lakes';
import { speciesForRig, speciesInLake } from '../fishing/species';
import { PRESENCE } from '../fishing/lakes';
import { useApp } from '../hooks/useData';
import { spNameKey } from '../components/day';
import { FishPhoto, artSrc, useArt, useFishCredits } from '../components/fishPhoto';
import { RigDrawing } from '../components/Rigs';
import { Knots, RigList, RigNow } from '../components/RigGuide';
import { IcChevron } from '../components/icons';

/** Angler catch 2024 in kg (Konkordat Zürichsee–Linthkanal–Walensee, Jahresbericht 2024). Felchen = "Felchenartige". */
const CATCH_2024: Record<string, { z: number; o: number }> = {
  Forelle: { z: 229, o: 87 }, Felchen: { z: 9857, o: 6290 }, Hecht: { z: 6648, o: 1921 }, Egli: { z: 8485, o: 568 },
};
const dm = (s: string) => s.split('-').reverse().join('.');

export default function Guide({ only, startRig }: { only?: 'fish' | 'rigs' | 'knots'; startRig?: string | null } = {}) {
  const { t } = useI18n();
  const credits = useFishCredits();
  const art = useArt();
  const app = useApp();
  const [tabS, setTab] = useState<'fish' | 'rigs' | 'knots'>('fish');
  const tab = only ?? tabS;
  const [open, setOpen] = useState<string | null>(startRig ?? null);
  useEffect(() => { if (startRig) { setOpen(startRig); setTimeout(() => document.getElementById(`rig-${startRig}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80); } }, [startRig]);
  const [lakeId, setLakeId] = useState<LakeId>(app.lakeInfo?.id ?? 'zurichsee');
  const lake = lakeById(lakeId);
  const { list, verified, minor } = speciesInLake(lakeId);
  const pr = PRESENCE[lakeId];
  const sorted = [...LAKES].sort((a, b) => a.name.localeCompare(b.name, 'de'));
  const now = Date.now();
  const has = (k: string) => hasKey(k);

  const ruleText = (r: LegalRule | undefined) => {
    if (!r) return t('sg.noRule');
    if (r.protectedAllYear) return t('leg.protected');
    return [r.minSizeCm ? t('leg.min', { cm: r.minSizeCm }) : null, r.closed ? t('leg.closed', { from: dm(r.closed.from), to: dm(r.closed.to) }) : null,
      r.dailyLimit ? t('leg.limit', { n: r.dailyLimit }) : lake.limitsStated ? t('leg.noLimit') : t('leg.limitNA')].filter(Boolean).join(' · ');
  };
  const status = (r: LegalRule | undefined) => {
    if (!r) return null;
    if (r.protectedAllYear) return { cls: 'c-kotu', txt: t('leg.protected') };
    if (r.closed && inClosedSeason(r, now)) return { cls: 'c-kotu', txt: t('leg.closed', { from: dm(r.closed.from), to: dm(r.closed.to) }) };
    return { cls: 'c-iyi', txt: t('leg.open') };
  };

  return (
    <div className="pn">
      <div className="g-bar">
        {!only && <div className="seg seg-sm">
          <button className={tab === 'fish' ? 'on' : ''} onClick={() => setTab('fish')}>{t('sg.fish')}</button>
          <button className={tab === 'rigs' ? 'on' : ''} onClick={() => setTab('rigs')}>{t('sg.tackle')}</button>
          <button className={tab === 'knots' ? 'on' : ''} onClick={() => setTab('knots')}>{t('kn.tab')}</button>
        </div>}
        {tab !== 'knots' && <select className="lake-sel" aria-label={t('sg.lake')} value={lakeId} onChange={(e) => setLakeId(e.target.value as LakeId)}>{sorted.map((l) => <option key={l.id} value={l.id}>{l.name}{l.id.startsWith('bodensee') ? ` – ${l.part.split(' ')[0]}` : ''}</option>)}</select>}
      </div>

      {tab === 'fish' && (
        <>
          {verified && pr ? <p className="pn-legend" style={{ marginTop: -6 }}>{t('sg.presentSrc', { n: list.length, title: pr.source.title, year: pr.source.year })}</p>
            : <p className="alert alert-dikkat small">{t('sg.presentNA')}</p>}
          <ul className="pn-list guide">
            {list.map((sp) => {
              const r = ruleOf(lake.rules, sp.rule);
              const st = status(r);
              const isOpen = open === sp.id;
              const c = credits[sp.id];
              return (
                <li key={sp.id}>
                  <button className="g-head" onClick={() => setOpen(isOpen ? null : sp.id)} aria-expanded={isOpen}>
                    <FishPhoto id={sp.id} credits={credits} />
                    <span className="g-name"><b>{t(spNameKey(sp.rule))}</b><i>{sp.latin}</i>{st && <span className={`chip ${st.cls}`}>{st.txt}</span>}{sp.status === 'listed' && <span className="chip c-dikkat">{t('sg.notCaught')}</span>}</span>
                    <IcChevron size={16} className={`g-chev ${isOpen ? 'up' : ''}`} />
                  </button>
                  {isOpen && (
                    <div className="g-body">
                      {(artSrc(art, 'fish', sp.id) ?? (c && `/fish/${c.file}`)) && <img className={`g-hero ${artSrc(art, 'fish', sp.id) ? 'art' : ''}`} src={artSrc(art, 'fish', sp.id) ?? `/fish/${c!.file}`} alt={t(spNameKey(sp.rule))} loading="lazy" />}
                      <dl>
                        <dt>{t('sg.where')}</dt><dd>{t(`sg.${sp.id}.where` as TKey)}</dd>
                        <dt>{t('sg.how')}</dt><dd>{t(`sg.${sp.id}.how` as TKey)}</dd>
                        {has(`sg.${sp.id}.bait`) && <><dt>{t('sg.bait')}</dt><dd>{t(`sg.${sp.id}.bait` as TKey)}</dd></>}
                        <dt>{t('sg.best')}</dt><dd>{t(`sg.${sp.id}.best` as TKey)}</dd>
                        <dt>{lake.name}</dt><dd>{ruleText(r)}{r?.conflict ? ` · ${t('lr.conflict')}` : ''}</dd>
                      </dl>
                      {sp.rigs.length > 0 && (
                        <div className="g-rigs">
                          {sp.rigs.map((rg) => <button key={rg} className="g-rig" onClick={() => { setTab('rigs'); setOpen(rg); }}><RigDrawing id={rg} /><span>{t(`rig.${rg}.name` as TKey)}</span></button>)}
                        </div>
                      )}
                      {lakeId === 'zurichsee' && CATCH_2024[sp.rule] && <p className="small muted">{t('sg.catch', { z: CATCH_2024[sp.rule].z.toLocaleString('de-CH'), o: CATCH_2024[sp.rule].o.toLocaleString('de-CH') })}</p>}
                      {artSrc(art, 'fish', sp.id) && <p className="g-credit">{t('sg.art')}</p>}
                      {c && <p className="g-credit"><a href={c.source} target="_blank" rel="noreferrer">{artSrc(art, 'fish', sp.id) ? `${t('sg.realPhoto')} · ` : ''}{t('sg.photo', { author: c.author || '—', licence: c.licence })}</a></p>}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          {minor.length > 0 && <p className="pn-legend">{t('sg.minor', { list: minor.join(', ') })}</p>}
        </>
      )}

      {tab === 'rigs' && (
        <>
          {lakeId === app.lakeInfo?.id && <RigNow onOpen={(rg) => { setOpen(rg); setTimeout(() => document.getElementById(`rig-${rg}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50); }} />}
          {/* every rig is shown; rigs without a target fish in this lake come last, marked */}
          <RigList open={open} setOpen={setOpen} who={(rg) => { const w = speciesForRig(rg, lakeId); return w.length ? w : speciesForRig(rg, null); }} notHere={(rg) => !speciesForRig(rg, lakeId).length} />
        </>
      )}
      {tab === 'knots' && <Knots />}

      <p className="pn-legend">{t('sg.rulesFrom', { lake: lake.name, stand: lake.stand, path: `${t('tab.fish')} › ${t('mo.rules')}` })}</p>
      <p className="pn-legend">{t('sg.general')} {lakeId === 'zurichsee' ? t('sg.catchSrc') : ''}</p>
    </div>
  );
}
