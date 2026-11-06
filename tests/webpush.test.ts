import { describe, expect, it } from 'vitest';
import { createECDH, createPublicKey, createVerify, randomBytes } from 'node:crypto';
// @ts-expect-error no types
import ece from 'http_ece';
import { b64u, encryptPayload, newVapid, unb64u, vapidHeader } from '../functions/lib/webpush';

describe('web push', () => {
  it('payload decrypts with the independent http_ece implementation (RFC 8291)', async () => {
    const ua = createECDH('prime256v1'); ua.generateKeys();
    const auth = randomBytes(16);
    const msg = JSON.stringify({ title: 'Bisszyt', body: 'Suat, morgen gegen 07:00 Uhr: Egli — gut (72).' });
    const body = await encryptPayload(new TextEncoder().encode(msg), b64u(ua.getPublicKey()), b64u(auth));
    const out = ece.decrypt(Buffer.from(body), { version: 'aes128gcm', privateKey: ua, authSecret: auth });
    expect(out.toString('utf8')).toBe(msg);
  });
  it('VAPID JWT is a valid ES256 signature for the push origin', async () => {
    const v = await newVapid();
    const h = await vapidHeader('https://web.push.apple.com/abc', v, 'mailto:x@y.ch');
    const m = /^vapid t=([^.]+)\.([^.]+)\.([^,]+), k=(.+)$/.exec(h)!;
    expect(m).toBeTruthy();
    const claims = JSON.parse(Buffer.from(unb64u(m[2]!)).toString());
    expect(claims.aud).toBe('https://web.push.apple.com');
    expect(claims.exp).toBeGreaterThan(Date.now() / 1000);
    const pub = createPublicKey({ key: { kty: 'EC', crv: 'P-256', x: b64u(unb64u(m[4]!).slice(1, 33)), y: b64u(unb64u(m[4]!).slice(33)) }, format: 'jwk' });
    const ok = createVerify('SHA256').update(`${m[1]}.${m[2]}`).verify({ key: pub, dsaEncoding: 'ieee-p1363' }, Buffer.from(unb64u(m[3]!)));
    expect(ok).toBe(true);
    expect(unb64u(m[4]!).length).toBe(65);
  });
});
