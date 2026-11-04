import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { loadSource, readCache, type Loaded } from '../services/fetcher';
import { buildForecastUrl, parseForecast, type ParsedForecast } from '../services/openmeteo';
import { parseLakePoint, type LakeSeries } from '../services/alplakes';
import type { Observation } from '../services/meteoswiss';
import { loadSpots, saveSpots, loadSelected, saveSelected, MAIN_SPOT, type Spot } from '../services/spots';
import { loadBathy, spotGeo, fetchM, NOMINAL_LEVEL, NOMINAL_BY_LAKE, type Bathy, type SpotGeo } from '../services/bathy';
import { scoreHour, type Score } from '../fishing/engine';
import type { SpeciesId } from '../fishing/rules';
import { sunTimes } from '../lib/sun';
import { currentHourIndex, zurichDateKey } from '../lib/time';
import { listCatches, type Catch } from '../services/journal';
import { lakeOf, type Lake } from '../fishing/lakes';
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
/** BAFU station for Zugersee — set once its station name has been verified; until then the nominal level is used. */
const ZUG_STATION = '2017'; // verified: BAFU station name "Zug", level ≈ 413.2 m (2026-11-04)

export function useAppDataProvider(): AppData {
  const [spots, setSpots] = useState<Spot[]>(loadSpots);
  const [spotId, setSpotId] = useState<string>(loadSelected);
  const spot = spots.find((s) => s.id === spotId) ?? MAIN_SPOT;
  const lakeInfo = useMemo(() => lakeOf(spot.lat, spot.lng), [spot]);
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
  const [obs, setO] = useState<Loaded<Observation[]>>(() => cached('obs'));
  const [lake, setL] = useState<Loaded<LakeSeries>>(() => cached(lk));
  const [level, setLv] = useState<Loaded<Level>>(() => cached('level'));
  const [refreshing, setR] = useState(false);
  const [lastRefresh, setLast] = useState<number | null>(null);
  const [bathy, setBathy] = useState<Bathy | null>(null);
  const [bathyState, setBState] = useState<'loading' | 'ok' | 'none'>('loading');
  const busy = useRef(false);

  useEffect(() => {
    setF(cached(fk));
    setL(cached(lk));
  }, [fk, lk]); // eslint-disable-line react-hooks/exhaustive-deps

  const refresh = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    setR(true);
    const s = spot;
    await Promise.all([
      loadSource(`forecast-${s.id}`, buildForecastUrl(s.lat, s.lng, 7), (j) => cleanForecast(parseForecast(j)).data, false, 3).then(setF),
      loadSource('obs', '/api/observations', (j) => {
        const o = (j as { observations?: Observation[] }).observations;
        if (!Array.isArray(o) || !o.length) throw new Error('invalid response');
        return cleanObservations(o);
      }, false, 2).then(setO),
      loadSource(`lake-${s.id}`, `/api/lake?depth=1&lat=${s.lat.toFixed(4)}&lng=${s.lng.toFixed(4)}&model=${lakeOf(s.lat, s.lng)?.alplakes.model ?? 'delft3d-flow'}&key=${lakeOf(s.lat, s.lng)?.alplakes.key ?? 'zurich'}`, (j) => {
        const r = cleanLake(parseLakePoint((j as { raw: unknown }).raw));
        if (r.distanceM != null && r.distanceM > 1500) throw new Error('outside lake model');
        return r;
      }, false, 2).then(setL),
      loadSource(`level-${lakeOf(s.lat, s.lng)?.id === 'zugersee' ? 'zug' : 'zh'}`, `/api/level?station=${lakeOf(s.lat, s.lng)?.id === 'zugersee' ? ZUG_STATION : '2209'}`, (j) => {
        const r = j as { level?: number; time?: string; stationName?: string };
        if (typeof r.level !== 'number') throw new Error('Seviye yok');
        return { level: r.level, time: r.time ?? null, stationName: r.stationName ?? null };
      }, false, 1).then(setLv),
    ]);
    setLast(Date.now());
    setR(false);
    busy.current = false;
  }, [spot]);

  useEffect(() => {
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
    loadBathy().then((b) => { setBathy(b); setBState(b ? 'ok' : 'none'); });
  }, []);

  const levelValue = level.data?.level ?? (lakeInfo ? NOMINAL_BY_LAKE[lakeInfo.id] : NOMINAL_LEVEL);
  const levelIsLive = level.data != null;
  const geo = useMemo(() => (bathy ? spotGeo(bathy, spot.lat, spot.lng, levelValue) : null), [bathy, spot, levelValue]);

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
    const out = { egli: [], zander: [], hecht: [] } as Record<SpeciesId, Score[]>;
    const f = forecast.data;
    if (!f) return out;
    const fetchCache = new Map<number, number>();
    const spotCtx = geo ? {
      maxDepthNear: geo.maxDepthNear,
      shoreFacing: geo.shoreFacing,
      fetchFor: (d: number) => {
        const k = Math.round(d / 22.5) % 16;
        if (!fetchCache.has(k)) fetchCache.set(k, bathy ? fetchM(bathy, spot.lat, spot.lng, k * 22.5) : 0);
        return fetchCache.get(k)!;
      },
    } : undefined;
    const sunByDay = new Map<string, { sunrise: number | null; sunset: number | null }>();
    f.hours.forEach((h, i) => {
      if (h.t < Date.now() - 2 * 3600e3) return;
      const dk = new Date(h.t).toISOString().slice(0, 10);
      if (!sunByDay.has(dk)) sunByDay.set(dk, sunTimes(h.t, spot.lat, spot.lng));
      const s = sunByDay.get(dk)!;
      const wt = waterTempAt(h.t);
      for (const sp of ['egli', 'zander', 'hecht'] as SpeciesId[]) {
        out[sp].push(scoreHour(sp, {
          hour: h, prevPressure3h: f.hours[i - 3]?.pressure ?? null, prevPressure24h: f.hours[i - 24]?.pressure ?? null,
          sunrise: s.sunrise, sunset: s.sunset, waterTemp: wt, waterTrendPerDay: waterTrend, spot: spotCtx,
          allowed: lakeInfo?.allowed,
          extra: personal.factor((sp[0].toUpperCase() + sp.slice(1)) as SpeciesKey, h),
        }));
      }
    });
    return out;
  }, [forecast.data, geo, bathy, spot, waterTempAt, waterTrend, personal, lakeInfo]);

  const hourIdx = useMemo(() => {
    const f = forecast.data;
    if (!f) return -1;
    if (selT == null) return currentHourIndex(f.times);
    const i = f.times.findIndex((t) => t === selT);
    return i >= 0 ? i : currentHourIndex(f.times);
  }, [forecast.data, selT]);

  const health = useMemo(() => [
    ...checkForecast(forecast.data), ...checkObservations(obs.data), ...checkLake(lake.data),
    ...checkLevel(level.data?.level ?? null, level.data?.time ?? null), ...crossCheck(forecast.data, obs.data),
  ], [forecast.data, obs.data, lake.data, level.data]);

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
    selDay, setSelDay, catches, reloadCatches, personal, lakeInfo, health, target, setTarget,
    refresh, refreshing, lastRefresh,
  };
}
