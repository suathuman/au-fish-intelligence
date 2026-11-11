import { describe, expect, it } from 'vitest';
import { blockCode } from '../src/components/WxIcon';
import type { MergedHour } from '../src/services/openmeteo';

const h = (weatherCode: number, precip = 0, cloud = 100) => ({ weatherCode, precip, cloud }) as MergedHour;

describe('weather symbol for a block of hours', () => {
  it('one drizzle hour with 0.1 mm does not make the block rainy', () => {
    expect(blockCode([h(3), h(51, 0.1), h(3), h(3), h(3), h(3)])).toBe(3);
  });
  it('half of the hours wet, or 0.5 mm in total, is rain', () => {
    expect(blockCode([h(51, 0.1), h(3), h(3)])).toBe(3);
    expect(blockCode([h(51, 0.1), h(51, 0.1), h(3)])).toBe(51);
    expect(blockCode([h(3), h(61, 1.5), h(3), h(3), h(3), h(3)])).toBe(61);
  });
  it('thunder always wins', () => {
    expect(blockCode([h(3), h(3), h(3), h(3), h(3), h(95, 0)])).toBe(95);
  });
  it('dry hours: mean cloud cover decides', () => {
    expect(blockCode([h(0, 0, 5), h(1, 0, 10)])).toBe(0);
    expect(blockCode([h(2, 0, 50), h(3, 0, 60)])).toBe(2);
  });
});
