import { useEffect, useMemo, useState } from 'react';
import { useI18n } from '../i18n';
import type { TKey } from '../i18n/tr';
import { useApp } from '../hooks/useData';
import { baitOf, isBait, picksFor, rankBaits, type BaitId, type BaitRow } from '../lib/baits';
import { SPECIES_TR } from '../fishing/engine';
import { useLakeSpecies } from './day';
import { zurichParts } from '../lib/time';
import { lakeBaits, type LakeBaits } from '../services/community';
import { SPECIES } from '../fishing/species';
import { FishPhoto, useFishCredits } from './fishPhoto';
import BaitArt from './BaitArt';
import { spNameKey } from './day';

const photoId = (rule: string) => SPECIES.find((s) => s.rule === rule)?.id ?? rule;
type Src = 'now' | 'lake' | 'mine';

/**
 * "Beste Köder": per species the baits that really caught fish — at this lake (shared community catches) or in the
 * angler's own Fangbuch. Counts only; nothing is estimated. Empty until people log catches with a bait.
 */
export default function BestBaits({ initial = 'now' }: { initial?: Src } = {}) {
  const { t } = useI18n();
  const app = useApp();
  const credits = useFishCredits();
  const lake = app.lakeInfo?.name ?? '';
  const [src, setSrc] = useState<Src>(initial);
  const present = useLakeSpecies();
  const month = Number(zurichParts(Date.now()).date.slice(5, 7));
  const [data, setData] = useState<LakeBaits | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => { setData(null); if (lake) lakeBaits(lake).then(setData); }, [lake]);

  const lakeRows = useMemo<BaitRow[]>(() => rankBaits((data?.rows ?? []).flatMap((r) => (isBait(r.bait) ? Array.from({ length: Math.min(r.n, 500) }, () => ({ species: r.species, bait: r.bait as BaitId })) : []))), [data]);
  const mineRows = useMemo<BaitRow[]>(() => rankBaits(app.catches.map((c) => ({ species: c.species, bait: baitOf(c.bait, c.technique), count: c.count }))), [app.catches]);
  // expert picks: every fish of this lake, baits ranked for this month; real counts from the lake added where they exist
  const nowRows = useMemo<BaitRow[]>(() => present.map((sp) => {
    const name = SPECIES_TR[sp];
    const counted = lakeRows.find((r) => r.species === name);
    return { species: name, n: counted?.n ?? 0, baits: picksFor(sp, month).map((k) => ({ k, n: counted?.baits.find((b) => b.k === k)?.n ?? 0 })) };
  }), [present, month, lakeRows]);
  const rows = src === 'now' ? nowRows : src === 'lake' ? lakeRows : mineRows;
  const total = rows.reduce((a, r) => a + r.n, 0);

  return (
    <section className="bb">
      <div className="bb-head">
        <div className="utabs bb-src" role="tablist">
          <button role="tab" aria-selected={src === 'now'} className={src === 'now' ? 'on' : ''} onClick={() => setSrc('now')}>{t('bb.now')}</button>
          <button role="tab" aria-selected={src === 'lake'} className={src === 'lake' ? 'on' : ''} onClick={() => setSrc('lake')}>{lake ? t('bb.atLake', { lake }) : t('bb.area')}</button>
          <button role="tab" aria-selected={src === 'mine'} className={src === 'mine' ? 'on' : ''} onClick={() => setSrc('mine')}>{t('bb.mine')}</button>
        </div>
        {src === 'now' ? <p className="small muted">{t('bb.nowB')}</p> : total > 0 && <p className="small muted">{t('bb.count', { n: total })}</p>}
      </div>
      {src === 'lake' && !data && lake && <p className="small muted">{t('app.loading')}</p>}
      {rows.length === 0 && src !== 'now' && (src === 'mine' || data || !lake) && (
        <div className="bb-empty">
          <div className="bb-empty-art">{(['shad', 'spinner', 'worm'] as const).map((k) => <span key={k} className="bb-tile"><BaitArt k={k} /></span>)}</div>
          <b>{src === 'lake' ? t('bb.emptyLake') : t('bb.emptyMine')}</b>
          <p className="small muted">{t('bb.emptyB')}</p>
        </div>
      )}
      <ul className="bb-list">
        {rows.map((r) => {
          const all = open === r.species;
          const shown = all ? r.baits : r.baits.slice(0, 3);
          return (
            <li key={r.species} className="bb-sp">
              <div className="bb-sp-h">
                <div><h3>{t(spNameKey(r.species))}</h3><p className="small muted">{src === 'now' && !r.n ? t('bb.rule') : t(r.n === 1 ? 'bb.catch1' : 'bb.catches', { n: r.n })}</p></div>
                <FishPhoto id={photoId(r.species)} credits={credits} className="bb-fish" />
              </div>
              <div className="bb-tiles">
                {shown.map((b, i) => (
                  <div key={b.k} className="bb-tile" title={t(`bb.k.${b.k}` as TKey)}>
                    <span className="bb-rank">#{i + 1}</span>
                    <BaitArt k={b.k} />
                    <span className="bb-name">{t(`bb.k.${b.k}` as TKey)}</span>
                    {b.n > 0 && <span className="bb-n">{b.n}×</span>}
                  </div>
                ))}
                {r.baits.length > 3 && <button className="bb-more" onClick={() => setOpen(all ? null : r.species)}>{all ? t('bb.less') : t('bb.more', { n: r.baits.length - 3 })}</button>}
              </div>
            </li>
          );
        })}
      </ul>
      {rows.length > 0 && <p className="pn-legend">{src === 'now' ? t('bb.noteNow') : src === 'lake' ? t('bb.noteLake') : t('bb.noteMine')}</p>}
    </section>
  );
}
