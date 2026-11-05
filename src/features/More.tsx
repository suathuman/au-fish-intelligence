import { useEffect, useState } from 'react';
import { useApp } from '../hooks/useData';
import { useI18n } from '../i18n';
import LangPicker from '../components/LangPicker';
import ThemePicker from '../components/ThemePicker';
import type { TKey } from '../i18n/tr';
import { Card, SourceLine, fmt } from '../components/ui';
import Journal from './Journal';
import { LakeRules } from '../components/LakeRules';
import { HealthCard } from '../components/Health';
import { LAKES, lakeById, type LakeId } from '../fishing/lakes';
import { TEMP_PREF, SPECIES_TR } from '../fishing/engine';
import { RODS } from '../fishing/tackle';
import { MODELS } from '../services/openmeteo';
import type { VerifyRow } from '../services/verify';
import { fmtLong } from '../lib/time';
import { leadBucket } from '../lib/metrics';
import { pushSupported, isStandalone, currentSub, enablePush, disablePush, savePrefs, testPush, type Prefs } from '../services/push';
import { spNameKey } from '../components/day';
import { IcCheck } from '../components/icons';

type Sec = 'gunluk' | 'bildirim' | 'rehber' | 'kurallar' | 'ekipman' | 'guvenilirlik' | 'kaynaklar';
const SECS: { id: Sec; key: TKey }[] = [
  { id: 'gunluk', key: 'mo.journal' }, { id: 'rehber', key: 'mo.guide' }, { id: 'bildirim', key: 'mo.notify' }, { id: 'kurallar', key: 'mo.rules' },
  { id: 'ekipman', key: 'mo.tackle' }, { id: 'guvenilirlik', key: 'mo.reliability' }, { id: 'kaynaklar', key: 'mo.sources' },
];

export default function More() {
  const { t } = useI18n();
  const [s, setS] = useState<Sec>('gunluk');
  // sections that need a server feature are only shown where the host provides it (no dead buttons)
  const [off, setOff] = useState<Sec[]>([]);
  useEffect(() => {
    let alive = true;
    Promise.all([fetch('/api/push').then((r) => r.ok).catch(() => false), fetch('/api/verification').then((r) => r.ok).catch(() => false)])
      .then(([push, ver]) => { if (alive) setOff([...(push ? [] : ['bildirim' as Sec]), ...(ver ? [] : ['guvenilirlik' as Sec])]); });
    return () => { alive = false; };
  }, []);
  const secs = SECS.filter((x) => !off.includes(x.id));
  return (
    <div className="stack">
      <LangSwitch />
      <ThemePicker />
      <div className="chips">{secs.map((x) => <button key={x.id} className={s === x.id ? 'on' : ''} onClick={() => setS(x.id)}>{t(x.key)}</button>)}</div>
      {s === 'gunluk' && <Journal />}
      {s === 'bildirim' && !off.includes('bildirim') && <Notify />}
      {s === 'rehber' && <Guide />}
      {s === 'kurallar' && <Rules />}
      {s === 'ekipman' && <Tackle />}
      {s === 'guvenilirlik' && !off.includes('guvenilirlik') && <Reliability />}
      {s === 'kaynaklar' && <Sources />}
    </div>
  );
}

function LangSwitch() {
  return <LangPicker />;
}

function Rules() {
  const { t } = useI18n();
  const app = useApp();
  const [lakeId, setLakeId] = useState<LakeId>(app.lakeInfo?.id ?? 'zurichsee');
  const lake = lakeById(lakeId);
  const sorted = [...LAKES].sort((a, b) => a.name.localeCompare(b.name, 'de'));
  return (
    <>
      <select className="lake-sel wide" aria-label={t('sg.lake')} value={lakeId} onChange={(e) => setLakeId(e.target.value)}>
        {sorted.map((l) => <option key={l.id} value={l.id}>{l.name}{l.part && l.id.startsWith('bodensee') ? ` – ${l.part.split(' ')[0]}` : ''}</option>)}
      </select>
      {!app.lakeInfo && app.region && <p className="alert alert-dikkat small">{app.region.lake ? t('lr.notInApp', { lake: app.region.lake.name }) : t('lr.noLakeHere')}</p>}
      <Card title={lake.name}><LakeRules lake={lake} /></Card>
      <Card title={t('lr.federal')}><p className="small">{t('lr.federalText')}</p><p className="note">VBGF SR 923.01 (fedlex.admin.ch, Stand 1.1.2021)</p></Card>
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
        {app.region?.station && <SourceLine name={`MeteoSwiss SwissMetNet ${app.region.station.abbr} (${app.region.station.name})`} {...app.obs} />}
        {app.region?.waterModel && <SourceLine name={`Eawag Alplakes${app.lake.data ? (app.lake.data.model === '3d' ? ' 3D' : ' Simstrat 1D') : ''}`} {...app.lake} />}
        {app.region?.level && <SourceLine name={`BAFU (LINDAS) · ${app.region.level.name}`} {...app.level} />}
        <p className="small muted">open-meteo.com (CC BY 4.0) · Quelle: MeteoSchweiz · Eawag Alplakes · © swisstopo (swissBATHY3D 2014) · opendata.ch</p>
      </Card>
      <Card title={t('hl.title')}><HealthCard /></Card>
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
