import { firstSeen } from './profile';

/**
 * Bisszyt Pro — one paid product, 7-day free trial for everyone, no free tier.
 * Prices as set by the owner (10.11.2026): yearly 89.–, 3-month season 34.90, monthly 14.90.
 * The yearly saving is measured against the monthly plan that is really sold (12 × 14.90 = 178.80),
 * never against an invented former price. Billed amount is always the largest price on screen (App Store rule),
 * the per-month figure sits below it, smaller.
 * Founder: the first FOUNDER_SEATS yearly members keep their price as long as they stay subscribed (a real price lock,
 * kept when prices rise: App Store Connect "preserve current price for existing subscribers").
 * PAYWALL stays off until App Store / Google Play / Stripe billing is live: nothing locks before people can pay.
 */
export const PAYWALL = false;
export const TRIAL_DAYS = 7;
export const FOUNDER_SEATS = 100;
export type PlanId = 'yearly' | 'season' | 'monthly';
export const PLANS = {
  yearly: { chf: 89, perMonth: 7.42 },
  season: { chf: 34.9, months: 3, perMonth: 11.63 },
  monthly: { chf: 14.9 },
} as const;
export const yearlyVsMonthly = Math.round(PLANS.monthly.chf * 12 * 100) / 100; // 178.80
export const savingPct = Math.floor((1 - PLANS.yearly.chf / yearlyVsMonthly) * 100); // 50
/**
 * Paywall layout B (owner's decision 10.11.2026, like Fishbrain): the per-month figure is large on the right, the billed
 * amount stays visible on the left; the 12 × / 3 × monthly total is shown struck through.
 * OPEN: the owner checks Apple 3.1.2 (billed amount prominence) and PBV Art. 16 (struck-through comparison) before launch;
 * SHOW_STRIKE = false switches the struck-through totals off without touching the layout.
 */
export const SHOW_STRIKE = true;
export const seasonVsMonthly = Math.round(PLANS.monthly.chf * 3 * 100) / 100; // 44.70
export const seasonPct = Math.floor((1 - PLANS.season.chf / seasonVsMonthly) * 100); // 21
export const yearlySaving = Math.round((PLANS.monthly.chf * 12 - PLANS.yearly.chf) * 100) / 100; // 89.80

export function trialDaysLeft(now = Date.now()): number {
  const f = firstSeen();
  if (!f) return TRIAL_DAYS;
  return Math.max(0, TRIAL_DAYS - Math.floor((now - f) / 86400e3));
}
export const chf = (v: number) => `CHF ${v.toFixed(2).replace(/\.00$/, '.–')}`;
