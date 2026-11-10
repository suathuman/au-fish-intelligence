import { describe, expect, it, vi } from 'vitest';
import { createRequire } from 'node:module';
import { createECDH, randomBytes } from 'node:crypto';
// @ts-expect-error no types
import ece from 'http_ece';
import { push, verifyGithubOidc } from '../functions/lib/push';
import { generateKeyPairSync, createSign } from 'node:crypto';
import type { D1 } from '../functions/lib/community';

// node:sqlite is loaded at runtime (vite cannot resolve it statically)
const { DatabaseSync } = createRequire(import.meta.url)('node:sqlite') as { DatabaseSync: new (f: string) => { prepare(q: string): { get(...a: never[]): unknown; all(...a: never[]): unknown[]; run(...a: never[]): unknown } } };
/** Minimal D1 on node:sqlite. */
function d1(): D1 {
  const db = new DatabaseSync(':memory:');
  const stmt = (q: string, args: unknown[] = []) => ({
    bind: (...v: unknown[]) => stmt(q, v),
    first: async () => (db.prepare(q).get(...(args as never[])) ?? null) as never,
    all: async () => ({ results: db.prepare(q).all(...(args as never[])) as never[] }),
    run: async () => db.prepare(q).run(...(args as never[])),
  });
  return { prepare: (q: string) => stmt(q), batch: async (s) => Promise.all(s.map((x) => x.run())) };
}

const ua = createECDH('prime256v1'); ua.generateKeys();
const auth = randomBytes(16);
const sub = { endpoint: 'https://push.example.org/s/1', keys: { p256dh: ua.getPublicKey('base64url'), auth: auth.toString('base64url') } };
const got: { title: string; body: string; tag: string }[] = [];
let gone = false;

const h0 = Math.floor(Date.now() / 3600e3) * 3600 - 24 * 3600;
const N = 96;
const series = (f: (i: number) => number) => Array.from({ length: N }, (_, i) => f(i));
const forecast = {
  latitude: 47.25, longitude: 8.65, elevation: 406,
  hourly: {
    time: series((i) => h0 + i * 3600),
    temperature_2m_ecmwf_ifs: series(() => 9), apparent_temperature_ecmwf_ifs: series(() => 7), relative_humidity_2m_ecmwf_ifs: series(() => 80),
    precipitation_ecmwf_ifs: series(() => 0), precipitation_probability_ecmwf_ifs: series(() => 10), cloud_cover_ecmwf_ifs: series(() => 60),
    pressure_msl_ecmwf_ifs: series((i) => 1015 - i * 0.05), wind_speed_10m_ecmwf_ifs: series(() => 6), wind_direction_10m_ecmwf_ifs: series(() => 230),
    wind_gusts_10m_ecmwf_ifs: series(() => 15), weather_code_ecmwf_ifs: series((i) => (i === 24 + 3 ? 95 : 2)), // thunder 3 h from now
  },
};

const gh = generateKeyPairSync('rsa', { modulusLength: 2048 });
const ghJwk = { ...gh.publicKey.export({ format: 'jwk' }), kid: 'gh1' };
const ghToken = (over: Record<string, unknown> = {}) => {
  const e = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const t = Math.floor(Date.now() / 1000);
  const body = e({ iss: 'https://token.actions.githubusercontent.com', aud: 'bisszyt-push', repository: 'suathuman/au-fish-intelligence', ref: 'refs/heads/main',
    job_workflow_ref: 'suathuman/au-fish-intelligence/.github/workflows/push.yml@refs/heads/main', nbf: t - 5, exp: t + 300, ...over });
  const head = e({ alg: 'RS256', kid: 'gh1' });
  return `${head}.${body}.${createSign('RSA-SHA256').update(`${head}.${body}`).sign(gh.privateKey).toString('base64url')}`;
};
vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
  if (String(url) === 'https://gh.test/jwks') return new Response(JSON.stringify({ keys: [ghJwk] }));
  if (String(url).startsWith('https://api.open-meteo.com/')) return new Response(JSON.stringify(forecast));
  if (String(url) === sub.endpoint) {
    if (gone) return new Response('', { status: 410 });
    expect(new Headers(init!.headers).get('content-encoding')).toBe('aes128gcm');
    got.push(JSON.parse(ece.decrypt(Buffer.from(init!.body as Uint8Array), { version: 'aes128gcm', privateKey: ua, authSecret: auth }).toString()));
    return new Response('', { status: 201 });
  }
  throw new Error('unexpected fetch ' + url);
});

const env = { DB: d1(), PUSH_CRON_SECRET: 's3cret', GH_JWKS_URL: 'https://gh.test/jwks' };
const call = (path: string, method: string, body?: unknown, headers: Record<string, string> = {}) =>
  push(new Request('https://bisszyt.test/api/' + path, { method, headers: { 'content-type': 'application/json', ...headers }, body: body ? JSON.stringify(body) : undefined }), env, path.split('?')[0]!.split('/'));

describe('GitHub OIDC for the hourly job', () => {
  const R = 'suathuman/au-fish-intelligence', U = 'https://gh.test/jwks';
  it('accepts this repo\'s push workflow on main', async () => expect(await verifyGithubOidc(ghToken(), R, U)).toBe(true));
  it('rejects another repository', async () => expect(await verifyGithubOidc(ghToken({ repository: 'evil/fork' }), R, U)).toBe(false));
  it('rejects another workflow', async () => expect(await verifyGithubOidc(ghToken({ job_workflow_ref: R + '/.github/workflows/ci.yml@refs/heads/main' }), R, U)).toBe(false));
  it('rejects another branch', async () => expect(await verifyGithubOidc(ghToken({ ref: 'refs/heads/x' }), R, U)).toBe(false));
  it('rejects wrong audience and expired tokens', async () => {
    expect(await verifyGithubOidc(ghToken({ aud: 'other' }), R, U)).toBe(false);
    expect(await verifyGithubOidc(ghToken({ exp: Math.floor(Date.now() / 1000) - 10 }), R, U)).toBe(false);
  });
  it('rejects a tampered token', async () => {
    const [h, , sg] = ghToken().split('.');
    const b = Buffer.from(JSON.stringify({ iss: 'https://token.actions.githubusercontent.com', aud: 'bisszyt-push', repository: R })).toString('base64url');
    expect(await verifyGithubOidc(`${h}.${b}.${sg}`, R, U)).toBe(false);
  });
});

describe('push notifications (Cloudflare)', () => {
  it('gives a stable VAPID key', async () => {
    const a = await (await call('push', 'GET')).json() as { publicKey: string };
    const b = await (await call('push', 'GET')).json() as { publicKey: string };
    expect(a.publicKey).toBe(b.publicKey);
    expect(a.publicKey.length).toBeGreaterThan(80);
  });
  it('subscribes and sends a test message with the first name', async () => {
    expect((await call('push', 'POST', { subscription: sub, prefs: { storm: true, daily: true, lang: 'de', name: 'Suat', spot: 'Halbinsel Au', lat: 47.2476, lng: 8.6464 } })).status).toBe(200);
    expect(await (await call('push?test=1', 'POST', { subscription: sub })).json()).toEqual({ ok: true });
    expect(got.at(-1)!.body).toBe('Hey Suat, klappt! Ab jetzt melde ich mich, wenn es sich lohnt. 🎣');
  });
  it('refuses the hourly job without the secret', async () => {
    expect((await call('push/run', 'POST')).status).toBe(401);
  });
  it('hourly job: storm warning + tomorrow summary, both by name, storm not repeated within 6 h', async () => {
    got.length = 0;
    const r = await (await call('push/run?force=daily', 'POST', undefined, { 'x-cron-secret': 's3cret' })).json() as { sent: number; failed: number };
    expect(r.failed).toBe(0);
    expect(r.sent).toBe(2);
    const storm = got.find((m) => m.tag === 'storm')!, daily = got.find((m) => m.tag === 'daily')!;
    expect(storm.title).toBe('Halbinsel Au: Sturmwarnung');
    expect(storm.body).toMatch(/^Suat, pass bitte auf dich auf: Gewitter um etwa \d\d:00 Uhr\. Lieber rechtzeitig an Land\. 🙏$/);
    expect(daily.title).toBe('Morgen: Halbinsel Au');
    // one of the warm variants (picked per day + person), always with the name, hour, species and score
    expect(daily.body).toMatch(/Suat/);
    expect(daily.body).toMatch(/\d\d:00 Uhr:? (Egli|Zander|Hecht),? .+ \(\d+\/10\)/);
    got.length = 0;
    const r2 = await (await call('push/run', 'POST', undefined, { 'x-cron-secret': 's3cret' })).json() as { sent: number };
    expect(r2.sent).toBe(got.length); // whatever is due at this hour (e.g. the morning note), but no second storm message
    expect(got.some((m) => m.tag === 'storm')).toBe(false);
  });
  it('hourly job also accepts the GitHub OIDC token', async () => {
    expect((await call('push/run', 'POST', undefined, { authorization: 'Bearer ' + ghToken() })).status).toBe(200);
    expect((await call('push/run', 'POST', undefined, { authorization: 'Bearer ' + ghToken({ repository: 'evil/fork' }) })).status).toBe(401);
  });
  it('drops a subscription the push service says is gone', async () => {
    gone = true;
    await call('push/run?force=daily', 'POST', undefined, { 'x-cron-secret': 's3cret' });
    expect((await call('push?test=1', 'POST', { subscription: sub })).status).toBe(404);
  });
  it('rejects non-https endpoints', async () => {
    expect((await call('push', 'POST', { subscription: { endpoint: 'http://evil.example/x', keys: { p256dh: 'a', auth: 'b' } }, prefs: {} })).status).toBe(400);
  });
});
