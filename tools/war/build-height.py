#!/usr/bin/env python3
"""Teren do gry strategicznej: assets/war/height.png i land.png. Użycie: python3 tools/war/build-height.py <elev-4320.png> <ne_10m_urban_areas.geojson>.
Wysokości: NOAA ETOPO1 (domena publiczna) w siatce 5 minut z repozytorium linad3d/contourlines (MIT), piksel R·256 + G = metry + 11000.
Rzut jak w europe.json (LAEA 49,5° N, 10,5° E), komórka 2 km. height.png: metry = R·256 + G.
land.png: R — falistość (odchylenie wysokości w okolicy), metry / 2; G — udział lasu odczytany z zieleni na zdjęciu NASA Blue Marble
(assets/earth/earth.jpg); B — zabudowa (obszary miejskie Natural Earth)."""
import sys, os, math, json, numpy as np
from PIL import Image
from scipy.ndimage import uniform_filter, distance_transform_edt, zoom
import cv2
D = sys.argv[1]; OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'war'); M = json.load(open(f'{OUT}/europe.json')); RE = 6371000.0; F0, L0 = math.radians(49.5), math.radians(10.5)
X0, Y0, W, H, S = -1160000, 860000, 2160, 1760, 1000.0   # lewy górny róg, liczba komórek, metry
jj, ii = np.mgrid[0:H // 2, 0:W // 2]; x, y = X0 + (ii + 0.5) * 2 * S, Y0 - (jj + 0.5) * 2 * S; rho = np.hypot(x, y); c = 2 * np.arcsin(rho / 2 / RE); la = np.degrees(np.arcsin(np.cos(c) * math.sin(F0) + y * np.sin(c) * math.cos(F0) / rho)); lo = np.degrees(L0 + np.arctan2(x * np.sin(c), rho * math.cos(F0) * np.cos(c) - y * math.sin(F0) * np.sin(c)))
Z = np.array(Image.open(D)).astype(np.float32); Z = np.maximum(0, Z[..., 0] * 256 + Z[..., 1] - 11000); eh, ew = Z.shape; mx, my = ((lo + 180) / 360 * ew - 0.5).astype(np.float32), ((90 - la) / 180 * eh - 0.5).astype(np.float32); h = cv2.remap(Z, mx, my, cv2.INTER_CUBIC); h = np.maximum(0, h); m1 = cv2.blur(Z, (3, 3)); sd = np.sqrt(np.maximum(0, cv2.blur(Z * Z, (3, 3)) - m1 * m1)); r = np.minimum(200, 5 + cv2.remap(sd, mx, my, cv2.INTER_LINEAR) * 0.42)
land = np.zeros((H, W), np.uint8)
for reg in M['regions']:
    for g in reg['rings']: p = np.array(g).reshape(-1, 2); cv2.fillPoly(land, [np.round(np.stack([(p[:, 0] - X0) / S, (Y0 - p[:, 1]) / S], 1) * 16).astype(np.int32)], 1, shift=4)
far = distance_transform_edt(1 - land)[::2, ::2]; h *= np.clip((130 - far) / 30, 0, 1); q = np.round(h).astype(int); Image.fromarray(np.stack([q >> 8, q & 255, q * 0], 2).astype(np.uint8)).save(f'{OUT}/height.png', optimize=True)
u8 = np.zeros((H, W), np.uint8)
def lae(lon, lat): l, f = np.radians(lon) - L0, np.radians(lat); k = np.sqrt(2 / (1 + math.sin(F0) * np.sin(f) + math.cos(F0) * np.cos(f) * np.cos(l))); return RE * k * np.cos(f) * np.sin(l), RE * k * (math.cos(F0) * np.sin(f) - math.sin(F0) * np.cos(f) * np.cos(l))
for f in json.load(open(sys.argv[2]))['features']:
    g = f['geometry']
    for P in ([g['coordinates']] if g['type'] == 'Polygon' else g['coordinates']):
        q = np.array(P[0])[:, :2]
        if q[:, 0].max() < -6 or q[:, 0].min() > 26 or q[:, 1].max() < 41 or q[:, 1].min() > 57: continue
        x, y = lae(q[:, 0], q[:, 1]); cv2.fillPoly(u8, [np.round(np.stack([(x - X0) / S, (Y0 - y) / S], 1) * 16).astype(np.int32)], 255, shift=4)
urb = u8.reshape(H // 2, 2, W // 2, 2).mean((1, 3)); E = np.array(Image.open(f'{OUT}/../earth/earth.jpg').convert('RGB')).astype(np.float32); eh, ew = E.shape[:2]; rgb = cv2.remap(E, ((lo + 180) / 360 * ew).astype(np.float32), ((90 - la) / 180 * eh).astype(np.float32), cv2.INTER_LINEAR); lum = rgb.mean(2); L = land.reshape(H // 2, 2, W // 2, 2).max((1, 3)) > 0; dk = lum - 1.5 * (rgb[..., 1] - rgb[..., 0]); wood = (1 - np.searchsorted(np.sort(dk[L]), dk) / L.sum()) ** 2; wood[rgb[..., 2] > rgb[..., 1]] = 0   # im ciemniejsza zieleń, tym więcej lasu; średnio 1/3 lądu, jak w tych krajach
Image.fromarray(np.stack([np.clip(r / 2, 0, 255), wood * 255, urb], 2).astype(np.uint8)).save(f'{OUT}/land.png', optimize=True); print('las średnio', wood[L].mean(), 'miasta', (urb[L] / 255).mean())
print('najwyżej', h.max(), 'm, falistość do', r.max()); json.dump(dict(x0=X0, y0=Y0, w=W // 2, h=H // 2, s=2 * S), open(f'{OUT}/height.json', 'w'))
