import { describe, it, expect } from 'vitest';
import { biggest, leagueTable, monthRange, zurichMonth, type LeaguePost } from '../functions/lib/league';

const at = (iso: string) => Date.parse(iso);
const p = (id: string, user: string, species: string, created: string, cm: number | null = null): LeaguePost => ({ id, user_id: user, species, length_cm: cm, created: at(created), img_key: `k-${id}`, u_name: user === 'a' ? 'Ana' : user === 'b' ? 'Ben' : 'Cem', u_photo: null });
const media = (k: string | null) => (k ? `/m/${k}` : null);

describe('Bisszyt-Liga', () => {
  it('month range follows Swiss time (summer time Apr–Oct)', () => {
    expect(new Date(monthRange('2026-11')[0]).toISOString()).toBe('2026-10-31T23:00:00.000Z');
    expect(new Date(monthRange('2026-07')[0]).toISOString()).toBe('2026-06-30T22:00:00.000Z');
    expect(new Date(monthRange('2026-12')[1]).toISOString()).toBe('2026-12-31T23:00:00.000Z');
    expect(zurichMonth(at('2026-10-31T23:30:00Z'))).toBe('2026-11');
  });
  it('scores: catch 10, length 3, new species 15, likes capped at 3 per catch', () => {
    const t = leagueTable([p('1', 'a', 'Egli', '2026-11-02T10:00:00Z', 30), p('2', 'a', 'Hecht', '2026-11-03T10:00:00Z')], new Map([['1', 9], ['2', 1]]), media);
    // Egli: 10 + 3 + 3 likes + 15 species · Hecht: 10 + 1 like + 15 species
    expect(t[0]).toMatchObject({ id: 'a', points: 31 + 26, catches: 2, species: 2, rank: 1 });
  });
  it('only 3 catches a day count (no spamming); species bonus once', () => {
    const many = [1, 2, 3, 4, 5].map((i) => p(String(i), 'b', 'Egli', `2026-11-05T0${i}:00:00Z`));
    expect(leagueTable(many, new Map(), media)[0]!.points).toBe(3 * 10 + 15);
  });
  it('equal points share a rank', () => {
    const t = leagueTable([p('1', 'a', 'Egli', '2026-11-02T10:00:00Z'), p('2', 'b', 'Egli', '2026-11-02T11:00:00Z'), p('3', 'c', 'Egli', '2026-11-02T12:00:00Z', 20)], new Map(), media);
    expect(t.map((r) => [r.id, r.rank])).toEqual([['c', 1], ['a', 2], ['b', 2]]);
  });
  it('biggest fish of the month per species, measured catches only', () => {
    const b = biggest([p('1', 'a', 'Egli', '2026-11-02T10:00:00Z', 30), p('2', 'b', 'Egli', '2026-11-02T10:00:00Z', 34), p('3', 'c', 'Hecht', '2026-11-02T10:00:00Z')], media);
    expect(b).toHaveLength(1);
    expect(b[0]).toMatchObject({ species: 'Egli', cm: 34, user: { id: 'b' } });
  });
});
