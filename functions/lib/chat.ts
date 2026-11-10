import type { D1 } from './community';
import { notifyUser } from './push';
import { translate, type Lang } from '../../src/i18n/core';

/**
 * Direct messages between anglers. Nobody can bother anybody:
 * - a first message is a REQUEST: the receiver sees it in "Anfragen", nothing else, and decides (accept / decline / block)
 * - until accepted the sender can send only that one message
 * - declined requests stay closed for 30 days; blocked people can never write (either direction)
 * - every person can mute a chat (no notices) and choose who may write at all: everyone / people I follow / nobody
 * - notices: at most one per chat every 20 minutes while unread
 */
export const CHAT_SQL = `
CREATE TABLE IF NOT EXISTS chats (id TEXT PRIMARY KEY, a TEXT NOT NULL, b TEXT NOT NULL, by_user TEXT NOT NULL, status TEXT NOT NULL, created INTEGER NOT NULL, last INTEGER NOT NULL, UNIQUE (a, b));
CREATE TABLE IF NOT EXISTS chat_msgs (id TEXT PRIMARY KEY, chat_id TEXT NOT NULL, user_id TEXT NOT NULL, body TEXT NOT NULL, created INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS chat_msgs_chat ON chat_msgs(chat_id, created);
CREATE TABLE IF NOT EXISTS chat_state (chat_id TEXT NOT NULL, user_id TEXT NOT NULL, read_at INTEGER NOT NULL DEFAULT 0, muted INTEGER NOT NULL DEFAULT 0, notified INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (chat_id, user_id));
`;
export type DmPolicy = 'all' | 'follows' | 'none';
interface Me { id: string; name: string; dm?: string | null }
interface ChatRow { id: string; a: string; b: string; by_user: string; status: 'request' | 'open' | 'declined'; created: number; last: number }
const pair = (x: string, y: string) => (x < y ? [x, y] : [y, x]) as [string, string];
const rid = () => crypto.randomUUID().replace(/-/g, '').slice(0, 16);
const clean = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim().slice(0, max) : '');

export async function ensureChat(DB: D1) {
  for (const q of CHAT_SQL.split(';').map((x) => x.trim()).filter(Boolean)) await DB.prepare(q).run();
  await DB.prepare('ALTER TABLE users ADD COLUMN dm TEXT').run().catch(() => undefined);
}
const blocked = async (DB: D1, x: string, y: string) => !!(await DB.prepare('SELECT 1 FROM blocks WHERE (blocker = ? AND blocked = ?) OR (blocker = ? AND blocked = ?)').bind(x, y, y, x).first());

/** May `me` start a chat with `to`? */
export async function canStart(DB: D1, me: string, to: { id: string; dm?: string | null }): Promise<string | null> {
  if (me === to.id) return 'self';
  if (await blocked(DB, me, to.id)) return 'blocked';
  const pol = (to.dm ?? 'all') as DmPolicy;
  if (pol === 'none') return 'closed';
  if (pol === 'follows' && !(await DB.prepare('SELECT 1 FROM follows WHERE follower = ? AND followee = ?').bind(to.id, me).first())) return 'follows';
  return null;
}

type J = (b: unknown, s?: number) => Response;
export async function chat(req: Request, DB: D1, me: Me | null, path: string[], J: J, err: (s: number, e: string) => Response, subject: string, now = Date.now()): Promise<Response> {
  if (!me) return err(401, 'not signed in');
  await ensureChat(DB);
  const m = req.method;
  const [a1, a2] = path;
  // settings: who may write to me
  if (a1 === 'settings' && m === 'PUT') {
    const b = (await req.json().catch(() => ({}))) as { dm?: string };
    const dm = (['all', 'follows', 'none'] as const).find((x) => x === b.dm);
    if (!dm) return err(400, 'dm');
    await DB.prepare('UPDATE users SET dm = ? WHERE id = ?').bind(dm, me.id).run();
    return J({ ok: true, dm });
  }
  // list: open chats and requests to me, newest first; unread count per chat
  if (!a1 && m === 'GET') {
    const rows = (await DB.prepare(`SELECT c.*, u.id AS oid, u.name AS oname, u.photo_key AS ophoto,
        (SELECT body FROM chat_msgs WHERE chat_id = c.id ORDER BY created DESC LIMIT 1) AS lastBody,
        (SELECT user_id FROM chat_msgs WHERE chat_id = c.id ORDER BY created DESC LIMIT 1) AS lastBy,
        COALESCE(s.read_at, 0) AS read_at, COALESCE(s.muted, 0) AS muted,
        (SELECT COUNT(*) FROM chat_msgs WHERE chat_id = c.id AND user_id != ? AND created > COALESCE(s.read_at, 0)) AS unread
      FROM chats c JOIN users u ON u.id = CASE WHEN c.a = ? THEN c.b ELSE c.a END
      LEFT JOIN chat_state s ON s.chat_id = c.id AND s.user_id = ?
      WHERE (c.a = ? OR c.b = ?) AND c.status != 'declined' AND u.id NOT IN (SELECT blocked FROM blocks WHERE blocker = ?) AND u.id NOT IN (SELECT blocker FROM blocks WHERE blocked = ?)
      ORDER BY c.last DESC LIMIT 100`).bind(me.id, me.id, me.id, me.id, me.id, me.id, me.id).all<ChatRow & { oid: string; oname: string; ophoto: string | null; lastBody: string | null; lastBy: string | null; muted: number; unread: number }>()).results;
    const dm = (await DB.prepare('SELECT dm FROM users WHERE id = ?').bind(me.id).first<{ dm: string | null }>())?.dm ?? 'all';
    return J({
      dm,
      chats: rows.map((r) => ({
        id: r.id, status: r.status, mine: r.by_user === me.id, last: r.last, unread: r.unread, muted: !!r.muted,
        other: { id: r.oid, name: r.oname, photo: r.ophoto ? `/api/media/${r.ophoto}` : null },
        preview: r.lastBody ? r.lastBody.slice(0, 80) : '', lastMine: r.lastBy === me.id,
        // a request is "incoming" for the receiver only
        incoming: r.status === 'request' && r.by_user !== me.id,
      })),
    });
  }
  // start (or reopen) a chat with someone: POST /api/chats  { to, body }
  if (!a1 && m === 'POST') {
    const b = (await req.json().catch(() => ({}))) as { to?: string; body?: string };
    const body = clean(b.body, 1000);
    if (!body) return err(400, 'body');
    const to = await DB.prepare('SELECT id, name, dm FROM users WHERE id = ?').bind(clean(b.to, 40)).first<{ id: string; name: string; dm: string | null }>();
    if (!to) return err(404, 'user');
    const no = await canStart(DB, me.id, to);
    if (no) return err(403, no);
    const [x, y] = pair(me.id, to.id);
    let c = await DB.prepare('SELECT * FROM chats WHERE a = ? AND b = ?').bind(x, y).first<ChatRow>();
    if (c?.status === 'declined' && now - c.last < 30 * 86400e3) return err(403, 'declined');
    if (c?.status === 'request' && c.by_user === me.id) return err(409, 'pending'); // one request, then wait
    if (!c || c.status === 'declined') {
      const id = c?.id ?? rid();
      await DB.prepare('INSERT INTO chats (id, a, b, by_user, status, created, last) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(a, b) DO UPDATE SET by_user = excluded.by_user, status = excluded.status, last = excluded.last')
        .bind(id, x, y, me.id, 'request', now, now).run();
      c = { id, a: x, b: y, by_user: me.id, status: 'request', created: now, last: now };
    } else if (c.status === 'request') {
      // the receiver answering a request accepts it
      await DB.prepare("UPDATE chats SET status = 'open' WHERE id = ?").bind(c.id).run();
      c.status = 'open';
    }
    await post(DB, c, me, body, now, subject);
    return J({ id: c.id, status: c.status }, 201);
  }
  if (!a1) return err(405, 'method');
  const c = await DB.prepare('SELECT * FROM chats WHERE id = ? AND (a = ? OR b = ?)').bind(a1, me.id, me.id).first<ChatRow>();
  if (!c) return err(404, 'chat');
  const other = c.a === me.id ? c.b : c.a;
  if (!a2 && m === 'GET') {
    const before = Number(new URL(req.url).searchParams.get('before')) || now + 1;
    const msgs = (await DB.prepare('SELECT id, user_id, body, created FROM chat_msgs WHERE chat_id = ? AND created < ? ORDER BY created DESC LIMIT 50').bind(c.id, before).all<{ id: string; user_id: string; body: string; created: number }>()).results;
    // read up to the newest message actually shown (not "now": a message sent in the same millisecond stays unread)
    const seen = msgs[0]?.created ?? 0;
    await DB.prepare('INSERT INTO chat_state (chat_id, user_id, read_at, notified) VALUES (?, ?, ?, 0) ON CONFLICT(chat_id, user_id) DO UPDATE SET read_at = MAX(chat_state.read_at, excluded.read_at), notified = 0').bind(c.id, me.id, seen).run();
    const st = await DB.prepare('SELECT read_at FROM chat_state WHERE chat_id = ? AND user_id = ?').bind(c.id, other).first<{ read_at: number }>();
    return J({ status: c.status, mine: c.by_user === me.id, otherRead: st?.read_at ?? 0, msgs: msgs.reverse().map((x) => ({ id: x.id, mine: x.user_id === me.id, body: x.body, t: x.created })) });
  }
  if (a2 === 'msg' && m === 'POST') {
    if (await blocked(DB, me.id, other)) return err(403, 'blocked');
    if (c.status === 'declined') return err(403, 'declined');
    if (c.status === 'request' && c.by_user === me.id) return err(409, 'pending');
    const b = (await req.json().catch(() => ({}))) as { body?: string };
    const body = clean(b.body, 1000);
    if (!body) return err(400, 'body');
    if (c.status === 'request') { await DB.prepare("UPDATE chats SET status = 'open' WHERE id = ?").bind(c.id).run(); c.status = 'open'; }
    const recent = await DB.prepare('SELECT COUNT(*) AS n FROM chat_msgs WHERE user_id = ? AND created > ?').bind(me.id, now - 60e3).first<{ n: number }>();
    if ((recent?.n ?? 0) >= 20) return err(429, 'slow down');
    await post(DB, c, me, body, now, subject);
    return J({ ok: true }, 201);
  }
  // accept / decline a request (receiver only), mute / unmute (either)
  if (a2 === 'accept' && m === 'POST' && c.status === 'request' && c.by_user !== me.id) { await DB.prepare("UPDATE chats SET status = 'open' WHERE id = ?").bind(c.id).run(); return J({ ok: true }); }
  if (a2 === 'decline' && m === 'POST' && c.status === 'request' && c.by_user !== me.id) { await DB.prepare("UPDATE chats SET status = 'declined', last = ? WHERE id = ?").bind(now, c.id).run(); return J({ ok: true }); }
  if (a2 === 'mute' && (m === 'POST' || m === 'DELETE')) {
    await DB.prepare('INSERT INTO chat_state (chat_id, user_id, muted) VALUES (?, ?, ?) ON CONFLICT(chat_id, user_id) DO UPDATE SET muted = excluded.muted').bind(c.id, me.id, m === 'POST' ? 1 : 0).run();
    return J({ ok: true, muted: m === 'POST' });
  }
  return err(405, 'method');
}

async function post(DB: D1, c: ChatRow, me: Me, body: string, now: number, subject: string) {
  await DB.prepare('INSERT INTO chat_msgs (id, chat_id, user_id, body, created) VALUES (?, ?, ?, ?, ?)').bind(rid(), c.id, me.id, body, now).run();
  await DB.prepare('UPDATE chats SET last = ? WHERE id = ?').bind(now, c.id).run();
  // the sender has seen everything before his own message; one from the other side in the same millisecond stays unread
  await DB.prepare('INSERT INTO chat_state (chat_id, user_id, read_at) VALUES (?, ?, ?) ON CONFLICT(chat_id, user_id) DO UPDATE SET read_at = MAX(chat_state.read_at, excluded.read_at)').bind(c.id, me.id, now - 1).run();
  const other = c.a === me.id ? c.b : c.a;
  const st = await DB.prepare('SELECT muted, notified, read_at FROM chat_state WHERE chat_id = ? AND user_id = ?').bind(c.id, other).first<{ muted: number; notified: number; read_at: number }>();
  if (st?.muted) return;
  if (st && st.notified > st.read_at && now - st.notified < 20 * 60e3) return; // one notice per unread burst
  const lang = ((await DB.prepare('SELECT lang FROM push_subs WHERE user_id = ? LIMIT 1').bind(other).first<{ lang: string | null }>())?.lang ?? 'de') as Lang;
  const first = me.name.split(/\s+/)[0] ?? me.name;
  const title = c.status === 'request' ? translate(lang, 'dm.p.request', { name: first }) : translate(lang, 'dm.p.msg', { name: first });
  await notifyUser(DB, subject, other, { title, body: c.status === 'request' ? translate(lang, 'dm.p.requestB') : body.slice(0, 120), tag: `dm-${c.id}`, url: '/?open=community' }).catch(() => undefined);
  await DB.prepare('INSERT INTO chat_state (chat_id, user_id, notified) VALUES (?, ?, ?) ON CONFLICT(chat_id, user_id) DO UPDATE SET notified = excluded.notified').bind(c.id, other, now).run();
}
