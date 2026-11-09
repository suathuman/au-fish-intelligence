/**
 * Per-lake data availability, keyed by the BAFU water-body code (gewaesserkennzahl, VECTOR25 "Seen").
 * - model3d: Eawag Alplakes 3D model (point-specific water temperature), list read from
 *   https://alplakes-api.eawag.ch/simulations/metadata on 2026-11-04.
 * - simstrat: Eawag Alplakes 1D model (lake-wide temperature/oxygen by depth), list read from
 *   https://alplakes-api.eawag.ch/simulations/1d/metadata on 2026-11-04. Sub-basins chosen by position.
 * - levelWater: BAFU station waterbody name (see src/data/levelStations.ts).
 */
import { LEVEL_STATIONS, type LevelStation } from '../data/levelStations';

export interface LakeCatalog {
  model3d?: { model: 'delft3d-flow' | 'mitgcm'; key: string };
  simstrat?: string | ((lat: number, lng: number) => string);
  levelWater?: string;
}

export const CATALOG: Record<number, LakeCatalog> = {
  9050: { model3d: { model: 'delft3d-flow', key: 'zurich' }, simstrat: (_la, lng) => (lng > 8.82 ? 'upperzurich' : 'lowerzurich'), levelWater: 'Zürichsee' },
  9175: { model3d: { model: 'mitgcm', key: 'zug' }, simstrat: 'zug', levelWater: 'Zugersee' },
  9179: {
    model3d: { model: 'mitgcm', key: 'lucerne' }, levelWater: 'Vierwaldstättersee',
    // basins (approximate split by position): Alpnachersee SW, Urnersee SE, Gersau/Treib centre, Kreuztrichter/Vitznau NW
    simstrat: (lat, lng) => (lng < 8.33 && lat < 46.98 ? 'lucernealpnachersee' : lng > 8.58 && lat < 46.99 ? 'lucerneurnersee' : lng > 8.45 ? 'lucernegersauerandtreibbecken' : 'lucernekreuztrichterandvitznauerbecken'),
  },
  9151: { model3d: { model: 'mitgcm', key: 'neuchatel' }, simstrat: 'neuchatel', levelWater: 'Lac de Neuchâtel' },
  9757: { model3d: { model: 'delft3d-flow', key: 'geneva' }, simstrat: 'geneva', levelWater: 'Lac Léman' },
  9148: { model3d: { model: 'delft3d-flow', key: 'biel' }, simstrat: 'biel', levelWater: 'Bielersee' },
  9294: { model3d: { model: 'delft3d-flow', key: 'murten' }, simstrat: 'murten', levelWater: 'Murtensee' },
  9710: { model3d: { model: 'delft3d-flow', key: 'lugano' }, simstrat: (lat) => (lat > 45.95 ? 'upperlugano' : 'lowerlugano'), levelWater: 'Lago di Lugano' },
  9270: { model3d: { model: 'delft3d-flow', key: 'ageri' }, simstrat: 'aegeri', levelWater: 'Aegerisee' },
  9040: { model3d: { model: 'delft3d-flow', key: 'greifensee' }, simstrat: 'greifensee', levelWater: 'Greifensee' },
  9172: { model3d: { model: 'delft3d-flow', key: 'hallwil' }, simstrat: 'hallwil', levelWater: 'Hallwilersee' },
  9751: { model3d: { model: 'delft3d-flow', key: 'joux' }, simstrat: 'joux', levelWater: 'Lac de Joux' },
  9493: { model3d: { model: 'delft3d-flow', key: 'stmoritz' }, simstrat: 'stmoritz', levelWater: 'St. Moritzersee' },
  9073: { simstrat: 'thun', levelWater: 'Thunersee' },
  9089: { simstrat: 'brienz', levelWater: 'Brienzersee' },
  9267: { simstrat: 'walensee', levelWater: 'Walensee' },
  9163: { simstrat: 'sempach', levelWater: 'Sempachersee' },
  9157: { simstrat: 'baldegg', levelWater: 'Baldeggersee' },
  9239: { simstrat: 'sarnen', levelWater: 'Sarnersee' },
  9234: { simstrat: 'lungern' },
  9216: { simstrat: 'sihlsee' },
  9276: { simstrat: 'gruyere' },
  9711: { simstrat: 'maggiore', levelWater: 'Lago Maggiore' },
  9326: { simstrat: (_la, lng) => (lng < 9.13 ? 'lowerconstance' : 'upperconstance'), levelWater: 'Bodensee' },
  10014: { simstrat: 'lowerconstance', levelWater: 'Bodensee' }, // Untersee (own VECTOR25 feature)
  9022: { simstrat: 'pfaffikon', levelWater: 'Pfäffikersee' },
  9249: { simstrat: 'klontalersee' },
  9226: { simstrat: 'lauerz', levelWater: 'Lauerzersee' },
  9417: { simstrat: 'poschiavo' },
  9510: { simstrat: 'sils', levelWater: 'Silsersee' },
  9497: { simstrat: 'silvaplana', levelWater: 'Silvaplanersee' },
  9012: { simstrat: 'turlersee' },
  9161: { simstrat: 'rotsee' },
  9077: { simstrat: 'oeschinensee' },
  9164: { simstrat: 'mauensee' },
  9165: { simstrat: 'soppensee' },
  9142: { simstrat: 'amsoldingersee' },
  9070: { simstrat: 'moossee' },
  9137: { simstrat: 'gerzensee' },
  9616: { simstrat: 'huttwilersee' },
  9615: { simstrat: 'nussbommersee' },
  9145: { simstrat: 'burgaschisee' },
  9650: { simstrat: 'cadagno' },
  9737: { simstrat: 'bret' },
  9752: { simstrat: 'brenet' }, // Lac Brenet (VD) — not "Lac des Brenets" (Doubs, station 2057)
};

export const simstratKey = (gkz: number, lat: number, lng: number) => {
  const s = CATALOG[gkz]?.simstrat;
  return typeof s === 'function' ? s(lat, lng) : s ?? null;
};

/** Nearest BAFU level station on the same lake (Bodensee: Obersee/Untersee by position). */
export function levelStationFor(gkz: number, lat: number, lng: number): LevelStation | null {
  const w = CATALOG[gkz]?.levelWater;
  if (!w) return null;
  let list = LEVEL_STATIONS.filter((s) => s.water === w || s.water.startsWith(w + ','));
  // Bodensee: Obersee and Untersee have different levels — same split as the rules (Untersee/Seerhein west of 9.13° E)
  if (gkz === 9326 || gkz === 10014) list = list.filter((s) => s.water === (lng < 9.13 ? 'Bodensee, Untersee' : 'Bodensee, Obersee'));
  const d = (s: LevelStation) => (s.lat - lat) ** 2 + ((s.lng - lng) * Math.cos((lat * Math.PI) / 180)) ** 2;
  return list.sort((a, b) => d(a) - d(b))[0] ?? null;
}
