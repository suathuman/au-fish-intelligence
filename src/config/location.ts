/**
 * Reference locations. Values marked `verified: false` are approximations that must not be
 * presented as surveyed positions. See docs/DATA_SOURCES.md.
 */
export interface GeoPoint {
  id: string;
  nameTr: string;
  lat: number;
  lng: number;
  verified: boolean;
  note: string;
}

/** Halbinsel Au / Au Hafen, Zürichsee. Approximate reference only (owner-supplied 47.242 N / 8.642 E). */
export const AU_HARBOR: GeoPoint = {
  id: 'au-hafen',
  nameTr: 'Au Limanı · Halbinsel Au',
  lat: 47.2465,
  lng: 8.6445,
  verified: false,
  note: 'Yaklaşık referans noktası. Liman ve kıyı geometrisi resmi haritayla henüz doğrulanmadı.',
};

/**
 * Lake model query point (open water just north of Halbinsel Au). Alplakes returned the nearest
 * Delft3D grid cell at 47.2506 N / 8.6465 E (≈183 m from this request point) on 2026-11-03.
 */
export const LAKE_MODEL_POINT: GeoPoint = {
  id: 'alplakes-au',
  nameTr: 'Göl modeli noktası (Au açığı)',
  lat: 47.249,
  lng: 8.646,
  verified: true,
  note: 'Alplakes Delft3D-Flow modelinin en yakın hücresi. Ölçüm değil, model tahmini.',
};

/** MeteoSwiss SwissMetNet station Wädenswil (WAE). Land station, not over the harbour. */
export const STATION_WAE = {
  id: 'WAE',
  nameTr: 'MeteoSwiss Wädenswil (WAE)',
  verified: true,
  note: 'Karadaki istasyon, limanın birkaç km güneydoğusunda. Liman üzerindeki rüzgarı doğrudan ölçmez; temsil gücü sınırlı.',
};

export const TIMEZONE = 'Europe/Zurich';
