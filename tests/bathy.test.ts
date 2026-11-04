import { describe, it, expect } from 'vitest';
import { decodeRgba, merc, unmerc, sample, depthColor, type Grid } from '../src/services/bathy';
import { stats, type Catch } from '../src/services/journal';

describe('bathymetry', () => {
  it('decodes RGBA elevation encoding', () => {
    const v = Math.round(380.25 * 100) - 25000; // 13025
    const px = new Uint8Array([v >> 8, v & 255, 0, 255, 0, 0, 0, 0]);
    const e = decodeRgba(px, 2);
    expect(e[0]).toBeCloseTo(380.25, 2);
    expect(Number.isNaN(e[1])).toBe(true);
  });
  it('mercator round-trip', () => {
    const p = unmerc(merc(47.25, 8.65).x, merc(47.25, 8.65).y);
    expect(p.lat).toBeCloseTo(47.25, 9);
    expect(p.lng).toBeCloseTo(8.65, 9);
  });
  it('samples the right cell', () => {
    const o = merc(47.25, 8.64);
    const g: Grid = { id: 't', meta: { file: '', w: 2, h: 2, x0: o.x, y1: o.y, px: 10, ground_m: 7, bounds: [[0, 0], [0, 0]], cells: 4 }, elev: new Float32Array([1, 2, 3, 4]) };
    const p = unmerc(o.x + 15, o.y - 15);
    expect(sample(g, p.lat, p.lng)).toBe(4);
    expect(Number.isNaN(sample(g, 47.3, 8.7))).toBe(true);
  });
  it('colour ramp darkens with depth', () => {
    expect(depthColor(80)[2]).toBeLessThan(depthColor(5)[2]);
  });
});

describe('journal stats', () => {
  const c = (t: number, species: string, count = 1, lengthCm: number | null = null) => ({ id: String(t), t, species, count, lengthCm } as unknown as Catch);
  it('totals, per species, per day', () => {
    const key = (t: number) => new Date(t).toISOString().slice(0, 10);
    const s = stats([c(Date.UTC(2026, 9, 1), 'Egli', 3, 22), c(Date.UTC(2026, 9, 1, 5), 'Hecht', 1, 71), c(Date.UTC(2026, 10, 2), 'Egli', 2)], key);
    expect(s.total).toBe(6);
    expect(s.sessions).toBe(2);
    expect(s.bySpecies[0]).toEqual({ species: 'Egli', count: 5, maxLen: 22 });
    expect(s.biggest?.species).toBe('Hecht');
    expect(s.byMonth.map((m) => m.month)).toEqual(['2026-11', '2026-10']);
  });
});
