#!/usr/bin/env python3
"""Obrazy Ziemi dla dużych rakiet (assets/earth/). Źródła:
  - NASA Blue Marble i Black Marble oraz mapa wysokości z paczki npm three-globe (example/img; zdjęcia NASA — domena publiczna),
  - linie brzegowe Natural Earth z paczki npm world-atlas (land-50m.json, land-10m.json; domena publiczna).
Użycie: python3 tools/earth/build-earth.py <three-globe/example/img> <world-atlas>
Wynik: earth.jpg — kolory; earth-data.jpg — R wysokość, G odległość od brzegu (128 = brzeg, więcej = ląd), B światła nocne;
coast-<miejsce>.png — dokładny brzeg 800 × 800 km wokół wyrzutni (rzut prostokątny, północ u góry), tak samo zapisany."""
import sys, json, math, os
import numpy as np, cv2
from PIL import Image
from scipy.ndimage import distance_transform_edt as edt
IMG, ATL = sys.argv[1:3]; OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'earth')
SITES = {'andoya': (69.294, 16.02), 'ustka': (54.58, 16.86), 'kourou': (5.24, -52.77), 'canaveral': (28.56, -80.58), 'mahia': (-39.262, 177.864)}

def rings(f):
    t = json.load(open(f)); s, o = t['transform']['scale'], t['transform']['translate']; arcs = []
    for a in t['arcs']: arcs.append(np.cumsum(np.array(a, float), 0) * s + o)
    out = []
    def poly(p):
        for r in p:
            pts = [arcs[i] if i >= 0 else arcs[~i][::-1] for i in r]; out.append(np.concatenate([pts[0]] + [q[1:] for q in pts[1:]]))
    g = t['objects']['land']['geometries'] if 'geometries' in t['objects']['land'] else [t['objects']['land']]
    for k in g: [poly(p) for p in k['arcs']] if k['type'] == 'MultiPolygon' else poly(k['arcs'])
    return out

def signed(mask, px):   # odległość od brzegu, ±px pikseli → 0…255
    d = edt(mask) - edt(1 - mask); return np.clip(128 + d / px * 127, 0, 255)

def fill(shape, rs, scale=16):   # parzystość — dziury w pierścieniach same wychodzą
    m = np.zeros(shape, np.uint8); cv2.fillPoly(m, [np.round(r * scale).astype(np.int32) for r in rs], 1, shift=4); return m

W, H = 8192, 4096; L = []
for r in rings(f'{ATL}/land-50m.json'):   # pierścienie przez 180° rozwijane; Antarktyda domykana biegunem
    lo = np.degrees(np.unwrap(np.radians(r[:, 0]))); q = np.stack([(lo + 180) / 360 * W, (90 - r[:, 1]) / 180 * H], 1)
    if abs(lo[-1] - lo[0]) > 180: q = np.concatenate([q, [[q[-1, 0], H + 9], [q[0, 0], H + 9]]])
    for k in (-W, 0, W): L.append(q + [k, 0])
land = fill((H, W), L)
G = cv2.resize(signed(land, 24).astype(np.float32), (4096, 2048), interpolation=cv2.INTER_AREA)
R = np.array(Image.open(f'{IMG}/earth-topology.png').convert('L').resize((4096, 2048), Image.BICUBIC), np.float32)
n = np.array(Image.open(f'{IMG}/earth-night.jpg').convert('RGB'), np.float32); B = np.clip((n[..., 0] - 0.45 * n[..., 2] - 14) * 1.5, 0, 255)
Image.fromarray(np.stack([R, G, B], 2).astype(np.uint8)).save(f'{OUT}/earth-data.jpg', quality=78, subsampling=0)
Image.open(f'{IMG}/earth-blue-marble.jpg').convert('RGB').save(f'{OUT}/earth.jpg', quality=80)
fine = rings(f'{ATL}/land-10m.json'); N, SPAN, RE = 2048, 800e3, 6371e3
for k, (la, lo) in SITES.items():
    f, l = math.radians(la), math.radians(lo); E = np.array([-math.sin(l), math.cos(l), 0]); U = np.array([math.cos(f) * math.cos(l), math.cos(f) * math.sin(l), math.sin(f)]); Nn = np.array([-math.sin(f) * math.cos(l), -math.sin(f) * math.sin(l), math.cos(f)]); L = []
    for r in fine:
        a, b = np.radians(r[:, 0]), np.radians(r[:, 1]); p = np.stack([np.cos(b) * np.cos(a), np.cos(b) * np.sin(a), np.sin(b)], 1); u = p @ U
        if u.max() < 0.95: continue
        x, y = p @ E * RE, p @ Nn * RE; far = u < 0.3; s = np.hypot(x, y) + 1; x = np.where(far, x / s * 9e6, x); y = np.where(far, y / s * 9e6, y); L.append(np.stack([(x / SPAN + 0.5) * N, (0.5 - y / SPAN) * N], 1))
    m = fill((N, N), L); yy, xx = np.mgrid[0:N, 0:N]; c = m[N // 2, N // 2]; d0 = edt(1 - m)[N // 2, N // 2] * SPAN / N if not c else 0
    img = cv2.resize(signed(m, 20).astype(np.float32), (1024, 1024), interpolation=cv2.INTER_AREA); Image.fromarray(img.astype(np.uint8)).save(f'{OUT}/coast-{k}.png', optimize=True); print(k, 'ląd' if c else f'morze, brzeg {d0:.0f} m')
