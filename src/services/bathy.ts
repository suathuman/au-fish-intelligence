/**
 * swissBATHY3D depth grids for every surveyed Swiss lake (22 lakes), pre-processed by
 * .github/workflows/bathy.yml (Zürichsee 2 m + 10 m, Zugersee) and bathy_all.yml (all other lakes). Only ≥ ~5 m depth.
 * Grids are loaded lazily: only the lake(s) around the spot / map view.
 * Grids are aligned to Web Mercator, so pixel ↔ lat/lng is exact Mercator math.
 * Depth = lake level − bottom elevation (both LN02, m ü.M.).
 */
export interface GridMeta {
  file: string; w: number; h: number; x0: number; y1: number; px: number; ground_m: number;
  bounds: [[number, number], [number, number]]; cells: number;
}
export interface BathyMeta { source: string; coverage_note: string; grids: Record<string, GridMeta>; lakes?: Record<string, { stac: string; title?: string; updated?: string }> }
export interface Grid { id: string; meta: GridMeta; elev: Float32Array } // NaN = no data

/** All grids loaded so far, finest first. */
export interface Bathy { meta: BathyMeta; grids: Grid[] }

/** Nominal mean level, used only when the live BAFU level is unavailable. NOT verified. */
export const NOMINAL_LEVEL = 405.9;
/** Nominal levels per lake (NOT verified) used only when no live BAFU level is available. */
export const NOMINAL_BY_LAKE: Record<string, number> = { zurichsee: 405.9, obersee: 405.9, zugersee: 413.2 };

const R = 6378137;
export const merc = (lat: number, lng: number) => ({
  x: (lng * Math.PI * R) / 180,
  y: R * Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)),
});
export const unmerc = (x: number, y: number) => ({
  lat: (Math.atan(Math.exp(y / R)) * 360) / Math.PI - 90,
  lng: (x * 180) / (Math.PI * R),
});

export function decodeRgba(rgba: Uint8ClampedArray | Uint8Array, n: number): Float32Array {
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const a = rgba[i * 4 + 3];
    out[i] = a === 255 ? ((rgba[i * 4] << 8) + rgba[i * 4 + 1] + 25000) / 100 : NaN;
  }
  return out;
}

async function loadGrid(base: string, id: string, meta: GridMeta): Promise<Grid> {
  const blob = await (await fetch(`${base}/${meta.file}`)).blob();
  const bmp = await createImageBitmap(blob, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
  const c = document.createElement('canvas');
  c.width = meta.w; c.height = meta.h;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(bmp, 0, 0);
  return { id, meta, elev: decodeRgba(ctx.getImageData(0, 0, meta.w, meta.h).data, meta.w * meta.h) };
}

let metaP: Promise<BathyMeta | null> | null = null;
export function loadBathyMeta(base = '/bathy'): Promise<BathyMeta | null> {
  if (!metaP) metaP = fetch(`${base}/meta.json`).then((r) => (r.ok ? r.json() : null)).catch(() => { metaP = null; return null; });
  return metaP;
}
const loaded = new Map<string, Promise<Grid | null>>();
const inBounds = (m: GridMeta, lat: number, lng: number, pad = 0) => lat >= m.bounds[0][0] - pad && lat <= m.bounds[1][0] + pad && lng >= m.bounds[0][1] - pad && lng <= m.bounds[1][1] + pad;

/** Load (once) every grid covering the given points; resolves to all grids loaded so far. */
export async function loadBathyFor(points: { lat: number; lng: number }[], base = '/bathy'): Promise<Bathy | null> {
  const meta = await loadBathyMeta(base);
  if (!meta) return null;
  for (const [id, gm] of Object.entries(meta.grids)) {
    if (!loaded.has(id) && points.some((p) => inBounds(gm, p.lat, p.lng, 0.005))) loaded.set(id, loadGrid(base, id, gm).catch(() => { loaded.delete(id); return null; }));
  }
  const grids = (await Promise.all(loaded.values())).filter((g): g is Grid => !!g).sort((a, b) => a.meta.ground_m - b.meta.ground_m);
  return { meta, grids };
}
/** Does any swissBATHY3D grid cover this point? (no download) */
export async function hasBathy(lat: number, lng: number): Promise<boolean> {
  const meta = await loadBathyMeta();
  return !!meta && Object.values(meta.grids).some((g) => inBounds(g, lat, lng));
}
/** @deprecated kept for callers that only need the Zürichsee grids */
export const loadBathy = (base = '/bathy') => loadBathyFor([{ lat: 47.25, lng: 8.65 }], base);

export function sample(g: Grid, lat: number, lng: number): number {
  const { x, y } = merc(lat, lng);
  const i = Math.floor((x - g.meta.x0) / g.meta.px);
  const j = Math.floor((g.meta.y1 - y) / g.meta.px);
  if (i < 0 || j < 0 || i >= g.meta.w || j >= g.meta.h) return NaN;
  return g.elev[j * g.meta.w + i];
}

/** Bottom elevation using the finest grid that has data. */
export function bottomAt(b: Bathy, lat: number, lng: number): { elev: number; grid: string } | null {
  for (const g of b.grids) {
    const v = sample(g, lat, lng);
    if (Number.isFinite(v)) return { elev: v, grid: g.id };
  }
  return null;
}

const offset = (lat: number, lng: number, bearingDeg: number, distM: number) => {
  const r = Math.PI / 180;
  return {
    lat: lat + (distM * Math.cos(bearingDeg * r)) / 111320,
    lng: lng + (distM * Math.sin(bearingDeg * r)) / (111320 * Math.cos(lat * r)),
  };
};

export interface SpotGeo {
  /** max depth (m) found within `radius` of the spot (casting reach) */
  maxDepthNear: number | null;
  /** distance (m) to the first surveyed (≥5 m) water */
  distTo5m: number | null;
  /** bearing (°) from the spot toward deeper water = direction the shore faces */
  shoreFacing: number | null;
}

/** Derive spot geometry from bathymetry by ray-casting in 16 directions. */
export function spotGeo(b: Bathy, lat: number, lng: number, level: number, radius = 60): SpotGeo {
  let best: { dir: number; dist: number; depth: number } | null = null;
  let maxNear: number | null = null;
  const sx = { x: 0, y: 0 };
  for (let k = 0; k < 16; k++) {
    const dir = k * 22.5;
    for (let d = 0; d <= 400; d += 4) {
      const p = offset(lat, lng, dir, d);
      const bt = bottomAt(b, p.lat, p.lng);
      if (!bt) continue;
      const depth = level - bt.elev;
      if (d <= radius) maxNear = Math.max(maxNear ?? -Infinity, depth);
      if (!best || d < best.dist) best = { dir, dist: d, depth };
      sx.x += Math.sin((dir * Math.PI) / 180) / Math.max(d, 4);
      sx.y += Math.cos((dir * Math.PI) / 180) / Math.max(d, 4);
      break;
    }
  }
  const facing = sx.x || sx.y ? ((Math.atan2(sx.x, sx.y) * 180) / Math.PI + 360) % 360 : null;
  // a negative depth means the level does not belong to this grid's lake — report nothing rather than nonsense
  return { maxDepthNear: maxNear != null && maxNear > 0 ? maxNear : null, distTo5m: best?.dist ?? null, shoreFacing: facing };
}

/** Upwind fetch (m) over surveyed water (bathymetry). Prefer region shoreGeo().fetchFor (lake outline) when available. */
export function fetchM(b: Bathy, lat: number, lng: number, windFrom: number, maxM = 20000): number {
  let lastWater = 0, gap = 0, seen = false;
  for (let d = 0; d <= maxM; d += 25) {
    const p = offset(lat, lng, windFrom, d);
    const water = !!bottomAt(b, p.lat, p.lng);
    if (water) { seen = true; lastWater = d; gap = 0; } else if (seen) { gap += 25; if (gap > 250) break; } else if (d > 600) break;
  }
  return lastWater;
}

/** Depth colour ramp (m) for the overlay. */
export function depthColor(depth: number): [number, number, number] {
  const stops: [number, [number, number, number]][] = [
    [0, [180, 235, 255]], [5, [110, 200, 245]], [10, [55, 150, 225]], [20, [30, 100, 195]],
    [40, [20, 60, 150]], [80, [12, 35, 105]], [140, [6, 18, 60]],
  ];
  if (depth <= 0) return stops[0][1];
  for (let i = 1; i < stops.length; i++) {
    if (depth <= stops[i][0]) {
      const [d0, c0] = stops[i - 1], [d1, c1] = stops[i];
      const t = (depth - d0) / (d1 - d0);
      return [0, 1, 2].map((k) => Math.round(c0[k] + (c1[k] - c0[k]) * t)) as [number, number, number];
    }
  }
  return stops[stops.length - 1][1];
}

/** Render a grid as a coloured canvas with contour lines every `step` metres. */
export function renderGrid(g: Grid, level: number, step = 5): HTMLCanvasElement {
  const { w, h } = g.meta;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(w, h);
  const band = (i: number) => Math.floor((level - g.elev[i]) / step);
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const k = j * w + i;
      const e = g.elev[k];
      if (!Number.isFinite(e)) continue;
      const [r, gg, bb] = depthColor(level - e);
      const contour = (i + 1 < w && Number.isFinite(g.elev[k + 1]) && band(k + 1) !== band(k)) || (j + 1 < h && Number.isFinite(g.elev[k + w]) && band(k + w) !== band(k));
      const o = k * 4;
      img.data[o] = contour ? 255 : r; img.data[o + 1] = contour ? 255 : gg; img.data[o + 2] = contour ? 255 : bb;
      img.data[o + 3] = contour ? 200 : 150;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

export { offset as offsetPoint };
