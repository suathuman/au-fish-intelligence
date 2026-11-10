/**
 * Bisszyt-Liga: a monthly table of shared catches (calendar month, Swiss time). The rules are shown in the app;
 * they reward sharing real catches with details, variety and other anglers' "Petri Heil" — never taking more fish:
 *   shared catch +10 (at most 3 a day count) · length given +3 · each new species this month +15
 *   each like from another angler +1 (at most 3 per catch)
 * Blocked anglers never see each other. Questions (kind 'q') and hidden posts do not count.
 */
export const LEAGUE_RULES = { catch: 10, perDay: 3, length: 3, species: 15, like: 1, likeCap: 3 } as const;

export interface LeaguePost { id: string; user_id: string; species: string; length_cm: number | null; created: number; img_key?: string | null; u_name: string; u_photo: string | null }
export interface LeagueRow { id: string; name: string; photo: string | null; points: number; catches: number; species: number; rank: number }

const dayFmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Zurich', year: 'numeric', month: '2-digit', day: '2-digit' });
export const zurichDay = (ms: number) => dayFmt.format(new Date(ms));
export const zurichMonth = (ms: number) => zurichDay(ms).slice(0, 7);

/** [start, end) of a month in UTC ms. The 1st of a month is in summer time exactly for April–October. */
export function monthRange(ym: string): [number, number] {
  const [y, m] = ym.split('-').map(Number) as [number, number];
  const off = (mm: number) => (mm >= 4 && mm <= 10 ? '+02:00' : '+01:00');
  const next = m === 12 ? [y + 1, 1] : [y, m + 1];
  const iso = (yy: number, mm: number) => `${yy}-${String(mm).padStart(2, '0')}-01T00:00:00${off(mm)}`;
  return [Date.parse(iso(y, m)), Date.parse(iso(next[0]!, next[1]!))];
}

/** Points per angler from the month's posts and the likes they got (likes: post id → likes from others). */
export function leagueTable(posts: LeaguePost[], likes: Map<string, number>, media: (k: string | null) => string | null): LeagueRow[] {
  const by = new Map<string, { id: string; name: string; photo: string | null; points: number; catches: number; sp: Set<string>; days: Map<string, number> }>();
  for (const p of [...posts].sort((a, b) => a.created - b.created)) {
    const u = by.get(p.user_id) ?? { id: p.user_id, name: p.u_name, photo: media(p.u_photo), points: 0, catches: 0, sp: new Set<string>(), days: new Map<string, number>() };
    by.set(p.user_id, u);
    const d = zurichDay(p.created);
    const n = (u.days.get(d) ?? 0) + 1; u.days.set(d, n);
    if (n <= LEAGUE_RULES.perDay) {
      u.points += LEAGUE_RULES.catch;
      if (p.length_cm) u.points += LEAGUE_RULES.length;
      u.points += Math.min(likes.get(p.id) ?? 0, LEAGUE_RULES.likeCap) * LEAGUE_RULES.like;
    }
    u.catches += 1;
    if (!u.sp.has(p.species)) { u.sp.add(p.species); u.points += LEAGUE_RULES.species; }
  }
  const rows = [...by.values()].map((u) => ({ id: u.id, name: u.name, photo: u.photo, points: u.points, catches: u.catches, species: u.sp.size, rank: 0 }))
    .sort((a, b) => b.points - a.points || b.species - a.species || a.name.localeCompare(b.name));
  // equal points share a rank (1, 2, 2, 4)
  rows.forEach((r, i) => { r.rank = i > 0 && rows[i - 1]!.points === r.points ? rows[i - 1]!.rank : i + 1; });
  return rows;
}

/** Longest fish of the month per species (only measured catches). */
export function biggest(posts: LeaguePost[], media: (k: string | null) => string | null) {
  const best = new Map<string, LeaguePost>();
  for (const p of posts) if (p.length_cm && p.length_cm > (best.get(p.species)?.length_cm ?? 0)) best.set(p.species, p);
  return [...best.values()].sort((a, b) => (b.length_cm ?? 0) - (a.length_cm ?? 0))
    .map((p) => ({ species: p.species, cm: p.length_cm!, postId: p.id, img: media(p.img_key ?? null), user: { id: p.user_id, name: p.u_name, photo: media(p.u_photo) } }));
}
