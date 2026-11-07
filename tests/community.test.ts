import { afterEach, describe, expect, it, vi } from 'vitest';
import { verifyGoogle, _resetJwks } from '../functions/lib/community';

const enc = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url');
async function setup() {
  const kp = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
  const pub = (await crypto.subtle.exportKey('jwk', kp.publicKey)) as JsonWebKey;
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ keys: [{ kid: 'k1', kty: 'RSA', n: pub.n, e: pub.e }] }))));
  const sign = async (claims: Record<string, unknown>, kid = 'k1') => {
    const h = enc({ alg: 'RS256', kid }), p = enc(claims);
    const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', kp.privateKey, new TextEncoder().encode(`${h}.${p}`));
    return `${h}.${p}.${Buffer.from(sig).toString('base64url')}`;
  };
  return sign;
}
const ok = { iss: 'https://accounts.google.com', aud: 'cid', sub: '123', email: 'a@b.ch', email_verified: true, exp: Math.floor(Date.now() / 1000) + 600 };

describe('Google sign-in token verification', () => {
  afterEach(() => { vi.unstubAllGlobals(); _resetJwks(); });
  it('accepts a valid token', async () => {
    const sign = await setup();
    expect((await verifyGoogle(await sign(ok), 'cid')).sub).toBe('123');
  });
  it('rejects wrong audience, expired, wrong issuer and tampered payload', async () => {
    const sign = await setup();
    await expect(verifyGoogle(await sign({ ...ok, aud: 'other' }), 'cid')).rejects.toThrow('audience');
    await expect(verifyGoogle(await sign({ ...ok, exp: 1 }), 'cid')).rejects.toThrow('expired');
    await expect(verifyGoogle(await sign({ ...ok, iss: 'evil.com' }), 'cid')).rejects.toThrow('issuer');
    const t = (await sign(ok)).split('.');
    await expect(verifyGoogle(`${t[0]}.${enc({ ...ok, sub: '999' })}.${t[2]}`, 'cid')).rejects.toThrow('signature');
    await expect(verifyGoogle(await sign(ok, 'nope'), 'cid')).rejects.toThrow('unknown key');
  });
});

import { offensive } from '../functions/lib/community';
describe('word filter', () => {
  it('flags whole-word insults only', () => {
    expect(offensive('Du Arschloch!')).toBe(true);
    expect(offensive('Schöner Hecht, Petri Heil')).toBe(false);
    expect(offensive('Glasschrank')).toBe(false); // substring is not a word
    expect(offensive('Pute')).toBe(true);
  });
});
