import type { MergedHour } from '../services/openmeteo';
import { weatherKey } from '../services/openmeteo';
import { sunTimes } from '../lib/sun';

/**
 * Colour weather symbol from the WMO code of the forecast (Open-Meteo `weather_code`):
 * sun/moon, partly cloudy, cloud, fog, drizzle, rain, showers, snow, thunderstorm.
 */
type Kind = 'clear' | 'partly' | 'cloud' | 'fog' | 'drizzle' | 'rain' | 'showers' | 'snow' | 'storm' | 'unknown';

export function kindOf(code: number | null): Kind {
  const k = weatherKey(code);
  switch (k) {
    case 'wx.clear': return 'clear';
    case 'wx.partly': return 'partly';
    case 'wx.cloud': return 'cloud';
    case 'wx.fog': return 'fog';
    case 'wx.drizzle': return 'drizzle';
    case 'wx.rain': return 'rain';
    case 'wx.showers': return 'showers';
    case 'wx.snow': case 'wx.snowShowers': return 'snow';
    case 'wx.storm': return 'storm';
    default: return 'unknown';
  }
}

/**
 * Representative code for a block of hours. Thunder always wins. Rain, snow or fog only when the block is really
 * like that: at least a third of its hours carry such a code, or 0.5 mm fall in total. One drizzle hour with 0.1 mm
 * no longer turns a whole block (or day) into a rain symbol. Otherwise the mean cloud cover decides.
 */
export function blockCode(hours: MergedHour[]): number | null {
  const codes = hours.map((h) => h.weatherCode).filter((c): c is number => c != null);
  const thunder = codes.filter((c) => c >= 95);
  if (thunder.length) return Math.max(...thunder);
  const wet = codes.filter((c) => c >= 45);
  const mm = hours.reduce((a, h) => a + (h.precip ?? 0), 0);
  if (wet.length && (wet.length * 3 >= hours.length || mm >= 0.5)) {
    // the most frequent wet code; on a tie the stronger one
    const n = new Map<number, number>(); for (const c of wet) n.set(c, (n.get(c) ?? 0) + 1);
    return [...n].sort((x, y) => y[1] - x[1] || y[0] - x[0])[0]![0];
  }
  const cl = hours.map((h) => h.cloud).filter((c): c is number => c != null);
  if (cl.length) { const m = cl.reduce((a, b) => a + b, 0) / cl.length; return m < 20 ? 0 : m < 70 ? 2 : 3; }
  const dry = codes.filter((c) => c < 45);
  return dry.length ? Math.max(...dry) : codes.length ? Math.max(...codes) : null;
}

/** true when the instant is between sunset and sunrise at that place */
export function isNight(ms: number, lat: number, lng: number): boolean {
  const s = sunTimes(ms, lat, lng);
  if (!s.sunrise || !s.sunset) return false;
  return ms < s.sunrise || ms > s.sunset;
}

const SUN = '#FFC93C', MOON = '#E6EBF5', CLOUD = '#C9D3E0', CLOUD_D = '#8C99AB', RAIN = '#4FB3FF', SNOW = '#FFFFFF', BOLT = '#FFD23F';

function Sun({ x = 12, y = 12, r = 4.2 }: { x?: number; y?: number; r?: number }) {
  const rays = [0, 45, 90, 135, 180, 225, 270, 315].map((a) => {
    const rad = (a * Math.PI) / 180, c = Math.cos(rad), s = Math.sin(rad);
    return <line key={a} x1={x + c * (r + 2)} y1={y + s * (r + 2)} x2={x + c * (r + 4)} y2={y + s * (r + 4)} stroke={SUN} strokeWidth="1.8" strokeLinecap="round" />;
  });
  return <g>{rays}<circle cx={x} cy={y} r={r} fill={SUN} /></g>;
}
const Moon = ({ x = 12, y = 12, s = 1 }: { x?: number; y?: number; s?: number }) => (
  <path transform={`translate(${x - 12 * s} ${y - 12 * s}) scale(${s})`} d="M16.5 15.5A6.5 6.5 0 0 1 9.2 6a6.8 6.8 0 1 0 7.3 9.5Z" fill={MOON} />
);
const Cloud = ({ dark, y = 0 }: { dark?: boolean; y?: number }) => (
  <path transform={`translate(0 ${y})`} d="M7 18.5h10.2a3.8 3.8 0 0 0 .4-7.6A5.5 5.5 0 0 0 7.1 9.6 4.5 4.5 0 0 0 7 18.5Z" fill={dark ? CLOUD_D : CLOUD} />
);

export function WxIcon({ code, night, size = 24, title }: { code: number | null; night?: boolean; size?: number; title?: string }) {
  const k = kindOf(code);
  const drops = (n: number, len: number) => Array.from({ length: n }, (_, i) => {
    const x = 8.5 + i * (7 / Math.max(1, n - 1));
    return <line key={i} x1={x} y1={19.5} x2={x - 1.2} y2={19.5 + len} stroke={RAIN} strokeWidth="1.8" strokeLinecap="round" />;
  });
  let body: JSX.Element;
  switch (k) {
    case 'clear': body = night ? <Moon /> : <Sun r={4.6} />; break;
    case 'partly': body = <g>{night ? <Moon x={9} y={8.5} s={0.78} /> : <Sun x={9} y={8.5} r={3.4} />}<Cloud y={1.5} /></g>; break;
    case 'cloud': body = <g><Cloud dark y={-3} /><Cloud y={1} /></g>; break;
    case 'fog': body = <g><Cloud y={-3} />{[17.5, 20.5].map((y) => <line key={y} x1="5" y1={y} x2="19" y2={y} stroke={CLOUD} strokeWidth="1.8" strokeLinecap="round" />)}</g>; break;
    case 'drizzle': body = <g><Cloud y={-3} />{drops(3, 1.6)}</g>; break;
    case 'rain': body = <g><Cloud dark y={-3} />{drops(3, 3.2)}</g>; break;
    case 'showers': body = <g>{night ? <Moon x={8} y={6.5} s={0.7} /> : <Sun x={8} y={6.5} r={3} />}<Cloud dark y={-2} />{drops(2, 3)}</g>; break;
    case 'snow': body = <g><Cloud y={-3} />{[8.5, 12, 15.5].map((x) => <circle key={x} cx={x} cy={20.6} r="1.3" fill={SNOW} />)}</g>; break;
    case 'storm': body = <g><Cloud dark y={-3} /><path d="M12.8 15.5 10 20h2.6l-1.2 3.5 4-5.2h-2.7l1.4-2.8Z" fill={BOLT} /></g>; break;
    default: body = <g><Cloud y={-1} /></g>;
  }
  return (
    <svg className="wxi" width={size} height={size} viewBox="0 0 24 24" role="img" aria-label={title} focusable="false">
      {title ? <title>{title}</title> : null}
      {body}
    </svg>
  );
}
