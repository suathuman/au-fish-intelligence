import { useEffect, useState } from 'react';
import { useI18n } from '../i18n';
import { adminOrders, getMe, isAdminMe, onMe, type AdminOrder } from '../services/community';
import { gearById } from '../data/gear';
import { fmtLong } from '../lib/time';

/** Developer only: gear orders to place at Decathlon. */
export default function AdminOrders() {
  const { t } = useI18n();
  const [, force] = useState(0);
  const [list, setList] = useState<AdminOrder[] | null>(null);
  useEffect(() => onMe(() => force((x) => x + 1)), []);
  useEffect(() => { if (getMe() && isAdminMe()) adminOrders().then(setList).catch(() => setList([])); }, [getMe()?.id]);
  if (!isAdminMe() || !list) return null;
  return (
    <section className="gs-set">
      <div className="gs-h"><b>{t('adm.orders', { n: list.length })}</b></div>
      {list.length === 0 ? <p className="small muted">{t('adm.none')}</p> : list.map((o) => (
        <div key={o.id} className="adm-o">
          <b>{o.address.name} · CHF {(o.total_rp / 100).toFixed(2)}</b>
          <span className="small muted">{fmtLong(o.created)} · {o.u_email ?? ''}</span>
          <span className="small">{o.address.street}, {o.address.zip} {o.address.city}{o.address.phone ? ` · ${o.address.phone}` : ''}</span>
          <ul className="small">{o.items.map((i) => <li key={i.id}>{i.qty} × {gearById(i.id)?.name ?? i.id}</li>)}</ul>
        </div>
      ))}
    </section>
  );
}
