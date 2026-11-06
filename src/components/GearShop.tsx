import { useEffect, useState } from 'react';
import { useI18n } from '../i18n';
import type { TKey } from '../i18n/tr';
import GearArt from './GearArt';
import { IcClose } from './icons';
import { communityConfig, getMe, onMe, placeOrder, wallet, type Address } from '../services/community';
import { GEAR, PRICES_AS_OF, SETS, SHOP_MIN_CHF, decathlonSearch, gearById, lineTotal, type GearSet } from '../data/gear';

const KEY = 'aufish:cart';
const EVT = 'aufish-cart';
type Cart = Record<string, number>;
const readCart = (): Cart => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') as Cart; } catch { return {}; } };
let cart: Cart = readCart();
const saveCart = (c: Cart) => { cart = c; try { localStorage.setItem(KEY, JSON.stringify(c)); } catch { /* memory only */ } window.dispatchEvent(new Event(EVT)); };
export function useCart() {
  const [c, setC] = useState<Cart>(cart);
  useEffect(() => { const f = () => setC(cart); window.addEventListener(EVT, f); return () => window.removeEventListener(EVT, f); }, []);
  return c;
}
const addLines = (l: { id: string; qty: number }[]) => { const c = { ...cart }; l.forEach((x) => { c[x.id] = (c[x.id] ?? 0) + x.qty; }); saveCart(c); };
const cartLines = (c: Cart) => Object.entries(c).filter(([id, q]) => q > 0 && GEAR.some((g) => g.id === id)).map(([id, qty]) => ({ id, qty }));
export const chf2 = (v: number) => `CHF ${v.toFixed(2)}`;

/** One set: what each part is for, prices, add to cart. */
export function SetCard({ set, onAdded }: { set: GearSet; onAdded?: () => void }) {
  const { t } = useI18n();
  const [full, setFull] = useState(false);
  const lines = full && set.base ? [...set.base, ...set.items] : set.items;
  return (
    <section className="gs-set">
      <div className="gs-h"><b>{t('shop.setFor', { tech: t(`tech.${set.tech}` as TKey) })}</b><span className="gs-tot">{chf2(lineTotal(lines))}</span></div>
      {set.base && (
        <div className="seg gs-seg">
          <button className={!full ? 'on' : ''} onClick={() => setFull(false)}>{t('shop.partsOnly')}</button>
          <button className={full ? 'on' : ''} onClick={() => setFull(true)}>{t('shop.complete')}</button>
        </div>
      )}
      <ul className="gs-items">
        {lines.map((l) => { const g = gearById(l.id); return (
          <li key={l.id}>
            <GearArt kind={g.kind} />
            <div className="gs-txt"><b>{l.qty > 1 ? `${l.qty} × ` : ''}{g.name}</b><span className="small muted">{t(`gk.${g.kind}` as TKey)}</span>
              <a className="small" href={decathlonSearch(g.name)} target="_blank" rel="noreferrer">{t('shop.view')}</a></div>
            <span className="gs-p">{chf2(g.chf * l.qty)}</span>
          </li>
        ); })}
      </ul>
      <button className="btn" onClick={() => { addLines(lines); onAdded?.(); }}>{t('shop.add')}</button>
    </section>
  );
}

function CartView() {
  const { t } = useI18n();
  const c = useCart();
  const [me, setMe] = useState(getMe());
  const [credit, setCredit] = useState<number | null>(null);
  const [form, setForm] = useState(false);
  const [a, setA] = useState<Address>({ name: getMe()?.name ?? '', street: '', zip: '', city: '', phone: '' });
  const [msg, setMsg] = useState('');
  const [billing, setBilling] = useState(false);
  useEffect(() => { communityConfig().then((x) => setBilling(!!x.billing)); return onMe(() => setMe(getMe())); }, []);
  useEffect(() => { if (me) wallet().then((w) => setCredit(w.availableRp)).catch(() => setCredit(null)); }, [me]);
  const send = async () => {
    try { const r = await placeOrder(cartLines(c), a); saveCart({}); setForm(false); if (r.payUrl) { location.href = r.payUrl; return; } setMsg(t('shop.ordered')); }
    catch { setMsg(t('shop.orderFail')); }
  };
  const lines = cartLines(c);
  if (!lines.length) return msg ? <p className="toast" role="status">{msg}</p> : null;
  const total = lineTotal(lines);
  const left = Math.max(0, Math.round((SHOP_MIN_CHF - total) * 100) / 100);
  const enough = left === 0 && !!me && (billing || (credit != null && credit >= Math.round(total * 100)));
  const cardPart = Math.max(0, Math.round(total * 100) - (credit ?? 0)) / 100;
  return (
    <section className="gs-cart">
      <div className="gs-h"><b>{t('shop.cart')}</b><button className="btn-ghost small" onClick={() => saveCart({})}>{t('shop.clear')}</button></div>
      <ul className="gs-cl">
        {lines.map((l) => { const g = gearById(l.id); return (
          <li key={l.id}><span>{g.name}</span>
            <span className="gs-q"><button onClick={() => saveCart({ ...c, [l.id]: Math.max(0, l.qty - 1) })} aria-label="−">−</button><b>{l.qty}</b><button onClick={() => saveCart({ ...c, [l.id]: l.qty + 1 })} aria-label="+">+</button></span>
            <span className="gs-p">{chf2(g.chf * l.qty)}</span></li>
        ); })}
      </ul>
      <div className="gs-sum"><span>{t('shop.total')}</span><b>{chf2(total)}</b></div>
      <div className="gs-bar" role="progressbar" aria-valuemin={0} aria-valuemax={SHOP_MIN_CHF} aria-valuenow={Math.min(total, SHOP_MIN_CHF)}><i style={{ width: `${Math.min(100, (total / SHOP_MIN_CHF) * 100)}%` }} /></div>
      <p className="small">{left > 0 ? t('shop.left', { v: chf2(left) }) : t('shop.ready')}</p>
      {credit != null && <p className="small">{t('shop.walletHas', { v: chf2(credit / 100) })}</p>}
      {enough && form ? (
        <div className="pf-form">
          <label>{t('shop.a.name')}<input value={a.name} onChange={(e) => setA({ ...a, name: e.target.value })} autoComplete="name" /></label>
          <label>{t('shop.a.street')}<input value={a.street} onChange={(e) => setA({ ...a, street: e.target.value })} autoComplete="street-address" /></label>
          <span className="pf-row"><label>{t('shop.a.zip')}<input value={a.zip} onChange={(e) => setA({ ...a, zip: e.target.value })} inputMode="numeric" autoComplete="postal-code" maxLength={4} /></label>
          <label>{t('shop.a.city')}<input value={a.city} onChange={(e) => setA({ ...a, city: e.target.value })} autoComplete="address-level2" /></label></span>
          <label>{t('pf.phone')} <span className="muted small">({t('pf.optional')})</span><input value={a.phone} onChange={(e) => setA({ ...a, phone: e.target.value })} type="tel" autoComplete="tel" /></label>
          <button className="btn" onClick={send}>{cardPart > 0 ? t('shop.payMixed', { w: chf2(total - cardPart), c: chf2(cardPart) }) : t('shop.payWallet', { v: chf2(total) })}</button>
        </div>
      ) : <button className="btn" disabled={!enough} onClick={() => setForm(true)}>{t('shop.order')}</button>}
      {!enough && <p className="pn-legend">{t('shop.soon')}</p>}
      {msg && <p className="small">{msg}</p>}
    </section>
  );
}

/** Ekipman tab: ready-made sets for each method + cart. */
export default function GearShop() {
  const { t, locale } = useI18n();
  const asOf = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(PRICES_AS_OF + 'T12:00:00Z'));
  return (
    <div className="stack">
      <div className="gs-intro"><b>{t('shop.title')}</b><p className="small">{t('shop.intro')}</p></div>
      <CartView />
      {SETS.map((s) => <SetCard key={s.id} set={s} />)}
      <p className="pn-legend">{t('shop.note', { date: asOf })}</p>
    </div>
  );
}

/** Sheet with the set for one technique (opened from the tackle card). */
export function SetSheet({ set, onClose }: { set: GearSet; onClose: () => void }) {
  const { t } = useI18n();
  const [done, setDone] = useState(false);
  return (
    <div className="sheet-bg" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={t('shop.title')}>
        <div className="grab" />
        <div className="row"><h2>{t('shop.title')}</h2><button className="icon-btn" onClick={onClose} aria-label={t('h.close')}><IcClose /></button></div>
        <SetCard set={set} onAdded={() => setDone(true)} />
        {done && <p className="toast" role="status">{t('shop.added')}</p>}
        <p className="pn-legend">{t('shop.patent')}</p>
      </div>
    </div>
  );
}
