import { useEffect, useState } from 'react';
import { useI18n } from '../i18n';
import type { TKey } from '../i18n/tr';
import { adminGifts, checkCode, createGifts, getMe, getSub, isAdminMe, loadMe, onMe, pendingRef, redeem, type Gift } from '../services/community';
import { SignIn } from '../features/Community';

const ERR = ['code', 'already', 'too_late', 'already_paying', 'unknown', 'self', 'expired', 'used_up', 'gift_already'];

/** One field for every code: a gift ("3 Monate Bisszyt geschenkt") or a friend's invite code. Needs an account. */
export function RedeemCode({ onNeedSignIn }: { onNeedSignIn?: () => void }) {
  const { t, locale } = useI18n();
  const [me, setMe] = useState(getMe());
  const [code, setCode] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => onMe(() => setMe(getMe())), []);
  const go = async () => {
    if (!me) return onNeedSignIn?.();
    const c = code.trim(); if (c.length < 4) return setMsg({ ok: false, text: t('wl.e.code') });
    setBusy(true); setMsg(null);
    try {
      const r = await redeem(c);
      if (r.kind === 'gift' && r.until) { setMsg({ ok: true, text: t('gift.ok', { n: r.months ?? 3, day: new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric' }).format(r.until) }) }); await loadMe(); }
      else setMsg({ ok: true, text: t('wl.claimed') });
      setCode('');
    } catch (e) {
      const k = (e as Error).message;
      setMsg({ ok: false, text: t((ERR.includes(k) ? `wl.e.${k}` : 'wl.e.code') as TKey) });
    } finally { setBusy(false); }
  };
  return (
    <div className="set-blk gift-in">
      <b>{t('gift.title')}</b>
      <span className="small muted">{me ? t('gift.hint') : t('gift.hintSignIn')}</span>
      <div className="wal-claim">
        <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/\s/g, ''))} placeholder="BISS…" maxLength={24} aria-label={t('gift.title')} autoCapitalize="characters" autoComplete="off" />
        <button className="btn-ghost" onClick={go} disabled={busy}>{t('wl.redeem')}</button>
      </div>
      {msg && <p className={`small ${msg.ok ? 'gift-ok' : 'gift-err'}`} role="status">{msg.text}</p>}
    </div>
  );
}

/** "Bisszyt Pro geschenkt bis …" — shown while a gift runs. */
export function GiftStatus() {
  const { t, locale } = useI18n();
  const [, force] = useState(0);
  useEffect(() => onMe(() => force((x) => x + 1)), []);
  const s = getSub();
  if (s.status !== 'gift' || !s.until) return null;
  return <p className="alert alert-iyi small">{t('gift.active', { day: new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric' }).format(s.until) })}</p>;
}

/** Owner only: make gift codes (e.g. 5 × 3 months, one person each) and see which were used. */
export function AdminGifts() {
  const { t } = useI18n();
  const [list, setList] = useState<Gift[] | null>(null);
  const [months, setMonths] = useState(3);
  const [count, setCount] = useState(5);
  const [uses, setUses] = useState(1);
  const [note, setNote] = useState('');
  const [fresh, setFresh] = useState<string[]>([]);
  const [, force] = useState(0);
  useEffect(() => onMe(() => force((x) => x + 1)), []);
  useEffect(() => { if (getMe() && isAdminMe()) adminGifts().then(setList).catch(() => setList([])); }, [getMe()?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!isAdminMe() || !list) return null;
  const make = async () => { const c = await createGifts({ months, uses, count, note }); setFresh(c); setList(await adminGifts()); };
  const copy = () => navigator.clipboard?.writeText(fresh.map((c) => `${location.origin}/g/${c}`).join('\n')).catch(() => undefined);
  return (
    <section className="set-blk adm-gifts">
      <b>{t('gift.admin')}</b>
      <div className="adm-row">
        <label>{t('gift.months')}<input inputMode="numeric" value={months} onChange={(e) => setMonths(Math.max(1, Math.min(12, +e.target.value || 1)))} /></label>
        <label>{t('gift.count')}<input inputMode="numeric" value={count} onChange={(e) => setCount(Math.max(1, Math.min(50, +e.target.value || 1)))} /></label>
        <label>{t('gift.uses')}<input inputMode="numeric" value={uses} onChange={(e) => setUses(Math.max(1, Math.min(500, +e.target.value || 1)))} /></label>
      </div>
      <input placeholder={t('gift.note')} value={note} onChange={(e) => setNote(e.target.value)} maxLength={80} />
      <button className="btn" onClick={make}>{t('gift.make')}</button>
      {fresh.length > 0 && <><ul className="adm-codes">{fresh.map((c) => <li key={c}><code>{c}</code><span className="small muted">/g/{c}</span></li>)}</ul><button className="btn-ghost" onClick={copy}>{t('gift.copy')}</button></>}
      {list.length > 0 && <ul className="adm-codes">{list.map((g) => <li key={g.code}><code>{g.code}</code><span className="small muted">{g.months} M · {g.uses}/{g.maxUses}{g.note ? ` · ${g.note}` : ''}</span></li>)}</ul>}
    </section>
  );
}

/**
 * Opened from a gift link (/g/CODE) but not signed in yet: one card at the top, one tap to activate.
 * Signing in redeems the code automatically (services/community → redeem on sign-in).
 */
export function GiftClaim() {
  const { t } = useI18n();
  const [months, setMonths] = useState<number | null>(null);
  const [signIn, setSignIn] = useState(false);
  const [me, setMe] = useState(getMe());
  useEffect(() => onMe(() => setMe(getMe())), []);
  useEffect(() => { const c = pendingRef(); if (c) checkCode(c).then((r) => setMonths(r.kind === 'gift' && r.valid ? r.months ?? 3 : null)); }, []);
  if (me || !months || !pendingRef()) return null;
  return (
    <section className="gift-claim">
      <b>{t('gift.claimT', { n: months })}</b>
      <span className="small">{t('gift.claimB')}</span>
      <button className="btn" onClick={() => setSignIn(true)}>{t('gift.claimBtn')}</button>
      {signIn && <SignIn onDone={() => setSignIn(false)} onClose={() => setSignIn(false)} />}
    </section>
  );
}
