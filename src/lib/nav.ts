/** Turn-by-turn directions to a spot in the phone's maps app (Apple Maps on iPhone/iPad/Mac, Google Maps elsewhere). */
export function navUrl(lat: number, lng: number): string {
  const ll = `${lat.toFixed(6)},${lng.toFixed(6)}`;
  const apple = typeof navigator !== 'undefined' && /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent);
  return apple ? `https://maps.apple.com/?daddr=${ll}&dirflg=d` : `https://www.google.com/maps/dir/?api=1&destination=${ll}`;
}
