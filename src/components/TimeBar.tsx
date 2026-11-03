import { useEffect, useMemo, useRef } from 'react';
import { useApp } from '../hooks/useData';
import { fmtDay, fmtTime, groupByZurichDay, zurichDateKey } from '../lib/time';
import { gustSafety } from '../lib/wind';

/** Day chips + horizontal hour strip. Selecting an hour drives Panel/Balık. */
export default function TimeBar() {
  const app = useApp();
  const f = app.forecast.data;
  const hours = useMemo(() => (f ? f.hours.filter((h) => h.t >= Date.now() - 3600e3) : []), [f]);
  const days = useMemo(() => groupByZurichDay(hours), [hours]);
  const sel = f && app.hourIdx >= 0 ? f.hours[app.hourIdx] : null;
  const selDay = sel ? zurichDateKey(sel.t) : days[0]?.date;
  const strip = useRef<HTMLDivElement>(null);
  useEffect(() => {
    strip.current?.querySelector('.on')?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  }, [app.hourIdx]);
  if (!f) return null;
  const day = days.find((d) => d.date === selDay) ?? days[0];
  const sc = app.scores.egli;
  return (
    <div className="timebar">
      <div className="chips">
        <button className={app.selT == null ? 'on' : ''} onClick={() => app.setSelT(null)}>Şimdi</button>
        {days.map((d) => (
          <button key={d.date} className={app.selT != null && d.date === selDay ? 'on' : ''}
            onClick={() => app.setSelT((d.items.find((h) => new Date(h.t).getUTCHours() >= 6) ?? d.items[0]).t)}>
            {fmtDay(d.items[0].t)}
          </button>
        ))}
      </div>
      <div className="hours" ref={strip}>
        {day?.items.map((h) => {
          const s = sc.find((x) => x.t === h.t);
          return (
            <button key={h.t} className={`hr g-${gustSafety(h.windGust)} ${sel?.t === h.t ? 'on' : ''}`} onClick={() => app.setSelT(h.t)}>
              <span>{fmtTime(h.t).slice(0, 2)}</span>
              <b>{h.windSpeed != null ? h.windSpeed.toFixed(0) : '—'}</b>
              <i className={`dot r${s ? Math.floor(s.score / 25) : 0} ${s?.blocked ? 'blk' : ''}`} />
            </button>
          );
        })}
      </div>
    </div>
  );
}
