#!/usr/bin/env python3
"""Model wulkanu na planetę: prawdziwa rzeźba z Krainy wulkanu (mapa wys.webp, punkt co 12 m) i zasięg lawy (lawa.webp).
Siatka biegunowa wokół krateru, gęstsza przy szczycie → assets/globe/volcano.bin (opis układu bajtów: js/globe/models/volcano.js).
Użycie: python3 tools/globe/volcano.py   (numpy, Pillow, opencv)"""
import cv2, numpy as np
from PIL import Image
D = 'kraina-wulkanu/dane/mapy/'; VOL = (10000, 9000); S = 49152; NA, NR, RAD = 288, 112, 7600.   # środek krateru, kąty, pierścienie, promień (m)
LO, LS = (8400., 6400.), 12288.   # środek i bok mapy lawy (src/tsl/swiatlo.js)
a = np.asarray(Image.open(D + 'wys.webp')).astype(np.float32); H = (a[..., 1] * 256 + a[..., 0]) * .08 + 400
l = np.asarray(Image.open(D + 'lawa.webp')).astype(np.float32)[:, :1536, 1] / 255
if __name__ == '__main__':
    # środek: najniższy punkt krateru wśród brzegu — szukamy miejsca, wokół którego pierścień 300 m jest najwyższy
    best = max((np.mean([H[int((VOL[1] + dy + 300 * np.sin(t)) / 12 + 2048), int((VOL[0] + dx + 300 * np.cos(t)) / 12 + 2048)] for t in np.linspace(0, 6.28, 24)]), dx, dy) for dx in range(-240, 241, 24) for dy in range(-240, 241, 24))
    cx, cy = VOL[0] + best[1], VOL[1] + best[2]; print('krater', cx, cy, 'brzeg', round(best[0]))
    u = np.arange(NR + 1) / NR; r = RAD * (0.35 * u + 0.65 * u ** 2.2); t = np.arange(NA) / NA * 2 * np.pi
    X = cx + r[:, None] * np.cos(t); Y = cy + r[:, None] * np.sin(t); m = lambda A, x, y: cv2.remap(A, x.astype(np.float32), y.astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT)
    G = cv2.GaussianBlur(H, (0, 0), 2.5); z = m(G, X / 12 + 2047.5, Y / 12 + 2047.5); z0 = np.median(z[-1])
    L = m(cv2.GaussianBlur(l, (0, 0), 5), ((X - LO[0]) / LS + .5) * 1536 - .5, ((Y - LO[1]) / LS + .5) * 1536 - .5)
    print('podnóże', round(float(z0)), 'szczyt', round(float(z.max())), 'lawa', round(float((L > .3).mean()), 3), 'dno krateru', [round(float(q)) for q in z[:12].mean(1)])
    q = np.clip((z - z0) / 3000 * 65535, 0, 65535).astype('<u2'); b = np.array([NA, NR], '<u2').tobytes() + r.astype('<f4').tobytes() + q.tobytes() + (np.clip(L * 1.6, 0, 1) * 255).astype(np.uint8).tobytes()
    open('assets/globe/volcano.bin', 'wb').write(b); print(len(b), 'bajtów')
