import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

/** Every API area the community module handles must be registered in the Pages router, or it is a 404 in production. */
describe('API router', () => {
  it('routes every area that community.ts handles', () => {
    const lib = readFileSync('functions/lib/community.ts', 'utf8');
    const router = readFileSync('functions/api/[[path]].ts', 'utf8');
    const set = router.match(/const COMMUNITY = new Set\(\[([^\]]+)\]\)/)![1]!;
    const routed = new Set([...set.matchAll(/'([a-z]+)'/g)].map((m) => m[1]));
    const areas = new Set([...lib.matchAll(/area === '([a-z]+)'/g)].map((m) => m[1]!));
    for (const m of lib.matchAll(/\[((?:'[a-z]+',? ?)+)\]\.includes\(area/g)) for (const x of m[1]!.matchAll(/'([a-z]+)'/g)) areas.add(x[1]!);
    expect(areas.size).toBeGreaterThan(8);
    expect([...areas].filter((a) => !routed.has(a))).toEqual([]);
  });
});
