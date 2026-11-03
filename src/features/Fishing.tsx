import { useMemo, useState } from 'react';
import { useApp } from '../hooks/useData';
import { Card } from '../components/ui';
import { SPECIES_TR, ALL_SPECIES, dayScore } from '../fishing/engine';
import type { SpeciesId } from '../fishing/rules';
import { TECHNIQUES, rodById } from '../fishing/tackle';
import { fmtTime } from '../lib/time';
import { scoreLevel, SCORE_TR } from '../lib/ratings';
import { useBestByHour, groupDays, dayName, dayShort, DayTimeline, ranges, rangeTxt } from '../components/day';

export default function Fishing() {
  const app = useApp();
  const [sp, setSp] = useState<SpeciesId>('egli');
  const list = useBestByHour(sp);
  const days = useMemo(() => groupDays(list).slice(0, 7), [list]);
  const techs = TECHNIQUES.filter((t) => t.species.includes(sp));

  return (
    <div className="stack">
      <div className="seg">
        {ALL_SPECIES.map((s) => <button key={s} className={s === sp ? 'on' : ''} onClick={() => setSp(s)}>{SPECIES_TR[s]}</button>)}
      </div>

      {days.map((d) => {
        const s = dayScore(d.items.map((b) => b.s));
        const great = ranges(d.items, (h) => !h.blocked && h.score >= 70);
        return (
          <section key={d.date} className="fishday">
            <div className="fd-h">
              <div><b>{dayName(d.date)}</b> <span className="muted">{dayShort(d.date)}</span></div>
              <span className={`badge b-${scoreLevel(s.score, false)}`}>{SCORE_TR(s.score, false)} · {s.score}</span>
            </div>
            <DayTimeline date={d.date} items={d.items} onHour={app.setSelT} />
            <div className="small">{great.length ? <>🎯 İyi saatler: <b>{great.map(rangeTxt).join(', ')}</b></> : <span className="muted">Bu tür için belirgin iyi saat yok.</span>}{s.bestT && <span className="muted"> · zirve {fmtTime(s.bestT)}</span>}</div>
          </section>
        );
      })}
      <p className="note">Renkli çubuğa dokun → o saatin “neden?” açıklaması. Puan sezgiseldir; {app.personal.n[SPECIES_TR[sp]] ?? 0} kaydın var{(app.personal.n[SPECIES_TR[sp]] ?? 0) >= 20 ? ' — puan artık senin kayıtlarına göre de ayarlanıyor.' : ' — 20 kayıttan sonra puan seni de öğrenmeye başlar.'}</p>

      {app.personal.insights.length > 0 && (
        <Card title="Senin kayıtlarından" kind="HISTORICAL">{app.personal.insights.map((x) => <p key={x} className="small">• {x}</p>)}</Card>
      )}

      <Card title={`${SPECIES_TR[sp]} için teknikler`} kind="HEURISTIC">
        {techs.map((t) => (
          <div key={t.id} className="tech">
            <div className="row"><b>{t.nameTr}</b><span className="pill">{rodById(t.rodId).name.split(' ').slice(0, 2).join(' ')}</span></div>
            <div className="small">{t.weightG[0]}–{t.weightG[1]} g · {t.setup}</div>
            <div className="muted small">{t.retrieve}</div>
          </div>
        ))}
      </Card>
    </div>
  );
}
