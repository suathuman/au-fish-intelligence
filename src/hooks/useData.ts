import { useCallback, useEffect, useState } from 'react';
import { loadSource, type Loaded } from '../services/fetcher';
import { buildForecastUrl, parseForecast, type ParsedForecast } from '../services/openmeteo';
import { parseLakePoint, type LakeSeries } from '../services/alplakes';
import type { Observation } from '../services/meteoswiss';
import { AU_HARBOR } from '../config/location';

export interface AppData {
  forecast: Loaded<ParsedForecast>;
  obs: Loaded<Observation[]>;
  lake: Loaded<LakeSeries>;
  refresh: () => void;
  refreshing: boolean;
}

const init = { data: null, fetchedAt: null, status: 'loading' as const };

export function useAppData(): AppData {
  const [forecast, setF] = useState<Loaded<ParsedForecast>>(init);
  const [obs, setO] = useState<Loaded<Observation[]>>(init);
  const [lake, setL] = useState<Loaded<LakeSeries>>(init);
  const [refreshing, setR] = useState(false);

  const refresh = useCallback(async () => {
    setR(true);
    await Promise.all([
      loadSource('forecast', buildForecastUrl(AU_HARBOR.lat, AU_HARBOR.lng, 7), (j) => parseForecast(j)).then(setF),
      loadSource('obs', '/api/observations', (j) => {
        const o = (j as { observations?: Observation[] }).observations;
        if (!Array.isArray(o)) throw new Error('Geçersiz gözlem yanıtı');
        return o;
      }).then(setO),
      loadSource('lake', '/api/lake?depth=1', (j) => parseLakePoint((j as { raw: unknown }).raw)).then(setL),
    ]);
    setR(false);
  }, []);

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, 15 * 60e3);
    const vis = () => document.visibilityState === 'visible' && refresh();
    document.addEventListener('visibilitychange', vis);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', vis);
    };
  }, [refresh]);

  return { forecast, obs, lake, refresh, refreshing };
}
