import { useEffect, useState } from 'react';
import { useI18n } from '../i18n';
import { adminOrders, getMe, isAdminMe, onMe, setOrderStatus, type AdminOrder } from '../services/community';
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
          <span className="adm-st">{(['new', 'ordered', 'shipped', 'cancelled'] as const).map((s) => (
            <button key={s} className={o.status === s ? 'on' : ''} onClick={async () => { await setOrderStatus(o.id, s).catch(() => undefined); setList(list.map((x) => (x.id === o.id ? { ...x, status: s } : x))); }}>{t(`adm.st.${s}` as never)}</button>
          ))}</span>
        </div>
      ))}
    </section>
  );
}
