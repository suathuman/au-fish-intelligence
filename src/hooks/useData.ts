import { ruleOf } from '../fishing/rules';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { loadSource, readCache, type Loaded } from '../services/fetcher';
import { buildForecastUrl, parseForecast, type ParsedForecast } from '../services/openmeteo';
import { parseLakePoint, type LakeSeries } from '../services/alplakes';
import type { Observation } from '../services/meteoswiss';
import { loadSpots, saveSpots, loadSelected, saveSelected, MAIN_SPOT, type Spot } from '../services/spots';
import { loadBathyFor, spotGeo, fetchM, NOMINAL_LEVEL, type Bathy, type SpotGeo } from '../services/bathy';
import { simstratKey } from '../region/catalog';
import { resolveRegion, type Region } from '../region/region';
import { scoreHour, SPECIES_TR, ALL_SPECIES, type Score } from '../fishing/engine';
import { inClosedSeason } from '../fishing/rules';
import type { SpeciesId } from '../fishing/rules';
import { sunTimes } from '../lib/sun';
import { currentHourIndex, zurichDateKey } from '../lib/time';
import { listCatches, type Catch } from '../services/journal';
import { rulesForRegion, type Lake } from '../fishing/lakes';
import { scoredInLake } from '../fishing/species';
import { cleanForecast, cleanObservations, cleanLake, checkForecast, checkObservations, checkLake, checkLevel, crossCheck, type Check } from '../services/validate';
import { learn, type Personal, type SpeciesKey } from '../fishing/learn';

export interface Level { level: number; time: string | null; stationName: string | null }

export interface AppData {
  spots: Spot[];
  spot: Spot;
  selectSpot: (id: string) => void;
  addSpot: (s: Spot) => void;
  removeSpot: (id: string) => void;
  renameSpot: (id: string, name: string) => void;
  toggleFav: (id: string) => void;
  /** selected hour (epoch ms) or null = now */
  selT: number | null;
  setSelT: (t: number | null) => void;
  /** index into forecast hours for the selected time */
  hourIdx: number;
  forecast: Loaded<ParsedForecast>;
  obs: Loaded<Observation[]>;
  lake: Loaded<LakeSeries>;
  level: Loaded<Level>;
  bathy: Bathy | null;
  bathyState: 'loading' | 'ok' | 'none';
  geo: SpotGeo | null;
  levelValue: number; // live level or nominal
  levelIsLive: boolean;
  waterTempAt: (t: number) => number | null;
  /** true when t is past the lake model horizon and the value is the last modelled one */
  waterIsExtrapolated: (t: number) => boolean;
  selDay: string;
  setSelDay: (d: string) => void;
  catches: Catch[];
  reloadCatches: () => void;
  personal: Personal;
  lakeInfo: Lake | null;
  /** everything resolved for the selected spot (lake, stations, models) — null while resolving */
  region: Region | null;
  health: Check[];
  target: SpeciesId | 'all';
  setTarget: (t: SpeciesId | 'all') => void;
  waterTrend: number | null;
  scores: Record<SpeciesId, Score[]>;
  refresh: () => void;
  refreshing: boolean;
  lastRefresh: number | null;
}

const init = { data: null, fetchedAt: null, status: 'loading' as const };
export const DataCtx = createContext<AppData | null>(null);
export const useApp = () => {
  const v = useContext(DataCtx);
  if (!v) throw new Error('DataCtx missing');
  return v;
};

const REFRESH_MS = 10 * 60e3;
/** 10 days: ICON-CH1/CH2 cover ~1.5/5 days, ECMWF IFS the rest (hourly values verified on the live API 06.11.2026). */
export const FORECAST_DAYS = 10;
const regionCache = new Map<string, Promise<Region>>();
const regionOf = (s: Spot) => {
  const k = `${s.lat.toFixed(5)},${s.lng.toFixed(5)}`;
  if (!regionCache.has(k)) regionCache.set(k, resolveRegion(s.lat, s.lng).catch((e) => { regionCache.delete(k); throw e; }));
  return regionCache.get(k)!;
};

export function useAppDataProvider(): AppData {
  const [spots, setSpots] = useState<Spot[]>(loadSpots);
  const [spotId, setSpotId] = useState<string>(loadSelected);
  const spot = spots.find((s) => s.id === spotId) ?? MAIN_SPOT;
  const [region, setRegion] = useState<Region | null>(null);
  useEffect(() => {
    let live = true;
    setRegion(null);
    regionOf(spot).then((r) => live && setRegion(r)).catch(() => undefined);
    return () => { live = false; };
  }, [spot.lat, spot.lng]); // eslint-disable-line react-hooks/exhaustive-deps
  const lakeInfo = useMemo(() => rulesForRegion(region, spot.lat, spot.lng), [region, spot.lat, spot.lng]);
  const [selT, setSelT] = useState<number | null>(null);
  const [target, setTargetS] = useState<SpeciesId | 'all'>(() => { try { return (localStorage.getItem('aufish:target') as SpeciesId | 'all') ?? 'all'; } catch { return 'all'; } });
  const setTarget = (x: SpeciesId | 'all') => { setTargetS(x); try { localStorage.setItem('aufish:target', x); } catch { /* ignore */ } };
  const [selDay, setSelDay] = useState<string>(() => zurichDateKey(Date.now()));
  const [catches, setCatches] = useState<Catch[]>([]);
  const reloadCatches = useCallback(() => { listCatches().then(setCatches).catch(() => undefined); }, []);
  useEffect(() => { reloadCatches(); }, [reloadCatches]);
  const personal = useMemo(() => learn(catches), [catches]);

  const fk = `forecast-${spot.id}`, lk = `lake-${spot.id}`;
  const cached = <T,>(k: string): Loaded<T> => {
    const c = readCache<T>(k);
    return c ? { data: c.data, fetchedAt: c.fetchedAt, status: 'cached' } : init;
  };
  const [forecast, setF] = useState<Loaded<ParsedForecast>>(() => cached(fk));
  const stAbbr = region?.station?.abbr ?? null, lvId = region?.level?.id ?? null;
  const [obs, setO] = useState<Loaded<Observation[]>>(init);
  const [lake, setL] = useState<Loaded<LakeSeries>>(() => cached(lk));
  const [level, setLv] = useState<Loaded<Level>>(init);
  const [refreshing, setR] = useState(false);
  const [lastRefresh, setLast] = useState<number | null>(null);
  const [bathy, setBathy] = useState<Bathy | null>(null);
  const [bathyState, setBState] = useState<'loading' | 'ok' | 'none'>('loading');
  const busy = useRef(false);

  useEffect(() => {
    setF(cached(fk));
    setL(cached(lk));
  }, [fk, lk]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (region) setO(stAbbr ? cached(`obs-${stAbbr}`) : { ...init, status: 'error' as const }); }, [stAbbr, region]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (region) setLv(lvId ? cached(`level-${lvId}`) : { ...init, status: 'error' as const }); }, [lvId, region]); // eslint-disable-line react-hooks/exhaustive-deps

  const again = useRef(false);
  const refresh = useCallback(async () => {
    // a spot/region change while a refresh is running must not be dropped: run once more afterwards
    if (busy.current) { again.current = true; return; }
    busy.current = true;
    setR(true);
    const s = spot;
    const r = region;
    const wm = r?.waterModel;
    await Promise.all([
      loadSource(`forecast-${s.id}`, buildForecastUrl(s.lat, s.lng, FORECAST_DAYS), (j) => cleanForecast(parseForecast(j)).data, false, 3).then(setF),
      r?.station ? loadSource(`obs-${r.station.abbr}`, `/api/observations?station=${r.station.abbr}`, (j) => {
        const o = (j as { observations?: Observation[] }).observations;
        if (!Array.isArray(o) || !o.length) throw new Error('invalid response');
        return cleanObservations(o);
      }, false, 2).then(setO) : Promise.resolve(),
      (async () => {
        if (!wm) return setL({ ...init, status: 'error' });
        const parse = (j: unknown) => {
          const x = cleanLake(parseLakePoint((j as { raw: unknown }).raw));
          if (x.distanceM != null && x.distanceM > 1500) throw new Error('outside lake model');
          // a 3D grid cell at the very shore can be masked (all values null) — then the 1D lake model is used
          if (!x.points.some((p) => p.temp != null && Number.isFinite(p.temp))) throw new Error('no values at this point');
          return x;
        };
        const oneD = r?.lake ? simstratKey(r.lake.gkz, s.lat, s.lng) : null;
        const load1d = () => oneD ? loadSource(`lake1d-${s.id}`, `/api/lake?depth=1&model=simstrat&key=${oneD}`, parse, false, 2) : null;
        if (wm.kind === '1d') return setL(await loadSource(`lake-${s.id}`, `/api/lake?depth=1&model=simstrat&key=${wm.key}`, parse, false, 2));
        const res = await loadSource(`lake-${s.id}`, `/api/lake?depth=1&lat=${s.lat.toFixed(4)}&lng=${s.lng.toFixed(4)}&model=${wm.model}&key=${wm.key}`, parse, false, 2);
        // a cached copy from before this check may hold an empty cell too — only real values count
        const ok = !!res.data?.points.some((p) => p.temp != null && Number.isFinite(p.temp));
        const fb = ok ? null : load1d();
        setL(fb ? await fb : res);
      })(),
      r?.level ? loadSource(`level-${r.level.id}`, `/api/level?station=${r.level.id}`, (j) => {
        const x = j as { level?: number; time?: string; stationName?: string };
        if (typeof x.level !== 'number') throw new Error('Seviye yok');
        return { level: x.level, time: x.time ?? null, stationName: x.stationName ?? null };
      }, false, 1).then(setLv) : Promise.resolve(),
    ]);
    setLast(Date.now());
    setR(false);
    busy.current = false;
    if (again.current) { again.current = false; refreshRef.current(); }
  }, [spot, region]);
  const refreshRef = useRef(refresh);
  refreshRef.current = refresh;

  useEffect(() => {
    if (!region) return;
    refresh();
    const id = setInterval(refresh, REFRESH_MS);
    const vis = () => document.visibilityState === 'visible' && refresh();
    document.addEventListener('visibilitychange', vis);
    window.addEventListener('online', refresh);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', vis);
      window.removeEventListener('online', refresh);
    };
  }, [refresh]);

  useEffect(() => {
    setBState('loading');
    loadBathyFor([spot]).then((b) => { setBathy(b); setBState(b && b.grids.length ? 'ok' : 'none'); });
  }, [spot.lat, spot.lng]); // eslint-disable-line react-hooks/exhaustive-deps

  // live BAFU level; otherwise the VECTOR25 nominal lake altitude (labelled as nominal in the UI)
  // a live level more than 4 m away from the lake's VECTOR25 altitude cannot belong to this lake → rejected (flagged in health)
  const liveLevel = level.data && level.status !== 'error' ? level.data.level : null;
  const levelPlausible = liveLevel != null && (region?.lake?.alt == null || Math.abs(liveLevel - region.lake.alt) <= 4);
  const levelValue = (levelPlausible ? liveLevel : null) ?? region?.lake?.alt ?? NOMINAL_LEVEL;
  const levelIsLive = levelPlausible;
  const geo = useMemo<SpotGeo | null>(() => {
    const b = bathy && bathy.grids.length ? spotGeo(bathy, spot.lat, spot.lng, levelValue) : null;
    if (b && b.maxDepthNear != null) return b;
    // no depth map here: orientation from the lake outline (depth unknown)
    return region?.shore ? { maxDepthNear: null, distTo5m: null, shoreFacing: region.shore.shoreFacing } : b;
  }, [bathy, spot, levelValue, region]);

  const lakePts = useMemo(() => (lake.data?.points ?? []).filter((p) => p.temp != null) as { t: number; temp: number }[], [lake.data]);
  const waterTempAt = useCallback((t: number) => {
    if (!lakePts.length) return null;
    if (t <= lakePts[0].t) return lakePts[0].temp;
    for (let i = 1; i < lakePts.length; i++) {
      if (t <= lakePts[i].t) {
        const a = lakePts[i - 1], b = lakePts[i];
        return a.temp + ((b.temp - a.temp) * (t - a.t)) / (b.t - a.t);
      }
    }
    // beyond the model horizon (~5 days): hold the last modelled value, flagged via waterIsExtrapolated
    return t - lakePts[lakePts.length - 1].t < 4 * 86400e3 ? lakePts[lakePts.length - 1].temp : null;
  }, [lakePts]);
  const waterIsExtrapolated = useCallback((t: number) => lakePts.length > 0 && t > lakePts[lakePts.length - 1].t + 3 * 3600e3, [lakePts]);
  const waterTrend = useMemo(() => {
    const now = Date.now();
    const a = waterTempAt(now - 24 * 3600e3), b = waterTempAt(now);
    return a != null && b != null ? b - a : null;
  }, [waterTempAt]);

  const scores = useMemo(() => {
    const out = Object.fromEntries(ALL_SPECIES.map((sp) => [sp, [] as Score[]])) as unknown as Record<SpeciesId, Score[]>;
    const f = forecast.data;
    if (!f) return out;
    const fetchCache = new Map<number, number>();
    const spotCtx = geo ? {
      maxDepthNear: geo.maxDepthNear,
      shoreFacing: geo.shoreFacing,
      fetchFor: (d: number) => {
        if (region?.shore) return region.shore.fetchFor(d); // exact, from the lake outline
        const k = Math.round(d / 22.5) % 16;
        if (!fetchCache.has(k)) fetchCache.set(k, bathy ? fetchM(bathy, spot.lat, spot.lng, k * 22.5) : 0);
        return fetchCache.get(k)!;
      },
    } : undefined;
    // the lake's own closed season / full protection for the species (from the sourced rules)
    const closedFor = (sp: SpeciesId) => {
      const r = ruleOf(lakeInfo?.rules, SPECIES_TR[sp]);
      if (!r) return undefined;
      return (ms: number) => (r.protectedAllYear ? 'protected' as const : inClosedSeason(r, ms) ? 'closed' as const : null);
    };
    const present = scoredInLake(lakeInfo?.id ?? null);
    const sunByDay = new Map<string, { sunrise: number | null; sunset: number | null }>();
    f.hours.forEach((h, i) => {
      if (h.t < Date.now() - 2 * 3600e3) return;
      const dk = new Date(h.t).toISOString().slice(0, 10);
      if (!sunByDay.has(dk)) sunByDay.set(dk, sunTimes(h.t, spot.lat, spot.lng));
      const s = sunByDay.get(dk)!;
      const wt = waterTempAt(h.t);
      for (const sp of present) {
        out[sp].push(scoreHour(sp, {
          hour: h, prevPressure3h: f.hours[i - 3]?.pressure ?? null, prevPressure24h: f.hours[i - 24]?.pressure ?? null,
          sunrise: s.sunrise, sunset: s.sunset, waterTemp: wt, waterTrendPerDay: waterTrend, spot: spotCtx,
          // rules known → their hours; lake without verified rules → no blocking (UI says hours unverified)
          allowed: lakeInfo ? lakeInfo.allowed : region ? () => true : undefined,
          closed: closedFor(sp),
          extra: personal.factor(SPECIES_TR[sp] as SpeciesKey, h),
        }));
      }
    });
    return out;
  }, [forecast.data, geo, bathy, spot, waterTempAt, waterTrend, personal, lakeInfo, region]);

  const hourIdx = useMemo(() => {
    const f = forecast.data;
    if (!f) return -1;
    if (selT == null) return currentHourIndex(f.times);
    const i = f.times.findIndex((t) => t === selT);
    return i >= 0 ? i : currentHourIndex(f.times);
  }, [forecast.data, selT]);

  // only check sources that exist for this region (e.g. no level station on many small lakes)
  const health = useMemo(() => [
    ...checkForecast(forecast.data),
    ...(region?.station ? [...checkObservations(obs.data), ...crossCheck(forecast.data, obs.data)] : []),
    ...(region?.waterModel ? checkLake(lake.data) : []),
    ...(region?.level ? [...checkLevel(level.data?.level ?? null, level.data?.time ?? null), ...(liveLevel != null ? [{ id: 'level.lake', ok: levelPlausible, detail: `station ${liveLevel.toFixed(2)} m vs lake ${region.lake?.alt ?? '?'} m` }] : [])] : []),
  ], [forecast.data, obs.data, lake.data, level.data, region, liveLevel, levelPlausible]);

  const persist = (next: Spot[]) => { setSpots(next); saveSpots(next); };
  return {
    spots, spot,
    selectSpot: (id) => { setSpotId(id); saveSelected(id); setSelT(null); },
    addSpot: (s) => persist([...spots, s]),
    removeSpot: (id) => { persist(spots.filter((s) => s.id !== id || s.builtin)); if (id === spotId) { setSpotId(MAIN_SPOT.id); saveSelected(MAIN_SPOT.id); } },
    renameSpot: (id, name) => persist(spots.map((s) => (s.id === id ? { ...s, name } : s))),
    toggleFav: (id) => persist(spots.map((s) => (s.id === id ? { ...s, fav: !s.fav } : s))),
    selT, setSelT, hourIdx,
    forecast, obs, lake, level, bathy, bathyState, geo, levelValue, levelIsLive, waterTempAt, waterIsExtrapolated, waterTrend, scores,
    selDay, setSelDay, catches, reloadCatches, personal, lakeInfo, region, health, target, setTarget,
    refresh, refreshing, lastRefresh,
  };
}
