import { describe, it, expect } from 'vitest';
import { circularDiff, circularAbsDiff, compassShort, arrowRotationDeg, windBand, gustSafety, normalizeDeg } from '../src/lib/wind';

describe('wind', () => {
  it('circular difference wraps', () => {
    expect(circularAbsDiff(359, 1)).toBe(2);
    expect(circularDiff(10, 350)).toBe(20);
    expect(circularDiff(350, 10)).toBe(-20);
    expect(Math.abs(circularDiff(0, 180))).toBe(180);
  });
  it('compass points (Turkish)', () => {
    expect(compassShort(0)).toBe('K');
    expect(compassShort(90)).toBe('D');
    expect(compassShort(180)).toBe('G');
    expect(compassShort(270)).toBe('B');
    expect(compassShort(359)).toBe('K');
  });
  it('arrow points downwind', () => {
    expect(arrowRotationDeg(270)).toBe(90); // westerly wind blows toward east
    expect(normalizeDeg(-10)).toBe(350);
  });
  it('bands and safety', () => {
    expect(windBand(3)).toBe('sakin');
    expect(windBand(30)).toBe('kuvvetli');
    expect(gustSafety(null)).toBe('ok');
    expect(gustSafety(45)).toBe('dikkat');
    expect(gustSafety(60)).toBe('tehlike');
  });
});
