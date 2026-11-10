import { useApp } from '../hooks/useData';
import { useI18n } from '../i18n';
import { IcHeart, IcPin, IcMap } from './icons';

/** Spot picker: favourites first, then the rest; heart toggles the current spot as favourite. */
export default function SpotBar({ onMap, compact }: { onMap: () => void; compact?: boolean }) {
  const app = useApp();
  const { t } = useI18n();
  const name = (s: typeof app.spot) => (s.builtin ? t('spot.main') : s.name);
  const favs = app.spots.filter((s) => s.fav), rest = app.spots.filter((s) => !s.fav);
  return (
    <div className={`spotbar ${compact ? 'compact' : ''}`}>
      <div className="spotsel">
        <IcPin size={16} />
        <select value={app.spot.id} onChange={(e) => app.selectSpot(e.target.value)} aria-label={t('spot.select')}>
          {favs.length > 0 && <optgroup label={t('fav.title')}>{favs.map((s) => <option key={s.id} value={s.id}>{name(s)}</option>)}</optgroup>}
          {rest.length > 0 && <optgroup label={t('m.saved')}>{rest.map((s) => <option key={s.id} value={s.id}>{name(s)}</option>)}</optgroup>}
        </select>
        <button className={`heart ${app.spot.fav ? 'on' : ''}`} onClick={() => app.toggleFav(app.spot.id)} aria-label={app.spot.fav ? t('fav.remove') : t('fav.add')}>
          <IcHeart size={18} filled={!!app.spot.fav} />
        </button>
      </div>
      {compact
        ? <button className="icon-btn sb-map" onClick={onMap} aria-label={t('spot.fromMap')} title={t('spot.fromMap')}><IcMap size={20} /></button>
        : <button className="btn-ghost small" onClick={onMap}>{t('spot.fromMap')}</button>}
    </div>
  );
}
