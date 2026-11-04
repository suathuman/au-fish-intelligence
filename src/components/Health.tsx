import { useEffect, useState } from 'react';
import { useApp } from '../hooks/useData';
import { useI18n } from '../i18n';
import type { Check } from '../services/validate';
import { fmtLong } from '../lib/time';

interface Server { checkedAt: string; ok: boolean; checks: Check[] }

/** Plausibility and freshness checks: on this device (live) and on the server (hourly). */
export function HealthLine() {
  const app = useApp();
  const { t } = useI18n();
  const bad = app.health.filter((c) => !c.ok);
  return <p className={`hl-line ${bad.length ? 'warn' : 'ok'}`}><i />{bad.length ? t('hl.warn', { n: bad.length }) : t('hl.ok', { n: app.health.length })}</p>;
}

export function HealthCard() {
  const app = useApp();
  const { t } = useI18n();
  const [srv, setSrv] = useState<Server | null>(null);
  const [srvErr, setSrvErr] = useState(false);
  useEffect(() => {
    fetch('/api/health').then((r) => (r.ok ? r.json() : Promise.reject(r.status))).then(setSrv).catch(() => setSrvErr(true));
  }, []);
  const row = (c: Check) => <li key={c.id} className={c.ok ? 'ok' : 'warn'}><span>{c.id}</span><code>{c.detail}</code></li>;
  return (
    <div className="hl-card">
      <HealthLine />
      <p className="small muted">{t('hl.what')}</p>
      <details><summary>{t('hl.device')}</summary><ul className="hl-list">{app.health.map(row)}</ul></details>
      <details>
        <summary>{t('hl.server')}{srv ? ` · ${fmtLong(Date.parse(srv.checkedAt))}` : ''}</summary>
        {srv ? <ul className="hl-list">{srv.checks.map(row)}</ul> : <p className="small muted">{srvErr ? t('hl.serverNA') : '…'}</p>}
      </details>
    </div>
  );
}
