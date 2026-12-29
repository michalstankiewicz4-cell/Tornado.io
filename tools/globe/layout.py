#!/usr/bin/env python3
"""Rozmieszczenie scen na planecie (strona startowa). Sceny z jednej grupy stoją blisko siebie, w nierównych odstępach, a grupy dalej od siebie
(właściciel, 2026-12-29); linia łączy grupę po kolei i nie krzyżuje się z innymi.
Użycie: python3 tools/globe/layout.py [--zapisz]  — po dodaniu sceny dopisz ją w GRUPY; --zapisz wpisuje liczby do js/globe/places.js."""
import re, sys
import numpy as np
GRUPY = {
 'krajobrazy': ['game', 'war', 'kraina-wulkanu', 'pikselowy-spacer', 'skraj-lasu'],
 'rosliny': ['dab', 'oak', 'oak-beauty', 'mikroskop'],
 'ptaki': ['golab', 'pigeon', 'city-pigeon', 'pigeon-beauty', 'hen', 'mallard', 'pelikan', 'pszczola'],
 'gady': ['terrarium', 'tree-frog', 'common-frog', 'slow-worm', 'sand-lizard', 'chameleon'],
 'ssaki': ['hamster', 'squirrel', 'animal-genetics', 'czlowiek', 'twarz'],
 'ksztalt': ['kreska', 'miod-i-sruby', 'siedem-sposobow', 'swiat-z-funkcji'],
 'warsztat': ['forge', 'engine', 'randomness', 'blackjack'],
 'niebo': ['rocket', 'sounding-rocket', 'orbital-rocket', 'ziemia', 'fireworks'],
}
R = np.random.default_rng(11); L = [x for g in GRUPY.values() for x in g]; n = len(L); G = np.concatenate([[j] * len(g) for j, g in enumerate(GRUPY.values())]); same = G[:, None] == G[None]; rad = np.radians
E = []; s = 0
for g in GRUPY.values(): E += [(s + j, s + j + 1) for j in range(len(g) - 1)]; s += len(g)
E = np.array(E); unit = lambda P: P / np.linalg.norm(P, axis=1)[:, None]
def krzyz(P):
    a, b = P[E[:, 0]], P[E[:, 1]]; c = np.cross(a, b); s1 = np.sign(np.round(a @ c.T, 6)); s2 = np.sign(np.round(b @ c.T, 6))   # końce odcinka i po dwóch stronach koła odcinka j
    return int(((s1 * s2 < 0) & (s1 * s2 < 0).T & ((a + b) @ (a + b).T > 0)).sum() // 2)
def uklad():
    k = len(GRUPY); C = unit(R.normal(size=(k, 3))); w = np.array([len(g) ** .5 for g in GRUPY.values()])
    for _ in range(600): D = C[:, None] - C[None]; r = np.linalg.norm(D, axis=2) + np.eye(k); C = unit(C + (D / r[..., None] ** 4 * (w[:, None] * w[None])[..., None]).sum(1) * .004)   # środki grup, większa dalej od innych
    P = unit(C[G] + R.normal(size=(n, 3)) * .16); want = rad(R.choice([15, 17, 20, 25, 31], len(E), p=[.3, .25, .2, .15, .1])); lim = np.where(same, rad(14.5), rad(25)); lim = lim + np.triu(R.random((n, n)) * rad(6), 1) * same; lim = np.maximum(lim, lim.T)
    for t in range(1500):   # sprężyny wzdłuż linii (każda innej długości), odpychanie poniżej najmniejszego odstępu
        q = 1 - t / 1500; D = P[:, None] - P[None]; r = np.linalg.norm(D, axis=2) + np.eye(n); push = np.clip(lim - r, 0, None) * (1 - np.eye(n)); F = (D / r[..., None] * push[..., None]).sum(1) * .3
        d = P[E[:, 1]] - P[E[:, 0]]; l = np.linalg.norm(d, axis=1); f = d / l[:, None] * (l - want)[:, None] * .25; np.add.at(F, E[:, 0], f); np.add.at(F, E[:, 1], -f); P = unit(P + F + R.normal(size=(n, 3)) * .004 * q)
    A = np.arccos(np.clip(P @ P.T, -1, 1)) + 9 * np.eye(n); d = A[E[:, 0], E[:, 1]]; bad = np.clip(rad(12.5) - A[same], 0, None).sum() * 40 + np.clip(rad(23) - A[~same], 0, None).sum() * 15; return krzyz(P) * 5 + bad + np.clip(d - rad(33), 0, None).sum() * 6, P, A
c, Q, A = min((uklad() for _ in range(400)), key=lambda q: q[0])
# wulkan na środku strony, od której zaczyna się widok
def obrot(a, b): v = np.cross(a, b); w = a @ b; K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K / (1 + w)
la, lo = np.radians([12, 6]); Q = Q @ obrot(Q[L.index('kraina-wulkanu')], np.array([np.cos(la) * np.cos(lo), np.cos(la) * np.sin(lo), np.sin(la)])).T
# obrót wokół wulkanu: na początku widoku (szerokość −19°, długość 2°) ma być jak najwięcej scen, rozłożonych szeroko
s0 = np.array([np.cos(rad(-19)) * np.cos(rad(2)), np.cos(rad(-19)) * np.sin(rad(2)), np.sin(rad(-19))]); osy = Q[L.index('kraina-wulkanu')]
def kret(P, a, u=osy): return P * np.cos(a) + np.cross(u, P) * np.sin(a) + np.outer(P @ u, u) * (1 - np.cos(a))
def widok(P): v = P[(P @ s0) > np.cos(rad(62))]; return len(v) - 9 * np.linalg.norm(np.cross(s0, v.mean(0) - s0 * (v.mean(0) @ s0)))
Q = max((kret(Q, a) for a in np.radians(range(0, 360, 5))), key=widok); d = np.degrees(A[E[:, 0], E[:, 1]])
print(f'koszt {c:.2f}, najmniejszy odstęp w grupie {np.degrees(A[same].min()):.1f}°, między grupami {np.degrees(A[~same].min()):.1f}°, linie {d.min():.1f}–{d.max():.1f}°, skrzyżowań {krzyz(Q)}')
W = {x: (round(float(np.degrees(np.arcsin(q[2]))), 1), round(float(np.degrees(np.arctan2(q[1], q[0]))), 1)) for x, q in zip(L, Q)}
for g, l in GRUPY.items(): print(g, *(f'{x}: {W[x][0]}, {W[x][1]};' for x in l))
if '--zapisz' in sys.argv:   # wpisuje liczby do places.js
    t = open('js/globe/places.js').read()
    for x, (a, b) in W.items(): t, k = re.subn(r"((?:'|/)" + re.escape(x) + r"(?:/index)?\.html', )[-\d.]+, [-\d.]+", rf'\g<1>{a:g}, {b:g}', t); assert k == 1, (x, k)
    open('js/globe/places.js', 'w').write(t)
