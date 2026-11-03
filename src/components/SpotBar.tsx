import { useApp } from '../hooks/useData';

export default function SpotBar({ onMap }: { onMap: () => void }) {
  const app = useApp();
  return (
    <div className="spotbar">
      <select value={app.spot.id} onChange={(e) => app.selectSpot(e.target.value)} aria-label="Nokta seç">
        {app.spots.map((s) => <option key={s.id} value={s.id}>{s.builtin ? '★ ' : ''}{s.name}</option>)}
      </select>
      <button className="btn-ghost small" onClick={onMap}>＋ Haritadan seç</button>
    </div>
  );
}
