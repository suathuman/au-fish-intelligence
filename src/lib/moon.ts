/** Moon phase from the mean synodic month (accuracy ≈ ±1 day). DERIVED, informational only. */
const SYNODIC = 29.530588853;
const NEW_MOON_REF = Date.UTC(2000, 0, 6, 18, 14); // known new moon

export function moonAge(ms: number): number {
  const days = (ms - NEW_MOON_REF) / 86400000;
  return ((days % SYNODIC) + SYNODIC) % SYNODIC;
}
export function moonIllumination(ms: number): number {
  return (1 - Math.cos((2 * Math.PI * moonAge(ms)) / SYNODIC)) / 2;
}
export function moonPhaseTr(ms: number): { name: string; icon: string } {
  const a = moonAge(ms);
  const p = [
    [1.84, 'Yeni ay', '🌑'], [5.53, 'Hilal (büyüyen)', '🌒'], [9.22, 'İlk dördün', '🌓'], [12.91, 'Şişkin (büyüyen)', '🌔'],
    [16.61, 'Dolunay', '🌕'], [20.3, 'Şişkin (küçülen)', '🌖'], [23.99, 'Son dördün', '🌗'], [27.68, 'Hilal (küçülen)', '🌘'], [30, 'Yeni ay', '🌑'],
  ] as const;
  const hit = p.find(([lim]) => a < lim)!;
  return { name: hit[1], icon: hit[2] };
}

/** Phase index 0–7 (new, waxing crescent, first quarter, waxing gibbous, full, waning gibbous, last quarter, waning crescent). */
export function moonPhaseIndex(ms: number): number {
  return Math.round((moonAge(ms) / SYNODIC) * 8) % 8;
}
