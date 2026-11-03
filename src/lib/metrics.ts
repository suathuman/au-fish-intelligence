import { circularDiff } from './wind';

export interface ErrorStats {
  n: number;
  mae: number | null;
  rmse: number | null;
  bias: number | null;
}

/** Errors as forecast − observed. Pairs with nulls are skipped. */
export function linearErrors(pairs: [number | null, number | null][]): ErrorStats {
  const e = pairs.filter((p): p is [number, number] => p[0] != null && p[1] != null).map(([f, o]) => f - o);
  if (!e.length) return { n: 0, mae: null, rmse: null, bias: null };
  const n = e.length;
  return {
    n,
    mae: e.reduce((a, x) => a + Math.abs(x), 0) / n,
    rmse: Math.sqrt(e.reduce((a, x) => a + x * x, 0) / n),
    bias: e.reduce((a, x) => a + x, 0) / n,
  };
}

/** Circular error stats for direction; pairs with observed speed below `calmKmh` are excluded. */
export function directionErrors(
  rows: { fDir: number | null; oDir: number | null; oSpeed: number | null }[],
  calmKmh: number,
): ErrorStats {
  const e = rows
    .filter((r) => r.fDir != null && r.oDir != null && r.oSpeed != null && r.oSpeed >= calmKmh)
    .map((r) => circularDiff(r.fDir!, r.oDir!));
  if (!e.length) return { n: 0, mae: null, rmse: null, bias: null };
  const n = e.length;
  return {
    n,
    mae: e.reduce((a, x) => a + Math.abs(x), 0) / n,
    rmse: Math.sqrt(e.reduce((a, x) => a + x * x, 0) / n),
    bias: e.reduce((a, x) => a + x, 0) / n,
  };
}

/** Lead-time bucket label for verification tables. */
export function leadBucket(hours: number): string {
  if (hours < 6) return '0–6 sa';
  if (hours < 12) return '6–12 sa';
  if (hours < 24) return '12–24 sa';
  if (hours < 48) return '24–48 sa';
  return '48+ sa';
}
