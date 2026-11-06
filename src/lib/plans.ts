import { firstSeen } from './profile';

/**
 * Bisszyt Pro — one paid product, 7-day free trial for everyone, no free tier.
 * Prices as set by the owner (06.11.2026). The yearly saving is measured against the monthly plan
 * that is really sold (12 × 14.95 = 179.40), never against an invented former price.
 * PAYWALL stays off until App Store / Google Play / Stripe billing is live: nothing locks before people can pay.
 */
export const PAYWALL = false;
export const TRIAL_DAYS = 7;
export const PLANS = {
  yearly: { chf: 90, perMonth: 7.5 },
  monthly: { chf: 14.95 },
} as const;
export const yearlyVsMonthly = Math.round(PLANS.monthly.chf * 12 * 100) / 100; // 179.40
export const savingPct = Math.floor((1 - PLANS.yearly.chf / yearlyVsMonthly) * 100); // 49

export function trialDaysLeft(now = Date.now()): number {
  const f = firstSeen();
  if (!f) return TRIAL_DAYS;
  return Math.max(0, TRIAL_DAYS - Math.floor((now - f) / 86400e3));
}
export const chf = (v: number) => `CHF ${v.toFixed(2).replace(/\.00$/, '.–')}`;
