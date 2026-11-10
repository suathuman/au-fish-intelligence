import { nearestShore } from '../region/geometry';
import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { useApp } from '../hooks/useData';
import { useI18n } from '../i18n';
import { Card } from '../components/ui';
import { bottomAt, renderGrid, loadBathyFor, type Bathy } from '../services/bathy';
import { cantonOf, distanceM, type Spot } from '../services/spots';
import { resolveRegion, findLake, loadLakeIndex, type Region, type LakeIndexEntry } from '../region/region';
import { LAKES } from '../fishing/lakes';
import { searchPlaces, type Place } from '../services/search';
import { RegionFacts } from '../components/RegionCard';
import { IcStar, IcClose, IcHeart, IcLocate, IcSearch, IcNav, IcPin, IcGear } from '../components/icons';
import { openSettings } from '../lib/ui';
import BestBaits from '../components/BestBaits';
import NowPicks from '../components/NowPicks';
import type { GuideView } from './Fishing';
import type { RigId } from '../fishing/species';
import { openQuickCatch } from '../components/QuickCatch';
import { spNameKey } from '../components/day';
import { listPosts, type CPost } from '../services/community';
import { navUrl } from '../lib/nav';

const WMTS = (layer: string, ext: string) => `https://wmts.geo.admin.ch/1.0.0/${layer}/default/current/3857/{z}/{x}/{y}.${ext}`;
interface Pick { lat: number; lng: number; depth: number | null; grid: string | null; canton: string | null | 'checking'; region: Region | null }
interface OsmSpot { id: string; lat: number; lng: number; kind: 'pier' | 'fishing'; name?: string | null; access?: string | null }
const icon = (cls: string) => L.divIcon({ className: `mk ${cls}`, html: '<span></span>', iconSize: [20, 20] });
const dot = (cls: string) => L.divIcon({ className: `dot ${cls}`, html: '<span></span>', iconSize: [14, 14] });

let osmP: Promise<OsmSpot[]> | null = null;
const loadOsm = () => (osmP ??= fetch('/meta/osm.json').then((r) => r.json()).then((j) => j.spots as OsmSpot[]).catch(() => { osmP = null; return []; }));

export default function MapView({ guide, onChosen, onOpenPost, onGuide }: { guide?: boolean; onChosen?: () => void; onOpenPost?: (id: string) => void; onGuide?: (v: GuideView, rig?: RigId) => void } = {}) {
  const app = useApp();
  const { t } = useI18n();
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const spotLayer = useRef<L.LayerGroup | null>(null);
  const osmLayer = useRef<L.LayerGroup | null>(null);
  const pickMarker = useRef<L.Marker | null>(null);
  const me = useRef<L.Marker | null>(null);
  const meAcc = useRef<L.Circle | null>(null);
  const watch = useRef<number | null>(null);
  const [follow, setFollow] = useState(false);
  const [myPos, setMyPos] = useState<{ lat: number; lng: number; acc: number } | null>(null);
  const depthLayer = useRef<L.LayerGroup | null>(null);
  const shown = useRef(new Set<string>());
  const [viewBathy, setViewBathy] = useState<Bathy | null>(null);
  const [pick, setPick] = useState<Pick | null>(null);
  const [sheet, setSheet] = useState<'spots' | 'catches' | 'baits'>('spots');
  const [about, setAbout] = useState(false);
  const lakeName = app.lakeInfo?.name ?? app.region?.lake?.name ?? '';
  const [posts, setPosts] = useState<CPost[] | null>(null);
  const [fsp, setFsp] = useState('');
  useEffect(() => {
    if (!lakeName) { setPosts([]); return; }
    let on = true; setPosts(null);
    listPosts(undefined, { lake: lakeName }).then((r) => { if (on) setPosts(r.filter((p) => p.img && p.kind !== 'q')); }).catch(() => { if (on) setPosts([]); });
    return () => { on = false; };
  }, [lakeName]);
  const [name, setName] = useState('');
  const [msg, setMsg] = useState('');
  const [q, setQ] = useState('');
  const [results, setResults] = useState<Place[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [lakeIdx, setLakeIdx] = useState<LakeIndexEntry[] | null>(null);
  useEffect(() => { loadLakeIndex().then(setLakeIdx).catch(() => undefined); }, []);
  // lakes with rules in the app, nearest first: one tap flies to the whole lake, the next tap picks the shore spot
  const jump = (() => {
    if (!lakeIdx) return [];
    const gk = new Set(LAKES.flatMap((l) => l.gkz ?? []));
    const d = (l: LakeIndexEntry) => (l.center[0] - app.spot.lat) ** 2 + ((l.center[1] - app.spot.lng) * 0.68) ** 2;
    return lakeIdx.filter((l) => gk.has(l.gkz)).sort((a, b) => d(a) - d(b));
  })();
  const appRef = useRef(app);
  appRef.current = app;

  useEffect(() => {
    if (!el.current || map.current) return;
    const m = L.map(el.current, { zoomControl: false, minZoom: 7, maxBounds: [[45.6, 5.6], [48.0, 10.8]] });
    // first-time choice (no own spot yet): the whole of Switzerland, so everyone finds their lake — not Au
    if (guide && !app.spots.some((x) => !x.builtin)) m.setView([46.8, 8.23], 8); else m.setView([app.spot.lat, app.spot.lng], 16);
    const base = L.tileLayer(WMTS('ch.swisstopo.pixelkarte-farbe', 'jpeg'), { maxZoom: 19, attribution: '© swisstopo' }).addTo(m);
    const img = L.tileLayer(WMTS('ch.swisstopo.swissimage', 'jpeg'), { maxZoom: 19, attribution: '© swisstopo' });
    // lake-bed relief (swisstopo, all swissBATHY3D lakes) on by default: the bird's-eye view of the bottom under the colour depth layer
    const hill = L.tileLayer(WMTS('ch.swisstopo.swissbathy3d-reliefschattierung', 'png'), { maxZoom: 19, opacity: 0.55, attribution: '© swisstopo swissBATHY3D' }).addTo(m);
    depthLayer.current = L.layerGroup().addTo(m);
    osmLayer.current = L.layerGroup().addTo(m);
    L.control.layers({ [t('m.layerMap')]: base, [t('m.layerAir')]: img }, { [t('m.layerDepth')]: depthLayer.current, [t('m.layerHill')]: hill, [t('m.layerOsm')]: osmLayer.current }, { position: 'topright' }).addTo(m);
    L.control.zoom({ position: 'bottomright' }).addTo(m);
    L.control.scale({ imperial: false }).addTo(m);
    spotLayer.current = L.layerGroup().addTo(m);
    // far out, a tap only zooms to that place (a spot needs to sit on the right shore); close in, a tap picks the spot
    m.on('click', (e: L.LeafletMouseEvent) => { if (m.getZoom() < 13) { m.setView(e.latlng, 15); setMsg(t('m.zoomed')); } else onPick(e.latlng.lat, e.latlng.lng); });
    m.on('moveend', onView);
    map.current = m;
    onView();
    return () => { m.remove(); map.current = null; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  /** Load depth grids and OSM spots for whatever is in view (lazy, any lake). */
  function onView() {
    const m = map.current;
    if (!m) return;
    const c = m.getCenter(), z = m.getZoom();
    if (z >= 11) loadBathyFor([{ lat: c.lat, lng: c.lng }]).then(setViewBathy);
    const g = osmLayer.current;
    if (!g) return;
    g.clearLayers();
    if (z < 14) return;
    const b = m.getBounds();
    loadOsm().then((list) => {
      for (const s of list) {
        if (!b.contains([s.lat, s.lng])) continue;
        L.marker([s.lat, s.lng], { icon: dot(s.kind === 'fishing' ? 'dot-fish' : 'dot-pier'), keyboard: false })
          .addTo(g).bindTooltip(s.name || (s.kind === 'fishing' ? t('m.osmFishing') : t('m.osmPier')), { direction: 'top', offset: [0, -6] })
          .on('click', (e) => { L.DomEvent.stopPropagation(e); onPick(s.lat, s.lng); });
      }
    });
  }

  // depth overlays for every loaded grid; level per lake = its VECTOR25 altitude unless it is the selected spot's lake (live level)
  useEffect(() => {
    const g = depthLayer.current;
    const b = viewBathy ?? app.bathy;
    if (!g || !b) return;
    for (const grid of b.grids) {
      const key = `${grid.id}`;
      if (shown.current.has(key)) continue;
      shown.current.add(key);
      const [[s, w], [n, e]] = grid.meta.bounds;
      findLake((s + n) / 2, (w + e) / 2).catch(() => null).then((f) => {
        const own = f && appRef.current.region?.lake?.gkz === f.lake.gkz;
        const lvl = own ? appRef.current.levelValue : f?.lake.alt ?? (grid.meta as { h_max?: number }).h_max ?? 0;
        L.imageOverlay(renderGrid(grid, lvl, grid.meta.ground_m <= 2 ? 5 : 10).toDataURL('image/png'), grid.meta.bounds as L.LatLngBoundsExpression, { opacity: 0.85, interactive: false }).addTo(g);
      });
    }
  }, [viewBathy, app.bathy]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const g = spotLayer.current;
    if (!g) return;
    g.clearLayers();
    for (const s of app.spots) {
      const sel = s.id === app.spot.id;
      L.marker([s.lat, s.lng], { icon: icon(`${s.builtin ? 'mk-main' : s.fav ? 'mk-fav' : 'mk-spot'} ${sel ? 'mk-sel' : ''}`) })
        .addTo(g)
        .bindTooltip(s.builtin ? t('spot.main') : s.name, { permanent: sel, direction: 'top', offset: [0, -12] })
        .on('click', () => appRef.current.selectSpot(s.id));
    }
  }, [app.spots, app.spot, t]);

  function onPick(lat: number, lng: number) {
    const a = appRef.current;
    const b = viewBathy ?? a.bathy;
    const bt = b ? bottomAt(b, lat, lng) : null;
    setPick({ lat, lng, depth: null, grid: bt?.grid ?? null, canton: 'checking', region: null });
    setName('');
    setMsg('');
    setResults(null);
    pickMarker.current?.remove();
    if (map.current) pickMarker.current = L.marker([lat, lng], { icon: icon('mk-pick') }).addTo(map.current);
    const same = (cur: Pick | null) => cur && cur.lat === lat && cur.lng === lng;
    cantonOf(lat, lng).then((c) => setPick((cur) => (same(cur) ? { ...cur!, canton: c } : cur)));
    // the grid for this lake may not be loaded yet (lazy) — fetch it before deciding there is no depth map
    const btP = bt ? Promise.resolve(bt) : loadBathyFor([{ lat, lng }]).then((nb) => (nb ? bottomAt(nb, lat, lng) : null)).catch(() => null);
    Promise.all([resolveRegion(lat, lng), btP]).then(([r, b2]) => {
      const own = r.lake && a.region?.lake?.gkz === r.lake.gkz;
      const lvl = own ? a.levelValue : r.lake?.alt ?? null;
      const d = b2 && lvl != null ? lvl - b2.elev : null;
      setPick((cur) => (same(cur) ? { ...cur!, region: r, grid: b2?.grid ?? null, depth: d != null && d > 0 ? d : null } : cur));
    }).catch(() => undefined);
  }

  const inCH = (p: Pick) => p.canton != null && p.canton !== 'checking';
  function addSpot(fav = false) {
    if (!pick || !inCH(pick)) { setMsg(t('m.outsideCH')); return; }
    // a tap out on the water is saved at the nearest bank — an angler stands on the shore
    const lake = pick.region?.lake;
    const off = lake && pick.region!.shoreDist != null && pick.region!.shoreDist < -25 ? nearestShore(lake.poly, pick.lat, pick.lng) : null;
    const lat = off ? off.lat : pick.lat, lng = off ? off.lng : pick.lng;
    const lp = lastPlace.current;
    // the searched place names the spot when the spot lies in that place (municipality box, ~500 m margin) or within 3 km of it
    const inBox = lp?.bbox ? lat >= lp.bbox[0] - 0.005 && lat <= lp.bbox[2] + 0.005 && lng >= lp.bbox[1] - 0.007 && lng <= lp.bbox[3] + 0.007 : false;
    const place = lp && (inBox || distanceM(lp.lat, lp.lng, lat, lng) < 3000) ? lp.name : null;
    const auto = lake ? (place ? `${place} · ${lake.name}` : t('m.autoName', { lake: lake.name })) : place ?? t('m.spotN', { n: app.spots.length });
    const s: Spot = { id: `s-${Date.now().toString(36)}`, name: name.trim() || auto, lat: +lat.toFixed(6), lng: +lng.toFixed(6), cantonChecked: true, fav, canton: pick.canton as string };
    app.addSpot(s);
    app.selectSpot(s.id);
    setMsg(off ? t('m.addedSnapped', { m: Math.round(off.d) }) : t('m.added'));
    pickMarker.current?.remove();
    setPick(null);
    onChosen?.();
  }

  const showMe = (lat: number, lng: number, acc: number, center: boolean) => {
    if (!map.current) return;
    setMyPos({ lat, lng, acc });
    if (!me.current) {
      me.current = L.marker([lat, lng], { icon: icon('mk-me'), zIndexOffset: 1000 }).addTo(map.current).bindTooltip(t('fav.here'));
      meAcc.current = L.circle([lat, lng], { radius: acc, color: '#5bd6a0', weight: 1, fillOpacity: 0.08, interactive: false }).addTo(map.current);
    } else {
      me.current.setLatLng([lat, lng]);
      meAcc.current?.setLatLng([lat, lng]).setRadius(acc);
    }
    if (center) map.current.setView([lat, lng], Math.max(map.current.getZoom(), 16));
  };
  const locate = (startFollow = true) => {
    if (!navigator.geolocation) return setMsg(t('m.noGeo'));
    setMsg(t('m.locating'));
    navigator.geolocation.getCurrentPosition((p) => {
      showMe(p.coords.latitude, p.coords.longitude, p.coords.accuracy, true);
      setMsg(t('m.geoAcc', { m: Math.round(p.coords.accuracy) }));
      if (startFollow) setFollow(true);
    }, (e) => setMsg(e.code === 1 ? t('m.geoDenied') : t('m.geoErr', { e: e.message })), { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 });
  };
  useEffect(() => {
    if (!follow || !navigator.geolocation) return;
    watch.current = navigator.geolocation.watchPosition((p) => showMe(p.coords.latitude, p.coords.longitude, p.coords.accuracy, true), () => setFollow(false), { enableHighAccuracy: true, maximumAge: 5000 });
    return () => { if (watch.current != null) navigator.geolocation.clearWatch(watch.current); };
  }, [follow]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const qq = navigator.permissions?.query?.({ name: 'geolocation' as PermissionName });
    qq?.then((st) => { if (st.state === 'granted') navigator.geolocation.getCurrentPosition((p) => showMe(p.coords.latitude, p.coords.longitude, p.coords.accuracy, false), () => undefined, { maximumAge: 60000, timeout: 10000 }); }).catch(() => undefined);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // search (debounced)
  const picked = useRef<string | null>(null);
  const lastPlace = useRef<{ name: string; lat: number; lng: number; bbox: Place['bbox'] } | null>(null);
  useEffect(() => {
    if (q === picked.current) return; // the label of a chosen result — do not search again
    if (q.trim().length < 2) { setResults(null); return; }
    const ctl = new AbortController();
    setSearching(true);
    const id = setTimeout(() => {
      searchPlaces(q, ctl.signal).then((r) => setResults(r)).catch(() => setResults([])).finally(() => setSearching(false));
    }, 280);
    return () => { clearTimeout(id); ctl.abort(); };
  }, [q]);
  const goPlace = (p: Place) => {
    const m = map.current;
    if (!m) return;
    if (p.bbox && (p.bbox[2] - p.bbox[0] > 0.004 || p.bbox[3] - p.bbox[1] > 0.004)) m.fitBounds([[p.bbox[0], p.bbox[1]], [p.bbox[2], p.bbox[3]]], { padding: [20, 20], maxZoom: 15 });
    else m.setView([p.lat, p.lng], 16);
    setResults(null);
    picked.current = p.label;
    lastPlace.current = { name: p.label.replace(/\s*\([A-Z]{2}\)\s*$/, ''), lat: p.lat, lng: p.lng, bbox: p.bbox };
    setQ(p.label);
    (document.activeElement as HTMLElement | null)?.blur();
  };

  const nearest = myPos ? app.spots.map((s) => ({ s, d: distanceM(myPos.lat, myPos.lng, s.lat, s.lng) })).sort((a, b) => a.d - b.d)[0] : null;
  const goMain = () => { map.current?.setView([app.spots[0].lat, app.spots[0].lng], 17); app.selectSpot(app.spots[0].id); };
  const cantonTxt = !pick ? '' : pick.canton === 'checking' ? t('m.checking') : pick.canton ? t('m.canton', { c: pick.canton }) : t('m.outsideCH');

  return (
    <div className="stack mapx">
      <div className="mapwrap">
        <div ref={el} className="map" />
        <div className="msearch">
          <label className="msearch-in">
            <IcSearch size={17} />
            <input type="text" enterKeyHint="search" autoComplete="off" placeholder={t('m.searchPh')} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && results?.[0]) goPlace(results[0]); }} aria-label={t('m.searchPh')} />
            {q && <button onClick={() => { setQ(''); setResults(null); }} aria-label={t('h.close')}><IcClose size={15} /></button>}
          </label>
          {results && (
            <ul className="msearch-res">
              {results.length ? results.map((p, i) => (
                <li key={i}><button onClick={() => goPlace(p)}><b>{p.label}</b><span>{p.kind}</span></button></li>
              )) : <li className="muted small">{searching ? '…' : t('m.noResult')}</li>}
            </ul>
          )}
        </div>
        {pick ? (
          <div className="map-pick" role="status">
            <div><b>{pick.region?.lake ? pick.region.lake.name : t('m.picked')}</b><span className="small">{pick.depth != null ? t('m.depthAt', { d: pick.depth.toFixed(1) }) : !pick.region ? '…' : t('m.noDepthShort')}</span></div>
            <button className="btn" onClick={() => addSpot(false)} disabled={!inCH(pick)}>{t('m.fishHere')}</button>
          </div>
        ) : (guide || !app.spots.some((x) => !x.builtin)) && <div className="map-hint">{t('m.tapHint')}</div>}
        <div className="depth-leg" aria-label={t('m.legend')}><span>0</span><i /><span>80 m</span></div>
        <div className="mapbtns">
          <button className="fab" onClick={goMain} aria-label={t('m.main')}><IcStar /></button>
          <button className={`fab ${follow ? 'on' : ''}`} onClick={() => (follow ? setFollow(false) : locate(true))} aria-label={t('m.follow')}><IcLocate /></button>
        </div>
        <button className="fab m-gear" onClick={openSettings} aria-label={t('set.title')}><IcGear size={20} /></button>
        <button className={`fab m-info ${about ? 'on' : ''}`} onClick={() => setAbout(!about)} aria-label={t('m.about')} aria-expanded={about}>i</button>
        {about && <div className="m-about" role="note"><p>{t('m.aboutCH')}</p><p className="muted">{t('m.osmNote')}</p></div>}
      </div>
      {msg && <p className="small m-msg">{msg}</p>}
      {pick ? (
        <Card title={pick.region?.lake ? pick.region.lake.name : t('m.picked')} right={<button className="icon-btn" onClick={() => { setPick(null); pickMarker.current?.remove(); }} aria-label={t('h.close')}><IcClose size={18} /></button>}>
          <div className="pick-h">
            <div><div className="big">{pick.depth != null ? `${pick.depth.toFixed(1)} m` : '—'}</div><div className="small muted">{pick.depth != null ? t('m.depthHere') : !pick.region ? '…' : pick.grid ? t('m.noDepthHere') : t('m.noDepthShort')}</div></div>
            <div className="small muted" style={{ textAlign: 'right' }}>{cantonTxt}<br />{pick.lat.toFixed(5)}, {pick.lng.toFixed(5)}</div>
          </div>
          {pick.region ? <RegionFacts r={pick.region} compact /> : <p className="small muted">{t('m.resolving')}</p>}
          {pick.region && !pick.region.lake && <p className="alert alert-dikkat small">{t('m.notLake')}</p>}
          {pick.region?.lake && pick.region.shoreDist != null && pick.region.shoreDist < -25 && <p className="alert small">{t('m.onWater', { m: Math.round(-pick.region.shoreDist) })}</p>}
          <div className="form" style={{ marginTop: 10 }}>
            <input placeholder={pick.region?.lake ? t('m.autoName', { lake: pick.region.lake.name }) : t('m.namePh')} value={name} onChange={(e) => setName(e.target.value)} />
            <div className="btnrow" style={{ marginTop: 0 }}>
              <button className="btn" style={{ flex: 1 }} onClick={() => addSpot(false)} disabled={!inCH(pick)}>{t('m.save')}</button>
              <a className="nav-btn" href={navUrl(pick.lat, pick.lng)} target="_blank" rel="noreferrer" aria-label={t('nav.go')} title={t('nav.go')}><IcNav size={18} /></a>
              <button className="btn-ghost heartbtn" onClick={() => addSpot(true)} disabled={!inCH(pick)} aria-label={t('fav.add')}><IcHeart size={18} /></button>
            </div>
          </div>
        </Card>
      ) : (
        /* Fishbrain-like panel under the map: places, catches at this lake, baits at this lake */
        <section className="msheet">
          <div className="utabs msheet-tabs" role="tablist">
            <button role="tab" aria-selected={sheet === 'spots'} className={sheet === 'spots' ? 'on' : ''} onClick={() => setSheet('spots')}>{app.spots.length > 1 ? t('ms.spots', { n: app.spots.length }) : t('ms.spotsT')}</button>
            <button role="tab" aria-selected={sheet === 'catches'} className={sheet === 'catches' ? 'on' : ''} onClick={() => setSheet('catches')}>{posts ? t('ms.catches', { n: posts.length }) : t('ms.catchesT')}</button>
            <button role="tab" aria-selected={sheet === 'baits'} className={sheet === 'baits' ? 'on' : ''} onClick={() => setSheet('baits')}>{t('bb.tab')}</button>
          </div>
          {sheet === 'spots' && (
            <>
              <ul className="ms-spots">
                {[...app.spots].sort((a, b) => Number(!!b.fav) - Number(!!a.fav)).map((s) => (
                  <li key={s.id} className={s.id === app.spot.id ? 'on' : ''}>
                    <button className="ms-spot" onClick={() => { app.selectSpot(s.id); map.current?.setView([s.lat, s.lng], 17); }}><IcPin size={18} /><b>{s.builtin ? t('spot.main') : s.name}</b></button>
                    <button className={`heart ${s.fav ? 'on' : ''}`} onClick={() => app.toggleFav(s.id)} aria-label={s.fav ? t('fav.remove') : t('fav.add')}><IcHeart size={18} filled={!!s.fav} /></button>
                    <a className="nav-btn sm" href={navUrl(s.lat, s.lng)} target="_blank" rel="noreferrer" aria-label={t('nav.go')} title={t('nav.go')}><IcNav size={16} /></a>
                    {!s.builtin && <button className="icon-btn" onClick={() => app.removeSpot(s.id)} aria-label={t('m.delete')}><IcClose size={16} /></button>}
                  </li>
                ))}
              </ul>
              {jump.length > 0 && (
                <div className="chiprow ms-jump" role="group" aria-label={t('m.jump')}>
                  {jump.map((l) => <button key={l.gkz} onClick={() => { map.current?.fitBounds([[l.bbox[0], l.bbox[1]], [l.bbox[2], l.bbox[3]]], { padding: [16, 16] }); }}>{l.name}</button>)}
                </div>
              )}
              {nearest && nearest.d < 5000 && <button className="pn-link" onClick={() => { app.selectSpot(nearest.s.id); map.current?.setView([nearest.s.lat, nearest.s.lng], 17); }}>{t('m.nearYou', { name: nearest.s.builtin ? t('spot.main') : nearest.s.name, d: Math.round(nearest.d) })}</button>}
            </>
          )}
          {sheet === 'catches' && (
            posts === null ? <p className="small muted">{t('app.loading')}</p>
              : posts.length === 0 ? (
                <div className="ms-empty2">
                  {/* no shared catches yet: what works here instead (same picture cards as on Heute) */}
                  <NowPicks onOpen={(v, rig) => onGuide?.(v, rig)} />
                  <button className="btn ms-log" onClick={() => openQuickCatch()}>{t('ms.log')}</button>
                </div>
              ) : (
                <>
                {new Set(posts.map((p) => p.species)).size > 1 && (
                  <div className="chiprow ms-fsp">
                    <button className={!fsp ? 'on' : ''} onClick={() => setFsp('')}>{t('cm.allFish')}</button>
                    {[...new Set(posts.map((p) => p.species))].map((sp) => <button key={sp} className={fsp === sp ? 'on' : ''} onClick={() => setFsp(fsp === sp ? '' : sp)}>{t(spNameKey(sp))}</button>)}
                  </div>
                )}
                <div className="ms-grid">
                  {posts.filter((p) => !fsp || p.species === fsp).map((p) => (
                    <button key={p.id} onClick={() => onOpenPost?.(p.id)} aria-label={p.species}>
                      <img src={p.img} alt="" loading="lazy" decoding="async" />
                      <span>{t(spNameKey(p.species))}</span>
                    </button>
                  ))}
                </div>
                </>
              )
          )}
          {sheet === 'baits' && <BestBaits initial="now" />}
        </section>
      )}
    </div>
  );
}
