import { describe, expect, it } from 'vitest';
import { createHmac } from 'node:crypto';
import { verifyStripe, REF_PCT } from '../functions/lib/billing';

const sign = (body: string, secret: string, t: number) => `t=${t},v1=${createHmac('sha256', secret).update(`${t}.${body}`).digest('hex')}`;

describe('Stripe webhook signature', () => {
  const body = JSON.stringify({ type: 'invoice.paid' });
  const t = Math.floor(Date.now() / 1000);
  it('accepts a valid signature', async () => { expect(await verifyStripe(body, sign(body, 'whsec_x', t), 'whsec_x')).toBe(true); });
  it('rejects wrong secret, tampered body, old timestamp and missing header', async () => {
    expect(await verifyStripe(body, sign(body, 'other', t), 'whsec_x')).toBe(false);
    expect(await verifyStripe(body + ' ', sign(body, 'whsec_x', t), 'whsec_x')).toBe(false);
    expect(await verifyStripe(body, sign(body, 'whsec_x', t - 600), 'whsec_x')).toBe(false);
    expect(await verifyStripe(body, null, 'whsec_x')).toBe(false);
  });
});
describe('referral share', () => {
  it('is 15 % — CHF 14.95 gives CHF 2.24', () => { expect(Math.round(1495 * REF_PCT)).toBe(224); expect(Math.round(9000 * REF_PCT)).toBe(1350); });
});
