"""
Build static, Switzerland-wide reference data for the app (run in GitHub Actions; needs network).

Outputs in public/meta/:
  smn.json      SwissMetNet stations that measure 10-min wind + gust + direction (MeteoSwiss OGD metadata)
  lakes.json    index of Swiss lakes >= 0.1 km² (BAFU VECTOR25 "Seen" via api3.geo.admin.ch): name, gkz, area, max depth, altitude, bbox
  lake/<gkz>.json  simplified lake polygon (WGS84) for shore direction / fetch computations
  osm.json      OpenStreetMap piers and fishing spots in Switzerland (ODbL, © OpenStreetMap contributors)
Every file carries its source, licence and the build time.
"""
import csv, io, json, os, sys, time, urllib.parse, urllib.request
from datetime import datetime, timezone

OUT = sys.argv[1] if len(sys.argv) > 1 else 'public/meta'
os.makedirs(f'{OUT}/lake', exist_ok=True)
NOW = datetime.now(timezone.utc).isoformat(timespec='seconds')
UA = {'User-Agent': 'au-fish-intelligence-meta/1.0 (github.com/suathuman/au-fish-intelligence)'}

def get(url, data=None, tries=4):
    for i in range(tries):
        try:
            req = urllib.request.Request(url, data=data, headers=UA)
            with urllib.request.urlopen(req, timeout=180) as r:
                return r.read()
        except Exception as e:
            print('retry', i, url[:120], e, file=sys.stderr); time.sleep(5 * (i + 1))
    raise RuntimeError('failed ' + url)

def dump(name, obj):
    with open(f'{OUT}/{name}', 'w', encoding='utf-8') as f:
        json.dump(obj, f, ensure_ascii=False, separators=(',', ':'))

# ---------- SwissMetNet stations ----------
def smn():
    base = 'https://data.geo.admin.ch/ch.meteoschweiz.ogd-smn/'
    st = list(csv.DictReader(io.StringIO(get(base + 'ogd-smn_meta_stations.csv').decode('latin-1')), delimiter=';'))
    print('smn stations columns', list(st[0].keys()), file=sys.stderr)
    inv = None
    try:
        rows = list(csv.DictReader(io.StringIO(get(base + 'ogd-smn_meta_datainventory.csv').decode('latin-1')), delimiter=';'))
        print('inventory columns', list(rows[0].keys()), file=sys.stderr)
        inv = {}
        for r in rows:
            inv.setdefault(r.get('station_abbr', '').upper(), set()).add(r.get('parameter_shortname', ''))
    except Exception as e:
        print('no inventory', e, file=sys.stderr)
    col = lambda r, *keys: next((r[k] for k in r if all(x in k for x in keys)), '')
    out = []
    for r in st:
        abbr = (r.get('station_abbr') or '').upper()
        try:
            lat = float(col(r, 'wgs84_lat')); lng = float(col(r, 'wgs84_lon'))
        except ValueError:
            continue
        params = inv.get(abbr, set()) if inv is not None else None
        wind = params is None or {'fu3010z0', 'fu3010z1', 'dkl010z0'} <= params
        if not wind:
            continue
        out.append({'abbr': abbr, 'name': r.get('station_name', ''), 'canton': r.get('station_canton', ''), 'lat': round(lat, 5), 'lng': round(lng, 5),
                    'alt': float(col(r, 'height_masl') or 0) or None, 'pressure': params is None or 'prestas0' in params, 'rain': params is None or 'rre150z0' in params})
    dump('smn.json', {'source': 'MeteoSchweiz SwissMetNet OGD metadata (ogd-smn_meta_stations.csv, ogd-smn_meta_datainventory.csv)', 'licence': 'Open Government Data, Quelle: MeteoSchweiz',
                      'built': NOW, 'inventoryChecked': inv is not None, 'stations': out})
    print('smn wind stations', len(out), file=sys.stderr)

# ---------- Lakes (VECTOR25) ----------
def lakes():
    from shapely.geometry import shape, mapping
    seen, counts = {}, {}
    def q1(text):
        q = urllib.parse.urlencode({'layer': 'ch.bafu.vec25-seen', 'searchText': text, 'searchField': 'name', 'returnGeometry': 'true',
                                    'geometryFormat': 'geojson', 'sr': '4326', 'contains': 'true'})
        res = json.loads(get('https://api3.geo.admin.ch/rest/services/api/MapServer/find?' + q)).get('results', [])
        counts[text] = len(res)
        for f in res:
            seen[f['id']] = f
        return len(res)
    letters = 'abcdefghijklmnopqrstuvwxyzäöüè'
    for ch in letters:
        # the find service may cap the result list: if a letter returns a round/large number, also search two-letter strings
        if q1(ch) >= 200:
            for c2 in letters:
                q1(ch + c2)
    for name in ['Bodensee', 'Untersee', 'Zellersee', 'Gnadensee', 'Rhein', 'Obersee']:  # Untersee was missing (2026-11-09)
        q1(name)
    print('vec25 features', len(seen), file=sys.stderr)
    # diagnostics: which features exist for the Bodensee area and what attributes they carry
    diag = [{'id': f['id'], **{k: v for k, v in (f.get('attributes') or f.get('properties') or {}).items() if k != 'the_geom'}}
            for f in seen.values() if any(w in str((f.get('attributes') or f.get('properties') or {}).get('name', '')) for w in ('Boden', 'Unter', 'Zeller', 'Gnaden'))]
    dump('diag_vec25.json', {'built': NOW, 'counts': counts, 'bodensee': diag})
    by_gkz = {}
    for f in seen.values():
        a = f.get('attributes') or f.get('properties') or {}
        gkz = a.get('gewaesserkennzahl')
        g = shape(f['geometry'])
        # area from the attribute, or (when it is missing) from the geometry (deg² → km² at ~46.8° N)
        km2 = a.get('seeflaeche_km2')
        if not km2:  # missing or 0 (VECTOR25 'Untersee' carries 0.0)
            km2 = g.area * 111.32 * 111.32 * 0.684
        if not gkz or km2 < 0.1:
            continue
        if gkz in by_gkz:  # some lakes are split into several features (e.g. Zugersee) — union them
            by_gkz[gkz]['geom'] = by_gkz[gkz]['geom'].union(g)
            continue
        by_gkz[gkz] = {'gkz': gkz, 'name': a.get('name'), 'km2': round(km2, 2), 'maxDepth': a.get('tiefe_see_m') or None,
                       'alt': a.get('hoehenlage_muem') or None, 'regulated': a.get('reguliert') == 1, 'type': a.get('seetyp'), 'geom': g}
    index = []
    for gkz, L in by_gkz.items():
        g = L.pop('geom').simplify(0.00004, preserve_topology=True)  # ~3–4 m
        b = g.bounds
        L['bbox'] = [round(b[1], 5), round(b[0], 5), round(b[3], 5), round(b[2], 5)]  # [s, w, n, e]
        c = g.representative_point(); L['center'] = [round(c.y, 5), round(c.x, 5)]
        geo = mapping(g)
        rnd = lambda co: [round(co[0], 5), round(co[1], 5)]
        polys = [geo['coordinates']] if geo['type'] == 'Polygon' else list(geo['coordinates'])
        poly = [[[rnd(p) for p in ring] for ring in pol] for pol in polys]
        dump(f'lake/{gkz}.json', {**L, 'poly': poly})
        index.append(L)
    index.sort(key=lambda x: -(x['km2'] or 0))
    dump('lakes.json', {'source': 'BAFU / swisstopo VECTOR25 Seen (ch.bafu.vec25-seen) via api3.geo.admin.ch', 'licence': 'Open Government Data, Quelle: BAFU / swisstopo',
                        'built': NOW, 'lakes': index})
    print('lakes', len(index), file=sys.stderr)

# ---------- OpenStreetMap piers / fishing spots ----------
def osm():
    q = '''[out:json][timeout:240];
area["ISO3166-1"="CH"][admin_level=2]->.ch;
(
  nwr["leisure"="fishing"](area.ch);
  nwr["man_made"="pier"](area.ch);
  nwr["fishing"="yes"](area.ch);
);
out center tags;'''
    j = json.loads(get('https://overpass-api.de/api/interpreter', data=urllib.parse.urlencode({'data': q}).encode()))
    keep = []
    for e in j.get('elements', []):
        lat = e.get('lat') or (e.get('center') or {}).get('lat'); lng = e.get('lon') or (e.get('center') or {}).get('lon')
        if lat is None:
            continue
        t = e.get('tags', {})
        kind = 'fishing' if t.get('leisure') == 'fishing' or t.get('fishing') == 'yes' else 'pier'
        keep.append({'id': f"{e['type'][0]}{e['id']}", 'lat': round(lat, 6), 'lng': round(lng, 6), 'kind': kind,
                     'name': t.get('name'), 'access': t.get('access'), 'fishing': t.get('fishing'), 'ferry': t.get('amenity') == 'ferry_terminal' or 'ferry' in (t.get('public_transport') or '')})
    dump('osm.json', {'source': 'OpenStreetMap via Overpass API (leisure=fishing, man_made=pier, fishing=yes)', 'licence': 'ODbL — © OpenStreetMap contributors',
                      'built': NOW, 'note': 'Community data: existence, access and fishing permission are not verified.', 'spots': keep})
    print('osm spots', len(keep), file=sys.stderr)

for step in (smn, lakes, osm):
    try:
        step()
    except Exception as e:
        print('STEP FAILED', step.__name__, repr(e), file=sys.stderr)
        if step is lakes:
            raise
