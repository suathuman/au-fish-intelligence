import { describe, it, expect } from 'vitest';
import { linearErrors, directionErrors, leadBucket } from '../src/lib/metrics';

describe('metrics', () => {
  it('MAE / RMSE / bias, skipping nulls', () => {
    const r = linearErrors([[12, 10], [8, 10], [null, 5], [10, null]]);
    expect(r.n).toBe(2);
    expect(r.mae).toBe(2);
    expect(r.rmse).toBe(2);
    expect(r.bias).toBe(0);
  });
  it('empty input', () => expect(linearErrors([]).mae).toBeNull());
  it('direction errors are circular and exclude calm', () => {
    const r = directionErrors([
      { fDir: 355, oDir: 5, oSpeed: 10 },
      { fDir: 90, oDir: 270, oSpeed: 1 }, // calm → excluded
    ], 3.6);
    expect(r.n).toBe(1);
    expect(r.mae).toBe(10);
    expect(r.bias).toBe(-10);
  });
  it('lead buckets', () => {
    expect(leadBucket(3)).toBe('0–6 sa');
    expect(leadBucket(30)).toBe('24–48 sa');
    expect(leadBucket(100)).toBe('48+ sa');
  });
});
