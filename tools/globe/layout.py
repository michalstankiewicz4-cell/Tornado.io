#!/usr/bin/env python3
"""Rozmieszczenie scen na planecie (strona startowa). Równe odstępy na kuli, sceny z jednej grupy obok siebie, linia łączy je po kolei
i nie krzyżuje się z innymi. Wynik (szerokość, długość) wpisuje się do js/globe/places.js.
Użycie: python3 tools/globe/layout.py  — po dodaniu sceny dopisz ją w GRUPY i przepisz liczby."""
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
R = np.random.default_rng(5); L = [x for g in GRUPY.values() for x in g]; n = len(L)
# 1. n punktów w równych odstępach (odpychanie)
i = np.arange(n) + .5; z = 1 - 2 * i / n; a = i * 2.399963; P = np.c_[np.sqrt(1 - z * z) * np.cos(a), np.sqrt(1 - z * z) * np.sin(a), z]
for k in range(4000):
    D = P[:, None] - P[None]; r = np.linalg.norm(D, axis=2) + np.eye(n); F = (D / r[..., None] ** 4).sum(1); P += F * .02 / (1 + k / 400); P /= np.linalg.norm(P, axis=1)[:, None]
A = np.arccos(np.clip(P @ P.T, -1, 1))
# 2. kto gdzie: krótkie linie w grupie, grupa zwarta, bez skrzyżowań
E = []; G = np.concatenate([[j] * len(g) for j, g in enumerate(GRUPY.values())]); s = 0
for g in GRUPY.values(): E += [(s + j, s + j + 1) for j in range(len(g) - 1)]; s += len(g)
E = np.array(E)
def krzyz(p):
    a, b = P[p[E[:, 0]]], P[p[E[:, 1]]]; c = np.cross(a, b); s1 = np.sign(np.round(a @ c.T, 6)); s2 = np.sign(np.round(b @ c.T, 6))   # końce odcinka i po dwóch stronach koła odcinka j
    x = (s1 * s2 < 0) & (s1 * s2 < 0).T & ((a + b) @ (a + b).T > 0); return x.sum() / 2
para = np.triu(G[:, None] == G[None], 1)
def koszt(p): d = A[p[E[:, 0]], p[E[:, 1]]]; return (d ** 2).sum() * 3 + (A[np.ix_(p, p)][para] ** 2).sum() * .35 + krzyz(p) * 4
best = (1e9, None)
for proba in range(6):
    p = R.permutation(n); c = koszt(p); T = 4.
    for k in range(60000):
        u, v = R.integers(0, n, 2); q = p.copy(); q[u], q[v] = q[v], q[u]; e = koszt(q); T = 4 * .9998 ** k
        if e < c or R.random() < np.exp((c - e) / T): p, c = q, e
    if c < best[0]: best = (c, p)
c, p = best; Q = P[p]
# 3. wulkan na środku strony, od której zaczyna się widok
def obrot(a, b): v = np.cross(a, b); w = a @ b; K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K / (1 + w)
la, lo = np.radians([12, 6]); Q = Q @ obrot(Q[L.index('kraina-wulkanu')], np.array([np.cos(la) * np.cos(lo), np.cos(la) * np.sin(lo), np.sin(la)])).T
print(f'koszt {c:.2f}, najmniejszy odstęp {np.degrees(np.min(A + 9 * np.eye(n))):.1f}°, najdłuższa linia {np.degrees(A[p[E[:, 0]], p[E[:, 1]]].max()):.1f}°, skrzyżowań {krzyz(p):.0f}')
for g, l in GRUPY.items(): print(g); [print(f'  {x}: {np.degrees(np.arcsin(q[2])):.1f}, {np.degrees(np.arctan2(q[1], q[0])):.1f}') for x, q in zip(L, Q) if x in l]
