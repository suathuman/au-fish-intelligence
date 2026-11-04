import { describe, it, expect } from 'vitest';
import { parseSmnCsv, parseSmnTime, latestValid, maxGustSince } from '../src/services/meteoswiss';
import { parseLakePoint, lakeNow, alplakesTime } from '../src/services/alplakes';
import { parseForecast, buildForecastUrl } from '../src/services/openmeteo';

const CSV = `station_abbr;reference_timestamp;tre200s0;rre150z0;fu3010z0;fu3010z1;dkl010z0;ure200s0;prestas0
WAE;03.11.2026 10:00;8.1;0.0;12.2;25.9;245;81;960.1
WAE;03.11.2026 10:10;8.3;0.0;14.0;30.2;250;80;960.0
WAE;03.11.2026 10:20;;0.0;;;;;
`;

describe('MeteoSwiss SMN CSV', () => {
  it('parses UTC timestamps', () => expect(parseSmnTime('03.11.2026 10:10')).toBe(Date.UTC(2026, 10, 3, 10, 10)));
  it('parses rows and skips empty values', () => {
    const o = parseSmnCsv(CSV);
    expect(o).toHaveLength(3);
    expect(o[1].windGust).toBe(30.2);
    expect(o[2].windSpeed).toBeNull();
    expect(latestValid(o)!.t).toBe(Date.UTC(2026, 10, 3, 10, 10));
    expect(maxGustSince(o, 3600e3)).toBe(30.2);
  });
  it('rejects unknown format', () => expect(() => parseSmnCsv('a;b\n1;2')).toThrow());
});

describe('Alplakes', () => {
  // Shape copied from a real response (2026-11-03).
  const raw = { time: ['2026-11-03T00:00:00+00:00', '2026-11-03T03:00:00+00:00'], lat: 47.2506, lng: 8.6465, depth: 0.9, distance: 183, variables: { temperature: { data: [15.3, 15.255], unit: 'degC' }, u: { data: [0, 0] }, v: { data: [0, 0] } } };
  it('parses', () => {
    const s = parseLakePoint(raw);
    expect(s.distanceM).toBe(183);
    expect(lakeNow(s, Date.UTC(2026, 10, 3, 4))!.temp).toBe(15.255);
  });
  it('parses the Nov-2026 shape (depth/distance as objects)', () => {
    const s = parseLakePoint({ ...raw, depth: { data: 0.9, unit: 'm', description: 'x' }, distance: { data: 121.8, unit: 'm' } });
    expect(s.depthM).toBe(0.9);
    expect(s.distanceM).toBe(121.8);
  });
  it('time format', () => expect(alplakesTime(Date.UTC(2026, 10, 3, 9))).toBe('202611030900'));
});

describe('Open-Meteo multi-model merge', () => {
  const t0 = 1793700000;
  const json = {
    latitude: 47.25, longitude: 8.64, elevation: 410,
    hourly: {
      time: [t0, t0 + 3600],
      wind_speed_10m_meteoswiss_icon_ch1: [10, null],
      wind_direction_10m_meteoswiss_icon_ch1: [200, null],
      wind_gusts_10m_meteoswiss_icon_ch1: [20, null],
      wind_speed_10m_ecmwf_ifs: [14, 18],
      wind_direction_10m_ecmwf_ifs: [210, 220],
      wind_gusts_10m_ecmwf_ifs: [25, 30],
      temperature_2m_ecmwf_ifs: [7, 8],
    },
  };
  it('prefers CH1, falls back per hour, keeps wind fields from same model, marks missing model', () => {
    const f = parseForecast(json);
    expect(f.hours[0].source).toBe('meteoswiss_icon_ch1');
    // gusts are 'max of the preceding hour': slot t0…t0+1h takes the value stamped t0+1h (CH1 has none → ECMWF 30)
    expect(f.hours[0].windGust).toBe(30);
    expect(f.hours[0].windSpread).toBe(4);
    expect(f.hours[1].source).toBe('ecmwf_ifs');
    expect(f.hours[1].windDir).toBe(220);
    expect(f.models.find((m) => m.model === 'meteoswiss_icon_ch2')!.available).toBe(false);
    expect(f.hours[0].temperature).toBe(7);
  });
  it('shifts preceding-hour sums onto the hour they describe', () => {
    const f2 = parseForecast({ latitude: 47, longitude: 8, hourly: { time: [t0, t0 + 3600, t0 + 7200], precipitation_ecmwf_ifs: [0, 1.5, 0.2], wind_speed_10m_ecmwf_ifs: [5, 5, 5] } });
    expect(f2.hours[0].precip).toBe(1.5); // rain that fell t0…t0+1h
    expect(f2.hours[1].precip).toBe(0.2);
    expect(f2.hours[2].precip).toBeNull();
  });
  it('URL requests km/h and all models', () => {
    const u = buildForecastUrl(47.2465, 8.6445);
    expect(u).toContain('wind_speed_unit=kmh');
    expect(u).toContain('meteoswiss_icon_ch1');
  });
});
