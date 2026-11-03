import { useMemo, useState } from 'react';
import type { AppData } from '../hooks/useData';
import { Card, fmt } from '../components/ui';
import { scoreHour, scoreLabelTr, SPECIES_TR, type Score } from '../fishing/engine';
import type { SpeciesId } from '../fishing/rules';
import { TECHNIQUES, rodById } from '../fishing/tackle';
import { sunTimes } from '../lib/sun';
import { fmtDay, fmtTime, groupByZurichDay } from '../lib/time';
import { AU_HARBOR } from '../config/location';
import { lakeNow } from '../services/alplakes';

export default function Fishing({ data }: { data: AppData }) {
  const [sp, setSp] = useState<SpeciesId>('egli');
  const [open, setOpen] = useState<number | null>(null);
  const f = data.forecast.data;
  const water = data.lake.data ? lakeNow(data.lake.data)?.temp ?? null : null;

  const days = useMemo(() => {
    if (!f) return [];
    const list: Score[] = f.hours
      .map((h, i) => ({ h, i }))
      .filter(({ h }) => h.t >= Date.now() - 3600e3)
      .map(({ h, i }) => {
        const s = sunTimes(h.t, AU_HARBOR.lat, AU_HARBOR.lng);
        return scoreHour(sp, { hour: h, prevPressure: f.hours[i - 3]?.pressure ?? null, sunrise: s.sunrise, sunset: s.sunset, waterTemp: water });
      });
    return groupByZurichDay(list);
  }, [f, sp, water]);

  const best = days.flatMap((d) => d.items).filter((s) => !s.blocked).sort((a, b) => b.score - a.score).slice(0, 3);
  const techs = TECHNIQUES.filter((t) => t.species.includes(sp));

  return (
    <div className="stack">
      <div className="chips">
        {(['egli', 'zander', 'hecht'] as SpeciesId[]).map((s) => (
          <button key={s} className={s === sp ? 'on' : ''} onClick={() => setSp(s)}>{SPECIES_TR[s]}</button>
        ))}
      </div>

      <Card title="En iyi pencereler (7 gün)" kind="HEURISTIC">
        {best.length ? best.map((s) => (
          <div key={s.t} className="row"><span>{fmtDay(s.t)} {fmtTime(s.t)}</span><b>{s.score}</b></div>
        )) : <p className="muted">Tahmin verisi yok.</p>}
        <p className="note">Sezgisel puan (rüzgar, ışık, bulut, basınç eğilimi, model su sıcaklığı). Gerçek av verisiyle kalibre edilmedi.</p>
      </Card>

      <Card title="Önerilen teknikler" kind="HEURISTIC">
        {techs.map((t) => (
          <div key={t.id} className="tech">
            <div className="row"><b>{t.nameTr}</b><span className="pill">{rodById(t.rodId).name.split(' ').slice(0, 2).join(' ')}</span></div>
            <div className="small">{t.weightG[0]}–{t.weightG[1]} g · {t.setup}</div>
            <div className="muted small">{t.retrieve}</div>
          </div>
        ))}
      </Card>

      {days.map((d) => (
        <Card key={d.date} title={fmtDay(d.items[0].t)} kind="HEURISTIC">
          <div className="bars">
            {d.items.map((s) => (
              <button key={s.t} className="bar" onClick={() => setOpen(open === s.t ? null : s.t)} title={`${fmtTime(s.t)} · ${s.score}`}>
                <span className={`fill r${Math.floor(s.score / 25)} ${s.blocked ? 'blk' : ''}`} style={{ height: `${s.blocked ? 4 : Math.max(4, s.score)}%` }} />
                <span className="bl">{fmtTime(s.t).slice(0, 2)}</span>
              </button>
            ))}
          </div>
          {d.items.filter((s) => s.t === open).map((s) => (
            <div key={s.t} className="explain">
              <b>{fmtTime(s.t)} · {s.blocked ? '✕' : s.score} ({scoreLabelTr(s.score, s.blocked)})</b>
              {s.factors.map((x) => (
                <div key={x.key} className="row small"><span>{x.labelTr}: {x.detail}</span><span>{x.delta === -100 ? 'engel' : (x.delta > 0 ? '+' : '') + x.delta}</span></div>
              ))}
            </div>
          ))}
        </Card>
      ))}
      <p className="note">Su sıcaklığı: {fmt(water, 1, ' °C')} (model).</p>
    </div>
  );
}
