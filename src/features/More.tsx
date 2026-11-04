import { useEffect, useState } from 'react';
import { useApp } from '../hooks/useData';
import { useI18n, LANG_NAMES, type Lang } from '../i18n';
import type { TKey } from '../i18n/tr';
import { Card, SourceLine, fmt } from '../components/ui';
import { listCatches, putCatch, deleteCatch, compressPhoto, stats, type Catch } from '../services/journal';
import { dirKey } from '../lib/ratings';
import { LEGAL_RULES, FISHING_HOURS } from '../fishing/rules';
import { LAKES, lakeById, type LakeId } from '../fishing/lakes';
import { TEMP_PREF, SPECIES_TR } from '../fishing/engine';
import { RODS } from '../fishing/tackle';
import { MODELS } from '../services/openmeteo';
import type { VerifyRow } from '../services/verify';
import { fmtLong, fmtDay, fmtTime, zurichDateKey } from '../lib/time';
import { leadBucket } from '../lib/metrics';
import { pushSupported, isStandalone, currentSub, enablePush, disablePush, savePrefs, testPush, type Prefs } from '../services/push';
import { spNameKey } from '../components/day';
import { IcCamera, IcCheck, IcGlobe } from '../components/icons';

type Sec = 'gunluk' | 'bildirim' | 'rehber' | 'kurallar' | 'ekipman' | 'guvenilirlik' | 'kaynaklar';
const SECS: { id: Sec; key: TKey }[] = [
  { id: 'gunluk', key: 'mo.journal' }, { id: 'rehber', key: 'mo.guide' }, { id: 'bildirim', key: 'mo.notify' }, { id: 'kurallar', key: 'mo.rules' },
  { id: 'ekipman', key: 'mo.tackle' }, { id: 'guvenilirlik', key: 'mo.reliability' }, { id: 'kaynaklar', key: 'mo.sources' },
];

export default function More() {
  const { t } = useI18n();
  const [s, setS] = useState<Sec>('gunluk');
  return (
    <div className="stack">
      <LangSwitch />
      <div className="chips">{SECS.map((x) => <button key={x.id} className={s === x.id ? 'on' : ''} onClick={() => setS(x.id)}>{t(x.key)}</button>)}</div>
      {s === 'gunluk' && <Journal />}
      {s === 'bildirim' && <Notify />}
      {s === 'rehber' && <Guide />}
      {s === 'kurallar' && <Rules />}
      {s === 'ekipman' && <Tackle />}
      {s === 'guvenilirlik' && <Reliability />}
      {s === 'kaynaklar' && <Sources />}
    </div>
  );
}

function LangSwitch() {
  const { lang, setLang, t } = useI18n();
  return (
    <div className="langsw" role="group" aria-label={t('set.lang')}>
      <IcGlobe size={16} />
      {(Object.keys(LANG_NAMES) as Lang[]).map((l) => <button key={l} className={l === lang ? 'on' : ''} onClick={() => setLang(l)}>{LANG_NAMES[l]}</button>)}
    </div>
  );
}

const SPECIES_LIST = [...LEGAL_RULES.map((r) => r.species), 'Diğer'];

function Journal() {
  const app = useApp();
  const { t } = useI18n();
  const [list, setList] = useState<Catch[]>([]);
  const [err, setErr] = useState('');
  const [view, setView] = useState<'yeni' | 'gecmis' | 'istatistik'>('gecmis');
  const [photo, setPhoto] = useState<Blob | null>(null);
  const [form, setForm] = useState({ species: 'Egli', count: '1', lengthCm: '', weightG: '', technique: '', bait: '', note: '', released: true, when: '' });
  const [filter, setFilter] = useState('');
  const reload = () => { app.reloadCatches(); return listCatches().then(setList).catch((e) => setErr(String(e))); };
  useEffect(() => { reload(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const add = async () => {
    try {
      const ts = form.when ? new Date(form.when).getTime() : Date.now();
      const f = app.forecast.data;
      const idx = f ? f.times.reduce((bi, x, i) => (Math.abs(x - ts) < Math.abs(f.times[bi] - ts) ? i : bi), 0) : -1;
      const h = f && idx >= 0 && Math.abs(f.times[idx] - ts) < 2 * 3600e3 ? f.hours[idx] : null;
      await putCatch({
        id: crypto.randomUUID(), t: ts, species: form.species, count: Math.max(1, Number(form.count) || 1),
        lengthCm: form.lengthCm ? Number(form.lengthCm.replace(',', '.')) : null, weightG: form.weightG ? Number(form.weightG) : null,
        technique: form.technique, bait: form.bait, note: form.note, released: form.released,
        spotId: app.spot.id, spotName: app.spot.builtin ? t('spot.main') : app.spot.name, lat: app.spot.lat, lng: app.spot.lng,
        wind: h?.windSpeed ?? null, windDir: h?.windDir ?? null, airTemp: h?.temperature ?? null, waterTemp: app.waterTempAt(ts), pressure: h?.pressure ?? null,
        photo,
      });
      setForm({ ...form, lengthCm: '', weightG: '', note: '', count: '1', when: '' });
      setPhoto(null);
      setErr('');
      await reload();
      setView('gecmis');
    } catch (e) { setErr(t('j.saveFail', { e: e instanceof Error ? e.message : String(e) })); }
  };
  const onPhoto = async (file?: File) => { if (!file) return; try { setPhoto(await compressPhoto(file)); } catch (e) { setErr(String(e)); } };
  const exportJ = () => {
    const blob = new Blob([JSON.stringify(list.map(({ photo: _p, ...r }) => r), null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `aufish-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
  };
  const st = stats(filter ? list.filter((c) => c.species === filter) : list, zurichDateKey);
  const year = String(new Date().getFullYear());

  return (
    <>
      <div className="seg">
        <button className={view === 'gecmis' ? 'on' : ''} onClick={() => setView('gecmis')}>{t('j.history')}</button>
        <button className={view === 'istatistik' ? 'on' : ''} onClick={() => setView('istatistik')}>{t('j.stats')}</button>
        <button className={view === 'yeni' ? 'on' : ''} onClick={() => setView('yeni')}>{t('j.new')}</button>
      </div>
      {err && <p className="alert alert-dikkat small">{err}</p>}

      {view === 'yeni' && (
        <Card title={t('j.newTitle', { spot: app.spot.builtin ? t('spot.main') : app.spot.name })}>
          <div className="form">
            <div className="grid2">
              <select value={form.species} onChange={(e) => setForm({ ...form, species: e.target.value })}>{SPECIES_LIST.map((s) => <option key={s} value={s}>{t(spNameKey(s))}</option>)}</select>
              <input inputMode="numeric" placeholder={t('j.count')} value={form.count} onChange={(e) => setForm({ ...form, count: e.target.value })} />
              <input inputMode="decimal" placeholder={t('j.length')} value={form.lengthCm} onChange={(e) => setForm({ ...form, lengthCm: e.target.value })} />
              <input inputMode="numeric" placeholder={t('j.weight')} value={form.weightG} onChange={(e) => setForm({ ...form, weightG: e.target.value })} />
            </div>
            <input placeholder={t('j.technique')} value={form.technique} onChange={(e) => setForm({ ...form, technique: e.target.value })} />
            <input placeholder={t('j.bait')} value={form.bait} onChange={(e) => setForm({ ...form, bait: e.target.value })} />
            <input placeholder={t('j.note')} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
            <label className="small muted">{t('j.when')}<input type="datetime-local" value={form.when} onChange={(e) => setForm({ ...form, when: e.target.value })} /></label>
            <label className="photo">
              {photo ? <img src={URL.createObjectURL(photo)} alt="" /> : <span><IcCamera size={18} /> {t('j.photo')}</span>}
              <input type="file" accept="image/*" onChange={(e) => onPhoto(e.target.files?.[0])} hidden />
            </label>
            <label className="row"><span>{t('j.released')}</span><input type="checkbox" checked={form.released} onChange={(e) => setForm({ ...form, released: e.target.checked })} /></label>
            <button className="btn" onClick={add}>{t('j.save')}</button>
          </div>
          <p className="note">{t('j.autoNote')}</p>
        </Card>
      )}

      {view !== 'yeni' && list.length > 0 && (
        <div className="chips">
          <button className={!filter ? 'on' : ''} onClick={() => setFilter('')}>{t('j.all')}</button>
          {[...new Set(list.map((c) => c.species))].map((s) => <button key={s} className={filter === s ? 'on' : ''} onClick={() => setFilter(s)}>{t(spNameKey(s))}</button>)}
        </div>
      )}

      {view === 'istatistik' && (
        <>
          <div className="grid3">
            <div className="kpi"><b>{st.total}</b><span>{t('j.total')}</span></div>
            <div className="kpi"><b>{st.sessions}</b><span>{t('j.days')}</span></div>
            <div className="kpi"><b>{st.byMonth.filter((m) => m.month.startsWith(year)).reduce((a, m) => a + m.count, 0)}</b><span>{year}</span></div>
          </div>
          <Card title={t('j.bySpecies')}>
            {st.bySpecies.map((s) => <div key={s.species} className="row line"><span>{t(spNameKey(s.species))}</span><span><b>{s.count}</b>{s.maxLen ? <span className="muted"> · {t('j.biggestLen', { cm: s.maxLen })}</span> : null}</span></div>)}
            {!st.bySpecies.length && <p className="muted">{t('j.none')}</p>}
          </Card>
          {st.byMonth.length > 0 && (
            <Card title={t('j.byMonth')}>
              {st.byMonth.map((m) => { const max = Math.max(...st.byMonth.map((x) => x.count)); return <div key={m.month} className="mrow"><span>{m.month}</span><i style={{ width: `${(m.count / max) * 100}%` }} /><b>{m.count}</b></div>; })}
            </Card>
          )}
          {st.biggest && <Card title={t('j.biggest')}><div className="small">{t(spNameKey(st.biggest.species))} · {st.biggest.lengthCm} cm · {fmtLong(st.biggest.t)} · {st.biggest.spotName}</div></Card>}
          {list.length > 0 && <button className="btn-ghost" onClick={exportJ}>{t('j.export')}</button>}
        </>
      )}

      {view === 'gecmis' && st.byDay.map((d) => (
        <Card key={d.date} title={fmtDay(Date.parse(d.date + 'T12:00:00Z'))} right={<span className="pill">{t('j.fish', { n: d.count })}</span>}>
          {d.items.map((e) => <CatchRow key={e.id} c={e} onDelete={async () => { await deleteCatch(e.id); reload(); }} />)}
        </Card>
      ))}
      {view === 'gecmis' && !st.byDay.length && <p className="muted">{t('j.none')}</p>}
    </>
  );
}

function CatchRow({ c, onDelete }: { c: Catch; onDelete: () => void }) {
  const { t } = useI18n();
  const [url, setUrl] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  useEffect(() => {
    if (!c.photo) return;
    const u = URL.createObjectURL(c.photo);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [c.photo]);
  return (
    <div className="tech catch">
      {url && <img src={url} alt="" className="thumb" />}
      <div className="grow">
        <div className="row"><b>{c.count > 1 ? `${c.count}× ` : ''}{t(spNameKey(c.species))}{c.lengthCm ? ` · ${c.lengthCm} cm` : ''}{c.weightG ? ` · ${c.weightG} g` : ''}</b>
          {confirm ? <span><button className="btn-ghost small danger" onClick={onDelete}>{t('j.confirm')}</button> <button className="btn-ghost small" onClick={() => setConfirm(false)}>{t('j.cancel')}</button></span>
            : <button className="btn-ghost small" onClick={() => setConfirm(true)}>{t('j.delete')}</button>}
        </div>
        <div className="small muted">{t('j.meta', { time: fmtTime(c.t), spot: c.spotName, wind: fmt(c.wind, 0), water: fmt(c.waterTemp, 1) })}{c.windDir != null && (c.wind ?? 0) >= 4 ? ` · ${t(dirKey(c.windDir))}` : ''}{c.released ? ` · ${t('j.rel')}` : ''}</div>
        {(c.technique || c.bait || c.note) && <div className="small">{[c.technique, c.bait, c.note].filter(Boolean).join(' · ')}</div>}
      </div>
    </div>
  );
}

function Rules() {
  const { t } = useI18n();
  const app = useApp();
  const [lakeId, setLakeId] = useState<LakeId>(app.lakeInfo?.id ?? 'zurichsee');
  const lake = lakeById(lakeId);
  const dm = (s: string) => s.split('-').reverse().join('.');
  return (
    <>
      <div className="seg">{LAKES.map((l) => <button key={l.id} className={l.id === lakeId ? 'on' : ''} onClick={() => setLakeId(l.id)}>{t(l.nameKey)}</button>)}</div>
      <Card title={`${t(lake.nameKey)} (${lake.stand})`}>
        <div className="rtab">
          <div className="rt th"><span>{t('rules.species')}</span><span>{t('rules.min')}</span><span>{t('rules.closed')}</span><span>{t('rules.daily')}</span></div>
          {lake.rules.map((r) => (
            <div key={r.species} className="rt">
              <span>{t(spNameKey(r.species))}</span>
              <span>{r.protectedAllYear ? t('rules.protected') : r.minSizeCm ? `${r.minSizeCm} cm` : t('rules.none')}</span>
              <span>{r.protectedAllYear ? t('rules.allYear') : r.closed ? `${dm(r.closed.from)}–${dm(r.closed.to)}` : t('rules.none')}</span>
              <span>{r.protectedAllYear ? '0' : r.dailyLimit ?? (lake.limitsStated ? t('rules.unlimited') : '—')}</span>
            </div>
          ))}
        </div>
        <p className="note">{t(lake.sourceKey)}</p>
        <p className="note">{t(lake.hoursKey)}</p>
        {lake.noteKey && <p className="note">{t(lake.noteKey)}</p>}
      </Card>
      <Card title={t('rules.unverified')}>
        <p className="small">{t('rules.hours', { s1: FISHING_HOURS.summer.from, s2: FISHING_HOURS.summer.to, w1: FISHING_HOURS.winter.from, w2: FISHING_HOURS.winter.to })}</p>
        <p className="small">{t('rules.rods')}</p>
      </Card>
      <Card title={t('rules.patent')}>
        <p className="small">{t('rules.p1')}</p><p className="small">{t('rules.p2')}</p><p className="small">{t('rules.p3')}</p>
        <p className="note">zh.ch – Fischereipatente; Fischereireglement LS 923.12</p>
      </Card>
      <Card title={t('rules.safety')}>
        <p className="small">{t('rules.s1')}</p><p className="small">{t('rules.s2')}</p><p className="small">{t('rules.s3')}</p>
      </Card>
    </>
  );
}

function Tackle() {
  const { t } = useI18n();
  const txt: Record<string, [TKey, TKey]> = { 'bigl-perch': ['rod.bigl', 'rod.biglFor'], 'caperlan-wxm500': ['rod.wxm', 'rod.wxmFor'] };
  return (
    <>
      {RODS.map((r) => (
        <Card key={r.id} title={r.name}>
          <div className="row line"><span className="muted">{t('t.length')}</span><b>{r.lengthM.toFixed(2)} m</b></div>
          <div className="row line"><span className="muted">{t('t.cast')}</span><b>{r.castMinG}–{r.castMaxG} g</b></div>
          <p className="small">{t(txt[r.id][0])}</p>
          <p className="small muted">{t('t.suits', { list: t(txt[r.id][1]) })}</p>
        </Card>
      ))}
      <p className="note">{t('t.note')}</p>
    </>
  );
}

function Reliability() {
  const { t } = useI18n();
  const [st, setSt] = useState<{ loading: boolean; err?: string; rows?: VerifyRow[]; snaps?: number; obs?: number }>({ loading: true });
  useEffect(() => {
    fetch('/api/verification').then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((j) => setSt({ loading: false, rows: j.result, snaps: j.snapshots, obs: j.observations }))
      .catch((e) => setSt({ loading: false, err: String(e.message ?? e) }));
  }, []);
  const leadKey = (b: string) => `lead.${['0–6 sa', '6–12 sa', '12–24 sa', '24–48 sa', '48+ sa'].indexOf(b)}` as TKey;
  void leadBucket;
  return (
    <Card title={t('v.title')} kind="HISTORICAL">
      {st.loading && <p className="muted">{t('v.loading')}</p>}
      {st.err && <p className="muted">{t('v.err', { e: st.err })}</p>}
      {st.rows && !st.rows.length && <p className="muted">{t('v.empty', { s: st.snaps ?? 0, o: st.obs ?? 0 })}</p>}
      {st.rows && st.rows.length > 0 && (
        <div className="rtab">
          <div className="rt r5 th"><span>{t('v.model')}</span><span>{t('v.lead')}</span><span>{t('v.mae')}</span><span>{t('v.bias')}</span><span>{t('v.dir')}</span></div>
          {st.rows.map((r) => (
            <div key={r.model + r.bucket} className="rt r5">
              <span>{MODELS.find((m) => m.id === r.model)?.label}</span><span>{t(leadKey(r.bucket))}</span>
              <span>{fmt(r.speed.mae, 1)} <small className="muted">n={r.speed.n}</small></span><span>{fmt(r.speed.bias, 1)}</span><span>{fmt(r.dir.mae, 0, '°')}</span>
            </div>
          ))}
        </div>
      )}
      <p className="note">{t('v.note')}</p>
    </Card>
  );
}

function Sources() {
  const app = useApp();
  const { t } = useI18n();
  return (
    <>
      <Card title={t('s.title')}>
        <SourceLine name="Open-Meteo (ICON-CH1/CH2, ECMWF IFS)" {...app.forecast} />
        <SourceLine name="MeteoSwiss SwissMetNet WAE" {...app.obs} />
        <SourceLine name="Eawag Alplakes Delft3D" {...app.lake} />
        <SourceLine name="BAFU (LINDAS)" {...app.level} />
        <p className="small muted">open-meteo.com (CC BY 4.0) · Quelle: MeteoSchweiz · Eawag Alplakes · © swisstopo (swissBATHY3D 2014) · opendata.ch</p>
      </Card>
      <Card title={t('kind.HEURISTIC')}>
        <p className="small">{t('s.labels')}</p>
        <p className="note">{t('s.version', { v: __APP_VERSION__, d: fmtLong(Date.parse(__BUILD_TIME__)) })}</p>
      </Card>
    </>
  );
}

function Notify() {
  const { t, lang } = useI18n();
  const [on, setOn] = useState<boolean | null>(null);
  const [prefs, setPrefs] = useState<Prefs>(() => { try { return JSON.parse(localStorage.getItem('aufish:push-prefs') ?? '') as Prefs; } catch { return { storm: true, daily: true }; } });
  const [msg, setMsg] = useState('');
  useEffect(() => { currentSub().then((s) => { setOn(!!s); if (s) savePrefs({ ...prefs, lang }).catch(() => undefined); }).catch(() => setOn(false)); }, [lang]); // eslint-disable-line react-hooks/exhaustive-deps
  const store = (p0: Prefs) => { const p = { ...p0, lang }; setPrefs(p); try { localStorage.setItem('aufish:push-prefs', JSON.stringify(p)); } catch { /* ignore */ } savePrefs(p).catch(() => undefined); };
  const errText = (e: unknown) => {
    const m = e instanceof Error ? e.message : String(e);
    return m === 'denied' ? t('n.denied') : m === 'unsupported' ? t('n.noDevice') : m.startsWith('server:') ? t('n.server', { s: m.slice(7) }) : m;
  };
  const supported = pushSupported();
  return (
    <Card title={t('n.title')}>
      {!isStandalone() && <p className="alert alert-dikkat small">{t('n.homescreen')}</p>}
      {!supported && isStandalone() && <p className="muted small">{t('n.unsupported')}</p>}
      <label className="row line"><span>{t('n.storm')}</span><input type="checkbox" checked={prefs.storm} onChange={(e) => store({ ...prefs, storm: e.target.checked })} /></label>
      <label className="row line"><span>{t('n.daily')}</span><input type="checkbox" checked={prefs.daily} onChange={(e) => store({ ...prefs, daily: e.target.checked })} /></label>
      <div className="btnrow">
        {on ? (
          <>
            <button className="btn-ghost" onClick={async () => setMsg((await testPush()) ? t('n.testOk') : t('n.testFail'))}>{t('n.test')}</button>
            <button className="btn-ghost danger" onClick={async () => { await disablePush(); setOn(false); setMsg(t('n.off')); }}>{t('n.disable')}</button>
          </>
        ) : (
          <button className="btn" disabled={!supported} onClick={async () => { try { await enablePush({ ...prefs, lang }); setOn(true); setMsg(t('n.on')); } catch (e) { setMsg(errText(e)); } }}>{t('n.enable')}</button>
        )}
      </div>
      {msg && <p className="small">{msg}</p>}
      <p className="note">{t('n.note')}</p>
    </Card>
  );
}

function Guide() {
  const { t } = useI18n();
  const kmh = t('u.kmh');
  const row = (k: string, g: string, o: string, b: string) => (
    <div className="gr"><b>{k}</b><span className="chip c-iyi">{g}</span><span className="chip c-orta">{o}</span><span className="chip c-kotu">{b}</span></div>
  );
  return (
    <>
      <Card title={t('g.title')} kind="HEURISTIC">
        <div className="gr th"><b /><span>{t('lvl.iyi')}</span><span>{t('lvl.orta')}</span><span>{t('lvl.kotu')}</span></div>
        {row(t('q.wind'), `0–15 ${kmh}`, '15–22', '22+')}
        {row(t('q.gust'), '< 30', '30–40', '40+')}
        {row(t('q.rain'), '< 0.5 mm', '0.5–2', '2+')}
        {row(t('q.pressure'), t('g.pressRow'), '—', t('g.pressBad'))}
        <p className="small">{t('g.wind')}</p>
        <p className="small">{t('g.gust')}</p>
        <p className="small">{t('g.dir')}</p>
        <p className="small">{t('g.rain')}</p>
        <p className="small">{t('g.press')}</p>
        <p className="note">{t('g.ownRules')}</p>
      </Card>
      <Card title={t('g.water')} kind="HEURISTIC">
        {(Object.keys(TEMP_PREF) as (keyof typeof TEMP_PREF)[]).map((k) => <div key={k} className="row line"><span>{t(spNameKey(SPECIES_TR[k]))}</span><span className="chip c-iyi">{TEMP_PREF[k][0]}–{TEMP_PREF[k][1]} °C</span></div>)}
      </Card>
      <Card title={t('g.colors')}>
        <p className="small"><IcCheck size={14} /> {t('g.colorsText')}</p>
      </Card>
    </>
  );
}
