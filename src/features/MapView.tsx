import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { useApp } from '../hooks/useData';
import { Card } from '../components/ui';
import { bottomAt, renderGrid } from '../services/bathy';
import { cantonOf, inZhBbox, type Spot } from '../services/spots';

const WMTS = (layer: string, ext: string) => `https://wmts.geo.admin.ch/1.0.0/${layer}/default/current/3857/{z}/{x}/{y}.${ext}`;

interface Pick { lat: number; lng: number; depth: number | null; grid: string | null; canton: string | null | 'checking' }

const icon = (color: string, big = false) => L.divIcon({ className: 'mk', html: `<span style="background:${color};${big ? 'width:24px;height:24px' : ''}"></span>`, iconSize: big ? [24, 24] : [18, 18] });

export default function MapView() {
  const app = useApp();
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const spotLayer = useRef<L.LayerGroup | null>(null);
  const pickMarker = useRef<L.Marker | null>(null);
  const me = useRef<L.Marker | null>(null);
  const depthLayer = useRef<L.LayerGroup | null>(null);
  const [pick, setPick] = useState<Pick | null>(null);
  const [name, setName] = useState('');
  const [msg, setMsg] = useState('');
  const appRef = useRef(app);
  appRef.current = app;

  useEffect(() => {
    if (!el.current || map.current) return;
    const m = L.map(el.current, { zoomControl: false, tap: true } as L.MapOptions).setView([app.spot.lat, app.spot.lng], 16);
    const base = L.tileLayer(WMTS('ch.swisstopo.pixelkarte-farbe', 'jpeg'), { maxZoom: 19, attribution: '© swisstopo' }).addTo(m);
    const img = L.tileLayer(WMTS('ch.swisstopo.swissimage', 'jpeg'), { maxZoom: 19, attribution: '© swisstopo' });
    const hill = L.tileLayer(WMTS('ch.swisstopo.swissbathy3d-reliefschattierung', 'png'), { maxZoom: 19, opacity: 0.7, attribution: '© swisstopo swissBATHY3D' });
    depthLayer.current = L.layerGroup().addTo(m);
    L.control.layers({ Harita: base, Uydu: img }, { 'Derinlik (renk + 10 m eğriler)': depthLayer.current, 'Göl tabanı gölgeleme': hill }, { position: 'topright' }).addTo(m);
    L.control.zoom({ position: 'bottomright' }).addTo(m);
    L.control.scale({ imperial: false }).addTo(m);
    spotLayer.current = L.layerGroup().addTo(m);
    m.on('click', (e: L.LeafletMouseEvent) => onPick(e.latlng.lat, e.latlng.lng));
    map.current = m;
    return () => { m.remove(); map.current = null; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // depth overlay
  useEffect(() => {
    const g = depthLayer.current;
    if (!g || !app.bathy) return;
    g.clearLayers();
    for (const grid of [app.bathy.lake, app.bathy.au]) {
      const c = renderGrid(grid, app.levelValue, 10);
      L.imageOverlay(c.toDataURL('image/png'), grid.meta.bounds as L.LatLngBoundsExpression, { opacity: 0.85, interactive: false }).addTo(g);
    }
  }, [app.bathy, app.levelValue]);

  // spot markers
  useEffect(() => {
    const g = spotLayer.current;
    if (!g) return;
    g.clearLayers();
    for (const s of app.spots) {
      const sel = s.id === app.spot.id;
      L.marker([s.lat, s.lng], { icon: icon(s.builtin ? '#ffb020' : '#3ec7ff', sel) })
        .addTo(g)
        .bindTooltip(s.name, { permanent: sel, direction: 'top', offset: [0, -10] })
        .on('click', () => appRef.current.selectSpot(s.id));
    }
  }, [app.spots, app.spot]);

  function onPick(lat: number, lng: number) {
    const a = appRef.current;
    const bt = a.bathy ? bottomAt(a.bathy, lat, lng) : null;
    const p: Pick = { lat, lng, depth: bt ? a.levelValue - bt.elev : null, grid: bt?.grid ?? null, canton: 'checking' };
    setPick(p);
    setName('');
    setMsg('');
    pickMarker.current?.remove();
    if (map.current) pickMarker.current = L.marker([lat, lng], { icon: icon('#ffffff') }).addTo(map.current);
    cantonOf(lat, lng).then((c) => setPick((cur) => (cur && cur.lat === lat && cur.lng === lng ? { ...cur, canton: c } : cur)));
  }

  function addSpot() {
    if (!pick) return;
    const zh = pick.canton === 'ZH';
    const fallback = pick.canton == null && inZhBbox(pick.lat, pick.lng);
    if (!zh && !fallback) { setMsg('Bu nokta Kanton Zürich dışında. Sadece ZH içindeki yerler eklenebilir.'); return; }
    const s: Spot = { id: `s-${Date.now().toString(36)}`, name: name.trim() || `Nokta ${app.spots.length}`, lat: +pick.lat.toFixed(6), lng: +pick.lng.toFixed(6), cantonChecked: zh };
    app.addSpot(s);
    app.selectSpot(s.id);
    setMsg(zh ? 'Eklendi ve seçildi.' : 'Eklendi (kanton sınırı çevrimdışı doğrulanamadı — yaklaşık kontrol).');
    pickMarker.current?.remove();
    setPick(null);
  }

  const locate = () => {
    if (!navigator.geolocation) return setMsg('Konum desteklenmiyor.');
    setMsg('Konum alınıyor…');
    navigator.geolocation.getCurrentPosition((p) => {
      const ll: [number, number] = [p.coords.latitude, p.coords.longitude];
      if (!map.current) return;
      me.current?.remove();
      me.current = L.marker(ll, { icon: icon('#4ade80') }).addTo(map.current).bindTooltip('Sen');
      map.current.setView(ll, 17);
      onPick(ll[0], ll[1]);
      setMsg(`±${Math.round(p.coords.accuracy)} m doğruluk (konum cihazda kalır).`);
    }, (e) => setMsg(`Konum alınamadı: ${e.message}`), { enableHighAccuracy: true, timeout: 15000 });
  };

  const goMain = () => map.current?.setView([app.spots[0].lat, app.spots[0].lng], 17);

  return (
    <div className="stack">
      <div className="mapwrap">
        <div ref={el} className="map" />
        <div className="mapbtns">
          <button className="fab" onClick={goMain} aria-label="Au">★</button>
          <button className="fab" onClick={locate} aria-label="Konumum">📍</button>
        </div>
      </div>
      {msg && <p className="small">{msg}</p>}

      {pick ? (
        <Card title="Seçilen nokta" kind={pick.depth != null ? 'MEASURED' : 'UNAVAILABLE'} right={<button className="btn-ghost small" onClick={() => { setPick(null); pickMarker.current?.remove(); }}>✕</button>}>
          <div className="big">{pick.depth != null ? `${pick.depth.toFixed(1)} m` : '—'}</div>
          <div className="small">{pick.depth != null ? `Derinlik (göl seviyesi ${app.levelValue.toFixed(2)} m ${app.levelIsLive ? 'ölçüm' : 'nominal'}; taban ölçümü 2014, ${pick.grid === 'au' ? '2 m' : '10 m'} ızgara)` : 'Bu noktada derinlik verisi yok: kara, Zürichsee dışı veya ~5 m’den sığ (swissBATHY3D sığ kıyıyı içermez).'}</div>
          <div className="muted small">{pick.lat.toFixed(5)}, {pick.lng.toFixed(5)} · {pick.canton === 'checking' ? 'kanton kontrol ediliyor…' : pick.canton === 'ZH' ? 'Kanton Zürich ✓' : pick.canton ? `Kanton ${pick.canton} — ZH dışı` : 'kanton doğrulanamadı'}</div>
          <div className="form" style={{ marginTop: 10 }}>
            <input placeholder="Nokta adı (ör. İskele ucu)" value={name} onChange={(e) => setName(e.target.value)} />
            <button className="btn" onClick={addSpot} disabled={pick.canton === 'checking' || (pick.canton != null && pick.canton !== 'ZH')}>Nokta olarak kaydet</button>
          </div>
        </Card>
      ) : (
        <p className="muted small">Haritada istediğin yere dokun: derinliği gör, kaydet. Kayıtlı noktaya dokun → seçilir. ★ = Au iskelesine dön.</p>
      )}

      <Card title="Kayıtlı noktalar">
        {app.spots.map((s) => (
          <div key={s.id} className="row">
            <button className={`linkbtn ${s.id === app.spot.id ? 'on' : ''}`} onClick={() => { app.selectSpot(s.id); map.current?.setView([s.lat, s.lng], 17); }}>
              {s.builtin ? '★ ' : ''}{s.name}
            </button>
            {!s.builtin && <button className="btn-ghost small" onClick={() => app.removeSpot(s.id)}>Sil</button>}
          </div>
        ))}
      </Card>

      <Card title="Derinlik verisi hakkında" kind="MEASURED">
        <p className="small">swisstopo swissBATHY3D, Zürichsee ölçümü 2014. Sadece ana göl (Zürich–Rapperswil) ve yaklaşık 5 m’den derin alanlar ölçülmüş; kıyıya yakın sığ şerit ve Obersee haritada boş görünür. Kanton Zürich’teki diğer göller (Greifensee, Pfäffikersee vb.) bu veri setinde yok.</p>
        <p className="small">{app.bathyState === 'ok' ? '✓ Derinlik verisi yüklendi.' : app.bathyState === 'loading' ? 'Derinlik verisi yükleniyor…' : '⚠ Derinlik dosyası henüz yayınlanmadı.'}</p>
      </Card>
    </div>
  );
}
