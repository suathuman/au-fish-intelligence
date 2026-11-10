import { ten } from '../lib/ratings';
import { useI18n } from '../i18n';
import type { TKey } from '../i18n/tr';
import { useRigNow } from './RigGuide';
import { RigDrawing } from './Rigs';
import BaitArt from './BaitArt';
import { FishPhoto, useFishCredits } from './fishPhoto';
import { picksFor } from '../lib/baits';
import { spKey } from './day';
import { fmtTime, zurichParts } from '../lib/time';
import { IcChevron } from './icons';
import type { GuideView } from '../features/Fishing';
import type { RigId } from '../fishing/species';

/**
 * "Jetzt am besten": the three best fish + rig combinations for this hour as big picture cards, with the top baits
 * of the month for each fish. Same ranking as the Ratgeber (HEURISTIC). One tap opens the rig in the Ratgeber.
 */
export default function NowPicks({ onOpen, at, dayLabel }: { onOpen: (v: GuideView, rig?: RigId) => void; at?: number | null; dayLabel?: string }) {
  const { t } = useI18n();
  const credits = useFishCredits();
  const list = useRigNow(at, { knownRulesOnly: true }).slice(0, 3);
  const month = Number(zurichParts(at ?? Date.now()).date.slice(5, 7));
  if (!list.length) return null;
  return (
    <section className="np" aria-label={t('np.title')}>
      <div className="pn-h">
        <h2>{dayLabel ? t('np.day', { day: dayLabel, time: fmtTime(list[0]!.t) }) : list[0]!.later ? t('np.next', { time: fmtTime(list[0]!.t) }) : t('np.title')}</h2>
        <button className="pn-link" onClick={() => onOpen('rigs')}>{t('np.all')}<IcChevron size={14} /></button>
      </div>
      <div className="np-row">
        {list.map((x, i) => (
          <button key={x.sp + x.tech} className="np-card" onClick={() => onOpen('rigs', x.rig)}>
            <span className="np-img">
              <RigDrawing id={x.rig} big />
              <span className="np-rank">{i + 1}</span>
              <span className={`np-sc ${x.total >= 70 ? 'c-iyi' : x.total >= 55 ? 'c-orta' : 'c-kotu'}`}>{ten(x.total)}</span>
            </span>
            <span className="np-who">
              <FishPhoto id={x.sp} credits={credits} className="np-fish" />
              <span><b>{t(spKey(x.sp))}</b><small>{t(`tech.${x.tech}` as TKey)}</small></span>
            </span>
            <span className="np-baits">
              {picksFor(x.sp, month).slice(0, 3).map((k) => (
                <span key={k} className="np-bait"><BaitArt k={k} size={52} /><small>{t(`bb.k.${k}` as TKey)}</small></span>
              ))}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
