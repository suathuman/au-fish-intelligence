import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { useApp } from '../hooks/useData';
import { useI18n } from '../i18n';
import { Card } from '../components/ui';
import { bottomAt, renderGrid } from '../services/bathy';
import { cantonOf, inZhBbox, type Spot } from '../services/spots';
import { IcPin, IcStar, IcClose } from '../components/icons';

const WMTS = (layer: string, ext: string) => `https://wmts.geo.admin.ch/1.0.0/${layer}/default/current/3857/{z}/{x}/{y}.${ext}`;
interface Pick { lat: number; lng: number; depth: number | null; grid: string | null; canton: string | null | 'checking' }
const icon = (cls: string) => L.divIcon({ className: `mk ${cls}`, html: '<span></span>', iconSize: [20, 20] });

export default function MapView() {
  const app = useApp();
  const { t } = useI18n();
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
    const m = L.map(el.current, { zoomControl: false }).setView([app.spot.lat, app.spot.lng], 16);
    const base = L.tileLayer(WMTS('ch.swisstopo.pixelkarte-farbe', 'jpeg'), { maxZoom: 19, attribution: '© swisstopo' }).addTo(m);
    const img = L.tileLayer(WMTS('ch.swisstopo.swissimage', 'jpeg'), { maxZoom: 19, attribution: '© swisstopo' });
    const hill = L.tileLayer(WMTS('ch.swisstopo.swissbathy3d-reliefschattierung', 'png'), { maxZoom: 19, opacity: 0.7, attribution: '© swisstopo swissBATHY3D' });
    depthLayer.current = L.layerGroup().addTo(m);
    L.control.layers({ [t('m.layerMap')]: base, [t('m.layerAir')]: img }, { [t('m.layerDepth')]: depthLayer.current, [t('m.layerHill')]: hill }, { position: 'topright' }).addTo(m);
    L.control.zoom({ position: 'bottomright' }).addTo(m);
    L.control.scale({ imperial: false }).addTo(m);
    spotLayer.current = L.layerGroup().addTo(m);
    m.on('click', (e: L.LeafletMouseEvent) => onPick(e.latlng.lat, e.latlng.lng));
    map.current = m;
    return () => { m.remove(); map.current = null; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const g = depthLayer.current;
    if (!g || !app.bathy) return;
    g.clearLayers();
    for (const grid of [app.bathy.lake, app.bathy.au]) {
      L.imageOverlay(renderGrid(grid, app.levelValue, 10).toDataURL('image/png'), grid.meta.bounds as L.LatLngBoundsExpression, { opacity: 0.85, interactive: false }).addTo(g);
    }
  }, [app.bathy, app.levelValue]);

  useEffect(() => {
    const g = spotLayer.current;
    if (!g) return;
    g.clearLayers();
    for (const s of app.spots) {
      const sel = s.id === app.spot.id;
      L.marker([s.lat, s.lng], { icon: icon(`${s.builtin ? 'mk-main' : 'mk-spot'} ${sel ? 'mk-sel' : ''}`) })
        .addTo(g)
        .bindTooltip(s.builtin ? t('spot.main') : s.name, { permanent: sel, direction: 'top', offset: [0, -12] })
        .on('click', () => appRef.current.selectSpot(s.id));
    }
  }, [app.spots, app.spot, t]);

  function onPick(lat: number, lng: number) {
    const a = appRef.current;
    const bt = a.bathy ? bottomAt(a.bathy, lat, lng) : null;
    setPick({ lat, lng, depth: bt ? a.levelValue - bt.elev : null, grid: bt?.grid ?? null, canton: 'checking' });
    setName('');
    setMsg('');
    pickMarker.current?.remove();
    if (map.current) pickMarker.current = L.marker([lat, lng], { icon: icon('mk-pick') }).addTo(map.current);
    cantonOf(lat, lng).then((c) => setPick((cur) => (cur && cur.lat === lat && cur.lng === lng ? { ...cur, canton: c } : cur)));
  }

  function addSpot() {
    if (!pick) return;
    const zh = pick.canton === 'ZH';
    const fallback = pick.canton == null && inZhBbox(pick.lat, pick.lng);
    if (!zh && !fallback) { setMsg(t('m.outside')); return; }
    const s: Spot = { id: `s-${Date.now().toString(36)}`, name: name.trim() || t('m.spotN', { n: app.spots.length }), lat: +pick.lat.toFixed(6), lng: +pick.lng.toFixed(6), cantonChecked: zh };
    app.addSpot(s);
    app.selectSpot(s.id);
    setMsg(zh ? t('m.added') : t('m.addedApprox'));
    pickMarker.current?.remove();
    setPick(null);
  }

  const locate = () => {
    if (!navigator.geolocation) return setMsg(t('m.noGeo'));
    setMsg(t('m.locating'));
    navigator.geolocation.getCurrentPosition((p) => {
      const ll: [number, number] = [p.coords.latitude, p.coords.longitude];
      if (!map.current) return;
      me.current?.remove();
      me.current = L.marker(ll, { icon: icon('mk-me') }).addTo(map.current).bindTooltip(t('m.you'));
      map.current.setView(ll, 17);
      onPick(ll[0], ll[1]);
      setMsg(t('m.geoAcc', { m: Math.round(p.coords.accuracy) }));
    }, (e) => setMsg(t('m.geoErr', { e: e.message })), { enableHighAccuracy: true, timeout: 15000 });
  };
  const goMain = () => { map.current?.setView([app.spots[0].lat, app.spots[0].lng], 17); app.selectSpot(app.spots[0].id); };
  const canton = !pick ? '' : pick.canton === 'checking' ? t('m.checking') : pick.canton === 'ZH' ? t('m.zh') : pick.canton ? t('m.otherCanton', { c: pick.canton }) : t('m.cantonUnknown');

  return (
    <div className="stack">
      <div className="mapwrap">
        <div ref={el} className="map" />
        <div className="mapbtns">
          <button className="fab" onClick={goMain} aria-label={t('m.main')}><IcStar /></button>
          <button className="fab" onClick={locate} aria-label={t('m.locate')}><IcPin /></button>
        </div>
      </div>
      {msg && <p className="small">{msg}</p>}

      {pick ? (
        <Card title={t('m.picked')} kind={pick.depth != null ? 'MEASURED' : 'UNAVAILABLE'} right={<button className="icon-btn" onClick={() => { setPick(null); pickMarker.current?.remove(); }} aria-label={t('h.close')}><IcClose size={18} /></button>}>
          <div className="big">{pick.depth != null ? `${pick.depth.toFixed(1)} m` : '—'}</div>
          <div className="small">{pick.depth != null ? t('m.depthAt', { level: app.levelValue.toFixed(2), src: app.levelIsLive ? t('d.levelLive') : t('d.levelNominal'), grid: pick.grid === 'au' ? '2 m' : '10 m' }) : t('m.noDepth')}</div>
          <div className="muted small">{pick.lat.toFixed(5)}, {pick.lng.toFixed(5)} · {canton}</div>
          <div className="form" style={{ marginTop: 10 }}>
            <input placeholder={t('m.namePh')} value={name} onChange={(e) => setName(e.target.value)} />
            <button className="btn" onClick={addSpot} disabled={pick.canton === 'checking' || (pick.canton != null && pick.canton !== 'ZH')}>{t('m.save')}</button>
          </div>
        </Card>
      ) : <p className="muted small">{t('m.hint')}</p>}

      <Card title={t('m.saved')}>
        {app.spots.map((s) => (
          <div key={s.id} className="row line">
            <button className={`linkbtn ${s.id === app.spot.id ? 'on' : ''}`} onClick={() => { app.selectSpot(s.id); map.current?.setView([s.lat, s.lng], 17); }}>{s.builtin ? t('spot.main') : s.name}</button>
            {!s.builtin && <button className="btn-ghost small" onClick={() => app.removeSpot(s.id)}>{t('m.delete')}</button>}
          </div>
        ))}
      </Card>

      <Card title={t('m.about')} kind="MEASURED">
        <p className="small">{t('m.aboutText')}</p>
        <p className="small muted">{app.bathyState === 'ok' ? t('m.loaded') : app.bathyState === 'loading' ? t('m.loadingDepth') : t('m.noFile')}</p>
      </Card>
    </div>
  );
}
