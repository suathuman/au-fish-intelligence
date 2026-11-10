import { describe, it, expect } from 'vitest';
import { createRequire } from 'node:module';
import type { D1 } from '../functions/lib/community';
import { chat } from '../functions/lib/chat';

const { DatabaseSync } = createRequire(import.meta.url)('node:sqlite') as { DatabaseSync: new (f: string) => { prepare(q: string): { get(...a: never[]): unknown; all(...a: never[]): unknown[]; run(...a: never[]): unknown }; exec(q: string): void } };
function d1(): D1 & { raw: InstanceType<typeof DatabaseSync> } {
  const db = new DatabaseSync(':memory:');
  const stmt = (q: string, args: unknown[] = []) => ({
    bind: (...v: unknown[]) => stmt(q, v),
    first: async () => (db.prepare(q).get(...(args as never[])) ?? null) as never,
    all: async () => ({ results: db.prepare(q).all(...(args as never[])) as never[] }),
    run: async () => db.prepare(q).run(...(args as never[])),
  });
  return { raw: db, prepare: (q: string) => stmt(q), batch: async (s) => Promise.all(s.map((x) => x.run())) };
}
const J = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s });
const err = (s: number, e: string) => J({ error: e }, s);
const DB = d1();
DB.raw.exec(`CREATE TABLE users (id TEXT PRIMARY KEY, name TEXT, photo_key TEXT);
CREATE TABLE blocks (blocker TEXT, blocked TEXT, created INTEGER);
CREATE TABLE follows (follower TEXT, followee TEXT, created INTEGER);
CREATE TABLE push_subs (id TEXT PRIMARY KEY, endpoint TEXT, p256dh TEXT, auth TEXT, lang TEXT, user_id TEXT, social INTEGER DEFAULT 1);
CREATE TABLE kv (k TEXT PRIMARY KEY, v TEXT);
INSERT INTO users (id, name) VALUES ('ana', 'Ana Muster'), ('ben', 'Ben Fischer'), ('cem', 'Cem Kaya');`);
const A = { id: 'ana', name: 'Ana Muster' }, B = { id: 'ben', name: 'Ben Fischer' }, C = { id: 'cem', name: 'Cem Kaya' };
const call = async (me: typeof A, method: string, path: string[], body?: unknown) => {
  const r = await chat(new Request('https://x.test/api/chats', { method, body: body ? JSON.stringify(body) : undefined, headers: { 'content-type': 'application/json' } }), DB, me, path, J, err, 'mailto:t@t');
  return { status: r.status, body: (await r.json()) as Record<string, unknown> };
};

describe('direct messages: nobody can bother anybody', () => {
  let id = '';
  it('first message is a request; the sender cannot send more until accepted', async () => {
    const r = await call(A, 'POST', [], { to: 'ben', body: 'Hoi Ben, wie läufts in Au?' });
    expect(r.status).toBe(201); id = String(r.body.id); expect(r.body.status).toBe('request');
    expect((await call(A, 'POST', [id, 'msg'], { body: 'Hallo??' })).status).toBe(409);
    const list = await call(B, 'GET', []);
    const c = (list.body.chats as { incoming: boolean }[])[0]!;
    expect(c.incoming).toBe(true);
  });
  it('the receiver accepts, then both can write; unread counts and read state work', async () => {
    expect((await call(B, 'POST', [id, 'accept'])).status).toBe(200);
    expect((await call(B, 'POST', [id, 'msg'], { body: 'Gut! Egli am Steg.' })).status).toBe(201);
    expect((await call(A, 'POST', [id, 'msg'], { body: 'Super' })).status).toBe(201);
    const l = await call(B, 'GET', []);
    expect((l.body.chats as { unread: number }[])[0]!.unread).toBe(1);
    const th = await call(B, 'GET', [id]);
    expect((th.body.msgs as unknown[]).length).toBe(3);
    expect((await call(B, 'GET', [])).body.chats).toMatchObject([{ unread: 0 }]);
  });
  it('declined requests stay closed; a block stops everything', async () => {
    const r = await call(C, 'POST', [], { to: 'ben', body: 'Hey' });
    await call(B, 'POST', [String(r.body.id), 'decline']);
    expect((await call(C, 'POST', [], { to: 'ben', body: 'Hey again' })).status).toBe(403);
    DB.raw.exec("INSERT INTO blocks VALUES ('ben', 'ana', 0)");
    expect((await call(A, 'POST', [id, 'msg'], { body: 'x' })).status).toBe(403);
    expect((await call(B, 'GET', [])).body.chats).toEqual([]);
  });
  it('"who may write to me" is respected', async () => {
    await call(C, 'PUT', ['settings'], { dm: 'none' });
    expect((await call(A, 'POST', [], { to: 'cem', body: 'Hi' })).body.error).toBe('closed');
    await call(C, 'PUT', ['settings'], { dm: 'follows' });
    expect((await call(A, 'POST', [], { to: 'cem', body: 'Hi' })).body.error).toBe('follows');
    DB.raw.exec("INSERT INTO follows VALUES ('cem', 'ana', 0)");
    expect((await call(A, 'POST', [], { to: 'cem', body: 'Hi' })).status).toBe(201);
  });
  it('mute is per person', async () => {
    const l = await call(C, 'GET', []);
    const cid = String((l.body.chats as { id: string }[])[0]!.id);
    expect((await call(C, 'POST', [cid, 'mute'])).body.muted).toBe(true);
    expect((await call(C, 'GET', [])).body.chats).toMatchObject([{ muted: true }]);
  });
});
