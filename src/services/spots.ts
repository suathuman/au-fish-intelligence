import { AU_HARBOR, ZH_BBOX } from '../config/location';
import { fetchWithTimeout } from './fetcher';

export interface Spot {
  id: string;
  name: string;
  lat: number;
  lng: number;
  builtin?: boolean;
  cantonChecked: boolean; // true = swissBOUNDARIES3D confirmed the point is in Switzerland
  canton?: string;
  fav?: boolean;
}

export const MAIN_SPOT: Spot = { id: AU_HARBOR.id, name: AU_HARBOR.nameTr, lat: AU_HARBOR.lat, lng: AU_HARBOR.lng, builtin: true, cantonChecked: true, fav: true };

const KEY = 'aufish:spots';
const SEL = 'aufish:spot-selected';

export function loadSpots(): Spot[] {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? '[]') as Spot[];
    const favMain = (() => { try { return localStorage.getItem('aufish:main-fav') !== '0'; } catch { return true; } })();
    return [{ ...MAIN_SPOT, fav: favMain }, ...s.filter((x) => x.id !== MAIN_SPOT.id && Number.isFinite(x.lat) && Number.isFinite(x.lng))];
  } catch {
    return [MAIN_SPOT];
  }
}
export function saveSpots(spots: Spot[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(spots.filter((s) => !s.builtin)));
    localStorage.setItem('aufish:main-fav', spots.find((s) => s.builtin)?.fav === false ? '0' : '1');
  } catch { /* ignore */ }
}
export function loadSelected(): string {
  try { return localStorage.getItem(SEL) ?? MAIN_SPOT.id; } catch { return MAIN_SPOT.id; }
}
export function saveSelected(id: string) {
  try { localStorage.setItem(SEL, id); } catch { /* ignore */ }
}

export const inZhBbox = (lat: number, lng: number) =>
  lat >= ZH_BBOX.latMin && lat <= ZH_BBOX.latMax && lng >= ZH_BBOX.lngMin && lng <= ZH_BBOX.lngMax;

/** 'ZH' | other canton code | null (check failed). */
export async function cantonOf(lat: number, lng: number): Promise<string | null> {
  try {
    const r = await fetchWithTimeout(`/api/canton?lat=${lat.toFixed(6)}&lng=${lng.toFixed(6)}`, 10000, 1);
    const j = (await r.json()) as { canton?: string | null };
    return j.canton ?? null;
  } catch {
    return null;
  }
}

export function distanceM(aLat: number, aLng: number, bLat: number, bLng: number) {
  const R = 6371000, r = Math.PI / 180;
  const dLat = (bLat - aLat) * r, dLng = (bLng - aLng) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(aLat * r) * Math.cos(bLat * r) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
