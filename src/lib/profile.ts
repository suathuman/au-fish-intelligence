import { useEffect, useState } from 'react';

/**
 * The angler's own profile, kept on this device until accounts go live (then it is moved to the account).
 * Nothing here is asked at first start: the app offers it after a few days of real use.
 */
export interface Profile {
  name: string;
  email: string;
  phone: string;
  /** other anglers may see the phone number (community, once accounts are live) */
  showPhone: boolean;
  /** other anglers may see the e-mail (opt-in) */
  showEmail?: boolean;
  /** favourite spot shown on the profile */
  spot: string;
  /** small JPEG data URL (≤ 256 px) */
  photo: string | null;
  createdAt: number;
}

const KEY = 'aufish:profile';
const DAYS = 'aufish:activeDays';
const TOTAL = 'aufish:activeTotal';
const FIRST = 'aufish:firstSeen';
const ASKED = 'aufish:profileAsked';
const EVT = 'aufish-profile';
const DAY = 86400e3;

const read = <X,>(k: string, d: X): X => { try { const v = localStorage.getItem(k); return v ? (JSON.parse(v) as X) : d; } catch { return d; } };
const write = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode: keep in memory only */ } };

let mem: Profile | null = read<Profile | null>(KEY, null);

export const getProfile = () => mem;
export function saveProfile(p: Omit<Profile, 'createdAt'> & { createdAt?: number }) {
  mem = { ...p, name: p.name.trim(), email: p.email.trim(), phone: p.phone.trim(), spot: p.spot.trim(), createdAt: p.createdAt ?? mem?.createdAt ?? Date.now() };
  write(KEY, mem);
  window.dispatchEvent(new Event(EVT));
}
export function clearProfile() {
  mem = null;
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
  window.dispatchEvent(new Event(EVT));
}
export function useProfile(): Profile | null {
  const [p, setP] = useState<Profile | null>(mem);
  useEffect(() => { const f = () => setP(mem); window.addEventListener(EVT, f); return () => window.removeEventListener(EVT, f); }, []);
  return p;
}
export const firstName = (p: Profile | null) => (p?.name ? p.name.split(/\s+/)[0] : '');
export const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('') || '?';

/** Usage days (local date keys) — the profile and the trial both count from real use, not from install. */
export function markActiveDay(now = Date.now()) {
  const key = new Date(now).toISOString().slice(0, 10);
  const days = read<string[]>(DAYS, []);
  if (!days.includes(key)) { write(DAYS, [...days, key].slice(-60)); write(TOTAL, Math.max(read<number>(TOTAL, 0), days.length) + 1); }
  if (!read<number | null>(FIRST, null)) write(FIRST, now);
}
/** All days with the app opened (the key list keeps only the last 60; the total keeps counting). */
export const activeDays = () => Math.max(read<number>(TOTAL, 0), read<string[]>(DAYS, []).length);
export const activeDayKeys = () => read<string[]>(DAYS, []);
export const firstSeen = () => read<number | null>(FIRST, null);

/** Ask for a profile only after ≥ 3 days of use, at most twice, and not again within 7 days of "not now". */
export function shouldAskProfile(now = Date.now()) {
  if (mem && (mem.photo || mem.spot)) return false; // a first name from the welcome alone still gets the friendly profile ask later
  const a = read<{ n: number; t: number }>(ASKED, { n: 0, t: 0 });
  return activeDays() >= 3 && a.n < 2 && now - a.t > 7 * DAY;
}
export function dismissProfileAsk(now = Date.now()) {
  const a = read<{ n: number; t: number }>(ASKED, { n: 0, t: 0 });
  write(ASKED, { n: a.n + 1, t: now });
}

/** Square ≤ 256 px JPEG data URL for the avatar. */
export async function avatarFromFile(file: File): Promise<string> {
  const bmp = await createImageBitmap(file);
  const s = Math.min(bmp.width, bmp.height);
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  c.getContext('2d')!.drawImage(bmp, (bmp.width - s) / 2, (bmp.height - s) / 2, s, s, 0, 0, 256, 256);
  return c.toDataURL('image/jpeg', 0.82);
}

/** data: URL → Blob without fetch() (the app's CSP does not allow fetching data: URLs). */
export function dataUrlToBlob(d: string): Blob {
  const [head, b64] = d.split(',', 2);
  const type = /data:([^;]+)/.exec(head ?? '')?.[1] ?? 'image/jpeg';
  const bin = atob(b64 ?? '');
  const u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return new Blob([u], { type });
}
