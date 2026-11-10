import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../i18n';
import type { TKey } from '../i18n/tr';
import { chatAction, listChats, openChat, sendMsg, setBlock, setDmPolicy, startChat, type ChatItem, type ChatMsg, type DmPolicy } from '../services/community';
import { IcClose } from './icons';

const Avi = ({ name, photo, size = 44 }: { name: string; photo: string | null; size?: number }) =>
  photo ? <img className="cm-avi" src={photo} alt="" style={{ width: size, height: size }} /> : <span className="cm-avi cm-avi-i" style={{ width: size, height: size, fontSize: size * 0.42 }} aria-hidden="true">{name.slice(0, 1).toUpperCase()}</span>;
const when = (t: number, locale: string) => {
  const d = new Date(t); const today = new Date().toDateString() === d.toDateString();
  return new Intl.DateTimeFormat(locale, today ? { hour: '2-digit', minute: '2-digit' } : { day: 'numeric', month: 'short' }).format(d);
};
const ERR: Record<string, TKey> = { closed: 'dm.e.closed', follows: 'dm.e.follows', blocked: 'dm.e.blocked', declined: 'dm.e.declined', pending: 'dm.e.pending' };

/** Messages: chats and requests. Nobody can write twice before the other side accepts. */
export default function Chats({ onClose, startWith }: { onClose: () => void; startWith?: { id: string; name: string; photo: string | null } | null }) {
  const { t, locale } = useI18n();
  const [list, setList] = useState<ChatItem[] | null>(null);
  const [dm, setDm] = useState<DmPolicy>('all');
  const [tab, setTab] = useState<'chats' | 'req'>('chats');
  const [open, setOpen] = useState<ChatItem | null>(null);
  const [newTo, setNewTo] = useState(startWith ?? null);
  const [q, setQ] = useState('');
  const [settings, setSettings] = useState(false);
  const load = () => listChats().then((r) => { setList(r.chats); setDm(r.dm); }).catch(() => setList([]));
  useEffect(() => { void load(); }, []);
  useEffect(() => { // a profile "Nachricht" opens the existing chat if there is one
    if (!startWith || !list) return;
    const ex = list.find((c) => c.other.id === startWith.id);
    if (ex) { setOpen(ex); setNewTo(null); }
  }, [startWith, list]);
  const reqs = (list ?? []).filter((c) => c.incoming);
  const chats = (list ?? []).filter((c) => !c.incoming && (!q || c.other.name.toLowerCase().includes(q.toLowerCase())));
  if (open || newTo) return <Thread chat={open} to={newTo} onBack={() => { setOpen(null); setNewTo(null); void load(); }} />;
  return (
    <div className="sheet-bg" onClick={onClose}>
      <div className="sheet dm" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={t('dm.title')}>
        <div className="grab" />
        <div className="row"><h2>{t('dm.title')}</h2><span><button className="linkbtn" onClick={() => setSettings(!settings)}>{t('dm.who')}</button><button className="icon-btn" onClick={onClose} aria-label={t('h.close')}><IcClose /></button></span></div>
        {settings && (
          <div className="dm-set">
            <p className="small">{t('dm.whoB')}</p>
            <div className="chiprow">{(['all', 'follows', 'none'] as const).map((p) => <button key={p} className={dm === p ? 'on' : ''} onClick={() => { setDm(p); void setDmPolicy(p); }}>{t(`dm.p_${p}` as TKey)}</button>)}</div>
          </div>
        )}
        <div className="utabs">
          <button className={tab === 'chats' ? 'on' : ''} onClick={() => setTab('chats')}>{t('dm.chats')}</button>
          <button className={tab === 'req' ? 'on' : ''} onClick={() => setTab('req')}>{t('dm.requests')}{reqs.length > 0 && <span className="dm-n">{reqs.length}</span>}</button>
        </div>
        {tab === 'chats' && (list?.length ?? 0) > 6 && <input className="dm-filter" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('dm.filter')} />}
        {list === null && <p className="small muted">{t('app.loading')}</p>}
        <ul className="dm-list">
          {(tab === 'chats' ? chats : reqs).map((c) => (
            <li key={c.id}>
              <button onClick={() => setOpen(c)}>
                <Avi name={c.other.name} photo={c.other.photo} />
                <span className="dm-mid"><b>{c.other.name}</b><span className={c.unread ? 'dm-unread' : ''}>{c.lastMine ? `${t('dm.you')}: ` : ''}{c.preview || (c.status === 'request' ? t('dm.reqSent') : '')}</span></span>
                <span className="dm-right"><small>{when(c.last, locale)}</small>{c.unread > 0 && !c.muted && <i className="dm-dot">{c.unread}</i>}{c.muted && <small>🔕</small>}</span>
              </button>
            </li>
          ))}
        </ul>
        {list && (tab === 'chats' ? chats : reqs).length === 0 && <p className="small muted dm-empty">{tab === 'chats' ? t('dm.empty') : t('dm.noReq')}</p>}
      </div>
    </div>
  );
}

function Thread({ chat, to, onBack }: { chat: ChatItem | null; to: { id: string; name: string; photo: string | null } | null; onBack: () => void }) {
  const { t, locale } = useI18n();
  const who = chat?.other ?? to!;
  const [msgs, setMsgs] = useState<ChatMsg[]>([]);
  const [st, setSt] = useState<{ status: 'request' | 'open'; mine: boolean; otherRead: number } | null>(chat ? null : { status: 'request', mine: true, otherRead: 0 });
  const [id, setId] = useState(chat?.id ?? null);
  const [body, setBody] = useState('');
  const [err, setErr] = useState('');
  const [muted, setMuted] = useState(!!chat?.muted);
  const [menu, setMenu] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const load = () => { if (id) openChat(id).then((r) => { setMsgs(r.msgs); setSt({ status: r.status, mine: r.mine, otherRead: r.otherRead }); }).catch(() => undefined); };
  useEffect(() => { load(); const iv = setInterval(load, 8000); return () => clearInterval(iv); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [msgs.length]);
  const incoming = st?.status === 'request' && !st.mine;
  const waiting = st?.status === 'request' && st.mine && msgs.length > 0;
  const send = async () => {
    const b = body.trim(); if (!b) return;
    setErr('');
    try {
      if (id) await sendMsg(id, b); else { const r = await startChat(who.id, b); setId(r.id); }
      setBody(''); load();
      if (!id) setMsgs([{ id: 'x', mine: true, body: b, t: Date.now() }]);
    } catch (e) { const k = ERR[(e as Error).message]; setErr(k ? t(k, { name: who.name.split(' ')[0]! }) : t('dm.e.fail')); }
  };
  return (
    <div className="dm-thread" role="dialog" aria-label={who.name}>
      <header className="dm-th">
        <button className="icon-btn" onClick={onBack} aria-label={t('dm.back')}>‹</button>
        <Avi name={who.name} photo={who.photo} size={36} />
        <b>{who.name}</b>
        {id && <button className="icon-btn dm-more" onClick={() => setMenu(!menu)} aria-label={t('dm.options')}>⋯</button>}
      </header>
      {menu && id && (
        <div className="dm-menu">
          <button onClick={() => { void chatAction(id, muted ? 'unmute' : 'mute'); setMuted(!muted); setMenu(false); }}>{muted ? t('dm.unmute') : t('dm.mute')}</button>
          <button className="danger" onClick={() => { void setBlock(who.id, true).then(onBack); }}>{t('dm.block', { name: who.name.split(' ')[0]! })}</button>
        </div>
      )}
      <div className="dm-msgs">
        {msgs.map((m, i) => (
          <div key={m.id} className={`dm-b ${m.mine ? 'me' : ''}`}>
            <p>{m.body}</p>
            <small>{when(m.t, locale)}{m.mine && i === msgs.length - 1 && st && st.otherRead >= m.t ? ` · ${t('dm.read')}` : ''}</small>
          </div>
        ))}
        {!msgs.length && <p className="small muted dm-hint">{t('dm.firstHint', { name: who.name.split(' ')[0]! })}</p>}
        <div ref={end} />
      </div>
      {incoming ? (
        <div className="dm-req">
          <p className="small">{t('dm.reqFrom', { name: who.name.split(' ')[0]! })}</p>
          <div className="row">
            <button className="btn" onClick={() => id && chatAction(id, 'accept').then(load)}>{t('dm.accept')}</button>
            <button className="btn-ghost" onClick={() => id && chatAction(id, 'decline').then(onBack)}>{t('dm.decline')}</button>
            <button className="btn-ghost danger" onClick={() => void setBlock(who.id, true).then(onBack)}>{t('dm.blockShort')}</button>
          </div>
        </div>
      ) : waiting ? (
        <p className="dm-wait small">{t('dm.waiting', { name: who.name.split(' ')[0]! })}</p>
      ) : (
        <div className="dm-comp">
          {err && <p className="small dm-err">{err}</p>}
          <textarea rows={1} value={body} onChange={(e) => setBody(e.target.value)} placeholder={t('dm.write')} maxLength={1000} />
          <button className="btn" onClick={send} disabled={!body.trim()}>{t('dm.send')}</button>
        </div>
      )}
    </div>
  );
}
