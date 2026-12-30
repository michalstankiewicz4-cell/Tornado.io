"""Zapis siatki modelu na planetę (tools/globe/pack.py; używa go bake.py, czyta js/globe/models/baked.js). Mniej więcej połowa zwykłego zapisu:
trójkąty w kolejności sąsiadów, wierzchołki w kolejności użycia, a zamiast wartości różnice do poprzednich, w osobnych bajtach, spakowane (deflate).
Układ: u32 wierzchołki, u32 trójkąty, f32 min[3], max[3], potem spakowane: położenia (13 bitów), numery, barwy sRGB."""
import struct, zlib
import numpy as np
BITS = 13
def pack(X, F, C):
    lo, hi = X.min(0), X.max(0); q = np.round((X - lo) / (hi - lo + 1e-9) * (2 ** BITS - 1)).astype(np.int64); cen = q[F].mean(1).astype(np.int64) >> (BITS - 10); m = np.zeros(len(F), np.int64)
    for i in range(10):
        for k in range(3): m |= ((cen[:, k] >> i) & 1) << (3 * i + k)
    F = F[np.argsort(m, kind='stable')].reshape(-1); _, first = np.unique(F, return_index=True); order = F[np.sort(first)]; rm = np.zeros(len(X), np.int64); rm[order] = np.arange(len(order)); I = rm[F]; q = q[order]; c = np.asarray(C)[order, :3].astype(np.int64); n = len(order)
    d = np.maximum.accumulate(np.r_[-1, I[:-1]]) + 1 - I; dq = np.diff(q, axis=0, prepend=0) & 0xffff; dc = np.diff(c, axis=0, prepend=0) & 255
    raw = dq.T.astype('<u2').copy().view('u1').reshape(3, n, 2).transpose(0, 2, 1).tobytes() + d.astype('<u4').view('u1').reshape(-1, 4).T.tobytes() + dc.T.astype('u1').tobytes()
    return struct.pack('<II6f', n, len(I) // 3, *lo, *hi) + zlib.compress(raw, 9)
