import { useEffect, useMemo, useState } from 'react';
import { useI18n } from '../i18n';
import type { TKey } from '../i18n/tr';
import { useApp } from '../hooks/useData';
import { baitOf, isBait, rankBaits, type BaitId, type BaitRow } from '../lib/baits';
import { lakeBaits, type LakeBaits } from '../services/community';
import { SPECIES } from '../fishing/species';
import { FishPhoto, useFishCredits } from './fishPhoto';
import BaitArt from './BaitArt';
import { spNameKey } from './day';

const photoId = (rule: string) => SPECIES.find((s) => s.rule === rule)?.id ?? rule;
type Src = 'lake' | 'mine';

/**
 * "Beste Köder": per species the baits that really caught fish — at this lake (shared community catches) or in the
 * angler's own Fangbuch. Counts only; nothing is estimated. Empty until people log catches with a bait.
 */
export default function BestBaits() {
  const { t } = useI18n();
  const app = useApp();
  const credits = useFishCredits();
  const lake = app.lakeInfo?.name ?? '';
  const [src, setSrc] = useState<Src>('lake');
  const [data, setData] = useState<LakeBaits | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => { setData(null); if (lake) lakeBaits(lake).then(setData); }, [lake]);

  const lakeRows = useMemo<BaitRow[]>(() => rankBaits((data?.rows ?? []).flatMap((r) => (isBait(r.bait) ? Array.from({ length: Math.min(r.n, 500) }, () => ({ species: r.species, bait: r.bait as BaitId })) : []))), [data]);
  const mineRows = useMemo<BaitRow[]>(() => rankBaits(app.catches.map((c) => ({ species: c.species, bait: baitOf(c.bait, c.technique), count: c.count }))), [app.catches]);
  const rows = src === 'lake' ? lakeRows : mineRows;
  const total = rows.reduce((a, r) => a + r.n, 0);

  return (
    <section className="bb">
      <div className="bb-head">
        <div className="utabs bb-src" role="tablist">
          <button role="tab" aria-selected={src === 'lake'} className={src === 'lake' ? 'on' : ''} onClick={() => setSrc('lake')}>{lake ? t('bb.atLake', { lake }) : t('bb.area')}</button>
          <button role="tab" aria-selected={src === 'mine'} className={src === 'mine' ? 'on' : ''} onClick={() => setSrc('mine')}>{t('bb.mine')}</button>
        </div>
        {total > 0 && <p className="small muted">{t('bb.count', { n: total })}</p>}
      </div>
      {src === 'lake' && !data && lake && <p className="small muted">{t('app.loading')}</p>}
      {rows.length === 0 && (src === 'mine' || data || !lake) && (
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
                <div><h3>{t(spNameKey(r.species))}</h3><p className="small muted">{t(r.n === 1 ? 'bb.catch1' : 'bb.catches', { n: r.n })}</p></div>
                <FishPhoto id={photoId(r.species)} credits={credits} className="bb-fish" />
              </div>
              <div className="bb-tiles">
                {shown.map((b, i) => (
                  <div key={b.k} className="bb-tile" title={t(`bb.k.${b.k}` as TKey)}>
                    <span className="bb-rank">#{i + 1}</span>
                    <BaitArt k={b.k} />
                    <span className="bb-name">{t(`bb.k.${b.k}` as TKey)}</span>
                    <span className="bb-n">{b.n}×</span>
                  </div>
                ))}
                {r.baits.length > 3 && <button className="bb-more" onClick={() => setOpen(all ? null : r.species)}>{all ? t('bb.less') : t('bb.more', { n: r.baits.length - 3 })}</button>}
              </div>
            </li>
          );
        })}
      </ul>
      {rows.length > 0 && <p className="pn-legend">{src === 'lake' ? t('bb.noteLake') : t('bb.noteMine')}</p>}
    </section>
  );
}
