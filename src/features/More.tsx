import { useEffect, useState } from 'react';
import type { AppData } from '../hooks/useData';
import { Card, SourceLine, fmt } from '../components/ui';
import { LEGAL_RULES, FISHING_HOURS, SHORE_RODS_NOTE, PATENT_INFO } from '../fishing/rules';
import { RODS } from '../fishing/tackle';
import { MODELS } from '../services/openmeteo';
import type { VerifyRow } from '../services/verify';
import { fmtLong } from '../lib/time';
import { currentHourIndex } from '../lib/time';

type Sec = 'gunluk' | 'kurallar' | 'ekipman' | 'guvenilirlik' | 'kaynaklar';
const SECS: { id: Sec; label: string }[] = [
  { id: 'gunluk', label: 'Günlük' }, { id: 'kurallar', label: 'Kurallar' }, { id: 'ekipman', label: 'Ekipman' },
  { id: 'guvenilirlik', label: 'Güvenilirlik' }, { id: 'kaynaklar', label: 'Kaynaklar' },
];

export default function More({ data }: { data: AppData }) {
  const [s, setS] = useState<Sec>('gunluk');
  return (
    <div className="stack">
      <div className="chips">{SECS.map((x) => <button key={x.id} className={s === x.id ? 'on' : ''} onClick={() => setS(x.id)}>{x.label}</button>)}</div>
      {s === 'gunluk' && <Journal data={data} />}
      {s === 'kurallar' && <Rules />}
      {s === 'ekipman' && <Tackle />}
      {s === 'guvenilirlik' && <Reliability />}
      {s === 'kaynaklar' && <Sources data={data} />}
    </div>
  );
}

interface Entry { id: string; t: number; species: string; lengthCm: number | null; technique: string; note: string; released: boolean; wind: number | null; dir: number | null; }
const JK = 'aufish:journal';
const loadJ = (): Entry[] => { try { return JSON.parse(localStorage.getItem(JK) ?? '[]'); } catch { return []; } };
const saveJ = (e: Entry[]) => { try { localStorage.setItem(JK, JSON.stringify(e)); } catch { /* ignore */ } };

function Journal({ data }: { data: AppData }) {
  const [list, setList] = useState<Entry[]>(loadJ);
  const [form, setForm] = useState({ species: 'Egli', lengthCm: '', technique: '', note: '', released: true });
  useEffect(() => saveJ(list), [list]);
  const add = () => {
    const f = data.forecast.data;
    const h = f ? f.hours[currentHourIndex(f.times)] : null;
    setList([{ id: crypto.randomUUID(), t: Date.now(), species: form.species, lengthCm: form.lengthCm ? Number(form.lengthCm) : null, technique: form.technique, note: form.note, released: form.released, wind: h?.windSpeed ?? null, dir: h?.windDir ?? null }, ...list]);
    setForm({ ...form, lengthCm: '', note: '' });
  };
  const exportJ = () => {
    const blob = new Blob([JSON.stringify(list, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `aufish-gunluk-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
  };
  return (
    <>
      <Card title="Yeni kayıt">
        <div className="form">
          <select value={form.species} onChange={(e) => setForm({ ...form, species: e.target.value })}>{LEGAL_RULES.map((r) => <option key={r.species}>{r.species}</option>)}</select>
          <input inputMode="decimal" placeholder="Boy (cm)" value={form.lengthCm} onChange={(e) => setForm({ ...form, lengthCm: e.target.value })} />
          <input placeholder="Teknik / yem" value={form.technique} onChange={(e) => setForm({ ...form, technique: e.target.value })} />
          <input placeholder="Not" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
          <label className="row"><span>Geri bırakıldı</span><input type="checkbox" checked={form.released} onChange={(e) => setForm({ ...form, released: e.target.checked })} /></label>
          <button className="btn" onClick={add}>Kaydet</button>
        </div>
        <p className="note">Veriler yalnızca bu cihazda saklanır (yerel depolama).</p>
      </Card>
      <Card title={`Kayıtlar (${list.length})`} right={list.length > 0 && <button className="btn-ghost small" onClick={exportJ}>Dışa aktar</button>}>
        {list.map((e) => (
          <div key={e.id} className="tech">
            <div className="row"><b>{e.species}{e.lengthCm ? ` · ${e.lengthCm} cm` : ''}</b><button className="btn-ghost small" onClick={() => setList(list.filter((x) => x.id !== e.id))}>Sil</button></div>
            <div className="small muted">{fmtLong(e.t)} · rüzgar {fmt(e.wind, 0)} km/s (tahmin) {e.released ? '· bırakıldı' : ''}</div>
            {(e.technique || e.note) && <div className="small">{e.technique} {e.note}</div>}
          </div>
        ))}
        {!list.length && <p className="muted">Henüz kayıt yok.</p>}
      </Card>
    </>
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

function Sources({ data }: { data: AppData }) {
  return (
    <>
      <Card title="Veri kaynakları">
        <SourceLine name="Open-Meteo (ICON-CH1/CH2, ECMWF IFS)" {...data.forecast} />
        <SourceLine name="MeteoSwiss SwissMetNet WAE" {...data.obs} />
        <SourceLine name="Eawag Alplakes Delft3D" {...data.lake} />
        <p className="small">• Tahmin: open-meteo.com (CC BY 4.0) · MeteoSwiss/ECMWF modelleri</p>
        <p className="small">• Ölçüm: Quelle: MeteoSchweiz (OGD)</p>
        <p className="small">• Göl modeli: Eawag Alplakes</p>
        <p className="small">• Harita: © swisstopo</p>
      </Card>
      <Card title="Etiketler">
        <p className="small">Ölçüm · Tahmin · Model · Hesaplanan · Sezgisel · Geçmiş · Veri yok — her değer kaynağıyla etiketlenir; eksik veri uydurulmaz.</p>
        <p className="note">Sürüm {__APP_VERSION__} · derleme {fmtLong(Date.parse(__BUILD_TIME__))}</p>
      </Card>
    </>
  );
}
