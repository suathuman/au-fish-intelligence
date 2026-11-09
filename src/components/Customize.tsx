import { useI18n } from '../i18n';
import type { TKey } from '../i18n/tr';
import { useApp } from '../hooks/useData';
import { badges } from '../lib/badges';
import { BLOCKS, SLOTS, START_TABS, moveBlock, resetCustom, setCustom, toggle, useCustom, isCustomised, type BlockId } from '../lib/custom';
import { RIGS } from '../fishing/species';
import { RigDrawing } from './Rigs';
import { IcChevron } from './icons';

const START_KEY = { panel: 'tab.panel', tahmin: 'tab.forecast', balik: 'tab.fish', harita: 'tab.map' } as const;

/** "Mein Bisszyt": the few parts the angler shapes himself. Score, warnings and rules stay the same for everyone. */
export default function Customize() {
  const { t } = useI18n();
  const c = useCustom();
  const app = useApp();
  const earned = badges(app.catches).filter((b) => b.got);
  // same words as the headings on the panel, so every block is easy to recognise
  const HEAD: Partial<Record<BlockId, TKey>> = { target: 'ta.compare', depth: 'd.depth', temp: 'lp.title', hourly: 'd.hourly', spots: 'bs.title' };
  const blk = (id: BlockId) => t(HEAD[id] ?? (`cu.b.${id}` as TKey));
  return (
    <div className="cu">
      <p className="small">{t('cu.intro')}</p>

      <section className="cu-sec">
        <h3>{t('cu.panelT')}</h3>
        <p className="small muted">{t('cu.panelB')}</p>
        <ul className="cu-blocks">
          {c.order.map((id, i) => {
            const off = c.hidden.includes(id);
            return (
              <li key={id} className={off ? 'off' : ''}>
                <label className="cu-chk"><input type="checkbox" checked={!off} onChange={() => setCustom({ hidden: toggle(c.hidden, id) })} /> <span>{blk(id)}</span></label>
                <span className="cu-mv">
                  <button className="icon-btn" disabled={i === 0} onClick={() => setCustom({ order: moveBlock(c.order, id, -1) })} aria-label={t('cu.up', { what: blk(id) })}><IcChevron size={16} className="g-chev up" /></button>
                  <button className="icon-btn" disabled={i === BLOCKS.length - 1} onClick={() => setCustom({ order: moveBlock(c.order, id, 1) })} aria-label={t('cu.down', { what: blk(id) })}><IcChevron size={16} className="g-chev" /></button>
                </span>
              </li>
            );
          })}
        </ul>
        <p className="small muted">{t('cu.fixed')}</p>
      </section>

      <section className="cu-sec">
        <h3>{t('cu.winT')}</h3>
        <p className="small muted">{t('cu.winB')}</p>
        <div className="cu-chips">
          {SLOTS.map((s) => <button key={s} className={`chip ${c.win.includes(s) ? 'on' : ''}`} aria-pressed={c.win.includes(s)} onClick={() => setCustom({ win: toggle(c.win, s) })}>{t(`cu.w${s}` as TKey)}</button>)}
        </div>
      </section>

      <section className="cu-sec">
        <h3>{t('cu.kitT')}</h3>
        <p className="small muted">{t('cu.kitB')}</p>
        <div className="cu-kit">
          {RIGS.map((r) => (
            <button key={r} className={c.kit.includes(r) ? 'on' : ''} aria-pressed={c.kit.includes(r)} onClick={() => setCustom({ kit: toggle(c.kit, r) })}>
              <RigDrawing id={r} /><span>{t(`rig.${r}.name` as TKey)}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="cu-sec">
        <h3>{t('cu.startT')}</h3>
        <div className="seg seg-sm cu-start">
          {START_TABS.map((s) => <button key={s} className={c.start === s ? 'on' : ''} onClick={() => setCustom({ start: s })}>{t(START_KEY[s])}</button>)}
        </div>
      </section>

      <section className="cu-sec">
        <h3>{t('cu.badgeT')}</h3>
        {earned.length ? (
          <div className="cu-chips">
            <button className={`chip ${!c.badge ? 'on' : ''}`} onClick={() => setCustom({ badge: null })}>{t('cu.badgeNone')}</button>
            {earned.map((b) => <button key={b.id} className={`chip ${c.badge === b.id ? 'on' : ''}`} aria-pressed={c.badge === b.id} onClick={() => setCustom({ badge: b.id })}>★ {t(`bd.${b.id}` as TKey)}</button>)}
          </div>
        ) : <p className="small muted">{t('cu.badgeLocked')}</p>}
      </section>

      {isCustomised(c) && <button className="linkbtn" onClick={resetCustom}>{t('cu.reset')}</button>}
      <p className="note">{t('cu.local')}</p>
    </div>
  );
}
