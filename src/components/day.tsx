import { useMemo } from 'react';
import { useApp } from '../hooks/useData';
import type { Score } from '../fishing/engine';
import { SPECIES_TR, ALL_SPECIES } from '../fishing/engine';
import type { SpeciesId } from '../fishing/rules';
import type { MergedHour } from '../services/openmeteo';
import { weatherTextTr } from '../services/openmeteo';
import { sunTimes } from '../lib/sun';
import { fmtTime, zurichParts, zurichDateKey } from '../lib/time';
import { fromTr, rateGust, rateRain, rateWind, scoreLevel, SCORE_TR, SLOTS, type Level } from '../lib/ratings';
import { WindArrow } from './ui';

export interface HourBest { t: number; score: number; blocked: boolean; species: SpeciesId; s: Score }

/** Best species per hour (max score). */
export function useBestByHour(species?: SpeciesId): HourBest[] {
  const app = useApp();
  return useMemo(() => {
    const base = app.scores.egli;
    return base.map((_, i) => {
      const list = (species ? [species] : ALL_SPECIES).map((sp) => app.scores[sp][i]);
      const b = list.reduce((a, x) => (x.score > a.score ? x : a));
      return { t: b.t, score: b.score, blocked: list.every((x) => x.blocked), species: b.species, s: b };
    });
  }, [app.scores, species]);
}

export function groupDays<T extends { t: number }>(list: T[]) {
  const m = new Map<string, T[]>();
  for (const x of list) {
    const k = zurichDateKey(x.t);
    m.set(k, [...(m.get(k) ?? []), x]);
  }
  return [...m.entries()].map(([date, items]) => ({ date, items }));
}

export const dayName = (date: string) => {
  const today = zurichDateKey(Date.now());
  const tomorrow = zurichDateKey(Date.now() + 86400e3);
  if (date === today) return 'Bugün';
  if (date === tomorrow) return 'Yarın';
  return new Intl.DateTimeFormat('tr-TR', { weekday: 'long', timeZone: 'Europe/Zurich' }).format(new Date(date + 'T12:00:00Z'));
};
export const dayShort = (date: string) => new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'short', timeZone: 'Europe/Zurich' }).format(new Date(date + 'T12:00:00Z'));

/** Contiguous ranges (local hours) where predicate holds, e.g. "06–09". */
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
const hh = (n: number) => String(n % 24).padStart(2, '0');
export const rangeTxt = (r: { from: number; to: number }) => `${hh(r.from)}–${hh(r.to)}`;

export function daySummary(items: HourBest[], hours: MergedHour[]): string {
  const great = ranges(items, (h) => !h.blocked && h.score >= 75);
  const good = ranges(items, (h) => !h.blocked && h.score >= 65);
  const parts: string[] = [];
  if (great.length) parts.push(`En iyi ${great.slice(0, 2).map(rangeTxt).join(' ve ')}`);
  else if (good.length) parts.push(`İyi: ${good.slice(0, 2).map(rangeTxt).join(' ve ')}`);
  else parts.push('Belirgin iyi pencere yok');
  const windy = hours.filter((h) => (h.windGust ?? 0) >= 40).length;
  const rainy = hours.filter((h) => (h.precip ?? 0) >= 1).length;
  if (hours.some((h) => (h.weatherCode ?? 0) >= 95)) parts.push('fırtına riski');
  else if (windy >= 3) parts.push('sert hamleler');
  else if (rainy >= 4) parts.push('yağmurlu');
  return parts.join(' · ');
}

/** 24-hour colour strip with night shading and sunrise/sunset ticks. */
export function DayTimeline({ date, items, onHour, selT, compact }: { date: string; items: HourBest[]; onHour?: (t: number) => void; selT?: number | null; compact?: boolean }) {
  const app = useApp();
  const sun = sunTimes(Date.parse(date + 'T12:00:00Z'), app.spot.lat, app.spot.lng);
  const pos = (ms: number | null) => {
    if (!ms) return null;
    const p = zurichParts(ms);
    return ((p.hour + p.minute / 60) / 24) * 100;
  };
  const sr = pos(sun.sunrise), ss = pos(sun.sunset);
  const byHour = new Map(items.map((h) => [zurichParts(h.t).hour, h]));
  return (
    <div className={`tl ${compact ? 'tl-c' : ''}`}>
      <div className="tl-bar">
        {Array.from({ length: 24 }, (_, hr) => {
          const h = byHour.get(hr);
          const lvl: Level | 'none' = !h ? 'none' : scoreLevel(h.score, h.blocked);
          return (
            <button key={hr} className={`tl-h l-${lvl} ${h && selT === h.t ? 'sel' : ''}`} disabled={!h || !onHour}
              onClick={(e) => { e.stopPropagation(); if (h && onHour) onHour(h.t); }} aria-label={`${hh(hr)}:00`} />
          );
        })}
        {sr != null && <span className="tl-night" style={{ left: 0, width: `${sr}%` }} />}
        {ss != null && <span className="tl-night" style={{ left: `${ss}%`, right: 0 }} />}
        {sr != null && <span className="tl-sun" style={{ left: `${sr}%` }} title="Gün doğumu" />}
        {ss != null && <span className="tl-sun set" style={{ left: `${ss}%` }} title="Gün batımı" />}
      </div>
      {!compact && (
        <div className="tl-axis">
          <span>00</span><span>06</span><span>12</span><span>18</span><span>24</span>
        </div>
      )}
      {!compact && (
        <div className="tl-sunrow">
          <span>☀ {sun.sunrise ? fmtTime(sun.sunrise) : '—'}</span>
          <span>🌙 {sun.sunset ? fmtTime(sun.sunset) : '—'}</span>
        </div>
      )}
    </div>
  );
}

export const Chip = ({ level, children }: { level: Level; children: React.ReactNode }) => <span className={`chip c-${level}`}>{children}</span>;

export interface Slot { id: string; label: string; icon: string; hours: MergedHour[]; best: HourBest[] }

export function daySlots(date: string, hours: MergedHour[], best: HourBest[]): Slot[] {
  return SLOTS.map((s) => {
    const inSlot = (t: number) => zurichDateKey(t) === date && zurichParts(t).hour >= s.from && zurichParts(t).hour < s.to;
    return { id: s.id, label: `${s.label} ${hh(s.from)}–${hh(s.to)}`, icon: s.icon, hours: hours.filter((h) => inSlot(h.t)), best: best.filter((b) => inSlot(b.t)) };
  }).filter((s) => s.hours.length);
}

const avg = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
const circMean = (d: number[]) => {
  if (!d.length) return null;
  const x = d.reduce((a, v) => a + Math.sin((v * Math.PI) / 180), 0), y = d.reduce((a, v) => a + Math.cos((v * Math.PI) / 180), 0);
  return ((Math.atan2(x, y) * 180) / Math.PI + 360) % 360;
};

export function slotWeather(hours: MergedHour[]) {
  const w = hours.map((h) => h.windSpeed).filter((x): x is number => x != null);
  const g = hours.map((h) => h.windGust).filter((x): x is number => x != null);
  const dir = circMean(hours.filter((h) => (h.windSpeed ?? 0) >= 4 && h.windDir != null).map((h) => h.windDir!));
  const rain = hours.reduce((a, h) => a + (h.precip ?? 0), 0);
  const maxRain = Math.max(0, ...hours.map((h) => h.precip ?? 0));
  const temps = hours.map((h) => h.temperature).filter((x): x is number => x != null);
  const codes = hours.map((h) => h.weatherCode ?? 0);
  return {
    wMin: w.length ? Math.min(...w) : null, wMax: w.length ? Math.max(...w) : null, wAvg: avg(w), gMax: g.length ? Math.max(...g) : null,
    dir, rain, maxRain, tMin: temps.length ? Math.min(...temps) : null, tMax: temps.length ? Math.max(...temps) : null,
    sky: weatherTextTr(Math.max(...codes)),
  };
}

export function SlotCard({ slot, onOpen }: { slot: Slot; onOpen?: (t: number) => void }) {
  const app = useApp();
  const wx = slotWeather(slot.hours);
  const ok = slot.best.filter((b) => !b.blocked);
  const top = ok.length ? ok.reduce((a, b) => (b.score > a.score ? b : a)) : null;
  const past = slot.hours.every((h) => h.t + 3600e3 < Date.now());
  const lvl: Level = top ? scoreLevel(top.score, false) : 'yok';
  const rw = rateWind(wx.wAvg), rg = rateGust(wx.gMax), rr = rateRain(wx.maxRain);
  const side = wx.dir != null && app.geo?.shoreFacing != null ? (Math.abs(((wx.dir - app.geo.shoreFacing + 540) % 360) - 180) <= 60 ? 'göl tarafından kıyıya' : Math.abs(((wx.dir - app.geo.shoreFacing + 540) % 360) - 180) >= 120 ? 'karadan göle' : 'kıyıya yandan') : null;
  return (
    <button className={`slot s-${past ? 'yok' : lvl} ${past ? 'past' : ''}`} onClick={() => top && onOpen?.(top.t)}>
      <div className="slot-h">
        <span className="slot-t">{slot.icon} {slot.label}</span>
        <span className={`badge b-${lvl}`}>{past ? 'Geçti' : top ? `${SCORE_TR(top.score, false)} · ${top.score}` : 'Uygun değil'}</span>
      </div>
      {top && <div className="slot-best">En iyi: {SPECIES_TR[top.species]}, {fmtTime(top.t)}</div>}
      <div className="slot-wind">
        <WindArrow dir={wx.dir} size={18} />
        <span>{wx.dir != null ? fromTr(wx.dir) : 'Değişken'}{side ? ` (${side})` : ''}</span>
      </div>
      <div className="chips2">
        <Chip level={rw.level}>Rüzgar {rw.label} · {wx.wMin?.toFixed(0)}–{wx.wMax?.toFixed(0)} km/s</Chip>
        <Chip level={rg.level}>Hamle {rg.label} · {wx.gMax?.toFixed(0)}</Chip>
        <Chip level={rr.level}>{rr.label}{wx.rain >= 0.1 ? ` · ${wx.rain.toFixed(1)} mm` : ''}</Chip>
        <Chip level="yok">{wx.sky.text} · {wx.tMin?.toFixed(0)}–{wx.tMax?.toFixed(0)}°</Chip>
      </div>
    </button>
  );
}
