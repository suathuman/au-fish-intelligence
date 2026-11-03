import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { AU_HARBOR, LAKE_MODEL_POINT } from '../config/location';
import { Card } from '../components/ui';

/** swisstopo WMTS (EPSG:3857) — free use with attribution "© swisstopo". */
const TILE = 'https://wmts.geo.admin.ch/1.0.0/ch.swisstopo.pixelkarte-farbe/default/current/3857/{z}/{x}/{y}.jpeg';
const IMG = 'https://wmts.geo.admin.ch/1.0.0/ch.swisstopo.swissimage/default/current/3857/{z}/{x}/{y}.jpeg';

const dot = (color: string) => L.divIcon({ className: 'mk', html: `<span style="background:${color}"></span>`, iconSize: [18, 18] });

export default function MapView() {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const me = useRef<L.Marker | null>(null);
  const [gpsMsg, setGps] = useState('');

  useEffect(() => {
    if (!el.current || map.current) return;
    const m = L.map(el.current, { zoomControl: false }).setView([AU_HARBOR.lat, AU_HARBOR.lng], 15);
    const base = L.tileLayer(TILE, { maxZoom: 19, attribution: '© swisstopo' }).addTo(m);
    const img = L.tileLayer(IMG, { maxZoom: 19, attribution: '© swisstopo' });
    L.control.layers({ Harita: base, Uydu: img }).addTo(m);
    L.marker([AU_HARBOR.lat, AU_HARBOR.lng], { icon: dot('#ffb020') }).addTo(m).bindPopup(`<b>${AU_HARBOR.nameTr}</b><br>${AU_HARBOR.note}`);
    L.marker([LAKE_MODEL_POINT.lat, LAKE_MODEL_POINT.lng], { icon: dot('#3ec7ff') }).addTo(m).bindPopup(`<b>${LAKE_MODEL_POINT.nameTr}</b><br>${LAKE_MODEL_POINT.note}`);
    map.current = m;
    return () => { m.remove(); map.current = null; };
  }, []);

  const locate = () => {
    if (!navigator.geolocation) return setGps('Konum desteklenmiyor.');
    setGps('Konum alınıyor…');
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const ll: [number, number] = [p.coords.latitude, p.coords.longitude];
        if (!map.current) return;
        me.current?.remove();
        me.current = L.marker(ll, { icon: dot('#4ade80') }).addTo(map.current).bindPopup('Konumun');
        map.current.setView(ll, 16);
        setGps(`±${Math.round(p.coords.accuracy)} m doğruluk (cihazda kalır, gönderilmez)`);
      },
      (e) => setGps(`Konum alınamadı: ${e.message}`),
      { enableHighAccuracy: true, timeout: 15000 },
    );
  };

  return (
    <div className="stack">
      <div className="mapwrap"><div ref={el} className="map" /></div>
      <button className="btn" onClick={locate}>📍 Konumumu göster</button>
      {gpsMsg && <p className="muted small">{gpsMsg}</p>}
      <Card title="Harita notları" kind="UNAVAILABLE">
        <p className="small">🟠 Au Limanı (yaklaşık, doğrulanmadı) · 🔵 Göl modeli hücresi · 🟢 Sen</p>
        <p className="small">Derinlik verisi mevcut değil: doğrulanmış, kullanılabilir bir batimetri kaynağı henüz entegre edilmedi. Kıyı geometrisi (rüzgarın kıyıya/açığa esmesi) doğrulanmadı.</p>
      </Card>
    </div>
  );
}
