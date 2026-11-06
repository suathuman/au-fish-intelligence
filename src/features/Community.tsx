import { useEffect, useMemo, useRef, useState } from 'react';
import { useI18n } from '../i18n';
import { useApp } from '../hooks/useData';
import { spNameKey } from '../components/day';
import { IcClose, IcPlus } from '../components/icons';
import { COMMUNITY, type Post } from '../data/community';
import ShareApp from '../components/ShareApp';
import { SPECIES, speciesInLake } from '../fishing/species';
import { compressPhoto } from '../services/journal';
import { getProfile } from '../lib/profile';
import {
  addComment, communityConfig, createPost, deleteComment, deletePost, getMe, listComments, listPosts, loadGsi, onMe,
  reportComment, reportPost, sendEmailLink, signInGoogle, toggleLike, userProfile, type CComment, type CPost, type Me,
} from '../services/community';

/** Small verified mark (blue disc with a check) shown next to the developer's name. */
export function Verified({ label }: { label: string }) {
  return (
    <svg className="cm-ver" viewBox="0 0 20 20" width="16" height="16" role="img" aria-label={label}>
      <title>{label}</title>
      <circle cx="10" cy="10" r="10" fill="#1d9bf0" />
      <path d="M5.6 10.3l2.9 2.9 5.9-6.1" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
const Heart = ({ on }: { on: boolean }) => (
  <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M12 20s-7-4.4-9.2-8.6C1.3 8.3 3.2 5 6.4 5c2 0 3.3 1.1 3.9 2.2h3.4C14.3 6.1 15.6 5 17.6 5c3.2 0 5.1 3.3 3.6 6.4C19 15.6 12 20 12 20Z" fill={on ? '#ef4444' : 'none'} stroke={on ? '#ef4444' : 'currentColor'} strokeWidth="1.8" strokeLinejoin="round" /></svg>
);
const Bubble = () => (
  <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M4 5h16v11H9l-5 4V5Z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /></svg>
);
const Avatar = ({ name, photo, size = 36 }: { name: string; photo: string | null; size?: number }) =>
  photo ? <img className="cm-avi" src={photo} alt="" width={size} height={size} style={{ width: size, height: size }} />
    : <span className="cm-avi cm-avi-i" style={{ width: size, height: size, fontSize: size * 0.42 }} aria-hidden="true">{name.slice(0, 1).toUpperCase()}</span>;

type T = ReturnType<typeof useI18n>['t'];
const useMe = () => { const [m, setM] = useState<Me | null>(getMe()); useEffect(() => onMe(() => setM(getMe())), []); return m; };
const useDate = () => {
  const { locale } = useI18n();
  return (d: string) => d.length === 7
    ? new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(d + '-15T12:00:00Z'))
    : new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(d + 'T12:00:00Z'));
};

/** Community: a Switzerland-wide feed of catches (photo, place, likes, comments, profiles) + the developer's featured profile. */
export default function Community({ onLog, draft, onDraftUsed }: { onLog: () => void; draft?: Draft | null; onDraftUsed?: () => void }) {
  const { t } = useI18n();
  const app = useApp();
  const me = useMe();
  const date = useDate();
  const [enabled, setEnabled] = useState(false);
  const [scope, setScope] = useState<'all' | 'lake'>('all');
  const [feed, setFeed] = useState<CPost[]>([]);
  const [more, setMore] = useState(false);
  const [open, setOpen] = useState<Post | null>(null);
  const [compose, setCompose] = useState<Draft | null>(null);
  const [signIn, setSignIn] = useState(false);
  const [comments, setComments] = useState<CPost | null>(null);
  const [profile, setProfile] = useState<string | null>(null);
  const [msg, setMsg] = useState('');
  const p = COMMUNITY;
  const lake = app.lakeInfo?.name ?? '';
  const flash = (s: string) => { setMsg(s); setTimeout(() => setMsg(''), 2500); };

  const [imported, setImported] = useState(false);
  useEffect(() => { communityConfig().then((c) => { setEnabled(c.enabled); setImported(!!c.featured); }); }, []);
  useEffect(() => {
    if (!enabled) return;
    listPosts(undefined, scope === 'lake' ? lake : undefined).then((l) => { setFeed(l); setMore(l.length === 30); }).catch(() => undefined);
  }, [enabled, scope, lake, me?.id]);
  useEffect(() => { if (draft && enabled) { if (me) setCompose(draft); else setSignIn(true); onDraftUsed?.(); } }, [draft, enabled, me, onDraftUsed]);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(null); };
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  }, [open]);

  const share = () => { if (!enabled) return onLog(); if (me) setCompose({}); else setSignIn(true); };
  const update = (x: CPost) => setFeed((f) => f.map((y) => (y.id === x.id ? x : y)));
  const like = async (x: CPost) => {
    if (!me) return setSignIn(true);
    update({ ...x, liked: !x.liked, likes: (x.likes ?? 0) + (x.liked ? -1 : 1) });
    try { const r = await toggleLike(x.id); update({ ...x, liked: r.liked, likes: r.likes }); } catch { update(x); }
  };
  const loadMore = async () => { const last = feed[feed.length - 1]; if (!last) return; const l = await listPosts(last.created, scope === 'lake' ? lake : undefined); setFeed([...feed, ...l]); setMore(l.length === 30); };

  return (
    <div className="stack">
      {enabled && (
        <div className="cm-bar">
          {me ? <button className="cm-me" onClick={() => setProfile(me.id)}><Avatar name={me.name} photo={me.photo} size={32} /><b>{me.name}</b>{me.verified && <Verified label={t('cm.verified')} />}</button> : <span className="small muted">{t('cm.joinHint')}</span>}
          <button className="btn cm-share" onClick={share}><IcPlus size={16} /> {t('cm.post')}</button>
        </div>
      )}
      {msg && <p className="toast" role="status">{msg}</p>}

      {enabled && (
        <>
          <div className="chips cm-scope">
            <button className={scope === 'all' ? 'on' : ''} onClick={() => setScope('all')}>{t('cm.allCH')}</button>
            {lake && <button className={scope === 'lake' ? 'on' : ''} onClick={() => setScope('lake')}>{lake}</button>}
          </div>
          {feed.length === 0 && <p className="small muted cm-empty">{t('cm.emptyFeed')}</p>}
          <div className="cm-feed">
            {feed.map((x) => (
              <article key={x.id} className="cm-card">
                <header>
                  <button className="cm-who-b" onClick={() => x.author && setProfile(x.author.id)}>
                    <Avatar name={x.author?.name ?? ''} photo={x.author?.photo ?? null} />
                    <span><b>{x.author?.name}{x.author?.verified && <Verified label={t('cm.verified')} />}</b><small>{[x.place, x.lake].filter(Boolean).join(' · ')}</small></span>
                  </button>
                  <PostMenu x={x} me={me} t={t} onGone={() => setFeed(feed.filter((y) => y.id !== x.id))} onReported={() => flash(t('cm.reported'))} />
                </header>
                <img className="cm-photo" src={x.img} alt={t(spNameKey(x.species))} loading="lazy" onDoubleClick={() => !x.liked && like(x)} />
                <div className="cm-acts">
                  <button onClick={() => like(x)} aria-pressed={!!x.liked} aria-label={t('cm.like')}><Heart on={!!x.liked} /><span>{x.likes ?? 0}</span></button>
                  <button onClick={() => setComments(x)} aria-label={t('cm.comments')}><Bubble /><span>{x.comments ?? 0}</span></button>
                </div>
                <p className="cm-cap"><b>{t(spNameKey(x.species))}</b>{x.lengthCm ? ` · ${x.lengthCm} cm` : ''} · {date(x.caughtOn)}</p>
                {x.caption && <p className="cm-text">{x.caption}</p>}
                {(x.comments ?? 0) > 0 && <button className="cm-more" onClick={() => setComments(x)}>{t('cm.showComments', { n: x.comments ?? 0 })}</button>}
              </article>
            ))}
          </div>
          {more && <button className="btn-ghost" onClick={loadMore}>{t('cm.loadMore')}</button>}
        </>
      )}

      {!(enabled && (imported || feed.some((x) => x.id.startsWith('su-')))) && <>
      <h3 className="cm-h">{t('cm.featured')}</h3>
      <section className="cm-prof">
        <div className="cm-av" aria-hidden="true">{p.initials}</div>
        <div className="cm-who">
          <h2>{p.name} <Verified label={t('cm.verified')} /></h2>
          <p className="cm-role">{t('cm.dev')}</p>
          <p className="cm-meta">{t('cm.spot')}: <b>{p.topSpot}</b></p>
          <p className="cm-meta">{t('cm.posts', { n: p.posts.length })}</p>
        </div>
      </section>
      <ul className="cm-grid">
        {p.posts.map((x) => (
          <li key={x.img}><button onClick={() => setOpen(x)} aria-label={`${t(spNameKey(x.species))}, ${date(x.date)}`}>
            <img src={`/community/${x.img}-t.webp`} alt="" loading="lazy" width={260} height={347} /><span className="cm-tag">{t(spNameKey(x.species))}</span>
          </button></li>
        ))}
      </ul>
      </>}

      <section className="cm-cta">
        <b>{t('cm.ctaT')}</b>
        <p className="small">{enabled ? t('cm.ctaLive') : t('cm.ctaB')}</p>
        <div className="cm-cta-b"><button className="btn" onClick={share}>{enabled ? t('cm.post') : t('cm.ctaBtn')}</button><ShareApp compact /></div>
      </section>

      {open && (
        <div className="sheet-bg cm-lb" onClick={() => setOpen(null)} role="dialog" aria-label={t(spNameKey(open.species))}>
          <figure onClick={(e) => e.stopPropagation()}>
            <img src={`/community/${open.img}.webp`} alt={t(spNameKey(open.species))} />
            <figcaption><span><b>{t(spNameKey(open.species))}</b> · {date(open.date)} · {open.place}</span><span className="cm-by">{p.name} <Verified label={t('cm.verified')} /></span></figcaption>
            <button className="icon-btn cm-x" onClick={() => setOpen(null)} aria-label={t('h.close')}><IcClose /></button>
          </figure>
        </div>
      )}
      {comments && <CommentsSheet post={comments} me={me} onClose={() => setComments(null)} onCount={(n) => update({ ...comments, comments: n })} onNeedSignIn={() => setSignIn(true)} onProfile={(id) => { setComments(null); setProfile(id); }} />}
      {profile && <ProfileSheet id={profile} onClose={() => setProfile(null)} onComments={(x) => { setProfile(null); setComments(x); }} />}
      {signIn && enabled && <SignIn onDone={() => { setSignIn(false); setCompose(draft ?? {}); }} onClose={() => setSignIn(false)} />}
      {compose && me && <Compose draft={compose} onClose={() => setCompose(null)} onPosted={(x) => { setFeed([x, ...feed]); setCompose(null); flash(t('cm.posted')); }} />}
    </div>
  );
}

function PostMenu({ x, me, t, onGone, onReported }: { x: CPost; me: Me | null; t: T; onGone: () => void; onReported: () => void }) {
  const [o, setO] = useState(false);
  if (!me) return null;
  const mine = x.author?.id === me.id || me.verified;
  return (
    <span className="cm-menu">
      <button className="cm-dots" onClick={() => setO(!o)} aria-label={t('cm.menu')} aria-expanded={o}>···</button>
      {o && <span className="cm-pop">
        {mine ? <button onClick={async () => { setO(false); await deletePost(x.id).catch(() => undefined); onGone(); }}>{t('cm.delete')}</button>
          : <button onClick={async () => { setO(false); await reportPost(x.id).catch(() => undefined); onReported(); }}>{t('cm.report')}</button>}
      </span>}
    </span>
  );
}

function CommentsSheet({ post, me, onClose, onCount, onNeedSignIn, onProfile }: { post: CPost; me: Me | null; onClose: () => void; onCount: (n: number) => void; onNeedSignIn: () => void; onProfile: (id: string) => void }) {
  const { t, locale } = useI18n();
  const [list, setList] = useState<CComment[] | null>(null);
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { listComments(post.id).then(setList).catch(() => setList([])); }, [post.id]);
  const send = async () => {
    if (!me) return onNeedSignIn();
    const b = body.trim(); if (!b) return;
    setBusy(true);
    try { const c = await addComment(post.id, b); const l = [...(list ?? []), c]; setList(l); onCount(l.length); setBody(''); } catch { /* keep text */ } finally { setBusy(false); }
  };
  const when = (ms: number) => new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(ms);
  return (
    <div className="sheet-bg" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={t('cm.comments')}>
        <div className="grab" />
        <div className="row"><h2>{t('cm.comments')}</h2><button className="icon-btn" onClick={onClose} aria-label={t('h.close')}><IcClose /></button></div>
        {post.caption && <p className="cm-text"><b>{post.author?.name}</b> {post.caption}</p>}
        {list == null ? <p className="small muted">…</p> : list.length === 0 ? <p className="small muted">{t('cm.noComments')}</p> : (
          <ul className="cm-cl">
            {list.map((c) => (
              <li key={c.id}>
                <button className="cm-c-av" onClick={() => onProfile(c.author.id)}><Avatar name={c.author.name} photo={c.author.photo} size={30} /></button>
                <div><p><b>{c.author.name}</b>{c.author.verified && <Verified label={t('cm.verified')} />} {c.body}</p>
                  <small className="muted">{when(c.created)}{me && (c.mine || post.author?.id === me.id || me.verified)
                    ? <> · <button className="cm-link" onClick={async () => { await deleteComment(c.id).catch(() => undefined); const l = list.filter((y) => y.id !== c.id); setList(l); onCount(l.length); }}>{t('cm.delete')}</button></>
                    : me ? <> · <button className="cm-link" onClick={async () => { await reportComment(c.id).catch(() => undefined); setList(list.filter((y) => y.id !== c.id)); }}>{t('cm.report')}</button></> : null}</small></div>
              </li>
            ))}
          </ul>
        )}
        <div className="cm-add"><input value={body} onChange={(e) => setBody(e.target.value)} maxLength={500} placeholder={t('cm.writeComment')} aria-label={t('cm.writeComment')} onKeyDown={(e) => { if (e.key === 'Enter') send(); }} /><button className="btn" onClick={send} disabled={busy || !body.trim()}>{t('cm.send')}</button></div>
      </div>
    </div>
  );
}

function ProfileSheet({ id, onClose, onComments }: { id: string; onClose: () => void; onComments: (p: CPost) => void }) {
  const { t } = useI18n();
  const [d, setD] = useState<{ user: Me; posts: CPost[] } | null>(null);
  useEffect(() => { userProfile(id).then(setD).catch(() => setD(null)); }, [id]);
  return (
    <div className="sheet-bg" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={d?.user.name ?? ''}>
        <div className="grab" />
        <div className="row"><span /><button className="icon-btn" onClick={onClose} aria-label={t('h.close')}><IcClose /></button></div>
        {!d ? <p className="small muted">…</p> : (
          <>
            <section className="cm-prof">
              <Avatar name={d.user.name} photo={d.user.photo} size={64} />
              <div className="cm-who">
                <h2>{d.user.name} {d.user.verified && <Verified label={t('cm.verified')} />}</h2>
                {d.user.verified && <p className="cm-role">{t('cm.dev')}</p>}
                {d.user.spot ? <p className="cm-meta">{t('cm.spot')}: <b>{d.user.spot}</b></p> : null}<p className="cm-meta">{t('cm.posts', { n: d.posts.length })}</p>
                {d.user.phone && <a className="small" href={`tel:${d.user.phone.replace(/[^+0-9]/g, '')}`}>{d.user.phone}</a>}
              </div>
            </section>
            {d.posts.length === 0 ? <p className="small muted">{t('cm.noPosts')}</p> : (
              <ul className="cm-grid">{d.posts.map((x) => <li key={x.id}><button onClick={() => onComments(x)}><img src={x.img} alt="" loading="lazy" /><span className="cm-tag">{t(spNameKey(x.species))}</span></button></li>)}</ul>
            )}
          </>
        )}
      </div>
    </div>
  );
}

/** Sign-in sheet: asked only when the angler wants to share. Google only receives a sign-in; we keep name + email. */
export function SignIn({ onDone, onClose }: { onDone: () => void; onClose: () => void }) {
  const { t, lang } = useI18n();
  const box = useRef<HTMLDivElement>(null);
  const [err, setErr] = useState('');
  const [cfg, setCfg] = useState<{ google: string | null; email?: boolean } | null>(null);
  const [mail, setMail] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => { communityConfig().then(setCfg); }, []);
  const clientId = cfg?.google ?? null;
  const mailOn = !!cfg?.email;
  useEffect(() => {
    if (!clientId) return;
    let alive = true;
    loadGsi().then(() => {
      if (!alive || !box.current || !window.google) return;
      window.google.accounts.id.initialize({ client_id: clientId, callback: async (r) => { try { await signInGoogle(r.credential); onDone(); } catch { setErr(t('cm.signinFail')); } } });
      window.google.accounts.id.renderButton(box.current, { theme: 'outline', size: 'large', shape: 'pill', text: 'continue_with', width: 280 });
    }).catch(() => { if (!mailOn) setErr(t('cm.signinFail')); }); // e-mail still works when Google's button cannot load
    return () => { alive = false; };
  }, [clientId, mailOn, onDone, t]);
  const send = async () => {
    setBusy(true); setErr('');
    try { await sendEmailLink(mail.trim(), lang, getProfile()?.name || undefined); setSent(true); }
    catch (e) { setErr(e instanceof Error && e.message === 'many' ? t('cm.emailMany') : t('cm.emailFail')); }
    setBusy(false);
  };
  return (
    <div className="sheet-bg" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={t('cm.signinT')}>
        <div className="grab" />
        <div className="row"><h2>{t('cm.signinT')}</h2><button className="icon-btn" onClick={onClose} aria-label={t('h.close')}><IcClose /></button></div>
        <p className="small">{t('cm.signinB')}</p>
        {clientId && <div ref={box} className="cm-gsi" />}
        {clientId && cfg?.email && <p className="cm-or"><span>{t('cm.or')}</span></p>}
        {cfg?.email && (sent ? <p className="alert alert-iyi small" role="status">{t('cm.emailSent')}</p> : (
          <form className="cm-mail" onSubmit={(e) => { e.preventDefault(); if (!busy) void send(); }}>
            <label>{t('cm.emailLabel')}<input type="email" value={mail} onChange={(e) => setMail(e.target.value)} autoComplete="email" inputMode="email" required maxLength={120} /></label>
            <button className="btn" disabled={busy || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(mail.trim())}>{t('cm.emailSend')}</button>
          </form>
        ))}
        {err && <p className="alert alert-dikkat small">{err}</p>}
        <p className="pn-legend">{t('cm.signinPrivacy')}</p>
      </div>
    </div>
  );
}

/** What a journal entry hands to the composer. */
export interface Draft { photo?: Blob; species?: string; caughtOn?: string; place?: string; lengthCm?: number | null }

function Compose({ draft, onClose, onPosted }: { draft: Draft; onClose: () => void; onPosted: (p: CPost) => void }) {
  const { t } = useI18n();
  const app = useApp();
  const list = useMemo(() => { const l = speciesInLake(app.lakeInfo?.id ?? null).list.filter((s) => s.status !== 'listed'); return l.length ? l : SPECIES; }, [app.lakeInfo]);
  const [file, setFile] = useState<Blob | null>(draft.photo ?? null);
  const [species, setSpecies] = useState(draft.species ?? list[0]?.rule ?? 'Egli');
  const [date, setDate] = useState(draft.caughtOn ?? new Date().toISOString().slice(0, 10));
  const [place, setPlace] = useState(draft.place ?? app.spot.name);
  const [len, setLen] = useState(draft.lengthCm ? String(draft.lengthCm) : '');
  const [caption, setCaption] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  const send = async () => {
    if (!file) return setErr(t('cm.needPhoto'));
    setBusy(true); setErr('');
    try {
      // re-encoding removes the photo's metadata (incl. GPS) before upload
      const blob = await compressPhoto(file as File, 1600);
      onPosted(await createPost({ photo: blob, species, caughtOn: date, place, lake: app.lakeInfo?.name ?? '', caption: caption.trim(), lengthCm: len ? Number(len) : null }));
    } catch { setErr(t('cm.postFail')); } finally { setBusy(false); }
  };
  return (
    <div className="sheet-bg" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={t('cm.post')}>
        <div className="grab" />
        <div className="row"><h2>{t('cm.post')}</h2><button className="icon-btn" onClick={onClose} aria-label={t('h.close')}><IcClose /></button></div>
        <div className="pf-form">
          <label className="cm-pick">{preview ? <img src={preview} alt="" /> : <span>{t('cm.pickPhoto')}</span>}<input type="file" accept="image/*" hidden onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></label>
          <label>{t('cm.caption')}<textarea value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={500} rows={2} placeholder={t('cm.captionPh')} /></label>
          <span className="pf-row">
            <label>{t('cm.species')}<select value={species} onChange={(e) => setSpecies(e.target.value)}>{list.map((s) => <option key={s.id} value={s.rule}>{t(spNameKey(s.rule))}</option>)}</select></label>
            <label>{t('cm.length')}<input type="number" inputMode="numeric" min={3} max={250} value={len} onChange={(e) => setLen(e.target.value)} placeholder="cm" /></label>
          </span>
          <label>{t('cm.place')}<input value={place} onChange={(e) => setPlace(e.target.value)} maxLength={80} /></label>
          <label>{t('cm.date')}<input type="date" value={date} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setDate(e.target.value)} /></label>
          <p className="pn-legend">{t('cm.placeNote')}</p>
          {err && <p className="alert alert-dikkat small">{err}</p>}
          <button className="btn" onClick={send} disabled={busy}>{busy ? t('cm.sending') : t('cm.publish')}</button>
        </div>
      </div>
    </div>
  );
}
