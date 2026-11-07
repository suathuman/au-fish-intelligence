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

import { addMonths, newGiftCode, normCode } from '../functions/lib/billing';
import { shortName } from '../functions/lib/community';
describe('gift codes', () => {
  it('adds calendar months (31 Jan + 1 = end of Feb)', () => {
    expect(new Date(addMonths(Date.UTC(2026, 10, 7), 3)).toISOString().slice(0, 10)).toBe('2027-02-07');
    expect(new Date(addMonths(Date.UTC(2027, 0, 31), 1)).toISOString().slice(0, 10)).toBe('2027-02-28');
  });
  it('codes are 12 unambiguous characters and typing is forgiving', () => {
    const c = newGiftCode();
    expect(c).toMatch(/^BISS[A-HJ-NP-Z2-9]{8}$/);
    expect(normCode(' biss-ab cd ')).toBe('BISSABCD');
  });
  it('public name from Google is first name + initial', () => {
    expect(shortName('Anna Keller')).toBe('Anna K.');
    expect(shortName('Suat')).toBe('Suat');
    expect(shortName('Maria  de la Cruz')).toBe('Maria C.');
  });
});

import { perFriendYear } from '../src/components/InviteBoost';
describe('invite calculator', () => {
  it('uses the real prices: 15 % of 12 × 14.95 and of 90', () => {
    expect(perFriendYear.monthly).toBe(26.91);
    expect(perFriendYear.yearly).toBe(13.5);
  });
});
