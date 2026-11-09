import { describe, it, expect } from 'vitest';
import { BLOCKS, defaults, inWindow, isCustomised, moveBlock, sanitize, toggle } from '../src/lib/custom';
import { cleanWin, inWin, morningNote } from '../functions/lib/push';

describe('Mein Bisszyt: bounded personalisation', () => {
  it('accepts only known values and keeps every block', () => {
    const c = sanitize({ order: ['spots', 'evil', 'spots'], hidden: ['depth', 'x'], win: [4, 9, 4, -1, 1], kit: ['dropshot', 'nuke'], start: 'admin', badge: 'first' });
    expect(c.order[0]).toBe('spots');
    expect([...c.order].sort()).toEqual([...BLOCKS].sort());
    expect(c.hidden).toEqual(['depth']);
    expect(c.win).toEqual([1, 4]);
    expect(c.kit).toEqual(['dropshot']);
    expect(c.start).toBe('panel');
    expect(sanitize('junk')).toEqual(defaults());
  });
  it('moves blocks within bounds', () => {
    expect(moveBlock(['a', 'b', 'c'] as never, 'b' as never, -1)).toEqual(['b', 'a', 'c']);
    expect(moveBlock(['a', 'b'] as never, 'a' as never, -1)).toEqual(['a', 'b']);
    expect(toggle([1, 2], 2)).toEqual([1]);
  });
  it('time slots: no preference = always inside', () => {
    expect(inWindow([], 3)).toBe(true);
    expect(inWindow([4], 19)).toBe(true);
    expect(inWindow([4], 9)).toBe(false);
    expect(isCustomised(defaults())).toBe(false);
    expect(isCustomised({ ...defaults(), win: [1] })).toBe(true);
  });
  it('server keeps only valid slots and filters the morning message by them', () => {
    expect(cleanWin([4, 4, 7, 'x', 0])).toBe('[0,4]');
    expect(cleanWin([])).toBeNull();
    const t = (h: number) => Date.UTC(2026, 10, 10, h - 1); // Zurich = UTC+1 in November
    const r = { id: 'a', lang: 'de', name: null, sps: '["egli"]', win: '[4]' } as never;
    expect(inWin(r, t(19))).toBe(true);
    expect(inWin(r, t(10))).toBe(false);
    const hours = [{ t: t(10), score: 85, sp: 'egli' as const, wind: 5, dir: 200 }, { t: t(18), score: 72, sp: 'egli' as const, wind: 5, dir: 200 }];
    expect(morningNote(r, hours)).toMatch(/18:00/);
    expect(morningNote({ ...(r as object), win: null } as never, hours)).toMatch(/10:00/);
  });
});
