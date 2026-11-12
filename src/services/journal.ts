/** Catch journal stored on-device in IndexedDB (photos as Blobs). Migrates the v1 localStorage list once. */
export interface Catch {
  id: string;
  t: number;
  species: string;
  count: number;
  lengthCm: number | null;
  weightG: number | null;
  technique: string;
  bait: string;
  note: string;
  /** legacy field (v1/v2 entries); no longer asked for */
  released?: boolean;
  spotId: string;
  spotName: string;
  lat: number | null;
  lng: number | null;
  wind: number | null;
  windDir: number | null;
  airTemp: number | null;
  waterTemp: number | null;
  pressure: number | null;
  photo?: Blob | null;
  rod?: string | null;
  /** set on a 'no catch' session (species NO_CATCH, count 0): hours fished */
  hours?: number | null;
  /** lure colour (one of LURE_COLORS) */
  color?: string | null;
  /** depth the fish bit at, metres */
  depthM?: number | null;
}

/** Colour groups anglers actually talk about; keys are stored, labels come from i18n (col.*). */
export const LURE_COLORS = ['natural', 'white', 'chartreuse', 'orange', 'pink', 'red', 'black', 'motoroil', 'gold', 'silver', 'uv'] as const;

/** A logged session without a fish — kept so the record (and later the learning) also sees blank days. */
export const NO_CATCH = 'Yok';
export const fishCount = (c: Catch) => (c.species === NO_CATCH ? 0 : c.count || 1);

const DB = 'aufish', STORE = 'catches';

function open(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains(STORE)) r.result.createObjectStore(STORE, { keyPath: 'id' }); };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise((res, rej) => {
    const t = db.transaction(STORE, mode);
    const q = fn(t.objectStore(STORE));
    q.onsuccess = () => res(q.result);
    q.onerror = () => rej(q.error);
  });
}

export async function listCatches(): Promise<Catch[]> {
  await migrate();
  const all = (await tx<Catch[]>('readonly', (s) => s.getAll() as IDBRequest<Catch[]>)) ?? [];
  return all.sort((a, b) => b.t - a.t);
}
export const putCatch = (c: Catch) => tx('readwrite', (s) => s.put(c));
export const deleteCatch = (id: string) => tx('readwrite', (s) => s.delete(id));

let migrated = false;
async function migrate() {
  if (migrated) return;
  migrated = true;
  try {
    const raw = localStorage.getItem('aufish:journal');
    if (!raw) return;
    const old = JSON.parse(raw) as { id: string; t: number; species: string; lengthCm: number | null; technique: string; note: string; released: boolean; wind: number | null; dir: number | null }[];
    for (const o of old) {
      await putCatch({ id: o.id, t: o.t, species: o.species, count: 1, lengthCm: o.lengthCm, weightG: null, technique: o.technique, bait: '', note: o.note, released: o.released,
        spotId: 'au-schiffstation', spotName: 'Halbinsel Au', lat: null, lng: null, wind: o.wind, windDir: o.dir, airTemp: null, waterTemp: null, pressure: null });
    }
    localStorage.removeItem('aufish:journal');
  } catch { /* keep old data if anything fails */ migrated = false; }
}

/** Downscale a photo to max 1600 px JPEG so storage stays small. */
export async function compressPhoto(file: File, max = 1600): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('photo conversion failed'))), 'image/jpeg', 0.82));
}

export interface Stats {
  total: number;
  sessions: number;
  bySpecies: { species: string; count: number; maxLen: number | null }[];
  byMonth: { month: string; count: number }[];
  byDay: { date: string; count: number; items: Catch[] }[];
  biggest: Catch | null;
}

export function stats(list: Catch[], dateKey: (t: number) => string): Stats {
  const bySp = new Map<string, { count: number; maxLen: number | null }>();
  const byM = new Map<string, number>();
  const byD = new Map<string, Catch[]>();
  let biggest: Catch | null = null;
  for (const c of list) {
    const n = fishCount(c);
    const d = dateKey(c.t);
    byD.set(d, [...(byD.get(d) ?? []), c]);
    if (c.species === NO_CATCH) continue;
    const s = bySp.get(c.species) ?? { count: 0, maxLen: null };
    s.count += n;
    if (c.lengthCm != null) s.maxLen = Math.max(s.maxLen ?? 0, c.lengthCm);
    bySp.set(c.species, s);
    byM.set(d.slice(0, 7), (byM.get(d.slice(0, 7)) ?? 0) + n);
    if (c.lengthCm != null && (!biggest || c.lengthCm > (biggest.lengthCm ?? 0))) biggest = c;
  }
  return {
    total: list.reduce((a, c) => a + fishCount(c), 0),
    sessions: byD.size,
    bySpecies: [...bySp.entries()].map(([species, v]) => ({ species, ...v })).sort((a, b) => b.count - a.count),
    byMonth: [...byM.entries()].map(([month, count]) => ({ month, count })).sort((a, b) => b.month.localeCompare(a.month)),
    byDay: [...byD.entries()].map(([date, items]) => ({ date, items, count: items.reduce((a, c) => a + fishCount(c), 0) })).sort((a, b) => b.date.localeCompare(a.date)),
    biggest,
  };
}

/**
 * The Fangbuch as a table for Excel / Numbers / Google Sheets (semicolon-separated, UTF-8 with BOM so umlauts open correctly).
 * One row per entry, blank days included. Dates and times in Swiss time. Useful for filling in the canton's own catch statistics by hand.
 */
export function catchesCsv(list: Catch[], parts: (ms: number) => { date: string; hour: number; minute?: number }, speciesName: (s: string) => string = (s) => s): string {
  const head = ['Datum', 'Zeit', 'Ort', 'Fisch', 'Anzahl', 'Laenge_cm', 'Gewicht_g', 'Methode', 'Koeder', 'Farbe', 'Tiefe_m', 'Rute', 'Stunden_gefischt', 'Wind_kmh', 'Windrichtung_Grad', 'Luft_C', 'Wasser_C', 'Luftdruck_hPa', 'Notiz'];
  // a cell that starts with = + - @ would be run as a formula by spreadsheet programs: neutralised with a leading apostrophe
  const cell = (v: unknown) => { if (v == null || v === '') return ''; let x = String(v).replace(/\r?\n/g, ' '); if (/^[=+\-@]/.test(x) && typeof v !== 'number') x = "'" + x; return /[";]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x; };
  const num = (v: number | null | undefined, d = 1) => (v == null || !isFinite(v) ? '' : String(Math.round(v * 10 ** d) / 10 ** d).replace('.', ','));
  const rows = [...list].sort((a, b) => a.t - b.t).map((c) => {
    const p = parts(c.t), d = new Date(c.t), none = c.species === NO_CATCH;
    const mm = p.minute ?? d.getUTCMinutes();
    return [p.date, `${String(p.hour).padStart(2, '0')}:${String(mm).padStart(2, '0')}`, c.spotName, none ? '' : speciesName(c.species), fishCount(c), c.lengthCm ?? '', c.weightG ?? '', c.technique, c.bait, c.color ?? '', num(c.depthM), c.rod ?? '', num(c.hours), num(c.wind, 0), num(c.windDir, 0), num(c.airTemp), num(c.waterTemp), num(c.pressure, 0), c.note].map((v) => (typeof v === 'string' && /^-?\d+(,\d+)?$/.test(v) ? v : cell(v))).join(';');
  });
  return '\ufeff' + [head.join(';'), ...rows].join('\r\n') + '\r\n';
}
