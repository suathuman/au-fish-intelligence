/**
 * Sunrise/sunset via the NOAA solar position algorithm (accuracy ≈ ±1–2 min at mid latitudes).
 * DERIVED values, computed locally — no network needed.
 */
const rad = Math.PI / 180;

function julianDay(ms: number) {
  return ms / 86400000 + 2440587.5;
}

/** Returns {sunrise, sunset} as UTC epoch ms for the UTC date containing `dayMs` noon. */
export function sunTimes(dayMs: number, lat: number, lng: number): { sunrise: number | null; sunset: number | null } {
  const d = new Date(dayMs);
  const noonUtc = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 12);
  const jd = julianDay(noonUtc);
  const n = jd - 2451545.0 + 0.0008;
  const Jstar = n - lng / 360;
  const M = (357.5291 + 0.98560028 * Jstar) % 360;
  const C = 1.9148 * Math.sin(M * rad) + 0.02 * Math.sin(2 * M * rad) + 0.0003 * Math.sin(3 * M * rad);
  const lambda = (M + C + 180 + 102.9372) % 360;
  const Jtransit = 2451545.0 + Jstar + 0.0053 * Math.sin(M * rad) - 0.0069 * Math.sin(2 * lambda * rad);
  const decl = Math.asin(Math.sin(lambda * rad) * Math.sin(23.4397 * rad));
  const cosH = (Math.sin(-0.833 * rad) - Math.sin(lat * rad) * Math.sin(decl)) / (Math.cos(lat * rad) * Math.cos(decl));
  if (cosH > 1 || cosH < -1) return { sunrise: null, sunset: null };
  const H = Math.acos(cosH) / rad;
  const toMs = (j: number) => (j - 2440587.5) * 86400000;
  return { sunrise: toMs(Jtransit - H / 360), sunset: toMs(Jtransit + H / 360) };
}
