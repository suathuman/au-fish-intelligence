import { ruleOf } from '../fishing/rules';
import { WxIcon, blockCode, isNight } from './WxIcon';
import { useMemo } from 'react';
import { useApp } from '../hooks/useData';
import { useI18n, type T } from '../i18n';
import type { TKey } from '../i18n/tr';
import type { Score } from '../fishing/engine';
import { SPECIES_TR } from '../fishing/engine';
import { scoredInLake, speciesInLake } from '../fishing/species';
import { inClosedSeason, type SpeciesId, type LegalRule } from '../fishing/rules';
import type { MergedHour } from '../services/openmeteo';
import { weatherKey } from '../services/openmeteo';
import { sunTimes } from '../lib/sun';
import { fmtTime, fmtWeekday, fmtDayMonth, zurichParts, zurichDateKey } from '../lib/time';
import { dirKey, rateGust, rateRain, rateWind, scoreLevel, scoreKey, windSide, SLOTS, type Level, ten } from '../lib/ratings';
import { WindArrow } from './ui';
import { IcSunrise, IcSunset, IcDrop } from './icons';

export interface HourBest { t: number; score: number; blocked: boolean; species: SpeciesId; s: Score }

export const spKey = (sp: SpeciesId) => `sp.${SPECIES_TR[sp]}` as TKey;
export const spNameKey = (name: string) => `sp.${name}` as TKey;

/** Best species per hour (max score). */
/** Scored species present in the current spot's lake (e.g. no Zander in the Zugersee survey). */
export function useLakeSpecies(): SpeciesId[] {
  const app = useApp();
  return useMemo(() => {
    return scoredInLake(app.lakeInfo?.id ?? null);
  }, [app.lakeInfo?.id]);
}
/** Is the species list for the current lake backed by a survey (Eawag Projet Lac)? */
export function usePresenceVerified(): boolean {
  const app = useApp();
  return speciesInLake(app.lakeInfo?.id ?? null).verified;
}
/** May this species be targeted at this lake at that time, by a rule we know (open season, not protected)? */
export function fishable(lake: { rules: LegalRule[] } | null | undefined, sp: SpeciesId, ms: number): boolean {
  const r = ruleOf(lake?.rules, SPECIES_TR[sp]);
  return !!r && !r.protectedAllYear && !(r.closed && inClosedSeason(r, ms));
}
export function useBestByHour(species?: SpeciesId): HourBest[] {
  const app = useApp();
  const present = useLakeSpecies();
  const lake = app.lakeInfo;
  const target = species ?? (app.target !== 'all' && present.includes(app.target) ? app.target : undefined);
  return useMemo(() => (app.scores[target ?? present[0]!] ?? []).map((_, i) => {
    const all = (target ? [target] : present).map((sp) => app.scores[sp]?.[i]).filter((x): x is Score => !!x);
    // "all fish": the best hour never comes from a fish in closed season or one whose rule we do not know
    const ok = target ? all : all.filter((x) => fishable(lake, x.species, x.t));
    const list = ok.length ? ok : all;
    const b = list.reduce((a, x) => (x.score > a.score ? x : a));
    return { t: b.t, score: b.score, blocked: list.every((x) => x.blocked), species: b.species, s: b };
  }), [app.scores, target, present, lake]);
}

export function groupDays<X extends { t: number }>(list: X[]) {
  const m = new Map<string, X[]>();
  for (const x of list) {
    const k = zurichDateKey(x.t);
    m.set(k, [...(m.get(k) ?? []), x]);
  }
  return [...m.entries()].map(([date, items]) => ({ date, items }));
}

const noon = (date: string) => Date.parse(date + 'T12:00:00Z');
export function useDayName() {
  const { t } = useI18n();
  return (date: string) => {
    if (date === zurichDateKey(Date.now())) return t('day.today');
    if (date === zurichDateKey(Date.now() + 86400e3)) return t('day.tomorrow');
    const w = fmtWeekday(noon(date));
    return w.charAt(0).toUpperCase() + w.slice(1);
  };
}
export const dayShort = (date: string) => fmtDayMonth(noon(date));

const hh = (n: number) => String(n % 24).padStart(2, '0');
export const rangeTxt = (r: { from: number; to: number }) => `${hh(r.from)}–${r.to === 24 ? '24' : hh(r.to)}`;

/** Contiguous local-hour ranges where predicate holds. */
export function ranges(items: HourBest[], pred: (h: HourBest) => boolean): { from: number; to: number; t0: number }[] {
  const out: { from: number; to: number; t0: number }[] = [];
  let cur: { from: number; to: number; t0: number } | null = null;
  for (const h of items) {
    const hr = zurichParts(h.t).hour;
    if (pred(h)) {
      if (cur && hr === cur.to) cur.to = hr + 1;
      else { if (cur) out.push(cur); cur = { from: hr, to: hr + 1, t0: h.t }; }
    } else if (cur) { out.push(cur); cur = null; }
  }
  if (cur) out.push(cur);
  return out;
}

export function daySummary(t: T, items: HourBest[], hours: MergedHour[]): string {
  const great = ranges(items, (h) => !h.blocked && h.score >= 75);
  const good = ranges(items, (h) => !h.blocked && h.score >= 65);
  const join = (r: typeof great) => r.slice(0, 2).map(rangeTxt).join(t('d.and'));
  const parts = [great.length ? t('d.best.great', { ranges: join(great) }) : good.length ? t('d.best.good', { ranges: join(good) }) : t('d.best.none')];
  if (hours.some((h) => (h.weatherCode ?? 0) >= 95)) parts.push(t('d.flag.storm'));
  else if (hours.filter((h) => (h.windGust ?? 0) >= 40).length >= 3) parts.push(t('d.flag.gusty'));
  else if (hours.filter((h) => (h.precip ?? 0) >= 1).length >= 4) parts.push(t('d.flag.rainy'));
  return parts.join(' · ');
}

/** 24-hour colour strip with night shading and sunrise/sunset ticks. */
export function DayTimeline({ date, items, onHour, selT, compact }: { date: string; items: HourBest[]; onHour?: (t: number) => void; selT?: number | null; compact?: boolean }) {
  const app = useApp();
  const { t } = useI18n();
  const sun = sunTimes(noon(date), app.spot.lat, app.spot.lng);
  const pos = (ms: number | null) => { if (!ms) return null; const p = zurichParts(ms); return ((p.hour + p.minute / 60) / 24) * 100; };
  const sr = pos(sun.sunrise), ss = pos(sun.sunset);
  const byHour = new Map(items.map((h) => [zurichParts(h.t).hour, h]));
  return (
    <div className={`tl ${compact ? 'tl-c' : ''}`}>
      <div className="tl-bar">
        {Array.from({ length: 24 }, (_, hr) => {
          const h = byHour.get(hr);
          const lvl = !h ? 'none' : scoreLevel(h.score, h.blocked);
          return <button key={hr} className={`tl-h l-${lvl} ${h && selT === h.t ? 'sel' : ''}`} disabled={!h || !onHour} onClick={(e) => { e.stopPropagation(); if (h && onHour) onHour(h.t); }} aria-label={`${hh(hr)}:00`} />;
        })}
        {sr != null && <span className="tl-night" style={{ left: 0, width: `${sr}%` }} />}
        {ss != null && <span className="tl-night" style={{ left: `${ss}%`, right: 0 }} />}
        {sr != null && <span className="tl-sun" style={{ left: `${sr}%` }} />}
        {ss != null && <span className="tl-sun set" style={{ left: `${ss}%` }} />}
      </div>
      {!compact && (
        <>
          <div className="tl-wx" aria-label={t('d.wxStrip')}>
            {Array.from({ length: 8 }, (_, k) => {
              // weather symbol + temperature for each 3-hour block, from the same forecast hours as the scores
              const hs = (app.forecast.data?.hours ?? []).filter((h) => zurichDateKey(h.t) === date && Math.floor(zurichParts(h.t).hour / 3) === k);
              if (!hs.length) return <span key={k} />;
              const temps = hs.map((h) => h.temperature).filter((x): x is number => x != null);
              const code = blockCode(hs);
              return (
                <span key={k}>
                  <WxIcon code={code} night={hs.every((h) => isNight(h.t + 1800e3, app.spot.lat, app.spot.lng))} size={22} title={t(weatherKey(code))} />
                  <small>{temps.length ? `${Math.round(temps.reduce((a, b) => a + b, 0) / temps.length)}°` : ''}</small>
                </span>
              );
            })}
          </div>
          <div className="tl-axis"><span>00</span><span>06</span><span>12</span><span>18</span><span>24</span></div>
          <div className="tl-sunrow">
            <span><IcSunrise size={15} /> {sun.sunrise ? fmtTime(sun.sunrise) : '—'}</span>
            <span><IcSunset size={15} /> {sun.sunset ? fmtTime(sun.sunset) : '—'}</span>
          </div>
        </>
      )}
    </div>
  );
}

export const Chip = ({ level, children }: { level: Level; children: React.ReactNode }) => <span className={`chip c-${level}`}>{children}</span>;

export interface Slot { id: string; key: TKey; range: string; hours: MergedHour[]; best: HourBest[] }

export function daySlots(date: string, hours: MergedHour[], best: HourBest[]): Slot[] {
  return SLOTS.map((s) => {
    const inSlot = (t: number) => zurichDateKey(t) === date && zurichParts(t).hour >= s.from && zurichParts(t).hour < s.to;
    return { id: s.id, key: s.key as TKey, range: `${hh(s.from)}–${hh(s.to)}`, hours: hours.filter((h) => inSlot(h.t)), best: best.filter((b) => inSlot(b.t)) };
  }).filter((s) => s.hours.length);
}

const circMean = (d: number[]) => {
  if (!d.length) return null;
  const x = d.reduce((a, v) => a + Math.sin((v * Math.PI) / 180), 0), y = d.reduce((a, v) => a + Math.cos((v * Math.PI) / 180), 0);
  return ((Math.atan2(x, y) * 180) / Math.PI + 360) % 360;
};

/**
 * Sky for a block of hours: precipitation/fog/thunder codes win (worst one), otherwise the mean cloud cover decides,
 * so a block is never called "overcast" while showing 18 % cloud.
 */
function blockSky(hours: MergedHour[]) {
  return weatherKey(blockCode(hours));
}

export function slotWeather(hours: MergedHour[]) {
  const w = hours.map((h) => h.windSpeed).filter((x): x is number => x != null);
  const g = hours.map((h) => h.windGust).filter((x): x is number => x != null);
  const temps = hours.map((h) => h.temperature).filter((x): x is number => x != null);
  const probs = hours.map((h) => h.precipProb).filter((x): x is number => x != null);
  return {
    wMin: w.length ? Math.min(...w) : null, wMax: w.length ? Math.max(...w) : null, wAvg: w.length ? w.reduce((a, b) => a + b, 0) / w.length : null,
    gMax: g.length ? Math.max(...g) : null,
    dir: circMean(hours.filter((h) => (h.windSpeed ?? 0) >= 4 && h.windDir != null).map((h) => h.windDir!)),
    rain: hours.reduce((a, h) => a + (h.precip ?? 0), 0),
    maxRain: Math.max(0, ...hours.map((h) => h.precip ?? 0)),
    prob: probs.length ? Math.max(...probs) : null,
    tMin: temps.length ? Math.min(...temps) : null, tMax: temps.length ? Math.max(...temps) : null,
    sky: blockSky(hours),
    code: blockCode(hours),
    midT: hours.length ? hours[Math.floor(hours.length / 2)].t : null,
  };
}

/** '9–11°' or '11°' when the range is flat. */
export const tempRange = (w: { tMin: number | null; tMax: number | null }) => {
  if (w.tMin == null || w.tMax == null) return '—';
  const a = w.tMin.toFixed(0), b = w.tMax.toFixed(0);
  return a === b ? `${a}°` : `${a}–${b}°`;
};

export function RainChip({ wx }: { wx: ReturnType<typeof slotWeather> }) {
  const { t } = useI18n();
  const r = rateRain(wx.maxRain);
  return (
    <Chip level={r.level}>
      <IcDrop size={12} /> {t(r.label)}{wx.prob != null ? ` · ${wx.rain >= 0.1 ? t('slot.rain', { p: wx.prob.toFixed(0), mm: wx.rain.toFixed(1) }) : t('slot.rainDry', { p: wx.prob.toFixed(0) })}` : wx.rain >= 0.1 ? ` · ${wx.rain.toFixed(1)} mm` : ''}
    </Chip>
  );
}

export function SlotCard({ slot, onOpen }: { slot: Slot; onOpen?: (t: number) => void }) {
  const app = useApp();
  const { t } = useI18n();
  const wx = slotWeather(slot.hours);
  const past = slot.hours.every((h) => h.t + 3600e3 < Date.now());
  const ok = slot.best.filter((b) => !b.blocked);
  const top = ok.length ? ok.reduce((a, b) => (b.score > a.score ? b : a)) : null;
  const lvl: Level = past || !top ? 'yok' : scoreLevel(top.score, false);
  const rw = rateWind(wx.wAvg), rg = rateGust(wx.gMax);
  const side = windSide(wx.dir, app.geo?.shoreFacing ?? null, wx.wAvg);
  return (
    <button className={`slot s-${lvl} ${past ? 'past' : ''}`} onClick={() => top && onOpen?.(top.t)}>
      <div className="slot-h">
        <span className="slot-t">{t(slot.key)} <span className="slot-r">{slot.range}</span></span>
        <span className={`badge b-${lvl}`}>{past ? t('slot.past') : top ? `${t(scoreKey(top.score, false))} · ${ten(top.score)}` : t('score.blocked')}</span>
      </div>
      {top && !past && <div className="slot-best">{t('slot.bestAt', { species: t(spKey(top.species)), time: fmtTime(top.t) })}</div>}
      <div className="slot-wind">
        <WindArrow dir={wx.dir} size={16} />
        <span>{wx.dir != null ? t(dirKey(wx.dir)) : t('dir.variable')}{side ? ` · ${t(side)}` : ''}</span>
      </div>
      <div className="chips2">
        <Chip level={rw.level}>{t('q.wind')} {t(rw.label)} · {wx.wMin?.toFixed(0)}–{wx.wMax?.toFixed(0)} {t('u.kmh')}</Chip>
        <Chip level={rg.level}>{t('q.gust')} {wx.gMax?.toFixed(0)}</Chip>
        <RainChip wx={wx} />
        <Chip level="yok">{t(wx.sky)} · {tempRange(wx)}</Chip>
      </div>
    </button>
  );
}
