import { useEffect, useMemo, useRef, useState } from 'react';
import { useI18n } from '../i18n';
import { useApp } from '../hooks/useData';
import { spNameKey } from '../components/day';
import { IcClose, IcPlus } from '../components/icons';
import { COMMUNITY, type Post } from '../data/community';
import ShareApp from '../components/ShareApp';
import { SPECIES, speciesInLake } from '../fishing/species';
import { compressPhoto } from '../services/journal';
import { communityConfig, createPost, deletePost, getMe, listPosts, loadGsi, onMe, reportPost, signInGoogle, type CPost, type Me } from '../services/community';

/** Small verified mark (blue disc with a check) shown next to the developer's name. */
export function Verified({ label }: { label: string }) {
  return (
    <svg className="cm-ver" viewBox="0 0 20 20" width="18" height="18" role="img" aria-label={label}>
      <title>{label}</title>
      <circle cx="10" cy="10" r="10" fill="#1d9bf0" />
      <path d="M5.6 10.3l2.9 2.9 5.9-6.1" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

type Shown = { img: string; species: string; when: string; place: string | null; author: { name: string; verified: boolean }; id?: string; mine?: boolean };

const useMe = () => { const [m, setM] = useState<Me | null>(getMe()); useEffect(() => onMe(() => setM(getMe())), []); return m; };

/** Community tab: the developer's own catches from Au, the live feed (once accounts are enabled) and the invitation to join. */
export default function Community({ onLog }: { onLog: () => void }) {
  const { t, locale } = useI18n();
  const me = useMe();
  const [enabled, setEnabled] = useState(false);
  const [google, setGoogle] = useState<string | null>(null);
  const [feed, setFeed] = useState<CPost[]>([]);
  const [open, setOpen] = useState<Shown | null>(null);
  const [compose, setCompose] = useState(false);
  const [signIn, setSignIn] = useState(false);
  const [msg, setMsg] = useState('');
  const p = COMMUNITY;

  const fmtDate = (d: string) => d.length === 7
    ? new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(d + '-15T12:00:00Z'))
    : new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(d + 'T12:00:00Z'));

  useEffect(() => { communityConfig().then((c) => { setEnabled(c.enabled); setGoogle(c.google); if (c.enabled) listPosts().then(setFeed).catch(() => undefined); }); }, []);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(null); };
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  }, [open]);

  const share = () => { if (!enabled) return onLog(); if (me) setCompose(true); else setSignIn(true); };
  const fromStatic = (x: Post): Shown => ({ img: `/community/${x.img}.webp`, species: x.species, when: fmtDate(x.date), place: x.place, author: { name: p.name, verified: true } });
  const fromFeed = (x: CPost): Shown => ({ img: x.img, species: x.species, when: fmtDate(x.caughtOn), place: x.place, author: { name: x.author?.name ?? '', verified: !!x.author?.verified }, id: x.id, mine: x.author?.id === me?.id });

  return (
    <div className="stack">
      {enabled && (
        <div className="cm-bar">
          {me ? <span className="cm-me">{me.photo ? <img src={me.photo} alt="" /> : <i>{me.name.slice(0, 1).toUpperCase()}</i>}<b>{me.name}</b>{me.verified && <Verified label={t('cm.verified')} />}</span> : <span className="small muted">{t('cm.joinHint')}</span>}
          <button className="btn cm-share" onClick={share}><IcPlus size={16} /> {t('cm.post')}</button>
        </div>
      )}
      {msg && <p className="toast" role="status">{msg}</p>}

      <section className="cm-prof">
        <div className="cm-av" aria-hidden="true">{p.initials}</div>
        <div className="cm-who">
          <h2>{p.name} <Verified label={t('cm.verified')} /></h2>
          <p className="cm-role">{t('cm.dev')}</p>
          <p className="cm-meta">{t('cm.spot')}: <b>{p.topSpot}</b> · {t('cm.posts', { n: p.posts.length })}</p>
        </div>
      </section>
      <Grid items={p.posts.map(fromStatic)} onOpen={setOpen} t={t} />

      {enabled && feed.length > 0 && (
        <>
          <h3 className="cm-h">{t('cm.latest')}</h3>
          <Grid items={feed.map(fromFeed)} onOpen={setOpen} t={t} />
        </>
      )}

      <section className="cm-cta">
        <b>{t('cm.ctaT')}</b>
        <p className="small">{enabled ? t('cm.ctaLive') : t('cm.ctaB')}</p>
        <div className="cm-cta-b"><button className="btn" onClick={share}>{enabled ? t('cm.post') : t('cm.ctaBtn')}</button><ShareApp compact /></div>
      </section>

      {open && (
        <div className="sheet-bg cm-lb" onClick={() => setOpen(null)} role="dialog" aria-label={t(spNameKey(open.species))}>
          <figure onClick={(e) => e.stopPropagation()}>
            <img src={open.img} alt={t(spNameKey(open.species))} />
            <figcaption>
              <span><b>{t(spNameKey(open.species))}</b> · {open.when}{open.place ? ` · ${open.place}` : ''}</span>
              <span className="cm-by">{open.author.name} {open.author.verified && <Verified label={t('cm.verified')} />}</span>
            </figcaption>
            {open.id && me && (
              <div className="cm-act">
                {open.mine || me.verified
                  ? <button className="btn-ghost" onClick={async () => { await deletePost(open.id!).catch(() => undefined); setFeed(feed.filter((x) => x.id !== open.id)); setOpen(null); }}>{t('cm.delete')}</button>
                  : <button className="btn-ghost" onClick={async () => { await reportPost(open.id!).catch(() => undefined); setOpen(null); setMsg(t('cm.reported')); setTimeout(() => setMsg(''), 2500); }}>{t('cm.report')}</button>}
              </div>
            )}
            <button className="icon-btn cm-x" onClick={() => setOpen(null)} aria-label={t('h.close')}><IcClose /></button>
          </figure>
        </div>
      )}
      {signIn && google && <SignIn clientId={google} onDone={() => { setSignIn(false); setCompose(true); }} onClose={() => setSignIn(false)} />}
      {compose && me && <Compose onClose={() => setCompose(false)} onPosted={(x) => { setFeed([x, ...feed]); setCompose(false); setMsg(t('cm.posted')); setTimeout(() => setMsg(''), 2500); }} />}
    </div>
  );
}

function Grid({ items, onOpen, t }: { items: Shown[]; onOpen: (s: Shown) => void; t: ReturnType<typeof useI18n>['t'] }) {
  return (
    <ul className="cm-grid">
      {items.map((x) => (
        <li key={x.img}>
          <button onClick={() => onOpen(x)} aria-label={`${t(spNameKey(x.species))}, ${x.when}`}>
            <img src={x.img.replace(/(\/community\/su-\d+)\.webp$/, '$1-t.webp')} alt="" loading="lazy" width={260} height={347} />
            <span className="cm-tag">{t(spNameKey(x.species))}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/** Sign-in sheet: asked only when the angler wants to share. Google only receives a sign-in; we keep name + email. */
export function SignIn({ clientId, onDone, onClose }: { clientId: string; onDone: () => void; onClose: () => void }) {
  const { t } = useI18n();
  const box = useRef<HTMLDivElement>(null);
  const [err, setErr] = useState('');
  useEffect(() => {
    let alive = true;
    loadGsi().then(() => {
      if (!alive || !box.current || !window.google) return;
      window.google.accounts.id.initialize({ client_id: clientId, callback: async (r) => { try { await signInGoogle(r.credential); onDone(); } catch { setErr(t('cm.signinFail')); } } });
      window.google.accounts.id.renderButton(box.current, { theme: 'outline', size: 'large', shape: 'pill', text: 'continue_with', width: 280 });
    }).catch(() => setErr(t('cm.signinFail')));
    return () => { alive = false; };
  }, [clientId, onDone, t]);
  return (
    <div className="sheet-bg" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={t('cm.signinT')}>
        <div className="grab" />
        <div className="row"><h2>{t('cm.signinT')}</h2><button className="icon-btn" onClick={onClose} aria-label={t('h.close')}><IcClose /></button></div>
        <p className="small">{t('cm.signinB')}</p>
        <div ref={box} className="cm-gsi" />
        {err && <p className="alert alert-dikkat small">{err}</p>}
        <p className="pn-legend">{t('cm.signinPrivacy')}</p>
      </div>
    </div>
  );
}

function Compose({ onClose, onPosted }: { onClose: () => void; onPosted: (p: CPost) => void }) {
  const { t } = useI18n();
  const app = useApp();
  const list = useMemo(() => { const l = speciesInLake(app.lakeInfo?.id ?? null).list.filter((s) => s.status !== 'listed'); return l.length ? l : SPECIES; }, [app.lakeInfo]);
  const [file, setFile] = useState<File | null>(null);
  const [species, setSpecies] = useState(list[0]?.rule ?? 'Egli');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [place, setPlace] = useState(app.spot.name);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  const send = async () => {
    if (!file) return setErr(t('cm.needPhoto'));
    setBusy(true); setErr('');
    try {
      // re-encoding removes the photo's metadata (incl. GPS) before upload
      const blob = await compressPhoto(file, 1600);
      onPosted(await createPost({ photo: blob, species, caughtOn: date, place, lake: app.lakeInfo?.name ?? '' }));
    } catch { setErr(t('cm.postFail')); } finally { setBusy(false); }
  };
  return (
    <div className="sheet-bg" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={t('cm.post')}>
        <div className="grab" />
        <div className="row"><h2>{t('cm.post')}</h2><button className="icon-btn" onClick={onClose} aria-label={t('h.close')}><IcClose /></button></div>
        <div className="pf-form">
          <label className="cm-pick">{preview ? <img src={preview} alt="" /> : <span>{t('cm.pickPhoto')}</span>}<input type="file" accept="image/*" hidden onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></label>
          <label>{t('cm.species')}<select value={species} onChange={(e) => setSpecies(e.target.value)}>{list.map((s) => <option key={s.id} value={s.rule}>{t(spNameKey(s.rule))}</option>)}</select></label>
          <label>{t('cm.date')}<input type="date" value={date} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setDate(e.target.value)} /></label>
          <label>{t('cm.place')}<input value={place} onChange={(e) => setPlace(e.target.value)} maxLength={80} /></label>
          <p className="pn-legend">{t('cm.placeNote')}</p>
          {err && <p className="alert alert-dikkat small">{err}</p>}
          <button className="btn" onClick={send} disabled={busy}>{busy ? t('cm.sending') : t('cm.publish')}</button>
        </div>
      </div>
    </div>
  );
}
