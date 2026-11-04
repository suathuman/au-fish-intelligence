import { useState } from 'react';
import { useI18n } from '../i18n';
import type { TKey } from '../i18n/tr';
import { LEGAL_RULES, inClosedSeason } from '../fishing/rules';
import { spNameKey } from '../components/day';
import { FishPhoto, PHOTO_ID, useFishCredits } from '../components/fishPhoto';
import { IcChevron } from '../components/icons';

/** Angler catch 2024 in kg (Konkordat Zürichsee–Linthkanal–Walensee, Jahresbericht 2024). Felchen = "Felchenartige". */
const CATCH_2024: Record<string, { z: number; o: number }> = {
  Forelle: { z: 229, o: 87 }, Felchen: { z: 9857, o: 6290 }, Hecht: { z: 6648, o: 1921 }, Egli: { z: 8485, o: 568 },
};
const ORDER = ['Egli', 'Hecht', 'Zander', 'Felchen', 'Forelle', 'Seesaibling', 'Äsche'];
const dm = (s: string) => s.split('-').reverse().join('.');

export default function Guide() {
  const { t } = useI18n();
  const credits = useFishCredits();
  const [open, setOpen] = useState<string | null>('Egli');
  const rules = ORDER.map((n) => LEGAL_RULES.find((r) => r.species === n)!).filter(Boolean);
  const now = Date.now();

  return (
    <div className="pn">
      <div className="pn-h"><h2>{t('sg.title')}</h2>
        <select className="lake-sel" aria-label={t('sg.lake')} value="zurichsee" onChange={() => undefined}><option value="zurichsee">{t('sg.zurichsee')}</option></select>
      </div>
      <p className="pn-legend" style={{ marginTop: -4 }}>{t('sg.more')}</p>
      <ul className="pn-list guide">
        {rules.map((r) => {
          const id = PHOTO_ID[r.species];
          const closed = inClosedSeason(r, now);
          const isOpen = open === r.species;
          const k = (f: string) => `sg.${id}.${f}` as TKey;
          const c = credits[id];
          const status = r.protectedAllYear ? { cls: 'c-kotu', txt: t('leg.protected') } : closed && r.closed ? { cls: 'c-kotu', txt: t('leg.closed', { from: dm(r.closed.from), to: dm(r.closed.to) }) } : { cls: 'c-iyi', txt: t('leg.open') };
          return (
            <li key={r.species}>
              <button className="g-head" onClick={() => setOpen(isOpen ? null : r.species)} aria-expanded={isOpen}>
                <FishPhoto id={id} credits={credits} />
                <span className="g-name"><b>{t(spNameKey(r.species))}</b><span className={`chip ${status.cls}`}>{status.txt}</span></span>
                <IcChevron size={16} className={`g-chev ${isOpen ? 'up' : ''}`} />
              </button>
              {isOpen && (
                <div className="g-body">
                  {c && <img className="g-hero" src={`/fish/${c.file}`} alt={t(spNameKey(r.species))} loading="lazy" />}
                  <dl>
                    <dt>{t('sg.where')}</dt><dd>{t(k('where'))}</dd>
                    <dt>{t('sg.how')}</dt><dd>{t(k('how'))}</dd>
                    <dt>{t('sg.bait')}</dt><dd>{t(k('bait'))}</dd>
                    <dt>{t('sg.best')}</dt><dd>{t(k('best'))}</dd>
                    <dt>{t('sg.rules')}</dt>
                    <dd>{r.protectedAllYear ? t('leg.protected') : [r.minSizeCm ? t('leg.min', { cm: r.minSizeCm }) : null, r.closed ? t('leg.closed', { from: dm(r.closed.from), to: dm(r.closed.to) }) : null, r.dailyLimit ? t('leg.limit', { n: r.dailyLimit }) : t('leg.noLimit')].filter(Boolean).join(' · ')}</dd>
                  </dl>
                  {CATCH_2024[r.species] && <p className="small muted">{t('sg.catch', { z: CATCH_2024[r.species].z.toLocaleString('de-CH'), o: CATCH_2024[r.species].o.toLocaleString('de-CH') })}</p>}
                  {c && <p className="g-credit"><a href={c.source} target="_blank" rel="noreferrer">{t('sg.photo', { author: c.author || '—', licence: c.licence })}</a></p>}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <p className="pn-legend">{t('sg.general')} {t('sg.catchSrc')}</p>
    </div>
  );
}
