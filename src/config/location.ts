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

/**
 * Main spot: ZSG ship landing "Halbinsel Au" (Wädenswil). Coordinates of the official public-transport stop
 * (didok 8503671) from transport.opendata.ch, checked 2026-11-03; identical to the owner's Google Maps pin.
 */
export const AU_HARBOR: GeoPoint = {
  id: 'au-schiffstation',
  nameTr: 'Halbinsel Au · Schiffstation',
  lat: 47.250419,
  lng: 8.648656,
  verified: true,
  note: 'Resmi durak koordinatı (ZSG “Halbinsel Au”, opendata.ch). İskele kenarı birkaç metre farklı olabilir.',
};

/** Approximate bounding box of Kanton Zürich — only used as offline fallback; real check uses swissBOUNDARIES3D. */
export const ZH_BBOX = { latMin: 47.159, latMax: 47.695, lngMin: 8.357, lngMax: 8.985 };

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
