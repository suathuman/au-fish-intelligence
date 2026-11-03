import type { ReactNode } from 'react';
import { arrowRotationDeg, compassShort } from '../lib/wind';
import { ageTr } from '../lib/time';
import type { SourceStatus } from '../services/fetcher';

export type DataKind = 'MEASURED' | 'FORECAST' | 'MODELLED' | 'DERIVED' | 'HEURISTIC' | 'HISTORICAL' | 'UNAVAILABLE';
const KIND_TR: Record<DataKind, string> = {
  MEASURED: 'Ölçüm', FORECAST: 'Tahmin', MODELLED: 'Model', DERIVED: 'Hesaplanan',
  HEURISTIC: 'Sezgisel', HISTORICAL: 'Geçmiş', UNAVAILABLE: 'Veri yok',
};

export const Tag = ({ kind }: { kind: DataKind }) => <span className={`tag tag-${kind.toLowerCase()}`}>{KIND_TR[kind]}</span>;

export function Card({ title, kind, children, right }: { title: string; kind?: DataKind; children: ReactNode; right?: ReactNode }) {
  return (
    <section className="card">
      <header className="card-h">
        <h2>{title}</h2>
        <div className="card-r">{right}{kind && <Tag kind={kind} />}</div>
      </header>
      {children}
    </section>
  );
}

export function WindArrow({ dir, size = 22 }: { dir: number | null; size?: number }) {
  if (dir == null) return <span className="muted">—</span>;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{ transform: `rotate(${arrowRotationDeg(dir)}deg)` }} aria-label={`Rüzgar ${compassShort(dir)} yönünden`}>
      <path d="M12 2 L18 20 L12 16 L6 20 Z" fill="currentColor" />
    </svg>
  );
}

export function SourceLine({ name, status, fetchedAt, error }: { name: string; status: SourceStatus; fetchedAt: number | null; error?: string }) {
  const map: Record<SourceStatus, string> = { live: 'güncel', cached: 'önbellek', error: 'hata', loading: 'yükleniyor' };
  return (
    <div className={`src src-${status}`}>
      <span className="dot" /> {name}: {map[status]}
      {fetchedAt && <span className="muted"> · {ageTr(fetchedAt)}</span>}
      {error && status !== 'live' && <span className="muted"> · {error}</span>}
    </div>
  );
}

export const fmt = (v: number | null | undefined, d = 0, unit = '') => (v == null || !Number.isFinite(v) ? '—' : `${v.toFixed(d)}${unit}`);
