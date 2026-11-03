import type { ReactNode } from 'react';
import { arrowRotationDeg } from '../lib/wind';
import { ageParts } from '../lib/time';
import type { SourceStatus } from '../services/fetcher';
import { useI18n } from '../i18n';

export type DataKind = 'MEASURED' | 'FORECAST' | 'MODELLED' | 'DERIVED' | 'HEURISTIC' | 'HISTORICAL' | 'UNAVAILABLE';

export function Tag({ kind }: { kind: DataKind }) {
  const { t } = useI18n();
  return <span className={`tag tag-${kind.toLowerCase()}`}>{t(`kind.${kind}`)}</span>;
}

export function Card({ title, kind, children, right }: { title: ReactNode; kind?: DataKind; children: ReactNode; right?: ReactNode }) {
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
  if (dir == null) return <span className="arrow-none" style={{ width: size, height: size }} />;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className="arrow" style={{ transform: `rotate(${arrowRotationDeg(dir)}deg)` }} aria-hidden="true">
      <path d="M12 3 L18.5 20 L12 15.8 L5.5 20 Z" fill="currentColor" />
    </svg>
  );
}

export function useAge() {
  const { t } = useI18n();
  return (ms: number) => { const a = ageParts(ms); return t(a.key, { n: a.n }); };
}

export function SourceLine({ name, status, fetchedAt }: { name: string; status: SourceStatus; fetchedAt: number | null; error?: string; data?: unknown }) {
  const { t } = useI18n();
  const age = useAge();
  const map = { live: 'src.live', cached: 'src.cached', error: 'src.error', loading: 'src.loading' } as const;
  return (
    <div className={`src src-${status}`}>
      <span className="dot" /> {name}: {t(map[status])}
      {fetchedAt && <span className="muted"> · {age(fetchedAt)}</span>}
    </div>
  );
}

export const fmt = (v: number | null | undefined, d = 0, unit = '') => (v == null || !Number.isFinite(v) ? '—' : `${v.toFixed(d)}${unit}`);
