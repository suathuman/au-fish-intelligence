import { useEffect, useMemo, useRef, useState } from 'react';
import { useI18n } from '../i18n';
import { useApp } from '../hooks/useData';
import { spNameKey } from '../components/day';
import { IcBell, IcChat, IcClose, IcGear, IcPlus, IcShare } from '../components/icons';
import { openSettings } from '../lib/ui';
import Chats from '../components/Chats';
import { COMMUNITY, type Post } from '../data/community';
import ShareApp from '../components/ShareApp';
import League from '../components/League';
import { FishPhoto, useFishCredits } from '../components/fishPhoto';
import { SPECIES, speciesInLake } from '../fishing/species';
import { compressPhoto } from '../services/journal';
import { getProfile } from '../lib/profile';
import { METHODS } from '../lib/angler';
import { BAITS, type BaitId } from '../lib/baits';
import { currentHourIndex } from '../lib/time';
import type { TKey } from '../i18n/tr';
import {
  acceptTerms, activity, addComment, communityConfig, createPost, deleteComment, deletePost, getMe, getPost, listComments, listPosts, loadGsi, markActivitySeen, onActivity, onMe,
  postLink, reportComment, reportPost, sendEmailLink, setBlock, setFollow, signInGoogle, takeSharedPost, toggleLike, topPosts, unseenActivity, userProfile,
  searchUsers, todayLakes, type FoundUser, type Activity, type CComment, type Cond, type CPost, type Me, type Profile, type TodayLake,
  listChats,
} from '../services/community';
import { useAngler } from '../lib/angler';
import { InviteTeaser } from '../components/InviteBoost';
import { linkCurrentSub } from '../services/push';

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

/** Number of new Petri Heil / comments / followers (badge on the Community tab and the bell). */
export const useUnseen = () => { const [n, setN] = useState(unseenActivity()); useEffect(() => onActivity(() => setN(unseenActivity())), []); return n; };
type Scope = 'foryou' | 'following' | 'lake' | 'league';
/** Errors the server explains: 428 = community rules not yet accepted, 422 = text with insults. */
const status = (e: unknown) => (e as { status?: number })?.status;

/** Community: a Switzerland-wide feed of catches (photo, place, Petri Heil, comments, follows, profiles) + the developer's featured profile. */
export default function Community({ onLog, draft, onDraftUsed }: { onLog: () => void; draft?: Draft | null; onDraftUsed?: () => void }) {
  const { t } = useI18n();
  const app = useApp();
  const credits = useFishCredits();
  const me = useMe();
  const unseen = useUnseen();
  const [enabled, setEnabled] = useState(false);
  const [scope, setScope] = useState<Scope>('foryou');
  const [lakeSel, setLakeSel] = useState(''); // a lake chosen in "Wo beisst es gerade?"
  const [today, setToday] = useState<TodayLake[]>([]);
  const angler = useAngler();
  const [species, setSpecies] = useState('');
  const [feed, setFeed] = useState<CPost[]>([]);
  const [top, setTop] = useState<CPost[]>([]);
  const [more, setMore] = useState(false);
  const [open, setOpen] = useState<Post | null>(null);
  const [compose, setCompose] = useState<Draft | null>(null);
  const [signIn, setSignIn] = useState(false);
  const [comments, setComments] = useState<CPost | null>(null);
  const [single, setSingle] = useState<CPost | null>(null);
  const [profile, setProfile] = useState<string | null>(null);
  const [rules, setRules] = useState<null | (() => void)>(null);
  const [acts, setActs] = useState(false);
  const [dmOpen, setDmOpen] = useState<null | { to: { id: string; name: string; photo: string | null } | null }>(null);
  const [dmUnread, setDmUnread] = useState(0);
  useEffect(() => { if (!me) return; const f = () => listChats().then((r) => setDmUnread(r.chats.reduce((a, c) => a + (c.muted ? 0 : c.unread) + (c.incoming ? 1 : 0), 0))).catch(() => undefined); f(); const iv = setInterval(f, 60e3); return () => clearInterval(iv); }, [me, dmOpen]);
  const [find, setFind] = useState(false);
  const [msg, setMsg] = useState('');
  const p = COMMUNITY;
  const myLake = app.lakeInfo?.name ?? '';
  const lake = lakeSel || myLake;
  const flash = (s: string) => { setMsg(s); setTimeout(() => setMsg(''), 2500); };
  const q = (offset = 0) => ({ lake: scope === 'lake' ? lake : undefined, following: scope === 'following', species: species || undefined, foryou: scope === 'foryou' ? { offset, myLake, targets: angler.targets } : undefined });

  useEffect(() => { communityConfig().then((c) => setEnabled(c.enabled)); }, []);
  useEffect(() => {
    if (!enabled || scope === 'league') return;
    listPosts(undefined, q()).then((l) => { setFeed(l); setMore(l.length === 30); }).catch(() => setFeed([]));
  }, [enabled, scope, lake, species, me?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (enabled) { topPosts().then(setTop).catch(() => undefined); todayLakes().then(setToday).catch(() => undefined); } }, [enabled, me?.id]);
  useEffect(() => { if (enabled && me) activity().catch(() => undefined); }, [enabled, me?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  // a shared link (?post=…) opens that catch
  useEffect(() => { const id = enabled && takeSharedPost(); if (id) getPost(id).then(setSingle).catch(() => flash(t('cm.postGone'))); }, [enabled]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (draft && enabled) { if (me) setCompose(draft); else setSignIn(true); onDraftUsed?.(); } }, [draft, enabled, me, onDraftUsed]);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(null); };
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  }, [open]);

  /** Runs `f` once the community rules are accepted (asked a single time, before the first post or comment). */
  const withRules = (f: () => void) => { if (getMe()?.terms) f(); else setRules(() => f); };
  const share = () => { if (!enabled) return onLog(); if (me) withRules(() => setCompose({})); else setSignIn(true); };
  const update = (x: CPost) => { const f = (l: CPost[]) => l.map((y) => (y.id === x.id ? x : y)); setFeed(f); setTop(f); setSingle((s) => (s?.id === x.id ? x : s)); };
  const like = async (x: CPost) => {
    if (!me) return setSignIn(true);
    update({ ...x, liked: !x.liked, likes: (x.likes ?? 0) + (x.liked ? -1 : 1) });
    try { const r = await toggleLike(x.id); update({ ...x, liked: r.liked, likes: r.likes }); } catch { update(x); }
  };
  const gone = (id: string) => { setFeed((l) => l.filter((y) => y.id !== id)); setTop((l) => l.filter((y) => y.id !== id)); setSingle(null); };
  const blocked = (uid: string) => { setFeed((l) => l.filter((y) => y.author?.id !== uid)); setTop((l) => l.filter((y) => y.author?.id !== uid)); setSingle(null); flash(t('cm.blocked')); };
  const loading = useRef(false);
  const loadMore = async () => {
    const last = feed[feed.length - 1]; if (!last || loading.current) return;
    loading.current = true;
    try { const l = await listPosts(last.created, q(feed.length)); setFeed((f) => [...f, ...l.filter((x) => !f.some((y) => y.id === x.id))]); setMore(l.length === 30); } catch { setMore(false); } finally { loading.current = false; }
  };
  // endless feed: the next 30 load by themselves shortly before the end
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = end.current; if (!el || !more || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver((e) => { if (e[0]?.isIntersecting) void loadMore(); }, { rootMargin: '800px' });
    io.observe(el); return () => io.disconnect();
  }); // re-armed after every render (feed length changes)
  const fishes = useMemo(() => { const l = speciesInLake(app.lakeInfo?.id ?? null).list.filter((s) => s.status !== 'listed'); return (l.length ? l : SPECIES).map((s) => s.rule).filter((r, i, a) => a.indexOf(r) === i); }, [app.lakeInfo]);
  const card = (x: CPost) => <PostCard key={x.id} x={x} me={me} onLike={() => like(x)} onComments={() => setComments(x)} onProfile={(id) => setProfile(id)} onGone={() => gone(x.id)} onBlocked={blocked} flash={flash} />;

  return (
    <div className="stack">
      {!enabled && <div className="cm-bar"><span /><button className="icon-btn cm-bell" onClick={openSettings} aria-label={t('set.title')}><IcGear size={20} /></button></div>}
      {enabled && (
        <div className="cm-bar">
          {me ? <button className="cm-me" onClick={() => setProfile(me.id)} aria-label={t('cm.myProfile')}><Avatar name={me.name} photo={me.photo} size={32} /><span className="small">{t('cm.myProfile')}</span></button> : <span className="small muted">{t('cm.joinHint')}</span>}
          {me && <button className="icon-btn cm-bell" onClick={() => setDmOpen({ to: null })} aria-label={dmUnread ? `${t('dm.title')} (${dmUnread})` : t('dm.title')}><IcChat size={20} />{dmUnread > 0 && <span className="cm-badge">{dmUnread > 9 ? '9+' : dmUnread}</span>}</button>}
          {me && <button className="icon-btn cm-bell" onClick={() => setActs(true)} aria-label={unseen ? `${t('cm.activity')} (${unseen})` : t('cm.activity')}><IcBell size={20} />{unseen > 0 && <span className="cm-badge">{unseen > 9 ? '9+' : unseen}</span>}</button>}
          <button className="btn cm-share" onClick={share}><IcPlus size={16} /> {t('cm.post')}</button>
          <button className="icon-btn cm-bell" onClick={openSettings} aria-label={t('set.title')}><IcGear size={20} /></button>
        </div>
      )}
      {msg && <p className="toast" role="status">{msg}</p>}

      {enabled && (
        <>
          {/* Fishbrain-like: three tabs, then fish picture tiles as the species filter */}
          <div className="utabs cm-tabs" role="tablist">
            <button role="tab" aria-selected={scope === 'foryou'} className={scope === 'foryou' ? 'on' : ''} onClick={() => { setScope('foryou'); setLakeSel(''); }}>{t('cm.feed')}</button>
            {lake && <button role="tab" aria-selected={scope === 'lake'} className={scope === 'lake' ? 'on' : ''} onClick={() => setScope('lake')}>{lakeSel && lakeSel !== myLake ? lakeSel : t('cm.area')}</button>}
            <button role="tab" aria-selected={scope === 'league'} className={scope === 'league' ? 'on' : ''} onClick={() => setScope('league')}>🏆 {t('lg.tab')}</button>
            {me && <button role="tab" aria-selected={scope === 'following'} className={scope === 'following' ? 'on' : ''} onClick={() => setScope('following')}>{t('cm.following')}</button>}
          </div>
          {scope === 'league' && <League lake={myLake} onShare={share} onProfile={(id) => setProfile(id)} onPost={(id) => { getPost(id).then(setSingle).catch(() => flash(t('cm.postGone'))); }} />}
          {scope !== 'league' && <>
          <div className="cm-fish" role="group" aria-label={t('cm.species')}>
            <button className={!species ? 'on' : ''} onClick={() => setSpecies('')}><span className="cm-fish-stack" aria-hidden="true">{fishes.slice(0, 3).map((r) => <FishPhoto key={r} id={r} credits={credits} />)}</span><span>{t('cm.allFish')}</span></button>
            {fishes.map((r) => (
              <button key={r} className={species === r ? 'on' : ''} onClick={() => setSpecies(species === r ? '' : r)} aria-pressed={species === r}>
                <FishPhoto id={r} credits={credits} /><span>{t(spNameKey(r))}</span>
              </button>
            ))}
          </div>
          {scope === 'foryou' && !species && today.length > 0 && (
            <section className="cm-today" aria-label={t('cm.todayT')}>
              <h3 className="cm-h">{t('cm.todayT')}</h3>
              <ul>{today.slice(0, 8).map((g) => (
                <li key={g.lake}><button onClick={() => { setLakeSel(g.lake); setScope('lake'); }}>
                  <b>{g.lake}</b><span className="cm-today-n">{g.n === 1 ? t('cm.todayOne') : t('cm.todayN', { n: g.n })}</span>
                  <small className="muted">{Object.entries(g.species).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([sp, n]) => `${t(spNameKey(sp))} ${n}`).join(' · ')}</small>
                </button></li>
              ))}</ul>
            </section>
          )}
          {scope === 'foryou' && !species && top.length > 1 && (
            <section className="cm-top" aria-label={t('cm.top')}>
              <h3 className="cm-h">{t('cm.top')}</h3>
              <ul>{top.map((x) => <li key={x.id}><button onClick={() => setSingle(x)}><img src={x.img} alt={t(spNameKey(x.species))} loading="lazy" /><span className="cm-tag">{t(spNameKey(x.species))} · {x.likes}</span></button></li>)}</ul>
            </section>
          )}
          {feed.length === 0 && <p className="small muted cm-empty">{scope === 'following' ? t('cm.followEmpty') : t('cm.emptyFeed')}</p>}
          <div className="cm-feed">{feed.map(card)}</div>
          {more && <div ref={end} className="cm-end"><button className="btn-ghost" onClick={() => void loadMore()}>{t('cm.loadMore')}</button></div>}
          </>}
        </>
      )}

      {!enabled && <>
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
          <li key={x.img}><button onClick={() => setOpen(x)} aria-label={`${t(spNameKey(x.species))}, ${x.date}`}>
            <img src={`/community/${x.img}-t.webp`} alt="" loading="lazy" width={260} height={347} /><span className="cm-tag">{t(spNameKey(x.species))}</span>
          </button></li>
        ))}
      </ul>
      </>}

      {(!enabled || (feed.length < 3 && scope !== 'league')) && <section className="cm-cta">
        <b>{t('cm.ctaT')}</b>
        <p className="small">{enabled ? t('cm.ctaLive') : t('cm.ctaB')}</p>
        <div className="cm-cta-b"><button className="btn" onClick={share}>{enabled ? t('cm.post') : t('cm.ctaBtn')}</button><ShareApp compact /></div>
        {enabled && <button className="cm-link small" onClick={() => setRules(() => () => undefined)}>{t('cm.rulesT')}</button>}
      </section>}
      {enabled && <InviteTeaser />}

      {open && <Lightbox open={open} onClose={() => setOpen(null)} />}
      {single && (
        <div className="sheet-bg" onClick={() => setSingle(null)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={t(spNameKey(single.species))}>
            <div className="grab" />
            <div className="row"><span /><button className="icon-btn" onClick={() => setSingle(null)} aria-label={t('h.close')}><IcClose /></button></div>
            {card(single)}
          </div>
        </div>
      )}
      {comments && <CommentsSheet post={comments} me={me} withRules={withRules} onClose={() => setComments(null)} onCount={(n) => update({ ...comments, comments: n })} onNeedSignIn={() => setSignIn(true)} onProfile={(id) => { setComments(null); setProfile(id); }} />}
      {dmOpen && <Chats startWith={dmOpen.to} onClose={() => setDmOpen(null)} />}
      {profile && <ProfileSheet id={profile} me={me} onMessage={(u) => { setProfile(null); setDmOpen({ to: u }); }} onClose={() => setProfile(null)} onPost={(x) => { setProfile(null); setSingle(x); }} onBlocked={(uid) => { setProfile(null); blocked(uid); }} onNeedSignIn={() => { setProfile(null); setSignIn(true); }} />}
      {find && <SearchSheet onClose={() => setFind(false)} onProfile={(id) => { setFind(false); setProfile(id); }} />}
      {acts && <ActivitySheet onClose={() => setActs(false)} onPost={(id) => { setActs(false); getPost(id).then(setSingle).catch(() => flash(t('cm.postGone'))); }} onProfile={(id) => { setActs(false); setProfile(id); }} />}
      {signIn && enabled && <SignIn onDone={() => { setSignIn(false); withRules(() => setCompose(draft ?? {})); }} onClose={() => setSignIn(false)} />}
      {rules && <RulesSheet signedIn={!!me} onClose={() => setRules(null)} onAccept={() => { const f = rules; setRules(null); f(); }} />}
      {compose && me && <Compose draft={compose} onClose={() => setCompose(null)} onNeedRules={() => withRules(() => undefined)} onPosted={(x) => { setFeed([x, ...feed]); setCompose(null); flash(t('cm.posted')); }} />}
    </div>
  );
}

function Lightbox({ open, onClose }: { open: Post; onClose: () => void }) {
  const { t } = useI18n();
  const date = useDate();
  return (
    <div className="sheet-bg cm-lb" onClick={onClose} role="dialog" aria-label={t(spNameKey(open.species))}>
      <figure onClick={(e) => e.stopPropagation()}>
        <img src={`/community/${open.img}.webp`} alt={t(spNameKey(open.species))} />
        <figcaption><span><b>{t(spNameKey(open.species))}</b> · {date(open.date)} · {open.place}</span><span className="cm-by">{COMMUNITY.name} <Verified label={t('cm.verified')} /></span></figcaption>
        <button className="icon-btn cm-x" onClick={onClose} aria-label={t('h.close')}><IcClose /></button>
      </figure>
    </div>
  );
}

const DIRS = ['N', 'NO', 'O', 'SO', 'S', 'SW', 'W', 'NW'];
/** "Wasser 14 °C · Luft 9 °C · Wind 12 km/h SW · 1018 hPa" — only the values that were measured. */
function condLine(t: T, c: Cond | null | undefined) {
  if (!c) return '';
  const r = (v: number) => Math.round(v);
  return [c.water != null && `${t('cm.water')} ${r(c.water)} °C`, c.air != null && `${t('cm.air')} ${r(c.air)} °C`,
    c.wind != null && `${t('cm.wind')} ${r(c.wind)} km/h${c.dir != null ? ` ${DIRS[Math.round(c.dir / 45) % 8]}` : ''}`, c.pressure != null && `${r(c.pressure)} hPa`].filter(Boolean).join(' · ');
}

/** One catch in the feed: who, photo, Petri Heil, comments, share, details (species, length, method, conditions). */
function PostCard({ x, me, onLike, onComments, onProfile, onGone, onBlocked, flash }: { x: CPost; me: Me | null; onLike: () => void; onComments: () => void; onProfile: (id: string) => void; onGone: () => void; onBlocked: (uid: string) => void; flash: (s: string) => void }) {
  const { t } = useI18n();
  const date = useDate();
  const cond = condLine(t, x.cond);
  const shareIt = async () => {
    const url = postLink(x.id);
    try {
      if (navigator.share) await navigator.share({ title: `${t(spNameKey(x.species))} · Bisszyt`, url });
      else { await navigator.clipboard.writeText(url); flash(t('cm.linkCopied')); }
    } catch { /* cancelled */ }
  };
  return (
    <article className="cm-card">
      <header>
        <button className="cm-who-b" onClick={() => x.author && onProfile(x.author.id)}>
          <Avatar name={x.author?.name ?? ''} photo={x.author?.photo ?? null} />
          <span><b>{x.author?.name}{x.author?.verified && <Verified label={t('cm.verified')} />}</b><small>{[date(x.caughtOn), x.lake || x.place, x.kind !== 'q' && x.species ? t(spNameKey(x.species)) : ''].filter(Boolean).join(' · ')}</small></span>
        </button>
        <PostMenu x={x} me={me} t={t} onGone={onGone} onReported={() => flash(t('cm.reported'))} onBlocked={onBlocked} />
      </header>
      {x.kind === 'q' || !x.img
        ? <div className="cm-q"><span className="chip am-chip">{t('cm.question')}{x.species && x.species !== 'all' ? ` · ${t(spNameKey(x.species))}` : ''}</span><p>{x.caption}</p></div>
        : <div className="cm-pic">
            <img className="cm-photo" src={x.img} alt={t(spNameKey(x.species))} loading="lazy" onDoubleClick={() => !x.liked && onLike()} />
            {x.pb && <span className="cm-pb" title={t('cm.pbT')}>PB</span>}
            {(x.lengthCm || x.weightG || (x.method && (METHODS as readonly string[]).includes(x.method))) && (
              <div className="cm-size">{x.weightG ? <b>{kg(x.weightG)} kg</b> : null}{x.lengthCm ? <b>{x.lengthCm} cm</b> : null}{x.method && (METHODS as readonly string[]).includes(x.method) ? <span>{t(`am.m.${x.method}` as TKey)}</span> : null}</div>
            )}
          </div>}
      <div className="cm-acts">
        <button className={x.liked ? 'cm-ph on' : 'cm-ph'} onClick={onLike} aria-pressed={!!x.liked} aria-label={t('cm.like')}><Heart on={!!x.liked} /><span>{t('cm.like')}{x.likes ? ` · ${x.likes}` : ''}</span></button>
        <button onClick={onComments} aria-label={t('cm.comments')}><Bubble /><span>{t('cm.comment')}</span></button>
        <button className="cm-sh" onClick={shareIt} aria-label={t('cm.share')}><IcShare size={22} /><span>{t('cm.share')}</span></button>
      </div>
      {x.kind === 'q' ? <button className="btn-ghost cm-answer" onClick={onComments}>{t('cm.answer')}{x.comments ? ` (${x.comments})` : ''}</button> : <>
      {cond && <p className="cm-cond small muted">{cond}</p>}
      {x.caption && <p className="cm-text">{x.caption}</p>}
      </>}
      {x.kind !== 'q' && (x.comments ?? 0) > 0 && <button className="cm-more" onClick={onComments}>{t('cm.showComments', { n: x.comments ?? 0 })}</button>}
    </article>
  );
}

function PostMenu({ x, me, t, onGone, onReported, onBlocked }: { x: CPost; me: Me | null; t: T; onGone: () => void; onReported: () => void; onBlocked: (uid: string) => void }) {
  const [o, setO] = useState(false);
  if (!me) return null;
  const mine = x.author?.id === me.id || me.verified;
  return (
    <span className="cm-menu">
      <button className="cm-dots" onClick={() => setO(!o)} aria-label={t('cm.menu')} aria-expanded={o}>···</button>
      {o && <span className="cm-pop">
        {mine ? <button onClick={async () => { setO(false); await deletePost(x.id).catch(() => undefined); onGone(); }}>{t('cm.delete')}</button>
          : <>
            <button onClick={async () => { setO(false); await reportPost(x.id).catch(() => undefined); onReported(); }}>{t('cm.report')}</button>
            {x.author && <button onClick={async () => { setO(false); const a = x.author!.id; await setBlock(a, true).catch(() => undefined); onBlocked(a); }}>{t('cm.block')}</button>}
          </>}
      </span>}
    </span>
  );
}

function CommentsSheet({ post, me, withRules, onClose, onCount, onNeedSignIn, onProfile }: { post: CPost; me: Me | null; withRules: (f: () => void) => void; onClose: () => void; onCount: (n: number) => void; onNeedSignIn: () => void; onProfile: (id: string) => void }) {
  const { t, locale } = useI18n();
  const [list, setList] = useState<CComment[] | null>(null);
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [parent, setParent] = useState<CComment | null>(null);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { listComments(post.id).then(setList).catch(() => setList([])); }, [post.id]);
  const reply = (c: CComment) => { if (!me) return onNeedSignIn(); const top = c.parent ? list?.find((y) => y.id === c.parent) ?? c : c; setParent(top); const tag = `@${c.author.name.split(' ')[0]} `; setBody((b) => (b.startsWith(tag) ? b : tag + b)); input.current?.focus(); };
  // replies sit under the comment they answer (one level, like Instagram)
  const ordered = useMemo(() => { const l = list ?? []; const tops = l.filter((c) => !c.parent || !l.some((y) => y.id === c.parent)); return tops.flatMap((c) => [c, ...l.filter((y) => y.parent === c.id)]); }, [list]);
  const send = async () => {
    if (!me) return onNeedSignIn();
    const b = body.trim(); if (!b) return;
    setBusy(true); setErr('');
    try { const c = await addComment(post.id, b, parent?.id); const l = [...(list ?? []), c]; setList(l); onCount(l.length); setBody(''); setParent(null); }
    catch (e) { if (status(e) === 428) withRules(() => void send()); else if (status(e) === 422) setErr(t('cm.offensive')); else setErr(t('cm.postFail')); } // keep the text
    finally { setBusy(false); }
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
            {ordered.map((c) => (
              <li key={c.id} className={c.parent ? 'cm-reply' : ''}>
                <button className="cm-c-av" onClick={() => onProfile(c.author.id)}><Avatar name={c.author.name} photo={c.author.photo} size={30} /></button>
                <div><p><b>{c.author.name}</b>{c.author.verified && <Verified label={t('cm.verified')} />} {c.body}</p>
                  <small className="muted">{when(c.created)} · <button className="cm-link" onClick={() => reply(c)}>{t('cm.reply')}</button>{me && (c.mine || post.author?.id === me.id || me.verified)
                    ? <> · <button className="cm-link" onClick={async () => { await deleteComment(c.id).catch(() => undefined); const l = list.filter((y) => y.id !== c.id); setList(l); onCount(l.length); }}>{t('cm.delete')}</button></>
                    : me ? <> · <button className="cm-link" onClick={async () => { await reportComment(c.id).catch(() => undefined); setList(list.filter((y) => y.id !== c.id)); }}>{t('cm.report')}</button></> : null}</small></div>
              </li>
            ))}
          </ul>
        )}
        {err && <p className="alert alert-dikkat small">{err}</p>}
        {parent && <p className="small muted cm-replying">{t('cm.replyingTo', { name: parent.author.name })} <button className="cm-link" onClick={() => { setParent(null); setBody(''); }}>×</button></p>}
        <div className="cm-add"><input ref={input} value={body} onChange={(e) => setBody(e.target.value)} maxLength={500} placeholder={t('cm.writeComment')} aria-label={t('cm.writeComment')} onKeyDown={(e) => { if (e.key === 'Enter') send(); }} /><button className="btn" onClick={send} disabled={busy || !body.trim()}>{t('cm.send')}</button></div>
      </div>
    </div>
  );
}

function ProfileSheet({ id, me, onMessage, onClose, onPost, onBlocked, onNeedSignIn }: { id: string; me: Me | null; onMessage: (u: { id: string; name: string; photo: string | null }) => void; onClose: () => void; onPost: (p: CPost) => void; onBlocked: (uid: string) => void; onNeedSignIn: () => void }) {
  const { t } = useI18n();
  const [d, setD] = useState<Profile | null>(null);
  useEffect(() => { userProfile(id).then(setD).catch(() => setD(null)); }, [id]);
  const self = me?.id === id;
  const follow = async () => {
    if (!me) return onNeedSignIn();
    if (!d) return;
    const on = !d.following;
    setD({ ...d, following: on, followers: d.followers + (on ? 1 : -1) });
    try { await setFollow(id, on); } catch { setD(d); }
  };
  const block = async () => {
    if (!d) return;
    if (d.blocked) { await setBlock(id, false).catch(() => undefined); setD({ ...d, blocked: false }); userProfile(id).then(setD).catch(() => undefined); }
    else { await setBlock(id, true).catch(() => undefined); onBlocked(id); }
  };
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
                <p className="cm-stats"><span><b>{d.posts.length}</b> {t('cm.catches')}</span><span><b>{d.followers}</b> {t('cm.followers')}</span><span><b>{d.followingN}</b> {t('cm.followingN')}</span></p>
                {d.user.spot ? <p className="cm-meta">{t('cm.spot')}: <b>{d.user.spot}</b></p> : null}
                {d.user.phone && <a className="small" href={`tel:${d.user.phone.replace(/[^+0-9]/g, '')}`}>{d.user.phone}</a>}
                {d.user.email && <a className="small" href={`mailto:${d.user.email}`}>{d.user.email}</a>}
              </div>
            </section>
            {!self && !d.blocked && (
              <div className="cm-prof-act">
                <button className={d.following ? 'btn-ghost cm-follow' : 'btn cm-follow'} onClick={follow} aria-pressed={d.following}>{d.following ? t('cm.unfollow') : t('cm.follow')}</button>
                <button className="btn-ghost cm-follow" onClick={() => (me ? onMessage({ id: d.user.id, name: d.user.name, photo: d.user.photo ?? null }) : onNeedSignIn())}>{t('dm.message')}</button>
              </div>
            )}
            {d.blocked ? <p className="small muted">{t('cm.blockedInfo')}</p> : d.posts.length === 0 ? <p className="small muted">{t('cm.noPosts')}</p> : (
              <ul className="cm-grid">{d.posts.map((x) => <li key={x.id}><button onClick={() => onPost(x)}><img src={x.img} alt="" loading="lazy" /><span className="cm-tag">{t(spNameKey(x.species))}</span></button></li>)}</ul>
            )}
            {!self && me && <button className="cm-link small cm-block" onClick={block}>{d.blocked ? t('cm.unblock') : t('cm.block')}</button>}
          </>
        )}
      </div>
    </div>
  );
}

/** What happened around me: Petri Heil, comments and new followers (newest first). Opening it marks everything read. */
function ActivitySheet({ onClose, onPost, onProfile }: { onClose: () => void; onPost: (id: string) => void; onProfile: (id: string) => void }) {
  const { t, locale } = useI18n();
  const [list, setList] = useState<Activity[] | null>(null);
  useEffect(() => { activity().then((l) => { setList(l); void markActivitySeen(); }).catch(() => setList([])); }, []);
  const when = (ms: number) => new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(ms);
  return (
    <div className="sheet-bg" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={t('cm.activity')}>
        <div className="grab" />
        <div className="row"><h2>{t('cm.activity')}</h2><button className="icon-btn" onClick={onClose} aria-label={t('h.close')}><IcClose /></button></div>
        {list == null ? <p className="small muted">…</p> : list.length === 0 ? <p className="small muted">{t('cm.noActivity')}</p> : (
          <ul className="cm-act">
            {list.map((a, i) => (
              <li key={`${a.kind}-${a.created}-${i}`}>
                <button className="cm-c-av" onClick={() => onProfile(a.actor.id)}><Avatar name={a.actor.name} photo={a.actor.photo} size={34} /></button>
                <button className="cm-act-t" onClick={() => (a.post ? onPost(a.post.id) : onProfile(a.actor.id))}>
                  <span>{t(`cm.act.${a.kind}` as TKey, { name: a.actor.name })}{a.body ? <> „{a.body}“</> : null}</span>
                  <small className="muted">{when(a.created)}</small>
                </button>
                {a.post && <img src={a.post.img} alt="" width={40} height={40} loading="lazy" />}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

/** Find anglers by name — like searching a profile on Instagram. Nobody is pinned or promoted; results come only from typing. */
function SearchSheet({ onClose, onProfile }: { onClose: () => void; onProfile: (id: string) => void }) {
  const { t } = useI18n();
  const [q, setQ] = useState('');
  const [res, setRes] = useState<FoundUser[] | null>(null);
  useEffect(() => {
    const s = q.trim(); if (s.length < 2) { setRes(null); return; }
    const h = setTimeout(() => { searchUsers(s).then(setRes).catch(() => setRes([])); }, 250);
    return () => clearTimeout(h);
  }, [q]);
  return (
    <div className="sheet-bg" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={t('cm.search')}>
        <div className="grab" />
        <div className="row"><h2>{t('cm.search')}</h2><button className="icon-btn" onClick={onClose} aria-label={t('h.close')}><IcClose /></button></div>
        <input className="cm-find" autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('cm.searchPh')} aria-label={t('cm.searchPh')} maxLength={40} />
        {res && res.length === 0 && <p className="small muted">{t('cm.searchNone')}</p>}
        {res && res.length > 0 && <ul className="cm-act">{res.map((u) => (
          <li key={u.id}><button className="cm-act-t cm-found" onClick={() => onProfile(u.id)}><Avatar name={u.name} photo={u.photo} size={40} /><span><b>{u.name}{u.verified && <Verified label={t('cm.verified')} />}</b><small className="muted">{t('cm.posts', { n: u.posts })}{u.spot ? ` · ${u.spot}` : ''}</small></span></button></li>
        ))}</ul>}
      </div>
    </div>
  );
}

/** Community rules — accepted once before the first post or comment (App Store guideline 1.2: zero tolerance, report, block). */
function RulesSheet({ signedIn, onAccept, onClose }: { signedIn: boolean; onAccept: () => void; onClose: () => void }) {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  const accepted = !!getMe()?.terms;
  const ok = async () => { setBusy(true); try { await acceptTerms(); onAccept(); } catch { setBusy(false); } };
  return (
    <div className="sheet-bg" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={t('cm.rulesT')}>
        <div className="grab" />
        <div className="row"><h2>{t('cm.rulesT')}</h2><button className="icon-btn" onClick={onClose} aria-label={t('h.close')}><IcClose /></button></div>
        <ol className="cm-rules">{(['1', '2', '3', '4', '5'] as const).map((k) => <li key={k}>{t(`cm.rule${k}` as TKey)}</li>)}</ol>
        {signedIn && !accepted ? <button className="btn" onClick={ok} disabled={busy}>{t('cm.rulesOk')}</button> : <button className="btn-ghost" onClick={onClose}>OK</button>}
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
      window.google.accounts.id.initialize({ client_id: clientId, callback: async (r) => { try { await signInGoogle(r.credential); void linkCurrentSub(); onDone(); } catch { setErr(t('cm.signinFail')); } } });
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
/** "1,2" kg → 1200 g; empty or implausible (under 10 g, over 100 kg) → null. */
export const gramsOf = (s: string): number | null => { const n = Number(s.trim().replace(',', '.')); return s.trim() && Number.isFinite(n) && n >= 0.01 && n <= 100 ? Math.round(n * 1000) : null; };
const kg = (g: number) => (g >= 10000 ? (g / 1000).toFixed(1) : (g / 1000).toFixed(2)).replace(/\.?0+$/, '');
export interface Draft { question?: boolean; photo?: Blob; species?: string; caughtOn?: string; place?: string; lengthCm?: number | null; method?: string; bait?: BaitId | null; cond?: Cond | null }

function Compose({ draft, onClose, onPosted, onNeedRules }: { draft: Draft; onClose: () => void; onPosted: (p: CPost) => void; onNeedRules: () => void }) {
  const { t } = useI18n();
  const app = useApp();
  const list = useMemo(() => { const l = speciesInLake(app.lakeInfo?.id ?? null).list.filter((s) => s.status !== 'listed'); return l.length ? l : SPECIES; }, [app.lakeInfo]);
  const [file, setFile] = useState<Blob | null>(draft.photo ?? null);
  const [species, setSpecies] = useState(draft.species ?? list[0]?.rule ?? 'Egli');
  const [date, setDate] = useState(draft.caughtOn ?? new Date().toISOString().slice(0, 10));
  const [place, setPlace] = useState(draft.place ?? app.spot.name);
  const [len, setLen] = useState(draft.lengthCm ? String(draft.lengthCm) : '');
  const [wt, setWt] = useState('');
  const [caption, setCaption] = useState('');
  const [method, setMethod] = useState(draft.method ?? '');
  const [bait, setBait] = useState<BaitId | ''>(draft.bait ?? '');
  const today = new Date().toISOString().slice(0, 10);
  /** Conditions: from the journal entry if it has them, else — only for a catch from today — the live values right now. */
  const cond = useMemo<Cond | null>(() => {
    if (draft.cond && Object.keys(draft.cond).length) return draft.cond;
    if (date !== today) return null;
    const f = app.forecast.data; const h = f ? f.hours[currentHourIndex(f.times)] : null;
    const c: Cond = {};
    const w = app.waterTempAt(Date.now()); if (w != null) c.water = w;
    if (h?.temperature != null) c.air = h.temperature; if (h?.windSpeed != null) c.wind = h.windSpeed; if (h?.windDir != null) c.dir = h.windDir; if (h?.pressure != null) c.pressure = h.pressure;
    return Object.keys(c).length ? c : null;
  }, [draft.cond, date, today, app]);
  const [withCond, setWithCond] = useState(true);
  const [ask, setAsk] = useState(!!draft.question); // "Frage" instead of a catch
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  const send = async () => {
    if (ask) {
      if (caption.trim().length < 8) return setErr(t('cm.qShort'));
      setBusy(true); setErr('');
      try { onPosted(await createPost({ question: true, species: species || 'all', caughtOn: today, place, lake: app.lakeInfo?.name ?? '', caption: caption.trim() })); }
      catch (e) { if (status(e) === 428) onNeedRules(); else setErr(status(e) === 422 ? t('cm.offensive') : t('cm.postFail')); }
      finally { setBusy(false); }
      return;
    }
    if (!file) return setErr(t('cm.needPhoto'));
    setBusy(true); setErr('');
    try {
      // re-encoding removes the photo's metadata (incl. GPS) before upload
      const blob = await compressPhoto(file as File, 1600);
      onPosted(await createPost({ photo: blob, species, caughtOn: date, place, lake: app.lakeInfo?.name ?? '', caption: caption.trim(), lengthCm: len ? Number(len) : null, weightG: gramsOf(wt), method: method || undefined, bait: bait || null, cond: withCond ? cond : null }));
    } catch (e) {
      if (status(e) === 428) onNeedRules(); else setErr(status(e) === 422 ? t('cm.offensive') : t('cm.postFail'));
    } finally { setBusy(false); }
  };
  return (
    <div className="sheet-bg" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={t('cm.post')}>
        <div className="grab" />
        <div className="row"><h2>{t('cm.post')}</h2><button className="icon-btn" onClick={onClose} aria-label={t('h.close')}><IcClose /></button></div>
        <div className="seg cm-kind" role="radiogroup">
          <button role="radio" aria-checked={!ask} className={!ask ? 'on' : ''} onClick={() => setAsk(false)}>{t('cm.kindCatch')}</button>
          <button role="radio" aria-checked={ask} className={ask ? 'on' : ''} onClick={() => setAsk(true)}>{t('cm.kindQ')}</button>
        </div>
        {ask ? (
          <div className="pf-form">
            <label>{t('cm.qLabel')}<textarea value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={500} rows={3} placeholder={t('cm.qPh', { lake: app.lakeInfo?.name ?? 'Zürichsee' })} /></label>
            <label>{t('cm.species')}<select value={species} onChange={(e) => setSpecies(e.target.value)}><option value="all">{t('cm.allFish')}</option>{list.map((s) => <option key={s.id} value={s.rule}>{t(spNameKey(s.rule))}</option>)}</select></label>
            {err && <p className="alert alert-dikkat small">{err}</p>}
            <button className="btn" onClick={send} disabled={busy}>{busy ? t('cm.sending') : t('cm.qSend')}</button>
          </div>
        ) : (
        <div className="pf-form">
          <label className="cm-pick">{preview ? <img src={preview} alt="" /> : <span>{t('cm.pickPhoto')}</span>}<input type="file" accept="image/*" hidden onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></label>
          <label>{t('cm.caption')}<textarea value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={500} rows={2} placeholder={t('cm.captionPh')} /></label>
          <span className="pf-row">
            <label>{t('cm.species')}<select value={species} onChange={(e) => setSpecies(e.target.value)}>{list.map((s) => <option key={s.id} value={s.rule}>{t(spNameKey(s.rule))}</option>)}</select></label>
            <label>{t('cm.length')}<input type="number" inputMode="numeric" min={3} max={250} value={len} onChange={(e) => setLen(e.target.value)} placeholder="cm" /></label>
          </span>
          <span className="pf-row">
            <label>{t('cm.weight')}<input type="text" inputMode="decimal" value={wt} onChange={(e) => setWt(e.target.value)} placeholder="kg" maxLength={6} /></label>
            <label>{t('cm.method')}<select value={method} onChange={(e) => setMethod(e.target.value)}><option value="">–</option>{METHODS.map((m) => <option key={m} value={m}>{t(`am.m.${m}` as TKey)}</option>)}</select></label>
          </span>
          <label>{t('bb.baitLabel')}<select value={bait} onChange={(e) => setBait(e.target.value as BaitId | '')}><option value="">–</option>{BAITS.map((k) => <option key={k} value={k}>{t(`bb.k.${k}` as TKey)}</option>)}</select></label>
          {cond && <label className="cm-cond-t"><input type="checkbox" checked={withCond} onChange={(e) => setWithCond(e.target.checked)} /> <span><b>{t('cm.condAdd')}</b><small className="muted"> {condLine(t, cond)}</small></span></label>}
          <label>{t('cm.place')}<input value={place} onChange={(e) => setPlace(e.target.value)} maxLength={80} /></label>
          <label>{t('cm.date')}<input type="date" value={date} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setDate(e.target.value)} /></label>
          <p className="pn-legend">{t('cm.placeNote')}</p>
          {err && <p className="alert alert-dikkat small">{err}</p>}
          <button className="btn" onClick={send} disabled={busy}>{busy ? t('cm.sending') : t('cm.publish')}</button>
        </div>
        )}
      </div>
    </div>
  );
}
