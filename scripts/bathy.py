"""
Build depth grids for the app from swisstopo swissBATHY3D (Zürichsee, survey 2014, LV95 / LN02).
Reads ASCII XYZ points from stdin (E N H), bins them into Web-Mercator (EPSG:3857) aligned grids and
writes RGBA PNGs: value = round(H*100) - 25000 encoded as R=hi byte, G=lo byte, A=255 (A=0 = no data).
"""
import sys, json, io, itertools
import numpy as np
import pandas as pd
from pyproj import Transformer
from PIL import Image

class PrependReader:
    def __init__(self, first, f): self.first, self.f = first, f
    def read(self, n=-1):
        if self.first:
            out, self.first = self.first, ''
            return out
        return self.f.read(n if n and n > 0 else 1 << 20)
    def __iter__(self): return self
    def __next__(self):
        line = self.read()
        if not line: raise StopIteration
        return line

OUT = sys.argv[1]
import os; os.makedirs(OUT, exist_ok=True)
tf = Transformer.from_crs(2056, 3857, always_xy=True)
to_ll = Transformer.from_crs(3857, 4326, always_xy=True)
fr_ll = Transformer.from_crs(4326, 3857, always_xy=True)

def grid(name, lon0, lat0, lon1, lat1, ground_m):
    x0, y0 = fr_ll.transform(lon0, lat0); x1, y1 = fr_ll.transform(lon1, lat1)
    lat_c = (lat0 + lat1) / 2
    px = ground_m / np.cos(np.radians(lat_c))  # 3857 metres per pixel for ~ground_m on the ground
    w = int(np.ceil((x1 - x0) / px)); h = int(np.ceil((y1 - y0) / px))
    return dict(name=name, x0=x0, y1=y0 + h * px, px=px, w=w, h=h, ground_m=ground_m,
                s=np.zeros(w * h, np.float64), n=np.zeros(w * h, np.int32))

MODE = sys.argv[2] if len(sys.argv) > 2 else 'zurich'
G = [grid('au', 8.620, 47.232, 8.675, 47.265, 2.0), grid('lake', 8.515, 47.190, 8.835, 47.372, 10.0)] if MODE == 'zurich' else [grid('zug', 8.42, 47.03, 8.56, 47.20, 10.0)]

stdin = io.TextIOWrapper(sys.stdin.buffer, encoding='latin-1', newline='')
first = stdin.readline()
sep = ';' if ';' in first else (',' if ',' in first else r'\s+')
print('first line:', repr(first[:80]), 'sep:', sep, file=sys.stderr)
reader = pd.read_csv(PrependReader(first, stdin), sep=sep, header=None, usecols=[0, 1, 2], names=['e', 'n', 'h'],
                     dtype=str, chunksize=4_000_000, engine='c', on_bad_lines='skip')
total = 0
for ch in reader:
    e = pd.to_numeric(ch['e'], errors='coerce').values; n = pd.to_numeric(ch['n'], errors='coerce').values; hgt = pd.to_numeric(ch['h'], errors='coerce').values
    m = np.isfinite(e) & np.isfinite(n) & np.isfinite(hgt)
    x, y = tf.transform(e[m], n[m]); hgt = hgt[m]
    total += len(hgt)
    for g in G:
        i = np.floor((x - g['x0']) / g['px']).astype(np.int64)
        j = np.floor((g['y1'] - y) / g['px']).astype(np.int64)
        ok = (i >= 0) & (i < g['w']) & (j >= 0) & (j < g['h'])
        k = j[ok] * g['w'] + i[ok]
        g['s'] += np.bincount(k, weights=hgt[ok], minlength=g['w'] * g['h'])
        g['n'] += np.bincount(k, minlength=g['w'] * g['h']).astype(np.int32)
    print('points', total, file=sys.stderr, flush=True)

import os
prev = json.load(open(f'{OUT}/meta.json')) if MODE != 'zurich' and os.path.exists(f'{OUT}/meta.json') else None
meta = {'source': 'swisstopo swissBATHY3D Zürichsee (Datenstand 2014), LV95/LN02', 'licence': 'Open Government Data, Quelle: swisstopo',
        'encoding': 'H_cm = R*256+G + 25000; A=0 no data', 'coverage_note': 'Nur Hauptsee, nur Tiefen ab ca. 5 m', 'points': int(total), 'grids': {}}
for g in G:
    with np.errstate(invalid='ignore', divide='ignore'):
        mean = g['s'] / g['n']
    v = np.where(g['n'] > 0, np.round(mean * 100) - 25000, -1).astype(np.int64)
    valid = (g['n'] > 0) & (v >= 0) & (v < 65536)
    rgba = np.zeros((g['h'] * g['w'], 4), np.uint8)
    rgba[valid, 0] = (v[valid] >> 8) & 255; rgba[valid, 1] = v[valid] & 255; rgba[valid, 3] = 255
    Image.fromarray(rgba.reshape(g['h'], g['w'], 4), 'RGBA').save(f"{OUT}/{g['name']}.png", optimize=True)
    lon0, lat1 = to_ll.transform(g['x0'], g['y1']); lon1, lat0 = to_ll.transform(g['x0'] + g['w'] * g['px'], g['y1'] - g['h'] * g['px'])
    hv = mean[g['n'] > 0]
    meta['grids'][g['name']] = {'file': f"{g['name']}.png", 'w': g['w'], 'h': g['h'], 'x0': g['x0'], 'y1': g['y1'], 'px': g['px'],
                                'ground_m': g['ground_m'], 'bounds': [[lat0, lon0], [lat1, lon1]], 'cells': int(valid.sum()),
                                'h_min': float(hv.min()) if hv.size else None, 'h_max': float(hv.max()) if hv.size else None}
if prev:
    prev['grids'].update(meta['grids']); prev.setdefault('extra', {})[MODE] = {'source': 'swisstopo swissBATHY3D Zugersee (Datenstand 2016)', 'points': meta['points']}
    meta = prev
json.dump(meta, open(f'{OUT}/meta.json', 'w'), indent=1)
print(json.dumps(meta, indent=1))
