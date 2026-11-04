"""
Depth grids for every lake in swisstopo swissBATHY3D (discovered via the STAC API).

For each STAC item: download the XYZ zip (LV95 / LN02), bin points into a Web-Mercator aligned grid
(resolution chosen from the lake size) and write public/bathy/<item>.png (+ entry in meta.json "grids").
Encoding is identical to scripts/bathy.py: H_cm = R*256 + G + 25000, A=0 = no data.
Existing grids "au", "lake" (Zürichsee) and "zug" are kept untouched.
"""
import io, json, math, os, subprocess, sys, time, urllib.request, zipfile
import numpy as np
import pandas as pd
from pyproj import Transformer
from PIL import Image

OUT = sys.argv[1] if len(sys.argv) > 1 else 'public/bathy'
SKIP = set(sys.argv[2].split(',')) if len(sys.argv) > 2 and sys.argv[2] else set()
STAC = 'https://data.geo.admin.ch/api/stac/v0.9/collections/ch.swisstopo.swissbathy3d/items?limit=100'
tf = Transformer.from_crs(2056, 3857, always_xy=True)
to_ll = Transformer.from_crs(3857, 4326, always_xy=True)
fr_ll = Transformer.from_crs(4326, 3857, always_xy=True)

def get(url):
    for i in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'au-fish-intelligence/1.0'}), timeout=600) as r:
                return r.read()
        except Exception as e:
            print('retry', i, url, e, file=sys.stderr); time.sleep(10 * (i + 1))
    raise RuntimeError(url)

meta = json.load(open(f'{OUT}/meta.json'))
meta.setdefault('lakes', {})
items = json.loads(get(STAC))['features']
print('STAC items', [it['id'] for it in items], file=sys.stderr)

for it in items:
    iid = it['id']
    slug = iid.replace('swissbathy3d_', '')
    if slug in SKIP or slug in meta['lakes']:
        print('skip', slug, file=sys.stderr); continue
    asset = next((a for k, a in it['assets'].items() if k.endswith('.xyz.zip') and '2056_5728' in k), None) \
        or next((a for k, a in it['assets'].items() if k.endswith('.xyz.zip')), None)
    if not asset:
        print('no xyz asset', iid, list(it['assets']), file=sys.stderr); continue
    w0, s0, e0, n0 = it['bbox']
    pad = 0.003
    w0, s0, e0, n0 = w0 - pad, s0 - pad, e0 + pad, n0 + pad
    x0, y0 = fr_ll.transform(w0, s0); x1, y1 = fr_ll.transform(e0, n0)
    lat_c = (s0 + n0) / 2
    area_ground = (x1 - x0) * (y1 - y0) * math.cos(math.radians(lat_c)) ** 2
    ground_m = max(5.0, math.ceil(math.sqrt(area_ground / 9e6)))  # ≤ ~9 M cells
    px = ground_m / math.cos(math.radians(lat_c))
    W = int(math.ceil((x1 - x0) / px)); H = int(math.ceil((y1 - y0) / px))
    S = np.zeros(W * H); N = np.zeros(W * H, np.int32)
    print(slug, 'grid', W, H, 'ground', ground_m, 'm', asset['href'], file=sys.stderr, flush=True)
    path = f'/tmp/{slug}.zip'
    subprocess.run(['curl', '-fL', '--retry', '4', '-o', path, asset['href']], check=True)
    total = 0
    with zipfile.ZipFile(path) as z:
        for name in z.namelist():
            if not name.lower().endswith(('.xyz', '.txt', '.csv')):
                continue
            with z.open(name) as f:
                first = f.readline().decode('latin-1')
            sep = ';' if ';' in first else (',' if ',' in first else r'\s+')
            with z.open(name) as f:
                txt = io.TextIOWrapper(f, encoding='latin-1', newline='')
                for ch in pd.read_csv(txt, sep=sep, header=None, usecols=[0, 1, 2], names=['e', 'n', 'h'],
                                      dtype=str, chunksize=4_000_000, engine='c', on_bad_lines='skip'):
                    e = pd.to_numeric(ch['e'], errors='coerce').values; n = pd.to_numeric(ch['n'], errors='coerce').values; h = pd.to_numeric(ch['h'], errors='coerce').values
                    m = np.isfinite(e) & np.isfinite(n) & np.isfinite(h)
                    x, y = tf.transform(e[m], n[m]); h = h[m]
                    i = np.floor((x - x0) / px).astype(np.int64); j = np.floor((y0 + H * px - y) / px).astype(np.int64)
                    ok = (i >= 0) & (i < W) & (j >= 0) & (j < H)
                    k = j[ok] * W + i[ok]
                    S += np.bincount(k, weights=h[ok], minlength=W * H); N += np.bincount(k, minlength=W * H).astype(np.int32)
                    total += int(ok.sum())
                    print(slug, 'points', total, file=sys.stderr, flush=True)
    os.remove(path)
    if total == 0:
        print('NO POINTS', slug, file=sys.stderr); continue
    with np.errstate(invalid='ignore', divide='ignore'):
        mean = S / N
    v = np.where(N > 0, np.round(mean * 100) - 25000, -1).astype(np.int64)
    valid = (N > 0) & (v >= 0) & (v < 65536)
    rgba = np.zeros((H * W, 4), np.uint8)
    rgba[valid, 0] = (v[valid] >> 8) & 255; rgba[valid, 1] = v[valid] & 255; rgba[valid, 3] = 255
    Image.fromarray(rgba.reshape(H, W, 4), 'RGBA').save(f'{OUT}/{slug}.png', optimize=True)
    y1g = y0 + H * px
    lon0, lat1 = to_ll.transform(x0, y1g); lon1, lat0 = to_ll.transform(x0 + W * px, y1g - H * px)
    hv = mean[N > 0]
    meta['grids'][slug] = {'file': f'{slug}.png', 'w': W, 'h': H, 'x0': x0, 'y1': y1g, 'px': px, 'ground_m': ground_m,
                           'bounds': [[lat0, lon0], [lat1, lon1]], 'cells': int(valid.sum()), 'h_min': float(hv.min()), 'h_max': float(hv.max())}
    meta['lakes'][slug] = {'stac': iid, 'title': it.get('properties', {}).get('title'), 'updated': it.get('properties', {}).get('updated'),
                           'points': total, 'href': asset['href']}
    json.dump(meta, open(f'{OUT}/meta.json', 'w'), indent=1)
    print('done', slug, total, file=sys.stderr, flush=True)

json.dump(meta, open(f'{OUT}/meta.json', 'w'), indent=1)
print(json.dumps({k: v for k, v in meta['lakes'].items()}, indent=1))
