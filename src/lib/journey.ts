/**
 * The customer journey in one place (docs/KUNDENREISE.md):
 *  usage days 1–3  → everything open, no card (preview); from day 2 a gentle "7 Tage gratis" invitation, once a day
 *  usage day 4+    → the gate: start the 7-day trial (sign-in, payment method, CHF 0 today) — only when the host has billing + paywall on
 *  trial           → reminder 2 days before it ends (banner + push), then the chosen plan
 */
import { activeDays } from './profile';

export const PREVIEW_DAYS = 3;
const TOUR = 'aufish:tour-done';
const INVITE = 'aufish:invite-seen';
const get = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const put = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* ignore */ } };
const today = () => new Date().toISOString().slice(0, 10);

export const previewLeft = () => Math.max(0, PREVIEW_DAYS - activeDays() + 1); // incl. today
export const previewOver = () => activeDays() > PREVIEW_DAYS;
export const tourDone = () => get(TOUR) === '1';
export const markTourDone = () => put(TOUR, '1');
/** Trial invitation: from the 2nd usage day, at most once per day, never on the welcome day. */
export const inviteDue = () => activeDays() >= 2 && get(INVITE) !== today();
export const markInviteSeen = () => put(INVITE, today());
