import { useApp } from '../hooks/useData';
import { useI18n } from '../i18n';
import { IcPin } from './icons';

export default function SpotBar({ onMap }: { onMap: () => void }) {
  const app = useApp();
  const { t } = useI18n();
  return (
    <div className="spotbar">
      <div className="spotsel">
        <IcPin size={16} />
        <select value={app.spot.id} onChange={(e) => app.selectSpot(e.target.value)} aria-label={t('spot.select')}>
          {app.spots.map((s) => <option key={s.id} value={s.id}>{s.builtin ? t('spot.main') : s.name}</option>)}
        </select>
      </div>
      <button className="btn-ghost small" onClick={onMap}>{t('spot.fromMap')}</button>
    </div>
  );
}
