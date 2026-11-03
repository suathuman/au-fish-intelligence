import { useEffect, useState } from 'react';
import { useApp } from '../hooks/useData';
import { listCatches, putCatch, deleteCatch, compressPhoto, stats, type Catch } from '../services/journal';
import { compassShort } from '../lib/wind';
import { RULES } from '../lib/ratings';
import { TEMP_PREF, SPECIES_TR } from '../fishing/engine';
import { pushSupported, isStandalone, currentSub, enablePush, disablePush, savePrefs, testPush, type Prefs } from '../services/push';
import { Card, SourceLine, fmt } from '../components/ui';
import { LEGAL_RULES, FISHING_HOURS, SHORE_RODS_NOTE, PATENT_INFO } from '../fishing/rules';
import { RODS } from '../fishing/tackle';
import { MODELS } from '../services/openmeteo';
import type { VerifyRow } from '../services/verify';
import { fmtLong, fmtDay, fmtTime, zurichDateKey } from '../lib/time';

type Sec = 'gunluk' | 'bildirim' | 'rehber' | 'kurallar' | 'ekipman' | 'guvenilirlik' | 'kaynaklar';
const SECS: { id: Sec; label: string }[] = [
  { id: 'gunluk', label: 'Kayıtlar' }, { id: 'bildirim', label: 'Bildirim' }, { id: 'rehber', label: 'Değerler' }, { id: 'kurallar', label: 'Kurallar' }, { id: 'ekipman', label: 'Ekipman' },
  { id: 'guvenilirlik', label: 'Güvenilirlik' }, { id: 'kaynaklar', label: 'Kaynaklar' },
];

export default function More() {
  const [s, setS] = useState<Sec>('gunluk');
  return (
    <div className="stack">
      <div className="chips">{SECS.map((x) => <button key={x.id} className={s === x.id ? 'on' : ''} onClick={() => setS(x.id)}>{x.label}</button>)}</div>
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

function Journal() {
  const app = useApp();
  const [list, setList] = useState<Catch[]>([]);
  const [err, setErr] = useState('');
  const [view, setView] = useState<'yeni' | 'gecmis' | 'istatistik'>('yeni');
  const [photo, setPhoto] = useState<Blob | null>(null);
  const [form, setForm] = useState({ species: 'Egli', count: '1', lengthCm: '', weightG: '', technique: '', bait: '', note: '', released: true, when: '' });
  const [filter, setFilter] = useState('');
  const reload = () => { app.reloadCatches(); return listCatches().then(setList).catch((e) => setErr(String(e))); };
  useEffect(() => { reload(); }, []);

  const add = async () => {
    try {
      const t = form.when ? new Date(form.when).getTime() : Date.now();
      const f = app.forecast.data;
      const idx = f ? f.times.reduce((bi, x, i) => (Math.abs(x - t) < Math.abs(f.times[bi] - t) ? i : bi), 0) : -1;
      const h = f && idx >= 0 && Math.abs(f.times[idx] - t) < 2 * 3600e3 ? f.hours[idx] : null;
      await putCatch({
        id: crypto.randomUUID(), t, species: form.species, count: Math.max(1, Number(form.count) || 1),
        lengthCm: form.lengthCm ? Number(form.lengthCm.replace(',', '.')) : null, weightG: form.weightG ? Number(form.weightG) : null,
        technique: form.technique, bait: form.bait, note: form.note, released: form.released,
        spotId: app.spot.id, spotName: app.spot.name, lat: app.spot.lat, lng: app.spot.lng,
        wind: h?.windSpeed ?? null, windDir: h?.windDir ?? null, airTemp: h?.temperature ?? null, waterTemp: app.waterTempAt(t), pressure: h?.pressure ?? null,
        photo,
      });
      setForm({ ...form, lengthCm: '', weightG: '', note: '', count: '1', when: '' });
      setPhoto(null);
      setErr('');
      await reload();
      setView('gecmis');
    } catch (e) { setErr(`Kaydedilemedi: ${e instanceof Error ? e.message : e}`); }
  };
  const onPhoto = async (file?: File) => {
    if (!file) return;
    try { setPhoto(await compressPhoto(file)); } catch (e) { setErr(String(e)); }
  };
  const exportJ = () => {
    const blob = new Blob([JSON.stringify(list.map(({ photo: _p, ...r }) => r), null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `aufish-kayitlar-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
  };
  const st = stats(filter ? list.filter((c) => c.species === filter) : list, zurichDateKey);
  const thisYear = String(new Date().getFullYear());

  return (
    <>
      <div className="seg">
        <button className={view === 'yeni' ? 'on' : ''} onClick={() => setView('yeni')}>＋ Yeni</button>
        <button className={view === 'gecmis' ? 'on' : ''} onClick={() => setView('gecmis')}>Geçmiş</button>
        <button className={view === 'istatistik' ? 'on' : ''} onClick={() => setView('istatistik')}>İstatistik</button>
      </div>
      {err && <p className="alert alert-dikkat small">{err}</p>}

      {view === 'yeni' && (
        <Card title={`Yeni kayıt · ${app.spot.name}`}>
          <div className="form">
            <div className="grid2">
              <select value={form.species} onChange={(e) => setForm({ ...form, species: e.target.value })}>{LEGAL_RULES.map((r) => <option key={r.species}>{r.species}</option>)}<option>Diğer</option></select>
              <input inputMode="numeric" placeholder="Adet" value={form.count} onChange={(e) => setForm({ ...form, count: e.target.value })} />
              <input inputMode="decimal" placeholder="Boy (cm)" value={form.lengthCm} onChange={(e) => setForm({ ...form, lengthCm: e.target.value })} />
              <input inputMode="numeric" placeholder="Ağırlık (g)" value={form.weightG} onChange={(e) => setForm({ ...form, weightG: e.target.value })} />
            </div>
            <input placeholder="Teknik (dropshot, jig…)" value={form.technique} onChange={(e) => setForm({ ...form, technique: e.target.value })} />
            <input placeholder="Yem / renk / ağırlık" value={form.bait} onChange={(e) => setForm({ ...form, bait: e.target.value })} />
            <input placeholder="Not" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
            <label className="small muted">Zaman (boş = şimdi)<input type="datetime-local" value={form.when} onChange={(e) => setForm({ ...form, when: e.target.value })} /></label>
            <label className="photo">
              {photo ? <img src={URL.createObjectURL(photo)} alt="" /> : <span>📷 Fotoğraf ekle</span>}
              <input type="file" accept="image/*" onChange={(e) => onPhoto(e.target.files?.[0])} hidden />
            </label>
            <label className="row"><span>Geri bırakıldı</span><input type="checkbox" checked={form.released} onChange={(e) => setForm({ ...form, released: e.target.checked })} /></label>
            <button className="btn" onClick={add}>Kaydet</button>
          </div>
          <p className="note">Hava, rüzgar, basınç ve su sıcaklığı o saatin tahmin/model değerinden otomatik eklenir. Her şey sadece bu cihazda saklanır.</p>
        </Card>
      )}

      {view !== 'yeni' && (
        <div className="chips">
          <button className={!filter ? 'on' : ''} onClick={() => setFilter('')}>Hepsi</button>
          {[...new Set(list.map((c) => c.species))].map((s) => <button key={s} className={filter === s ? 'on' : ''} onClick={() => setFilter(s)}>{s}</button>)}
        </div>
      )}

      {view === 'istatistik' && (
        <>
          <div className="grid3">
            <div className="kpi"><b>{st.total}</b><span>toplam balık</span></div>
            <div className="kpi"><b>{st.sessions}</b><span>gün</span></div>
            <div className="kpi"><b>{st.byMonth.filter((m) => m.month.startsWith(thisYear)).reduce((a, m) => a + m.count, 0)}</b><span>{thisYear}</span></div>
          </div>
          <Card title="Türe göre">
            {st.bySpecies.map((s) => <div key={s.species} className="row"><span>{s.species}</span><span><b>{s.count}</b>{s.maxLen ? ` · en büyük ${s.maxLen} cm` : ''}</span></div>)}
            {!st.bySpecies.length && <p className="muted">Kayıt yok.</p>}
          </Card>
          <Card title="Aya göre">
            {st.byMonth.map((m) => {
              const max = Math.max(...st.byMonth.map((x) => x.count));
              return <div key={m.month} className="mrow"><span>{m.month}</span><i style={{ width: `${(m.count / max) * 100}%` }} /><b>{m.count}</b></div>;
            })}
          </Card>
          {st.biggest && <Card title="En büyük balık"><div className="small">{st.biggest.species} · {st.biggest.lengthCm} cm · {fmtLong(st.biggest.t)} · {st.biggest.spotName}</div></Card>}
          <button className="btn-ghost" onClick={exportJ}>Dışa aktar (JSON)</button>
        </>
      )}

      {view === 'gecmis' && st.byDay.map((d) => (
        <Card key={d.date} title={fmtDay(Date.parse(d.date + 'T12:00:00Z'))} right={<span className="pill">{d.count} balık</span>}>
          {d.items.map((e) => <CatchRow key={e.id} c={e} onDelete={async () => { await deleteCatch(e.id); reload(); }} />)}
        </Card>
      ))}
      {view === 'gecmis' && !st.byDay.length && <p className="muted">Henüz kayıt yok.</p>}
    </>
  );
}

function CatchRow({ c, onDelete }: { c: Catch; onDelete: () => void }) {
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
        <div className="row"><b>{c.count > 1 ? `${c.count}× ` : ''}{c.species}{c.lengthCm ? ` · ${c.lengthCm} cm` : ''}{c.weightG ? ` · ${c.weightG} g` : ''}</b>
          {confirm ? <span><button className="btn-ghost small danger" onClick={onDelete}>Evet sil</button> <button className="btn-ghost small" onClick={() => setConfirm(false)}>Vazgeç</button></span>
            : <button className="btn-ghost small" onClick={() => setConfirm(true)}>Sil</button>}
        </div>
        <div className="small muted">{fmtTime(c.t)} · {c.spotName} · rüzgar {fmt(c.wind, 0)} km/s {c.windDir != null ? compassShort(c.windDir) : ''} · su {fmt(c.waterTemp, 1, '°')} {c.released ? '· bırakıldı' : ''}</div>
        {(c.technique || c.bait || c.note) && <div className="small">{[c.technique, c.bait, c.note].filter(Boolean).join(' · ')}</div>}
      </div>
    </div>
  );
}

function Rules() {
  return (
    <>
      <Card title="Zürichsee kuralları (Ocak 2026)">
        <div className="table">
          <div className="tr th r4"><span>Tür</span><span>Min. boy</span><span>Yasak dönem</span><span>Günlük</span></div>
          {LEGAL_RULES.map((r) => (
            <div key={r.species} className="tr r4">
              <span>{r.species}</span>
              <span>{r.protectedAllYear ? 'Korumalı' : r.minSizeCm ? `${r.minSizeCm} cm` : 'yok'}</span>
              <span>{r.protectedAllYear ? 'tüm yıl' : r.closed ? `${r.closed.from.split('-').reverse().join('.')}–${r.closed.to.split('-').reverse().join('.')}` : 'yok'}</span>
              <span>{r.protectedAllYear ? '0' : r.dailyLimit ?? 'sınırsız'}</span>
            </div>
          ))}
        </div>
        <p className="note">Kaynak: Kanton Zürich, Merkblatt Fischerei Zürichsee (Stand Januar 2026). Değişiklik olabilir; resmi metin bağlayıcıdır.</p>
      </Card>
      <Card title="Doğrulanmamış (nicht verifiziert)">
        <p className="small">⚠ {FISHING_HOURS.note} Yaz {FISHING_HOURS.summer.from}–{FISHING_HOURS.summer.to}, kış {FISHING_HOURS.winter.from}–{FISHING_HOURS.winter.to}.</p>
        <p className="small">⚠ {SHORE_RODS_NOTE.text}</p>
      </Card>
      <Card title="Patent">
        {PATENT_INFO.items.map((x) => <p key={x} className="small">• {x}</p>)}
        <p className="note">{PATENT_INFO.source}</p>
      </Card>
      <Card title="Güvenlik">
        <p className="small">• Gök gürültüsünde karbon oltayla kıyıda durma.</p>
        <p className="small">• Islak taş ve iskelede kaymaz ayakkabı; soğuk suda (&lt; 15 °C) düşme ciddi tehlikedir.</p>
        <p className="small">• Resmi fırtına uyarıları için göl çevresindeki uyarı ışıklarını ve MeteoSwiss’i takip et.</p>
      </Card>
    </>
  );
}

function Tackle() {
  return (
    <>
      {RODS.map((r) => (
        <Card key={r.id} title={r.name}>
          <div className="row"><span>Boy</span><b>{r.lengthM.toFixed(2)} m</b></div>
          <div className="row"><span>Atış ağırlığı</span><b>{r.castMinG}–{r.castMaxG} g</b></div>
          {r.details.map((d) => <p key={d} className="small">• {d}</p>)}
          <p className="small muted">Uygun: {r.bestFor.join(', ')}</p>
        </Card>
      ))}
      <p className="note">Atış aralığının üst sınırını aşma; Hecht için mutlaka tel leader.</p>
    </>
  );
}

function Reliability() {
  const [st, setSt] = useState<{ loading: boolean; err?: string; rows?: VerifyRow[]; snaps?: number; obs?: number }>({ loading: true });
  useEffect(() => {
    fetch('/api/verification').then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((j) => setSt({ loading: false, rows: j.result, snaps: j.snapshots, obs: j.observations }))
      .catch((e) => setSt({ loading: false, err: String(e.message ?? e) }));
  }, []);
  return (
    <Card title="Tahmin doğrulama (WAE’ye karşı)" kind="HISTORICAL">
      {st.loading && <p className="muted">Yükleniyor…</p>}
      {st.err && <p className="muted">Doğrulama verisi alınamadı: {st.err}</p>}
      {st.rows && !st.rows.length && <p className="muted">Henüz yeterli veri yok ({st.snaps} tahmin anlık görüntüsü, {st.obs} gözlem). Saatlik kayıt birikmesi gerekiyor.</p>}
      {st.rows && st.rows.length > 0 && (
        <div className="table">
          <div className="tr th r5"><span>Model</span><span>Süre</span><span>MAE hız</span><span>Bias</span><span>Yön MAE</span></div>
          {st.rows.map((r) => (
            <div key={r.model + r.bucket} className="tr r5">
              <span>{MODELS.find((m) => m.id === r.model)?.label}</span><span>{r.bucket}</span>
              <span>{fmt(r.speed.mae, 1)} <small className="muted">n={r.speed.n}</small></span><span>{fmt(r.speed.bias, 1)}</span><span>{fmt(r.dir.mae, 0, '°')}</span>
            </div>
          ))}
        </div>
      )}
      <p className="note">Hata = tahmin − WAE gözlemi (km/s). Yön hatası dairesel, sakin (&lt; 3.6 km/s) saatler hariç. WAE kara istasyonudur; sonuç limanı birebir temsil etmez.</p>
    </Card>
  );
}

function Sources() {
  const data = useApp();
  return (
    <>
      <Card title="Veri kaynakları">
        <SourceLine name="Open-Meteo (ICON-CH1/CH2, ECMWF IFS)" {...data.forecast} />
        <SourceLine name="MeteoSwiss SwissMetNet WAE" {...data.obs} />
        <SourceLine name="Eawag Alplakes Delft3D" {...data.lake} />
        <p className="small">• Tahmin: open-meteo.com (CC BY 4.0) · MeteoSwiss/ECMWF modelleri</p>
        <p className="small">• Ölçüm: Quelle: MeteoSchweiz (OGD)</p>
        <p className="small">• Göl modeli: Eawag Alplakes</p>
        <SourceLine name="BAFU göl seviyesi (LINDAS)" {...data.level} />
        <p className="small">• Harita & derinlik: © swisstopo (swissBATHY3D 2014)</p>
        <p className="small">• Durak koordinatı: opendata.ch (Halbinsel Au, 8503671)</p>
      </Card>
      <Card title="Etiketler">
        <p className="small">Ölçüm · Tahmin · Model · Hesaplanan · Sezgisel · Geçmiş · Veri yok — her değer kaynağıyla etiketlenir; eksik veri uydurulmaz.</p>
        <p className="note">Sürüm {__APP_VERSION__} · derleme {fmtLong(Date.parse(__BUILD_TIME__))}</p>
      </Card>
    </>
  );
}

function Notify() {
  const [on, setOn] = useState<boolean | null>(null);
  const [prefs, setPrefs] = useState<Prefs>(() => { try { return JSON.parse(localStorage.getItem('aufish:push-prefs') ?? '') as Prefs; } catch { return { storm: true, daily: true }; } });
  const [msg, setMsg] = useState('');
  useEffect(() => { currentSub().then((s) => setOn(!!s)).catch(() => setOn(false)); }, []);
  const store = (p: Prefs) => { setPrefs(p); try { localStorage.setItem('aufish:push-prefs', JSON.stringify(p)); } catch { /* ignore */ } savePrefs(p).catch(() => undefined); };
  const supported = pushSupported();
  const standalone = isStandalone();
  return (
    <Card title="Bildirimler">
      {!standalone && <p className="alert alert-dikkat small">iPhone’da bildirim için önce Safari → Paylaş → <b>Ana Ekrana Ekle</b>, sonra uygulamayı ana ekrandan aç.</p>}
      {!supported && standalone && <p className="muted small">Bu cihaz Web Push desteklemiyor (iOS 16.4+ gerekli).</p>}
      <label className="row line"><span>⚠ Fırtına / tehlikeli hamle uyarısı (12 saat önceden)</span><input type="checkbox" checked={prefs.storm} onChange={(e) => store({ ...prefs, storm: e.target.checked })} /></label>
      <label className="row line"><span>🎣 Her akşam 19:00 “yarının en iyi saati”</span><input type="checkbox" checked={prefs.daily} onChange={(e) => store({ ...prefs, daily: e.target.checked })} /></label>
      <div className="row" style={{ marginTop: 10, gap: 8 }}>
        {on ? (
          <>
            <button className="btn-ghost" onClick={async () => setMsg((await testPush()) ? 'Test bildirimi gönderildi ✓' : 'Test başarısız')}>Test gönder</button>
            <button className="btn-ghost danger" onClick={async () => { await disablePush(); setOn(false); setMsg('Kapatıldı.'); }}>Kapat</button>
          </>
        ) : (
          <button className="btn" disabled={!supported} onClick={async () => { try { await enablePush(prefs); setOn(true); setMsg('Açıldı ✓'); } catch (e) { setMsg(e instanceof Error ? e.message : String(e)); } }}>Bildirimleri aç</button>
        )}
      </div>
      {msg && <p className="small">{msg}</p>}
      <p className="note">Uyarılar ana nokta Au için hesaplanır. Fırtına uyarısı uygulama kuralıdır, resmi uyarı değildir.</p>
    </Card>
  );
}

function Guide() {
  const row = (k: string, g: string, o: string, b: string) => (
    <div className="gr"><b>{k}</b><span className="chip c-iyi">{g}</span><span className="chip c-orta">{o}</span><span className="chip c-kotu">{b}</span></div>
  );
  return (
    <>
      <Card title="Değerler ne demek?" kind="HEURISTIC">
        <div className="gr th"><b /><span>İyi</span><span>Orta</span><span>Kötü</span></div>
        {row('Rüzgar', `${RULES.wind.iyi[0]}–${RULES.wind.iyi[1]} km/s`, `0–4 / ${RULES.wind.orta[0]}–${RULES.wind.orta[1]}`, `${RULES.wind.orta[1]}+`)}
        {row('Hamle', `< ${RULES.gust.iyi}`, `${RULES.gust.iyi}–${RULES.gust.orta}`, `${RULES.gust.orta}+ (55+ tehlike)`)}
        {row('Yağış', `< ${RULES.rain.iyi} mm/sa`, `${RULES.rain.iyi}–${RULES.rain.orta}`, `${RULES.rain.orta}+`)}
        {row('Basınç', 'sabit / düşüyor', '—', 'hızlı yükseliyor')}
        <p className="small">💨 {RULES.wind.note}</p>
        <p className="small">🌬 {RULES.gust.note}</p>
        <p className="small">🧭 Yön = rüzgarın <b>geldiği</b> taraf. Ok rüzgarın gittiği yönü gösterir. “Gölden kıyıya” esen rüzgar yem balığını iskeleye iter — genelde iyi.</p>
        <p className="small">📉 {RULES.pressure.note}</p>
        <p className="note">Bu sınırlar uygulamanın kendi kurallarıdır (resmî değer değil).</p>
      </Card>
      <Card title="Su sıcaklığı (tür tercihi)" kind="HEURISTIC">
        {(Object.keys(TEMP_PREF) as (keyof typeof TEMP_PREF)[]).map((k) => <div key={k} className="row line"><span>{SPECIES_TR[k]}</span><span className="chip c-iyi">{TEMP_PREF[k][0]}–{TEMP_PREF[k][1]} °C</span></div>)}
      </Card>
      <Card title="Puan renkleri">
        <div className="legend big"><i className="l-iyi" />70+ iyi · 80+ çok iyi <i className="l-orta" />55–69 orta <i className="l-kotu" />55 altı zayıf <i className="l-yok" />uygun değil (gece/yasak saat, fırtına)</div>
      </Card>
    </>
  );
}
