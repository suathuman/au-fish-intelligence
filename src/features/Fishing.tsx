import { useMemo, useState } from 'react';
import { useApp } from '../hooks/useData';
import { Card } from '../components/ui';
import { scoreLabelTr, SPECIES_TR, ALL_SPECIES, dayScore } from '../fishing/engine';
import type { SpeciesId } from '../fishing/rules';
import { TECHNIQUES, rodById } from '../fishing/tackle';
import { fmtDay, fmtTime, groupByZurichDay } from '../lib/time';

export default function Fishing() {
  const app = useApp();
  const [sp, setSp] = useState<SpeciesId>('egli');
  const list = app.scores[sp];
  const days = useMemo(() => groupByZurichDay(list), [list]);
  const sel = app.forecast.data && app.hourIdx >= 0 ? list.find((s) => s.t === app.forecast.data!.hours[app.hourIdx].t) : undefined;
  const best = [...list].filter((s) => !s.blocked).sort((a, b) => b.score - a.score).slice(0, 5);
  const techs = TECHNIQUES.filter((t) => t.species.includes(sp));

  return (
    <div className="stack">
      <div className="seg">
        {ALL_SPECIES.map((s) => <button key={s} className={s === sp ? 'on' : ''} onClick={() => setSp(s)}>{SPECIES_TR[s]}</button>)}
      </div>

      {sel && (
        <Card title={`${fmtDay(sel.t)} ${fmtTime(sel.t)} · neden bu puan?`} kind="HEURISTIC">
          <div className="best">
            <div className={`ring big r${Math.floor(sel.score / 25)}`}>{sel.blocked ? '✕' : sel.score}</div>
            <div className="val">{scoreLabelTr(sel.score, sel.blocked)}</div>
          </div>
          {sel.factors.map((x) => (
            <div key={x.key} className="factor">
              <span className={`fd ${x.delta > 0 ? 'pos' : x.delta < 0 ? 'neg' : ''}`}>{x.delta === -100 ? 'ENGEL' : (x.delta > 0 ? '+' : '') + x.delta}</span>
              <span><b>{x.labelTr}</b> · {x.detail}</span>
            </div>
          ))}
          <p className="note">Puan = 50 + 0.7 × faktör toplamı. Sezgisel model: genel balıkçılık bilgisi + gösterilen veriler; gerçek av verisiyle kalibre edilmedi. Kendi kayıtların arttıkça kıyasla.</p>
        </Card>
      )}

      <Card title="En iyi saatler (7 gün)" kind="HEURISTIC">
        {best.map((s) => (
          <button key={s.t} className="row rowbtn" onClick={() => app.setSelT(s.t)}><span>{fmtDay(s.t)} {fmtTime(s.t)}</span><b>{s.score}</b></button>
        ))}
        {!best.length && <p className="muted">Tahmin verisi yok.</p>}
      </Card>

      {days.map((d) => {
        const ds = dayScore(d.items);
        return (
          <Card key={d.date} title={fmtDay(d.items[0].t)} kind="HEURISTIC" right={<span className="pill">gün {ds.score}</span>}>
            <div className="bars">
              {d.items.map((s) => (
                <button key={s.t} className={`bar ${sel?.t === s.t ? 'sel' : ''}`} onClick={() => app.setSelT(s.t)} aria-label={`${fmtTime(s.t)} ${s.score}`}>
                  <span className={`fill r${Math.floor(s.score / 25)} ${s.blocked ? 'blk' : ''}`} style={{ height: `${s.blocked ? 4 : Math.max(4, s.score)}%` }} />
                  <span className="bl">{fmtTime(s.t).slice(0, 2)}</span>
                </button>
              ))}
            </div>
          </Card>
        );
      })}

      <Card title={`${SPECIES_TR[sp]} için teknikler`} kind="HEURISTIC">
        {techs.map((t) => (
          <div key={t.id} className="tech">
            <div className="row"><b>{t.nameTr}</b><span className="pill">{rodById(t.rodId).name.split(' ').slice(0, 2).join(' ')} · {rodById(t.rodId).castMinG}–{rodById(t.rodId).castMaxG} g</span></div>
            <div className="small">{t.weightG[0]}–{t.weightG[1]} g · {t.setup}</div>
            <div className="muted small">{t.retrieve}</div>
          </div>
        ))}
        {app.geo?.maxDepthNear != null && <p className="note">Bu noktada atış mesafesinde ~{app.geo.maxDepthNear.toFixed(0)} m: {app.geo.maxDepthNear > 10 ? 'ağır jig / dropshot ile drop-off’u tara.' : 'orta ağırlık, kenar boyunca çalış.'}</p>}
      </Card>
    </div>
  );
}
