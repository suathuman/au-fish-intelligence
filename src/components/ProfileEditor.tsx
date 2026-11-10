import { useEffect, useState } from 'react';
import { useI18n } from '../i18n';
import { useApp } from '../hooks/useData';
import { avatarFromFile, clearProfile, dataUrlToBlob, initials, saveProfile, useProfile } from '../lib/profile';
import { IcCamera } from './icons';
import { communityConfig, deleteAccount, exportData, getMe, onMe, signOut, updateMe } from '../services/community';
import { SignIn } from '../features/Community';


/** Private details are never shown in full on the card (someone may look at the screen): s•••@gmail.com, +41 •• ••• •• 47. */
export const maskEmail = (e: string) => { const [u, d] = e.split('@'); return d ? `${u!.slice(0, 1)}•••@${d}` : '•••'; };
export const maskPhone = (ph: string) => { const digits = ph.replace(/\D/g, ''); return digits.length > 4 ? `${ph.trim().startsWith('+') ? '+' + digits.slice(0, 2) + ' ' : ''}•• ••• ${digits.slice(-2)}` : '•••'; };

/** Profile card + editor in Settings. Only the name is needed; everything else is optional. */
export default function ProfileEditor() {
  const { t } = useI18n();
  const app = useApp();
  const p = useProfile();
  const [edit, setEdit] = useState(false);
  const [f, setF] = useState(() => ({ name: p?.name ?? '', email: p?.email ?? '', phone: p?.phone ?? '', showPhone: p?.showPhone ?? false, showEmail: p?.showEmail ?? false, spot: p?.spot ?? '', photo: p?.photo ?? null as string | null }));
  const [err, setErr] = useState('');
  const [acct, setAcct] = useState(getMe());
  const [del, setDel] = useState(false);
  useEffect(() => onMe(() => setAcct(getMe())), []);
  const [canSign, setCanSign] = useState(false);
  const [signIn, setSignIn] = useState(false);
  useEffect(() => { communityConfig().then((c) => setCanSign(c.enabled && !!(c.google || c.email))); }, []);
  const open = () => { setF({ name: p?.name ?? '', email: p?.email ?? '', phone: p?.phone ?? '', showPhone: p?.showPhone ?? false, showEmail: p?.showEmail ?? false, spot: p?.spot ?? '', photo: p?.photo ?? null }); setErr(''); setEdit(true); };
  const save = async () => {
    if (!f.name.trim()) return setErr(t('pf.needName'));
    if (f.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) return setErr(t('pf.badEmail'));
    if (f.phone.trim() && !/^\+?[0-9 ()-]{6,20}$/.test(f.phone.trim())) return setErr(t('pf.badPhone'));
    saveProfile(f); setEdit(false); setErr('');
    if (acct) {
      try {
        const u = await updateMe({ name: f.name.trim(), phone: f.showPhone ? f.phone.trim() : '', showPhone: f.showPhone, showEmail: f.showEmail, spot: f.spot.trim(),
          photo: f.photo?.startsWith('data:') ? dataUrlToBlob(f.photo) : null, removePhoto: !f.photo && !!acct.photo });
        saveProfile({ ...f, name: u.name, photo: u.photo ?? null }); // keep the account's photo address, not the big local copy
      } catch { setErr(t('pf.syncFail')); }
    }
  };
  const pick = async (file?: File) => { if (!file) return; try { setF({ ...f, photo: await avatarFromFile(file) }); } catch { setErr(t('pf.badPhoto')); } };

  if (!edit) {
    if (!p) return (
      <div className="pf-card pf-empty">
        <div><b>{t('pf.createT')}</b><p className="small muted">{t('pf.createB')}</p></div>
        <div className="pf-empty-b">
          <button className="btn" onClick={open}>{t('pf.create')}</button>
          {/* already have a Bisszyt account (other phone, re-installed): sign in and the profile comes back */}
          {canSign && !acct && <button className="btn-ghost" onClick={() => setSignIn(true)}>{t('w.haveAccount')}</button>}
        </div>
        {signIn && <SignIn onDone={() => setSignIn(false)} onClose={() => setSignIn(false)} />}
      </div>
    );
    return (
      <div className="pf-card">
        {p.photo ? <img className="pf-av" src={p.photo} alt="" /> : <div className="pf-av pf-ini" aria-hidden="true">{initials(p.name)}</div>}
        <div className="pf-txt">
          <b>{p.name}</b>
          {p.email && <span className="small muted">{p.showEmail ? p.email : maskEmail(p.email)} · {p.showEmail ? t('pf.emailPublic') : t('pf.private')}</span>}
          {p.phone && <span className="small muted">{p.showPhone ? p.phone : maskPhone(p.phone)} · {p.showPhone ? t('pf.phonePublic') : t('pf.phoneHidden')}</span>}
          {p.spot && <span className="small muted">{t('cm.spot')}: {p.spot}</span>}
          <span className="pf-lock small">{!acct ? t('pf.localOnly') : p.showPhone || p.showEmail ? t('pf.visibleAcct', { what: [p.showEmail && t('pf.email'), p.showPhone && t('pf.phone')].filter(Boolean).join(' + ') }) : t('pf.privateAcct')}</span>
        </div>
        <button className="btn-ghost pf-edit" onClick={open}>{t('pf.edit')}</button>
        {err && <p className="alert alert-dikkat small pf-err">{err}</p>}
        {!acct && <button className="linkbtn pf-forget" onClick={() => clearProfile()}>{t('pf.forget')}</button>}
        {acct && (
          <div className="pf-acct">
            <span className="small muted">{t('pf.account', { email: acct.email ?? '' })}</span>
            <span className="pf-acct-b">
              <button className="btn-ghost" onClick={() => { void signOut().then(() => clearProfile()); }}>{t('pf.signout')}</button>
              <button className="btn-ghost" onClick={() => exportData().catch(() => undefined)}>{t('pf.export')}</button>
              {!del ? <button className="btn-ghost pf-del" onClick={() => setDel(true)}>{t('pf.delAccount')}</button>
                : <button className="btn-ghost pf-del" onClick={() => { deleteAccount().catch(() => undefined); setDel(false); }}>{t('pf.delConfirm')}</button>}
            </span>
          </div>
        )}
      </div>
    );
  }
  return (
    <div className="pf-form">
      <div className="pf-photo">
        {f.photo ? <img className="pf-av" src={f.photo} alt="" /> : <div className="pf-av pf-ini" aria-hidden="true">{f.name ? initials(f.name) : '?'}</div>}
        <label className="btn-ghost"><IcCamera size={16} /> {t('pf.photo')}<input type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files?.[0])} /></label>
        {f.photo && <button className="btn-ghost" onClick={() => setF({ ...f, photo: null })}>{t('pf.photoRemove')}</button>}
      </div>
      <label><span>{t('pf.name')} <span className="pf-vis pub">{t('pf.public')}</span></span><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoComplete="name" maxLength={60} /></label>
      <label><span>{t('pf.email')} <span className="muted small">({t('pf.optional')})</span> {f.showEmail ? <span className="pf-vis pub">{t('pf.public')}</span> : <span className="pf-vis priv">{t('pf.private')}</span>}</span><input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} autoComplete="email" inputMode="email" maxLength={120} /></label>
      <label><span>{t('pf.phone')} <span className="muted small">({t('pf.optional')})</span> {f.showPhone ? <span className="pf-vis pub">{t('pf.public')}</span> : <span className="pf-vis priv">{t('pf.private')}</span>}</span><input type="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} autoComplete="tel" inputMode="tel" maxLength={20} /></label>
      <label className="pf-check"><input type="checkbox" checked={f.showPhone} onChange={(e) => setF({ ...f, showPhone: e.target.checked })} /> {t('pf.showPhone')}</label>
      <label className="pf-check"><input type="checkbox" checked={f.showEmail} onChange={(e) => setF({ ...f, showEmail: e.target.checked })} /> {t('pf.showEmail')}</label>
      <label><span>{t('pf.spot')} <span className="muted small">({t('pf.optional')})</span> <span className="pf-vis pub">{t('pf.public')}</span></span>
        <span className="pf-row"><input value={f.spot} onChange={(e) => setF({ ...f, spot: e.target.value })} maxLength={80} /><button className="btn-ghost" type="button" onClick={() => setF({ ...f, spot: app.spot.name })}>{t('pf.useSpot')}</button></span>
      </label>
      {err && <p className="alert alert-dikkat small">{err}</p>}
      <p className="pn-legend">{t('pf.local')}</p>
      <div className="pf-actions">
        <button className="btn" onClick={save}>{t('pf.save')}</button>
        <button className="btn-ghost" onClick={() => setEdit(false)}>{t('pf.cancel')}</button>
        {p && <button className="btn-ghost pf-del" onClick={() => { clearProfile(); setEdit(false); }}>{t('pf.delete')}</button>}
      </div>
    </div>
  );
}
