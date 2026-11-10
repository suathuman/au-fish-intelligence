/**
 * Subscription (Stripe, web), referral wallet and gear orders.
 * Off until the owner sets STRIPE_* (subscription) — the wallet and codes work as soon as accounts are on.
 *
 * Referral rules (see the plan doc): the referrer earns 15 % of every payment the invited friend actually makes,
 * one level only, held 14 days before it can be spent, reversed on refund; the friend gets CHF 5 on their first payment.
 * Credit is never paid out as cash: it is spent on gear orders (minimum CHF 30).
 */
import { GEAR, SHOP_MIN_CHF } from '../../src/data/gear';
import { J, err, now, rid, clean, currentUser, isAdmin, type D1, type Env, type UserRow } from './community';

/** Stripe recurring interval → our plan id (3-month price = season). */
export const planOf = (interval?: string, count?: number): 'yearly' | 'season' | 'monthly' | null =>
  interval === 'year' ? 'yearly' : interval === 'month' ? ((count ?? 1) === 3 ? 'season' : 'monthly') : null;
export const FOUNDER_SEATS = 100;
export const REF_PCT = 0.15;
export const WELCOME_RP = 500;
export const HOLD_DAYS = 14;
export const CODE_WINDOW_DAYS = 7;
const DAY = 86400e3;

// ---------------- codes ----------------
const ascii = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z]/g, '');
export async function ensureCode(DB: D1, u: UserRow): Promise<string> {
  if (u.ref_code) return u.ref_code;
  const base = (ascii(u.name).slice(0, 5) || 'FISCH').padEnd(4, 'X');
  for (let i = 0; i < 20; i++) {
    const code = base + String(10 + Math.floor(Math.random() * 90));
    const taken = await DB.prepare('SELECT 1 FROM users WHERE ref_code = ?').bind(code).first();
    if (!taken) { await DB.prepare('UPDATE users SET ref_code = ? WHERE id = ?').bind(code, u.id).run(); return code; }
  }
  const code = base + rid(3).toUpperCase().replace(/[^A-Z0-9]/g, '7');
  await DB.prepare('UPDATE users SET ref_code = ? WHERE id = ?').bind(code, u.id).run();
  return code;
}

/** Attach an invite code to a new account. Returns an error code or null. */
export async function claimCode(DB: D1, u: UserRow, raw: string): Promise<string | null> {
  const code = clean(raw, 16).toUpperCase();
  if (!/^[A-Z0-9]{4,16}$/.test(code)) return 'code';
  if (u.referred_by) return 'already';
  if (now() - u.created > CODE_WINDOW_DAYS * DAY) return 'too_late';
  if (u.sub_status === 'active') return 'already_paying';
  const r = await DB.prepare('SELECT id, google_sub, stripe_customer FROM users WHERE ref_code = ?').bind(code).first<{ id: string; google_sub: string | null; stripe_customer: string | null }>();
  if (!r) return 'unknown';
  if (r.id === u.id || (r.google_sub && r.google_sub === u.google_sub)) return 'self';
  await DB.prepare('UPDATE users SET referred_by = ? WHERE id = ?').bind(r.id, u.id).run();
  return null;
}

// ---------------- gift codes ("3 Monate geschenkt") ----------------
/** Letters and digits that cannot be confused when read aloud or typed (no 0/O, 1/I/L). */
const GIFT_ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const newGiftCode = () => { const b = crypto.getRandomValues(new Uint8Array(8)); let c = ''; for (const x of b) c += GIFT_ABC[x % GIFT_ABC.length]; return `BISS${c}`; };
export const normCode = (raw: string) => clean(raw, 24).toUpperCase().replace(/[^A-Z0-9]/g, '');
/** Adds whole calendar months (31 Jan + 1 month = 28/29 Feb). */
export const addMonths = (t: number, n: number) => { const d = new Date(t); const day = d.getUTCDate(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + n); const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate(); d.setUTCDate(Math.min(day, last)); return d.getTime(); };
interface GiftRow { code: string; months: number; max_uses: number; uses: number; note: string | null; created: number; expires: number | null }
/** Redeem a gift code for this account. Returns the new end date or an error code. One gift per account. */
export async function redeemGift(DB: D1, u: UserRow, g: GiftRow): Promise<{ until: number } | { error: string }> {
  if (g.expires && g.expires < now()) return { error: 'expired' };
  if (g.uses >= g.max_uses) return { error: 'used_up' };
  if (await DB.prepare('SELECT 1 FROM gift_uses WHERE user_id = ?').bind(u.id).first()) return { error: 'gift_already' };
  const until = addMonths(Math.max(now(), u.gift_until ?? 0), g.months);
  // count the use first and only if a use is left, so two people can never take the last one at the same time
  const r = (await DB.prepare('UPDATE gifts SET uses = uses + 1 WHERE code = ? AND uses < max_uses').bind(g.code).run()) as { meta?: { changes?: number } };
  if (!r.meta?.changes) return { error: 'used_up' };
  await DB.batch([
    DB.prepare('INSERT INTO gift_uses (code, user_id, at, until) VALUES (?, ?, ?, ?)').bind(g.code, u.id, now(), until),
    DB.prepare('UPDATE users SET gift_until = ? WHERE id = ?').bind(until, u.id),
  ]);
  return { until };
}

// ---------------- wallet ----------------
export async function balances(DB: D1, userId: string) {
  const rows = (await DB.prepare('SELECT amount_rp, available_at FROM ledger WHERE user_id = ?').bind(userId).all<{ amount_rp: number; available_at: number }>()).results;
  const t = now();
  // a reversal carries the release date of what it reverses, so it nets out in the same bucket
  const available = rows.filter((r) => r.available_at <= t).reduce((a, r) => a + r.amount_rp, 0);
  const pending = rows.filter((r) => r.available_at > t).reduce((a, r) => a + r.amount_rp, 0);
  return { available: Math.max(0, available), pending: Math.max(0, pending) };
}

// ---------------- Stripe ----------------
async function stripe(env: Env, path: string, form: Record<string, string>) {
  const r = await fetch(`https://api.stripe.com/v1/${path}`, {
    method: 'POST',
    headers: { authorization: `Bearer ${env.STRIPE_SECRET_KEY}`, 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(form).toString(),
  });
  const j = (await r.json()) as Record<string, unknown>;
  if (!r.ok) throw new Error(String((j.error as { message?: string })?.message ?? r.status));
  return j;
}

/** Stripe-Signature: t=<ts>,v1=<hex hmac of "<ts>.<body>">; 5-minute tolerance. */
export async function verifyStripe(body: string, header: string | null, secret: string, at = Date.now()): Promise<boolean> {
  if (!header) return false;
  const parts = Object.fromEntries(header.split(',').map((p) => p.split('=') as [string, string]));
  const ts = Number(parts.t);
  const sigs = header.split(',').filter((p) => p.startsWith('v1=')).map((p) => p.slice(3));
  if (!ts || !sigs.length || Math.abs(at / 1000 - ts) > 300) return false;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${ts}.${body}`)));
  const hex = [...mac].map((b) => b.toString(16).padStart(2, '0')).join('');
  return sigs.some((s) => s.length === hex.length && [...s].reduce((d, c, i) => d | (c.charCodeAt(0) ^ hex.charCodeAt(i)), 0) === 0);
}

/**
 * Why a referral cannot be gamed for profit:
 *  - credit exists only for money actually captured (trial invoices are CHF 0), never for sign-ups;
 *  - 15 % < 100 %: paying for a fake friend always costs more than it earns (CHF 14.95 → CHF 2.24 + CHF 5 once);
 *  - the same card as the referrer, or as another friend of the same referrer, earns nothing (Stripe card fingerprint);
 *  - 14-day hold, then refund or chargeback reverses it; credit is never paid out, only spent on gear the developer
 *    orders and ships by hand (a human looks at every order);
 *  - one level, one code per account, only within 7 days of sign-up and before the first payment; idempotent per invoice.
 */
export async function creditPayment(DB: D1, friend: UserRow, invoiceId: string, amountRp: number, fp: string | null = null) {
  if (!friend.referred_by || amountRp <= 0) return;
  const at = now();
  if (fp) {
    const clash = await DB.prepare('SELECT 1 FROM users WHERE pay_fp = ? AND id != ? AND (id = ? OR referred_by = ?) LIMIT 1').bind(fp, friend.id, friend.referred_by, friend.referred_by).first();
    if (clash) {
      await DB.prepare('INSERT OR IGNORE INTO ledger (id, user_id, amount_rp, kind, source, friend_id, created, available_at) VALUES (?, ?, 0, ?, ?, ?, ?, ?)')
        .bind(rid(10), friend.referred_by, 'blocked_same_card', invoiceId, friend.id, at, at).run();
      return;
    }
  }
  await DB.prepare('INSERT OR IGNORE INTO ledger (id, user_id, amount_rp, kind, source, friend_id, created, available_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(rid(10), friend.referred_by, Math.round(amountRp * REF_PCT), 'referral', invoiceId, friend.id, at, at + HOLD_DAYS * DAY).run();
  const had = await DB.prepare("SELECT 1 FROM ledger WHERE user_id = ? AND kind = 'welcome'").bind(friend.id).first();
  if (!had) await DB.prepare('INSERT OR IGNORE INTO ledger (id, user_id, amount_rp, kind, source, friend_id, created, available_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(rid(10), friend.id, WELCOME_RP, 'welcome', invoiceId, friend.referred_by, at, at + HOLD_DAYS * DAY).run();
}
/** Refund: reverse everything credited for that invoice. */
export async function reversePayment(DB: D1, invoiceId: string) {
  const rows = (await DB.prepare("SELECT user_id, amount_rp, kind, friend_id, available_at FROM ledger WHERE source = ? AND kind IN ('referral', 'welcome')").bind(invoiceId).all<{ user_id: string; amount_rp: number; kind: string; friend_id: string; available_at: number }>()).results;
  for (const r of rows) await DB.prepare('INSERT OR IGNORE INTO ledger (id, user_id, amount_rp, kind, source, friend_id, created, available_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(rid(10), r.user_id, -r.amount_rp, 'reversal', `${r.kind}:${invoiceId}`, r.friend_id, now(), r.available_at).run();
}

// ---------------- router ----------------
export async function billing(req: Request, env: Env, path: string[]): Promise<Response> {
  const [area, a1] = path;
  const DB = env.DB!;
  const m = req.method;
  const stripeOn = !!(env.STRIPE_SECRET_KEY && env.STRIPE_PRICE_YEARLY && env.STRIPE_PRICE_MONTHLY);
  const app = env.APP_URL ?? new URL(req.url).origin;

  // Stripe webhook (no session)
  if (area === 'billing' && a1 === 'webhook' && m === 'POST') {
    if (!env.STRIPE_WEBHOOK_SECRET) return err(503, 'webhook not configured');
    const body = await req.text();
    if (!(await verifyStripe(body, req.headers.get('stripe-signature'), env.STRIPE_WEBHOOK_SECRET))) return err(400, 'bad signature');
    const ev = JSON.parse(body) as { type: string; data: { object: Record<string, unknown> } };
    const o = ev.data.object;
    const byCustomer = (c: unknown) => (typeof c === 'string' ? DB.prepare('SELECT * FROM users WHERE stripe_customer = ?').bind(c).first<UserRow>() : Promise.resolve(null));
    if (ev.type === 'checkout.session.completed' && o.mode === 'payment') {
      // gear order: wallet part was reserved when the order was created; mark the card part paid
      const orderId = String((o.metadata as { order_id?: string } | undefined)?.order_id ?? '');
      if (orderId && o.payment_status === 'paid') await DB.prepare("UPDATE orders SET status = 'new' WHERE id = ? AND status = 'awaiting_payment'").bind(orderId).run();
    } else if (ev.type === 'checkout.session.expired' && o.mode === 'payment') {
      // abandoned card payment: cancel the order and give the reserved wallet part back
      const orderId = String((o.metadata as { order_id?: string } | undefined)?.order_id ?? '');
      const ord = orderId ? await DB.prepare("SELECT id, user_id FROM orders WHERE id = ? AND status = 'awaiting_payment'").bind(orderId).first<{ id: string; user_id: string }>() : null;
      if (ord) {
        await DB.prepare("UPDATE orders SET status = 'cancelled' WHERE id = ?").bind(ord.id).run();
        const used = await DB.prepare("SELECT COALESCE(SUM(amount_rp), 0) AS s FROM ledger WHERE source = ? AND kind = 'order'").bind(ord.id).first<{ s: number }>();
        if ((used?.s ?? 0) < 0) await DB.prepare('INSERT OR IGNORE INTO ledger (id, user_id, amount_rp, kind, source, created, available_at) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(rid(10), ord.user_id, -(used!.s), 'order_refund', ord.id, now(), now()).run();
      }
    } else if (ev.type === 'checkout.session.completed') {
      const uid = String(o.client_reference_id ?? '');
      if (uid && typeof o.customer === 'string') await DB.prepare("UPDATE users SET stripe_customer = ?, sub_status = CASE WHEN sub_status = 'active' THEN 'active' ELSE 'trial' END WHERE id = ?").bind(o.customer, uid).run();
    } else if (ev.type === 'invoice.paid') {
      const u = await byCustomer(o.customer);
      const amount = Number(o.amount_paid ?? 0);
      if (u && amount > 0) {
        // card fingerprint of this payment (best effort; TWINT and wallets may have none)
        const chargeId = typeof o.charge === 'string' ? o.charge : null;
        let fp: string | null = null;
        if (chargeId && env.STRIPE_SECRET_KEY) {
          try {
            const ch = (await (await fetch(`https://api.stripe.com/v1/charges/${chargeId}`, { headers: { authorization: `Bearer ${env.STRIPE_SECRET_KEY}` } })).json()) as { payment_method_details?: { card?: { fingerprint?: string } } };
            fp = ch.payment_method_details?.card?.fingerprint ?? null;
          } catch { fp = null; }
        }
        await DB.prepare('INSERT OR IGNORE INTO payments (invoice_id, charge_id, user_id, amount_rp, fp, created) VALUES (?, ?, ?, ?, ?, ?)').bind(String(o.id), chargeId, u.id, amount, fp, now()).run();
        await DB.prepare("UPDATE users SET sub_status = 'active', pay_fp = COALESCE(?, pay_fp) WHERE id = ?").bind(fp, u.id).run();
        await creditPayment(DB, { ...u, pay_fp: fp ?? u.pay_fp }, String(o.id), amount, fp ?? u.pay_fp ?? null);
      }
    } else if (ev.type === 'charge.refunded' || ev.type === 'charge.dispute.created') {
      const chargeId = ev.type === 'charge.refunded' ? String(o.id ?? '') : String(o.charge ?? '');
      const byCharge = chargeId ? await DB.prepare('SELECT invoice_id FROM payments WHERE charge_id = ?').bind(chargeId).first<{ invoice_id: string }>() : null;
      const inv = byCharge?.invoice_id ?? (typeof o.invoice === 'string' ? o.invoice : null);
      if (inv) await reversePayment(DB, inv);
    } else if (ev.type === 'customer.subscription.updated' || ev.type === 'customer.subscription.deleted') {
      const u = await byCustomer(o.customer);
      if (u) {
        const st = String(o.status ?? '');
        const status = ev.type === 'customer.subscription.deleted' ? 'canceled' : st === 'trialing' ? 'trial' : st === 'active' ? 'active' : st === 'past_due' || st === 'unpaid' ? 'past_due' : 'canceled';
        const until = Number((st === 'trialing' ? o.trial_end : null) ?? o.current_period_end ?? (o.items as { data?: { current_period_end?: number }[] })?.data?.[0]?.current_period_end ?? 0) * 1000 || null;
        const rec = (o.items as { data?: { price?: { recurring?: { interval?: string; interval_count?: number } } }[] })?.data?.[0]?.price?.recurring;
        const plan = planOf(rec?.interval, rec?.interval_count);
        await DB.prepare('UPDATE users SET sub_status = ?, sub_until = ?, sub_plan = COALESCE(?, sub_plan) WHERE id = ?').bind(status, until, plan, u.id).run();
        // founder price lock: the first FOUNDER_SEATS paying yearly members are marked once and keep their price
        if (status === 'active' && plan === 'yearly') {
          const n = await DB.prepare('SELECT COUNT(*) AS n FROM users WHERE founder = 1').first<{ n: number }>().catch(() => null);
          if (n && n.n < FOUNDER_SEATS) await DB.prepare('UPDATE users SET founder = 1 WHERE id = ? AND COALESCE(founder, 0) = 0').bind(u.id).run().catch(() => undefined);
        }
      }
    }
    return J({ received: true });
  }

  // what a code is, before signing in (welcome screen: "3 Monate geschenkt" vs. "Einladung aktiv"); no personal data
  if (area === 'redeem' && a1 && m === 'GET') {
    const code = normCode(a1);
    const g = await DB.prepare('SELECT months, max_uses, uses, expires FROM gifts WHERE code = ?').bind(code).first<GiftRow>();
    if (g) return J({ kind: 'gift', months: g.months, valid: g.uses < g.max_uses && !(g.expires && g.expires < now()) });
    const r = await DB.prepare('SELECT 1 FROM users WHERE ref_code = ?').bind(code).first();
    return J({ kind: r ? 'ref' : 'unknown' });
  }

  const me = await currentUser(env, req);
  if (!me) return err(401, 'not signed in');

  // one field for every code: a gift code (months free) or a friend's invite code
  if (area === 'redeem' && !a1 && m === 'POST') {
    const b = (await req.json().catch(() => ({}))) as { code?: string };
    const code = normCode(String(b.code ?? ''));
    if (code.length < 4) return err(400, 'code');
    const g = await DB.prepare('SELECT * FROM gifts WHERE code = ?').bind(code).first<GiftRow>();
    if (g) { const r = await redeemGift(DB, me, g); return 'error' in r ? err(400, r.error) : J({ kind: 'gift', months: g.months, until: r.until }); }
    const e = await claimCode(DB, me, code);
    return e ? err(400, e) : J({ kind: 'ref' });
  }
  // owner: create and list gift codes
  if (area === 'admin' && a1 === 'gifts') {
    if (!isAdmin(env, me)) return err(403, 'admin only');
    if (m === 'POST') {
      const b = (await req.json().catch(() => ({}))) as { months?: number; uses?: number; count?: number; note?: string; days?: number };
      const months = Math.max(1, Math.min(12, Math.round(Number(b.months) || 3)));
      const uses = Math.max(1, Math.min(500, Math.round(Number(b.uses) || 1)));
      const count = Math.max(1, Math.min(50, Math.round(Number(b.count) || 1)));
      const expires = b.days ? now() + Math.min(365, Math.max(1, Number(b.days))) * DAY : null;
      const codes: string[] = [];
      for (let i = 0; i < count; i++) {
        const c = newGiftCode();
        await DB.prepare('INSERT INTO gifts (code, months, max_uses, note, created, expires) VALUES (?, ?, ?, ?, ?, ?)').bind(c, months, uses, clean(b.note, 80) || null, now(), expires).run();
        codes.push(c);
      }
      return J({ codes, months, uses, expires });
    }
    const rows = (await DB.prepare('SELECT * FROM gifts ORDER BY created DESC LIMIT 200').all<GiftRow>()).results;
    return J({ gifts: rows.map((g) => ({ code: g.code, months: g.months, maxUses: g.max_uses, uses: g.uses, note: g.note, created: g.created, expires: g.expires })) });
  }

  if (area === 'wallet' && m === 'GET') {
    const code = await ensureCode(DB, me);
    const b = await balances(DB, me.id);
    const friends = (await DB.prepare('SELECT name, sub_status, sub_plan FROM users WHERE referred_by = ? ORDER BY created DESC LIMIT 200').bind(me.id).all<{ name: string; sub_status: string; sub_plan: string | null }>()).results;
    const active = friends.filter((f) => f.sub_status === 'active');
    const perMonthRp = active.reduce((a, f) => a + (f.sub_plan === 'yearly' ? 0 : Math.round(1490 * REF_PCT)), 0);
    return J({
      code, link: `${app}/r/${code}`, availableRp: b.available, pendingRp: b.pending, minOrderRp: SHOP_MIN_CHF * 100,
      friends: friends.map((f) => ({ name: f.name.split(/\s+/)[0], status: f.sub_status })), activeFriends: active.length, monthlyRp: perMonthRp,
      canClaim: !me.referred_by && now() - me.created <= CODE_WINDOW_DAYS * DAY && me.sub_status !== 'active',
    });
  }
  if (area === 'referral' && m === 'POST') {
    const b = (await req.json().catch(() => ({}))) as { code?: string };
    const e = await claimCode(DB, me, String(b.code ?? ''));
    return e ? err(400, e) : J({ ok: true });
  }

  if (area === 'billing' && a1 === 'checkout' && m === 'POST') {
    if (!stripeOn) return err(503, 'billing not configured');
    const b = (await req.json().catch(() => ({}))) as { plan?: string };
    // the 3-month season plan is optional: without its Stripe price the yearly plan is used
    const price = b.plan === 'monthly' ? env.STRIPE_PRICE_MONTHLY! : b.plan === 'season' && env.STRIPE_PRICE_SEASON ? env.STRIPE_PRICE_SEASON : env.STRIPE_PRICE_YEARLY!;
    const form: Record<string, string> = {
      mode: 'subscription', 'line_items[0][price]': price, 'line_items[0][quantity]': '1',
      ...((me.gift_until ?? 0) > now() + 2 * DAY ? { 'subscription_data[trial_end]': String(Math.floor(me.gift_until! / 1000)) } : { 'subscription_data[trial_period_days]': '7' }),
      'subscription_data[metadata][user_id]': me.id,
      payment_method_collection: 'always', client_reference_id: me.id,
      success_url: `${app}/?trial=started`, cancel_url: `${app}/?trial=cancelled`, locale: 'auto',
    };
    if (me.stripe_customer) form.customer = me.stripe_customer; else if (me.email) form.customer_email = me.email;
    const s = await stripe(env, 'checkout/sessions', form);
    return J({ url: s.url });
  }
  if (area === 'billing' && a1 === 'portal' && m === 'POST') {
    if (!stripeOn || !me.stripe_customer) return err(400, 'no subscription');
    const s = await stripe(env, 'billing_portal/sessions', { customer: me.stripe_customer, return_url: app });
    return J({ url: s.url });
  }

  // gear orders paid with wallet credit (any remainder by card comes with checkout later)
  if (area === 'orders' && !a1 && m === 'POST') {
    const b = (await req.json().catch(() => ({}))) as { items?: { id: string; qty: number }[]; address?: Record<string, unknown> };
    const items = (b.items ?? []).filter((x) => GEAR.some((g) => g.id === x.id) && Number.isInteger(x.qty) && x.qty > 0 && x.qty <= 20);
    if (!items.length) return err(400, 'items');
    const totalRp = Math.round(items.reduce((a, x) => a + GEAR.find((g) => g.id === x.id)!.chf * 100 * x.qty, 0));
    if (totalRp < SHOP_MIN_CHF * 100) return err(400, 'minimum');
    const ad = b.address ?? {};
    const address = { name: clean(ad.name, 80), street: clean(ad.street, 120), zip: clean(ad.zip, 10), city: clean(ad.city, 60), phone: clean(ad.phone, 20) };
    if (!address.name || !address.street || !/^\d{4}$/.test(address.zip) || !address.city) return err(400, 'address');
    const bal = await balances(DB, me.id);
    const useRp = Math.min(bal.available, totalRp);
    const cardRp = totalRp - useRp;
    if (cardRp > 0 && !stripeOn) return J({ error: 'needs_payment', missingRp: cardRp }, 402);
    const id = rid(8);
    const st = cardRp > 0 ? 'awaiting_payment' : 'new';
    await DB.batch([
      DB.prepare('INSERT INTO orders (id, user_id, items, total_rp, address, status, created) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(id, me.id, JSON.stringify(items), totalRp, JSON.stringify(address), st, now()),
      ...(useRp > 0 ? [DB.prepare('INSERT INTO ledger (id, user_id, amount_rp, kind, source, created, available_at) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(rid(10), me.id, -useRp, 'order', id, now(), now())] : []),
    ]);
    if (cardRp === 0) return J({ order: { id, totalRp, status: 'new' } }, 201);
    const s = await stripe(env, 'checkout/sessions', {
      mode: 'payment', 'line_items[0][quantity]': '1', 'line_items[0][price_data][currency]': 'chf', 'line_items[0][price_data][unit_amount]': String(cardRp),
      'line_items[0][price_data][product_data][name]': `Bisszyt – Bestellung ${id}`, 'metadata[order_id]': id, client_reference_id: me.id,
      success_url: `${app}/?order=paid`, cancel_url: `${app}/?order=cancelled`, locale: 'auto',
      ...(me.stripe_customer ? { customer: me.stripe_customer } : me.email ? { customer_email: me.email } : {}),
    });
    return J({ order: { id, totalRp, status: st, walletRp: useRp, cardRp }, payUrl: s.url }, 201);
  }
  if (area === 'admin' && a1 === 'orders' && path[2] && m === 'PUT') {
    if (!isAdmin(env, me)) return err(403, 'forbidden');
    const b = (await req.json().catch(() => ({}))) as { status?: string };
    if (!['new', 'ordered', 'shipped', 'cancelled'].includes(String(b.status))) return err(400, 'status');
    const o = await DB.prepare('SELECT * FROM orders WHERE id = ?').bind(path[2]).first<{ id: string; user_id: string; status: string }>();
    if (!o) return err(404, 'not found');
    await DB.prepare('UPDATE orders SET status = ? WHERE id = ?').bind(b.status, o.id).run();
    // cancelling gives the wallet part back
    if (b.status === 'cancelled' && o.status !== 'cancelled') {
      const used = await DB.prepare("SELECT COALESCE(SUM(amount_rp), 0) AS s FROM ledger WHERE source = ? AND kind = 'order'").bind(o.id).first<{ s: number }>();
      if ((used?.s ?? 0) < 0) await DB.prepare('INSERT OR IGNORE INTO ledger (id, user_id, amount_rp, kind, source, created, available_at) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(rid(10), o.user_id, -(used!.s), 'order_refund', o.id, now(), now()).run();
    }
    return J({ ok: true });
  }
  if (area === 'admin' && a1 === 'orders' && m === 'GET') {
    if (!isAdmin(env, me)) return err(403, 'forbidden');
    const rows = (await DB.prepare("SELECT o.*, u.name AS u_name, u.email AS u_email FROM orders o JOIN users u ON u.id = o.user_id WHERE o.status != 'awaiting_payment' ORDER BY o.created DESC LIMIT 200").all()).results;
    return J({ orders: rows.map((r) => ({ ...r, items: JSON.parse(String(r.items)), address: JSON.parse(String(r.address)) })) });
  }
  return err(404, 'not found');
}
