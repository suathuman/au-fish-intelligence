/**
 * Keeps the public account (what others see in the community) and the profile on this phone in step.
 * - First sign-in on this phone: what the angler already entered here (name, photo, spot, phone) goes to the account,
 *   but only when it is clearly the same person (same e-mail, or same first name) — a shared phone never hands
 *   one person's name or photo to someone else's account.
 * - After that the account is the source; this phone mirrors it.
 */
import { dataUrlToBlob, getProfile, saveProfile, type Profile } from './profile';
import { mergeAccountRods } from '../services/rods';
import { getMe, importFeatured, isAdminMe, onMe, updateMe, type Me } from '../services/community';

const FLAG = (id: string) => `aufish:linked:${id}`;
const has = (k: string) => { try { return localStorage.getItem(k) === '1'; } catch { return false; } };
const set = (k: string) => { try { localStorage.setItem(k, '1'); } catch { /* ignore */ } };
const first = (n?: string | null) => (n ?? '').trim().split(/\s+/)[0]!.toLowerCase();
export const samePerson = (p: Profile, m: Me) =>
  (!!p.email && !!m.email && p.email.trim().toLowerCase() === m.email.toLowerCase()) ||
  (!p.email && !!first(p.name) && first(p.name) === first(m.name));

let busy = false;
export async function syncAccount(): Promise<void> {
  const m = getMe();
  if (!m || busy) return;
  busy = true;
  try {
    let acct: Me = m;
    const local = getProfile();
    if (!has(FLAG(m.id)) && local && samePerson(local, m)) {
      const photo = !m.photo && local.photo?.startsWith('data:') ? dataUrlToBlob(local.photo) : null;
      acct = await updateMe({
        name: local.name.trim() || m.name,
        phone: local.phone && local.showPhone ? local.phone : m.phone ?? '', // a hidden number stays on the phone only
        showPhone: local.phone ? local.showPhone : m.showPhone,
        showEmail: local.showEmail ?? m.showEmail,
        spot: local.spot || m.spot || '',
        photo,
      });
    }
    set(FLAG(m.id));
    await mergeAccountRods().catch(() => undefined);
    // mirror the account on this phone (a different person signing in replaces the previous local profile)
    const same = local && samePerson(local, acct);
    saveProfile({
      name: acct.name,
      email: acct.email ?? (same ? local!.email : ''),
      phone: acct.phone ?? (same ? local!.phone : ''),
      showPhone: acct.showPhone,
      showEmail: !!acct.showEmail,
      spot: acct.spot ?? '',
      photo: acct.photo ?? null,
      createdAt: same ? local!.createdAt : undefined,
    });
    if (isAdminMe() && !has('aufish:featured-imported')) {
      await importFeatured().then(() => set('aufish:featured-imported')).catch(() => undefined);
    }
  } catch { /* retried on next start */ } finally { busy = false; }
}

/** Runs once per signed-in account change. */
export function startAccountSync() {
  let last = '';
  const run = () => { const id = getMe()?.id ?? ''; if (id && id !== last) { last = id; void syncAccount(); } if (!id) last = ''; };
  run();
  return onMe(run);
}
