#!/usr/bin/env python3
"""Mapa do gry strategicznej (assets/war/europe.json) z danych Natural Earth 1:10m (domena publiczna; repozytorium nvkelso/natural-earth-vector):
granice regionów, stolice, główne drogi i linie kolejowe — tylko te odcinki, które łączą środki sąsiednich regionów i stolice (właściciel: „nie
trzeba pełnego terenu i dróg i budynków”). Użycie: python3 tools/war/build-europe.py <katalog z plikami geojson>.
Współrzędne wynikowe: metry w rzucie azymutalnym równopowierzchniowym Lamberta (środek 49,5° N, 10,5° E), x — wschód, y — północ."""
import sys, json, math, os, heapq, collections
import numpy as np
from shapely.geometry import shape, Point, Polygon, MultiPolygon, LineString
from shapely.ops import unary_union, polylabel
from shapely.strtree import STRtree
from scipy.spatial import cKDTree
SRC = sys.argv[1]; OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'war', 'europe.json'); RE = 6371000.0; F0, L0 = math.radians(49.5), math.radians(10.5)
def proj(lon, lat):
    l, f = np.radians(lon) - L0, np.radians(lat); k = np.sqrt(2 / (1 + math.sin(F0) * np.sin(f) + math.cos(F0) * np.cos(f) * np.cos(l))); return RE * k * np.cos(f) * np.sin(l), RE * k * (math.cos(F0) * np.sin(f) - math.sin(F0) * np.cos(f) * np.cos(l))
def pg(g):
    from shapely.ops import transform; return transform(lambda x, y, z=None: proj(np.asarray(x), np.asarray(y)), g)
C = {'FRA': ('Francja', 'France', 'Paryż', 'Paris', 48.8566, 2.3522), 'DEU': ('Niemcy', 'Germany', 'Berlin', 'Berlin', 52.52, 13.405), 'POL': ('Polska', 'Poland', 'Warszawa', 'Warsaw', 52.2297, 21.0122), 'CZE': ('Czechy', 'Czechia', 'Praga', 'Prague', 50.0755, 14.4378), 'AUT': ('Austria', 'Austria', 'Wiedeń', 'Vienna', 48.2082, 16.3738), 'HUN': ('Węgry', 'Hungary', 'Budapeszt', 'Budapest', 47.4979, 19.0402)}
SKIP = {'Corse', 'Guyane française', 'Martinique', 'Guadeloupe', 'Réunion', 'Mayotte'}
HU = {'Western Transdanubia': 'Kraj Zadunajski Zachodni', 'Great Southern Plain' : 'Wielka Nizina Południowa', 'Southern Great Plain': 'Wielka Nizina Południowa', 'Central Transdanubia': 'Kraj Zadunajski Środkowy', 'Northern Great Plain': 'Wielka Nizina Północna', 'Southern Transdanubia': 'Kraj Zadunajski Południowy', 'Northern Hungary': 'Węgry Północne', 'Central Hungary': 'Węgry Środkowe'}
FR = {'Occitanie': 'Oksytania', 'Auvergne-Rhône-Alpes': 'Owernia-Rodan-Alpy', 'Nouvelle-Aquitaine': 'Nowa Akwitania', 'Bourgogne-Franche-Comté': 'Burgundia-Franche-Comté', "Provence-Alpes-Côte-d'Azur": 'Prowansja-Alpy-Lazurowe Wybrzeże', 'Centre-Val de Loire': 'Region Centralny-Dolina Loary', 'Pays de la Loire': 'Kraj Loary', 'Normandie': 'Normandia', 'Bretagne': 'Bretania'}
A = [x for x in json.load(open(f'{SRC}/ne_10m_admin_1_states_provinces.geojson'))['features'] if x['properties']['adm0_a3'] in C]; R = collections.OrderedDict()
for a in C:
    for x in A:
        p = x['properties']
        if p['adm0_a3'] != a: continue
        if a in ('FRA', 'HUN'):
            if p['region'] in SKIP: continue
            k = p['region']; pl = (FR if a == 'FRA' else HU).get(k, k); en = k
        else: k = p['name']; pl = (p.get('name_pl') or k).replace('województwo ', '').replace('Kraj ', '') ; en = p.get('name_en') or k
        en = en.replace(' Voivodeship', ''); R.setdefault((a, k), [pl, en, []])[2].append(shape(x['geometry']).buffer(0))
regs = []
for (a, k), (pl, en, G) in R.items():
    g = pg(unary_union(G)).buffer(60).buffer(-60); parts = sorted(g.geoms if isinstance(g, MultiPolygon) else [g], key=lambda q: -q.area); regs.append(dict(c=list(C).index(a), pl=pl[:1].upper() + pl[1:], en=en, g=MultiPolygon([q for q in parts if q.area > 3e7] or parts[:1]), main=parts[0]))
print(len(regs), 'regionów')
allg = unary_union([r['g'] for r in regs]).buffer(12000)
# --- sieć: wierzchołki co ≤ 4 km, końce linii doczepiane do najbliższej innej linii (≤ 2,5 km)
def net(file, cost, keep):
    P, E, key = [], collections.defaultdict(dict), {}
    def node(x, y):
        k = (round(x / 150), round(y / 150)); i = key.get(k)
        if i is None: i = key[k] = len(P); P.append((x, y))
        return i
    ends = []
    for f in json.load(open(f'{SRC}/{file}.geojson'))['features']:
        g = f['geometry']
        if not g or not keep(f['properties']): continue
        for L in ([g['coordinates']] if g['type'] == 'LineString' else g['coordinates']):
            q = np.array([c[:2] for c in L]);
            if q[:, 0].max() < -6 or q[:, 0].min() > 25 or q[:, 1].max() < 41 or q[:, 1].min() > 56: continue
            x, y = proj(q[:, 0], q[:, 1]); pts = [(x[0], y[0])]
            for i in range(1, len(x)):
                d = math.hypot(x[i] - x[i - 1], y[i] - y[i - 1]); m = max(1, int(d // 4000) + 1); pts += [(x[i - 1] + (x[i] - x[i - 1]) * t / m, y[i - 1] + (y[i] - y[i - 1]) * t / m) for t in range(1, m + 1)]
            ids = [node(*q2) for q2 in pts if True]; w = cost(f['properties'])
            for i, j in zip(ids, ids[1:]):
                if i != j: d = math.dist(P[i], P[j]); E[i][j] = min(E[i].get(j, 1e18), d * w); E[j][i] = E[i][j]
            ends += [ids[0], ids[-1]]
    T = cKDTree(P)
    for i in set(ends):
        for d, j in zip(*T.query(P[i], 8, distance_upper_bound=2500)):
            if j < len(P) and j != i and j not in E[i]: E[i][int(j)] = E[int(j)][i] = d * 1.5
    return P, E, T
def path(E, s, goals, P, inside, lim=2.2e6):
    D, prev, Q, out = {s: 0}, {}, [(0, s)], {}; goals = set(goals)
    while Q and goals:
        d, i = heapq.heappop(Q)
        if d > D[i]: continue
        if d > lim: break
        if i in goals:
            goals.discard(i); p = [i]
            while p[-1] != s: p.append(prev[p[-1]])
            out[i] = p[::-1]
        for j, w in E[i].items():
            if not inside[j]: continue
            n = d + w
            if n < D.get(j, 1e18): D[j] = n; prev[j] = i; heapq.heappush(Q, (n, j))
    return out
from shapely import contains_xy
rP, rE, rT = net('ne_10m_roads', lambda p: 1.0 if p['type'] == 'Major Highway' else 1.35 if p['type'] == 'Secondary Highway' else 1.7, lambda p: 'Ferry' not in p['type']); tP, tE, tT = net('ne_10m_railroads', lambda p: 1.0, lambda p: True)
rin = contains_xy(allg, np.array(rP)[:, 0], np.array(rP)[:, 1]); tin = contains_xy(allg, np.array(tP)[:, 0], np.array(tP)[:, 1]); print('węzły dróg', len(rP), 'kolei', len(tP))
# środek regionu: punkt najdalej od granic, dosunięty do najbliższej drogi w regionie; w regionie stołecznym — stolica
caps = [proj(c[5], c[4]) for c in C.values()]
def comp(E, n):   # największa spójna część sieci
    seen = np.zeros(n, int); k = 0; best = (0, 0)
    for s in range(n):
        if seen[s]: continue
        k += 1; st = [s]; seen[s] = k; m = 0
        while st:
            i = st.pop(); m += 1
            for j in E[i]:
                if not seen[j]: seen[j] = k; st.append(j)
        best = max(best, (m, k))
    return seen == best[1]
rok, tok = comp(rE, len(rP)), comp(tE, len(tP))
def near(P, ok, x, y, g=None):
    Q = np.array(P); d = np.hypot(Q[:, 0] - x, Q[:, 1] - y); m = ok.copy()
    if g is not None: m &= contains_xy(g, Q[:, 0], Q[:, 1])
    if not m.any(): return None
    d[~m] = 1e18; return int(d.argmin())
for i, r in enumerate(regs):
    cap = [k for k, p in enumerate(caps) if r['g'].contains(Point(*p))]; r['cap'] = bool(cap); q = Point(*caps[cap[0]]) if cap else polylabel(r['main'], 2000); r['rn'] = near(rP, rok & rin, q.x, q.y, r['g']) ; r['rn'] = near(rP, rok & rin, q.x, q.y) if r['rn'] is None else r['rn']; r['x'], r['y'] = rP[r['rn']]; r['tn'] = near(tP, tok & tin, r['x'], r['y'])
for i, a in enumerate(regs): a['nb'] = [j for j, b in enumerate(regs) if j != i and a['g'].buffer(400).intersection(b['g'].buffer(400)).area > 4e6]
use = [collections.defaultdict(set), collections.defaultdict(set)]; miss = 0
for i, a in enumerate(regs):
    for k, (P, E, ins, n) in enumerate(((rP, rE, rin, 'rn'), (tP, tE, tin, 'tn'))):
        G = {regs[j][n] for j in a['nb'] if j > i}
        if a['cap']: G |= {b[n] for b in regs if b['c'] == a['c'] or b['cap'] and any(regs[q]['c'] == b['c'] for e in regs if e['c'] == a['c'] for q in e['nb'])}; G.discard(a[n])   # stolica: do każdego swojego regionu i do stolic sąsiadów
        if not G: continue
        o = path(E, a[n], G, P, ins)
        if k == 0: miss += len(G) - len(o)
        for p in o.values():
            for u, v in zip(p, p[1:]): use[k][u].add(v); use[k][v].add(u)
print('brak połączeń drogowych:', miss)
def pack(P, U, stops):   # węzły = skrzyżowania i środki regionów, krawędzie = łamane
    keep = {i for i in U if len(U[i]) != 2} | (set(stops) & set(U)); idx = {n: i for i, n in enumerate(sorted(keep))}; edges, done = [], set()
    for s in idx:
        for t in U[s]:
            if (s, t) in done: continue
            L = [s, t]
            while L[-1] not in idx: L.append(next(j for j in U[L[-1]] if j != L[-2]))
            done.add((L[0], L[1])); done.add((L[-1], L[-2])); g = LineString([P[q] for q in L]).simplify(120); edges.append([idx[L[0]], idx[L[-1]], [int(round(v)) for c in g.coords for v in c]])
    return [[int(round(v)) for v in P[n]] for n in sorted(keep)], edges, idx
rn, re_, ri = pack(rP, use[0], [r['rn'] for r in regs]); tn, te, ti = pack(tP, use[1], [r['tn'] for r in regs])
def ring(q): return [int(round(v)) for c in LineString(q.coords).simplify(700).coords[:-1] for v in c]
out = dict(proj=[49.5, 10.5], countries=[dict(id=k, pl=c[0], en=c[1], capPl=c[2], capEn=c[3], lat=c[4], lon=c[5], cap=next(i for i, r in enumerate(regs) if r['c'] == n and r['cap'] and r['g'].contains(Point(*caps[n])))) for n, (k, c) in enumerate(C.items())], regions=[dict(c=r['c'], pl=r['pl'], en=r['en'], x=int(r['x']), y=int(r['y']), node=ri.get(r['rn'], -1), rail=ti.get(r['tn'], -1), nb=r['nb'], area=round(r['g'].area / 1e6), rings=[ring(q.exterior) for q in r['g'].geoms]) for r in regs], road=dict(nodes=rn, edges=re_), rail=dict(nodes=tn, edges=te))
json.dump(out, open(OUT, 'w'), separators=(',', ':'), ensure_ascii=False); print(os.path.getsize(OUT), 'B', 'drogi', len(rn), len(re_), round(sum(LineString(np.array(e[2]).reshape(-1, 2)).length for e in re_) / 1e3), 'km; kolej', len(tn), len(te), round(sum(LineString(np.array(e[2]).reshape(-1, 2)).length for e in te) / 1e3), 'km')
print([(r['pl'], len(r['nb'])) for r in regs])
