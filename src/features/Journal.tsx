import type { Draft } from './Community';
import { badges, records } from '../lib/badges';
import { MonthTasks, MyPatterns, ShareCatchImage } from '../components/Personal';
import type { TKey } from '../i18n/tr';
import { useEffect, useMemo, useState } from 'react';
import { useApp } from '../hooks/useData';
import { useI18n } from '../i18n';
import { Card, fmt } from '../components/ui';
import { listCatches, putCatch, deleteCatch, compressPhoto, stats, fishCount, catchesCsv, NO_CATCH, LURE_COLORS, type Catch } from '../services/journal';
import { listRods, addRod, removeRod, type Rod } from '../services/rods';
import { SPECIES, speciesInLake } from '../fishing/species';
import { baitOf } from '../lib/baits';
import RodPicker, { RodFits } from '../components/RodPicker';
import GearArt from '../components/GearArt';
import { dirKey } from '../lib/ratings';
import { fmtLong, fmtDay, fmtTime, zurichDateKey } from '../lib/time';
import { spNameKey } from '../components/day';
import { zurichParts } from '../lib/time';
import { FishPhoto, useFishCredits } from '../components/fishPhoto';
import { IcCamera, IcClose, IcPlus, IcChevron, IcPin } from '../components/icons';

const OTHER = 'Diğer';
const photoId = (rule: string) => SPECIES.find((s) => s.rule === rule)?.id ?? rule;

/** Weather of the forecast hour closest to ts (within 2 h), else nulls. */
function weatherAt(app: ReturnType<typeof useApp>, ts: number) {
  const f = app.forecast.data;
  const idx = f ? f.times.reduce((bi, x, i) => (Math.abs(x - ts) < Math.abs(f.times[bi] - ts) ? i : bi), 0) : -1;
  const h = f && idx >= 0 && Math.abs(f.times[idx] - ts) < 2 * 3600e3 ? f.hours[idx] : null;
  return { wind: h?.windSpeed ?? null, windDir: h?.windDir ?? null, airTemp: h?.temperature ?? null, pressure: h?.pressure ?? null, waterTemp: app.waterTempAt(ts) };
}

/** Local datetime-local value for a timestamp (device time zone). */
const toLocalInput = (ms: number) => { const d = new Date(ms); return new Date(ms - d.getTimezoneOffset() * 60e3).toISOString().slice(0, 16); };

function usePhotoUrl(b?: Blob | null) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!b) { setUrl(null); return; }
    const u = URL.createObjectURL(b);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [b]);
  return url;
}

/** Cantonal apps for patents and the official catch report (read on zh.ch / sg.ch, 06.11.2026). */
const OFFICIAL_APPS = [
  { c: 'SG', name: 'Fischen SG', url: 'https://www.sg.ch/umwelt-natur/jagd-fischerei/fischerei/fischen-sg.html' },
  { c: 'ZH', name: 'eFJ2', url: 'https://www.zh.ch/de/umwelt-tiere/tiere/fischerei/efj2-app.html' },
];

export default function Journal({ onShare }: { onShare?: (d: Draft) => void } = {}) {
  const app = useApp();
  const { t } = useI18n();
  const credits = useFishCredits();
  const [list, setList] = useState<Catch[]>([]);
  const [rods, setRods] = useState<Rod[]>(listRods);
  const [err, setErr] = useState('');
  const [view, setView] = useState<'gecmis' | 'istatistik'>('gecmis');
  const [filter, setFilter] = useState('');
  const [edit, setEdit] = useState<Catch | null>(null);
  const [toast, setToast] = useState<{ msg: string; c?: Catch } | null>(null);
  const [blankOpen, setBlankOpen] = useState(false);
  const reload = () => { app.reloadCatches(); return listCatches().then(setList).catch((e) => setErr(String(e))); };
  useEffect(() => { reload(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const lake = app.lakeInfo?.id;
  const officialApps = OFFICIAL_APPS.filter((o) => app.lakeInfo?.cantons.includes(o.c));
  const quick = useMemo(() => { const l = speciesInLake(lake ?? null).list.filter((s) => s.status !== 'listed'); return (l.length ? l : SPECIES).slice(0, 8); }, [lake]);
  const spotName = app.spot.builtin ? t('spot.main') : app.spot.name;

  const blank = (species: string): Catch => {
    const now = Date.now();
    return { id: crypto.randomUUID(), t: now, species, count: 1, lengthCm: null, weightG: null, technique: '', bait: '', note: '',
      spotId: app.spot.id, spotName, lat: app.spot.lat, lng: app.spot.lng, ...weatherAt(app, now), photo: null, rod: rods.length === 1 ? rods[0].id : null };
  };

  const quickSave = async (species: string) => {
    try {
      const c = blank(species);
      await putCatch(c);
      navigator.vibrate?.(25);
      await reload();
      setToast({ msg: t('jr.added', { species: t(spNameKey(species)) }), c });
      setTimeout(() => setToast((x) => (x?.c?.id === c.id ? null : x)), 6000);
    } catch (e) { setErr(t('j.saveFail', { e: e instanceof Error ? e.message : String(e) })); }
  };

  const saveBlank = async (hours: number) => {
    try {
      const c = { ...blank(NO_CATCH), count: 0, hours, rod: null };
      await putCatch(c);
      setBlankOpen(false);
      await reload();
      setToast({ msg: t('jr.blankSaved', { h: hours }), c });
      setTimeout(() => setToast((x) => (x?.c?.id === c.id ? null : x)), 6000);
    } catch (e) { setErr(t('j.saveFail', { e: e instanceof Error ? e.message : String(e) })); }
  };

  // full backup incl. photos (e.g. before re-adding the app to the home screen, which on iPhone starts with empty storage)
  const toData = (b: Blob) => new Promise<string>((res) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = () => res(''); r.readAsDataURL(b); });
  const exportJ = async () => {
    const rows = await Promise.all(list.map(async ({ photo, ...r }) => ({ ...r, photo: photo ? await toData(photo) : undefined })));
    const blob = new Blob([JSON.stringify({ app: 'bisszyt', v: 2, catches: rows }, null, 1)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `bisszyt-fangbuch-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
  };
  // the same list as a table (no photos) for Excel / Numbers, e.g. to fill in the canton's catch statistics
  const exportCsv = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([catchesCsv(list, zurichParts, (sp) => t(spNameKey(sp)))], { type: 'text/csv;charset=utf-8' }));
    a.download = `bisszyt-fangbuch-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };
  const importJ = async (f?: File) => {
    if (!f) return;
    try {
      const j = JSON.parse(await f.text()) as { catches?: (Catch & { photo?: string | Blob })[] } | (Catch & { photo?: string })[];
      const rows = Array.isArray(j) ? j : j.catches ?? [];
      const have = new Set(list.map((c) => c.id));
      let n = 0;
      for (const r of rows) {
        if (!r || typeof r.id !== 'string' || typeof r.t !== 'number' || typeof r.species !== 'string' || have.has(r.id)) continue;
        const photo = typeof r.photo === 'string' && r.photo.startsWith('data:image/') ? await (await fetch(r.photo)).blob().catch(() => undefined) : undefined;
        await putCatch({ ...r, photo } as Catch); n++;
      }
      await reload();
      setToast({ msg: t('j.imported', { n }) });
      setTimeout(() => setToast(null), 4000);
    } catch { setErr(t('j.importFail')); }
  };

  const [place, setPlace] = useState('');
  // "where did I catch what": every place of the diary with its fish count and the species caught there
  const places = useMemo(() => {
    const m = new Map<string, { name: string; n: number; sp: Map<string, number> }>();
    for (const c of list) {
      if (c.species === NO_CATCH) continue;
      const x = m.get(c.spotName) ?? { name: c.spotName, n: 0, sp: new Map<string, number>() };
      x.n += fishCount(c); x.sp.set(c.species, (x.sp.get(c.species) ?? 0) + fishCount(c)); m.set(c.spotName, x);
    }
    return [...m.values()].sort((a, b) => b.n - a.n);
  }, [list]);
  const shown = list.filter((c) => (!filter || c.species === filter) && (!place || c.spotName === place));
  const st = stats(shown, zurichDateKey);
  const year = String(new Date().getFullYear());
  const rodName = (id?: string | null) => rods.find((r) => r.id === id)?.name;
  const byRod = rods.map((r) => ({ r, n: shown.filter((c) => c.rod === r.id)
    .reduce((a, c) => a + fishCount(c), 0) })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n);

  return (
    <>
      {err && <p className="alert alert-dikkat small">{err}</p>}

      <section className="jr-quick">
        <div className="jr-qh"><b>{t('jr.quick')}</b><span>{spotName}</span></div>
        <div className="jr-qgrid">
          {quick.map((s) => (
            <button key={s.id} onClick={() => quickSave(s.rule)}>
              <FishPhoto id={s.id} credits={credits} className="xs" />
              <span>{t(spNameKey(s.rule))}</span>
            </button>
          ))}
          <button onClick={() => setEdit(blank('Egli'))}><span className="jr-plus"><IcPlus size={16} /></span><span>{t('j.new')}</span></button>
        </div>
        {!blankOpen
          ? <button className="jr-blank" onClick={() => setBlankOpen(true)}>{t('jr.blank')}</button>
          : <div className="jr-blank-h"><span>{t('jr.blankHours')}</span>{[1, 2, 3, 4, 6, 8].map((h) => <button key={h} onClick={() => saveBlank(h)}>{h}</button>)}</div>}
        <p className="pn-legend">{t('jr.quickHint')} {t('jr.blankWhy')}</p>
        <p className="pn-legend jr-official">{t('jr.official')}
          {officialApps.map((o) => <span key={o.c}> <a href={o.url} target="_blank" rel="noreferrer">{t('jr.officialApp')} {o.c}: {o.name}</a></span>)}
        </p>
      </section>


      {places.length > 0 && (
        <section className="jr-places" aria-label={t('jr.places')}>
          <h3 className="jr-ph">{t('jr.places')}</h3>
          <div className="jr-prow">
            {places.map((x) => (
              <button key={x.name} className={place === x.name ? 'on' : ''} onClick={() => setPlace(place === x.name ? '' : x.name)} aria-pressed={place === x.name}>
                <span className="jr-pn"><IcPin size={15} /><b>{x.name}</b></span>
                <span className="jr-pc">{t(x.n === 1 ? 'jr.fish1' : 'jr.fishN', { n: x.n })}</span>
                <span className="jr-pf">{[...x.sp].sort((u, v) => v[1] - u[1]).slice(0, 3).map(([sp]) => <FishPhoto key={sp} id={sp} credits={credits} className="xs" />)}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {list.length > 0 && (
        <>
          <div className="seg">
            <button className={view === 'gecmis' ? 'on' : ''} onClick={() => setView('gecmis')}>{t('j.history')}</button>
            <button className={view === 'istatistik' ? 'on' : ''} onClick={() => setView('istatistik')}>{t('j.stats')}</button>
          </div>
          <div className="chips">
            <button className={!filter ? 'on' : ''} onClick={() => setFilter('')}>{t('j.all')}</button>
            {[...new Set(list.filter((c) => c.species !== NO_CATCH).map((c) => c.species))].map((s) => <button key={s} className={filter === s ? 'on' : ''} onClick={() => setFilter(s)}>{t(spNameKey(s))}</button>)}
          </div>
        </>
      )}

      {view === 'istatistik' && list.length > 0 && (
        <>
          <div className="grid3">
            <div className="kpi"><b>{st.total}</b><span>{t('j.total')}</span></div>
            <div className="kpi"><b>{st.sessions}</b><span>{t('j.days')}</span></div>
            <div className="kpi"><b>{st.byMonth.filter((m) => m.month.startsWith(year)).reduce((a, m) => a + m.count, 0)}</b><span>{year}</span></div>
          </div>
          <Card title={t('j.bySpecies')}>
            {st.bySpecies.map((s) => <div key={s.species} className="row line"><span className="jr-sp"><FishPhoto id={photoId(s.species)} credits={credits} className="xs" />{t(spNameKey(s.species))}</span><span><b>{s.count}</b>{s.maxLen ? <span className="muted"> · {t('j.biggestLen', { cm: s.maxLen })}</span> : null}</span></div>)}
          </Card>
          {byRod.length > 0 && (
            <Card title={t('jr.byRod')}>
              {byRod.map((x) => <div key={x.r.id} className="row line"><span>{x.r.name}</span><b>{x.n}</b></div>)}
            </Card>
          )}
          {st.byMonth.length > 0 && (
            <Card title={t('j.byMonth')}>
              {st.byMonth.map((m) => { const max = Math.max(...st.byMonth.map((x) => x.count)); return <div key={m.month} className="mrow"><span>{m.month}</span><i style={{ width: `${(m.count / max) * 100}%` }} /><b>{m.count}</b></div>; })}
            </Card>
          )}
          <Achievements list={list} />
          {st.biggest && <Card title={t('j.biggest')}><div className="small">{t(spNameKey(st.biggest.species))} · {st.biggest.lengthCm} cm · {fmtLong(st.biggest.t)} · {st.biggest.spotName}</div></Card>}
          <button className="btn-ghost" onClick={() => void exportJ()}>{t('j.export')}</button>
          <button className="btn-ghost" onClick={exportCsv}>{t('j.csv')}</button>
          <label className="btn-ghost">{t('j.import')}<input type="file" accept="application/json,.json" hidden onChange={(e) => { void importJ(e.target.files?.[0]); e.target.value = ''; }} /></label>
        </>
      )}

      {view === 'gecmis' && st.byDay.map((d) => (
        <section key={d.date} className="jr-day">
          <div className="jr-dh"><b>{fmtDay(Date.parse(d.date + 'T12:00:00Z'))}</b><span>{d.count ? t('j.fish', { n: d.count }) : t('jr.noFish')} · {[...new Set(d.items.map((c) => c.spotName))].join(', ')}</span></div>
          {d.items.map((c) => <CatchRow key={c.id} c={c} rod={rodName(c.rod)} credits={credits} onOpen={() => setEdit(c)} />)}
        </section>
      ))}
      {!list.length && <p className="muted small">{t('jr.empty')}</p>}
      {/* new phone or app re-added to the home screen: the backup can be loaded even when the Fangbuch is empty */}
      {!list.length && <label className="btn-ghost jr-restore">{t('j.import')}<input type="file" accept="application/json,.json" hidden onChange={(e) => { void importJ(e.target.files?.[0]); e.target.value = ''; }} /></label>}

      <MyRods rods={rods} onChange={() => setRods(listRods())} />
      <p className="note">{t('j.autoNote')}</p>

      {toast && (
        <div className="toast jr-toast" role="status">
          <span>{toast.msg}</span>
          {toast.c && <button onClick={() => { setEdit(toast.c!); setToast(null); }}>{t('jr.details')}</button>}
        </div>
      )}
      <MonthTasks />
      {edit && <Editor c={edit} isNew={!list.some((x) => x.id === edit.id)} rods={rods} onRods={() => setRods(listRods())} onClose={() => setEdit(null)} onSaved={async () => { setEdit(null); await reload(); }} onShare={onShare ? (d) => { setEdit(null); onShare(d); } : undefined} />}
    </>
  );
}

function CatchRow({ c, rod, credits, onOpen }: { c: Catch; rod?: string; credits: ReturnType<typeof useFishCredits>; onOpen: () => void }) {
  const { t } = useI18n();
  const url = usePhotoUrl(c.photo);
  if (c.species === NO_CATCH) return (
    <button className="jr-row" onClick={onOpen}>
      <span className="jr-img ph jr-none">0</span>
      <span className="jr-txt">
        <b>{t('jr.noFish')}{c.hours ? <em> · {t('jr.hours', { h: c.hours })}</em> : null}</b>
        <span>{fmtTime(c.t)} · {t('q.wind')} {fmt(c.wind, 0)} {t('u.kmh')}{c.windDir != null && (c.wind ?? 0) >= 4 ? ` ${t(dirKey(c.windDir))}` : ''} · {t('q.water')} {fmt(c.waterTemp, 1)}°</span>
        {c.note && <span className="jr-sub">{c.note}</span>}
      </span>
      <IcChevron size={16} className="muted" />
    </button>
  );
  const size = [c.lengthCm ? `${c.lengthCm} cm` : null, c.weightG ? `${c.weightG} g` : null].filter(Boolean).join(' · ');
  return (
    <button className="jr-row" onClick={onOpen}>
      {url ? <img src={url} alt="" className="jr-img" /> : <span className="jr-img ph"><FishPhoto id={photoId(c.species)} credits={credits} /></span>}
      <span className="jr-txt">
        <b>{c.count > 1 ? `${c.count}× ` : ''}{t(spNameKey(c.species))}{size && <em> {size}</em>}</b>
        <span>{fmtTime(c.t)} · {t('q.wind')} {fmt(c.wind, 0)} {t('u.kmh')}{c.windDir != null && (c.wind ?? 0) >= 4 ? ` ${t(dirKey(c.windDir))}` : ''} · {t('q.water')} {fmt(c.waterTemp, 1)}°</span>
        {(rod || c.technique || c.bait || c.color || c.depthM != null || c.note) && <span className="jr-sub">{[rod, c.technique, c.bait, c.color ? t(`col.${c.color}` as TKey) : null, c.depthM != null ? t('jr.depthV', { m: c.depthM }) : null, c.note].filter(Boolean).join(' · ')}</span>}
      </span>
      <IcChevron size={16} className="muted" />
    </button>
  );
}

function Editor({ c, isNew, rods, onRods, onClose, onSaved, onShare }: { c: Catch; isNew: boolean; rods: Rod[]; onRods: () => void; onClose: () => void; onSaved: () => void; onShare?: (d: Draft) => void }) {
  const app = useApp();
  const { t } = useI18n();
  const [f, setF] = useState({
    species: c.species, count: String(c.count || 1), lengthCm: c.lengthCm != null ? String(c.lengthCm) : '', weightG: c.weightG != null ? String(c.weightG) : '',
    technique: c.technique, bait: c.bait, note: c.note, when: toLocalInput(c.t), rod: c.rod ?? '',
    color: c.color ?? '', depthM: c.depthM != null ? String(c.depthM) : '',
  });
  const [photo, setPhoto] = useState<Blob | null>(c.photo ?? null);
  const [newRod, setNewRod] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [err, setErr] = useState('');
  const url = usePhotoUrl(photo);
  const lake = app.lakeInfo?.id;
  const inLake = speciesInLake(lake ?? null).list;
  const opts = [...(inLake.length ? inLake : SPECIES).map((s) => s.rule), OTHER, NO_CATCH];
  if (!opts.includes(f.species)) opts.unshift(f.species);
  const num = (s: string) => { const n = Number(s.replace(',', '.')); return s.trim() && Number.isFinite(n) && n > 0 ? n : null; };

  const save = async () => {
    try {
      const ts = f.when && f.when !== toLocalInput(c.t) ? new Date(f.when).getTime() : c.t; // keep exact time unless the user changed it
      const wx = Math.abs(ts - c.t) > 15 * 60e3 ? weatherAt(app, ts) : {};
      let rod = f.rod || null;
      if (newRod?.trim()) { const r = addRod(newRod); if (r) { rod = r.id; onRods(); } }
      await putCatch({ ...c, ...wx, t: ts, species: f.species, count: f.species === NO_CATCH ? 0 : Math.max(1, Math.round(num(f.count) ?? 1)), lengthCm: num(f.lengthCm), weightG: num(f.weightG),
        technique: f.technique.trim(), bait: f.bait.trim(), note: f.note.trim(), rod, photo,
        color: f.color || null, depthM: (() => { const d = Number(f.depthM.replace(',', '.')); return f.depthM.trim() && Number.isFinite(d) && d >= 0 && d <= 300 ? d : null; })() });
      navigator.vibrate?.(15);
      onSaved();
    } catch (e) { setErr(t('j.saveFail', { e: e instanceof Error ? e.message : String(e) })); }
  };
  const onPhoto = async (file?: File) => { if (!file) return; try { setPhoto(await compressPhoto(file)); } catch (e) { setErr(String(e)); } };

  return (
    <div className="sheet-bg" onClick={onClose}>
      <div className="sheet jr-ed" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={isNew ? t('j.new') : t('jr.edit')}>
        <div className="jr-edh"><h2>{isNew ? t('j.new') : t('jr.edit')}</h2><button className="icon-btn" onClick={onClose} aria-label={t('j.cancel')}><IcClose size={18} /></button></div>
        {err && <p className="alert alert-dikkat small">{err}</p>}
        <label className="photo">
          {url ? <img src={url} alt="" /> : <span><IcCamera size={18} /> {t('j.photo')}</span>}
          <input type="file" accept="image/*" onChange={(e) => onPhoto(e.target.files?.[0])} hidden />
        </label>
        {url && <button className="btn-ghost small" onClick={() => setPhoto(null)}>{t('jr.photoRemove')}</button>}
        <div className="form">
          <div className="jr-spsel">{opts.map((s) => <button key={s} className={f.species === s ? 'on' : ''} onClick={() => setF({ ...f, species: s })}>{s === NO_CATCH ? t('jr.noFish') : t(spNameKey(s))}</button>)}</div>
          {f.species !== NO_CATCH && <div className="grid3">
            <label className="fld"><span>{t('j.count')}</span><input inputMode="numeric" value={f.count} onChange={(e) => setF({ ...f, count: e.target.value })} /></label>
            <label className="fld"><span>{t('j.length')}</span><input inputMode="decimal" value={f.lengthCm} onChange={(e) => setF({ ...f, lengthCm: e.target.value })} /></label>
            <label className="fld"><span>{t('j.weight')}</span><input inputMode="numeric" value={f.weightG} onChange={(e) => setF({ ...f, weightG: e.target.value })} /></label>
          </div>}
          <label className="fld"><span>{t('jr.rod')}</span>
            {newRod == null ? (
              <select value={f.rod} onChange={(e) => (e.target.value === '+' ? setNewRod('') : setF({ ...f, rod: e.target.value }))}>
                <option value="">{t('jr.rodNone')}</option>
                {rods.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                <option value="+">+ {t('jr.rodAdd')}</option>
              </select>
            ) : <input autoFocus placeholder={t('jr.rodName')} value={newRod} onChange={(e) => setNewRod(e.target.value)} />}
          </label>
          <label className="fld"><span>{t('j.technique')}</span><input value={f.technique} onChange={(e) => setF({ ...f, technique: e.target.value })} /></label>
          <label className="fld"><span>{t('j.bait')}</span><input value={f.bait} placeholder={t('jr.baitPh')} onChange={(e) => setF({ ...f, bait: e.target.value })} /></label>
          {f.species !== NO_CATCH && <div className="fld"><span>{t('jr.color')}</span>
            <div className="jr-colors">{LURE_COLORS.map((k) => <button key={k} type="button" className={`col-${k} ${f.color === k ? 'on' : ''}`} onClick={() => setF({ ...f, color: f.color === k ? '' : k })}><i />{t(`col.${k}` as TKey)}</button>)}</div>
          </div>}
          {f.species !== NO_CATCH && <label className="fld"><span>{t('jr.depth')}</span><input inputMode="decimal" placeholder={t('jr.depthPh')} value={f.depthM} onChange={(e) => setF({ ...f, depthM: e.target.value })} /></label>}
          <label className="fld"><span>{t('j.note')}</span><input value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></label>
          <label className="fld"><span>{t('j.when')}</span><input type="datetime-local" value={f.when} onChange={(e) => setF({ ...f, when: e.target.value })} /></label>
          <p className="small muted">{c.spotName}</p>
          <button className="btn" onClick={save}>{isNew ? t('j.save') : t('jr.save')}</button>
          {!isNew && c.species !== NO_CATCH && <ShareCatchImage c={c} />}
          {!isNew && c.photo && c.species !== NO_CATCH && onShare && (
            <button className="btn-ghost" onClick={() => onShare({ photo: c.photo!, species: c.species, caughtOn: new Date(c.t).toISOString().slice(0, 10), place: c.spotName, lengthCm: c.lengthCm, bait: baitOf(c.bait, c.technique), cond: Object.fromEntries(Object.entries({ water: c.waterTemp, air: c.airTemp, wind: c.wind, dir: c.windDir, pressure: c.pressure }).filter(([, v]) => typeof v === 'number')) })}>{t('jr.shareCommunity')}</button>
          )}
          {!isNew && (confirm
            ? <div className="row"><button className="btn-ghost danger" onClick={async () => { await deleteCatch(c.id); onSaved(); }}>{t('j.confirm')}</button><button className="btn-ghost" onClick={() => setConfirm(false)}>{t('j.cancel')}</button></div>
            : <button className="btn-ghost danger" onClick={() => setConfirm(true)}>{t('j.delete')}</button>)}
        </div>
      </div>
    </div>
  );
}

export function MyRods({ rods, onChange }: { rods: Rod[]; onChange: () => void }) {
  const { t } = useI18n();
  const [adding, setAdding] = useState(rods.length === 0);
  return (
    <section className="jr-rods">
      {rods.map((r) => (
        <div key={r.id} className="rod-card">
          <div className="rod-h">
            <GearArt kind="rod" size={44} />
            <span className="rod-t"><b>{r.name}</b><small>{[r.lengthCm ? `${(r.lengthCm / 100).toFixed(2)} m` : '', r.castMinG != null && r.castMaxG != null ? `${r.castMinG}–${r.castMaxG} g` : ''].filter(Boolean).join(' · ')}</small></span>
            <button className="icon-btn" onClick={() => { removeRod(r.id); onChange(); }} aria-label={t('j.delete')}><IcClose size={14} /></button>
          </div>
          <small className="rod-fl">{t('rp.fits')}</small>
          <RodFits rod={r} />
        </div>
      ))}
      {adding ? <RodPicker onAdded={() => { onChange(); setAdding(false); }} /> : <button className="btn-ghost" onClick={() => setAdding(true)}>+ {t('jr.rodAdd')}</button>}
    </section>
  );
}

/** Personal records, badges and own patterns — only from this phone's Fangbuch. */
function Achievements({ list }: { list: Catch[] }) {
  const { t } = useI18n();
  const bs = badges(list);
  const rec = records(list);
  const got = bs.filter((b) => b.got).length;
  const [all, setAll] = useState(false);
  // earned first, then the three closest to being earned — the rest one tap away
  const next = bs.filter((b) => !b.got).sort((x, y) => y.progress[0] / y.progress[1] - x.progress[0] / x.progress[1]).slice(0, 3);
  const shownBadges = all ? bs : [...bs.filter((b) => b.got), ...next];
  return (
    <>
      {rec.length > 0 && (
        <Card title={t('bd.records')}>
          {rec.map((c) => <div key={c.species} className="row line"><span>{t(spNameKey(c.species))}</span><span><b>{c.lengthCm} cm</b> <span className="muted small">{fmtDay(c.t)}</span></span></div>)}
        </Card>
      )}
      <Card title={t('bd.title', { n: got, all: bs.length })}>
        <ul className="bd-grid">
          {shownBadges.map((b) => (
            <li key={b.id} className={b.got ? 'on' : ''}>
              <span className="bd-ic" aria-hidden="true">{b.got ? '★' : '☆'}</span>
              <b>{t(`bd.${b.id}` as TKey)}</b>
              <small className="muted">{b.got ? t(`bd.${b.id}.d` as TKey) : `${b.progress[0]}/${b.progress[1]}`}</small>
            </li>
          ))}
        </ul>
        {!all && bs.length > shownBadges.length && <button className="linkbtn" onClick={() => setAll(true)}>{t('bd.all', { n: bs.length })}</button>}
      </Card>
      <MyPatterns list={list} />
    </>
  );
}
