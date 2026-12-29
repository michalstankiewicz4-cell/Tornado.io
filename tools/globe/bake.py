#!/usr/bin/env python3
"""Modele na planetę z prawdziwych scen: przeglądarka składa model (recipes.js albo strona sceny), siatka jest upraszczana,
a barwy wierzchołków zdjęte z gotowego obrazu (bake.js). Wynik: assets/globe/<nazwa>.bin, czyta go js/globe/models/baked.js.
Użycie (w katalogu repozytorium): python3 tools/globe/bake.py pigeon [hen …]
Potrzebne: pip install playwright numpy fast-simplification scipy trimesh"""
import base64, functools, http.server, os, re, struct, sys, threading, time
import fast_simplification, numpy as np, trimesh
from playwright.sync_api import sync_playwright
PORT = 8147
# trójkąty po uproszczeniu, sklejanie wierzchołków (ułamek wielkości), obrót wokół pionu (stopnie), fit: promień podstawy i wysokość w jednostkach planety
PTAK = dict(fine='iris|pupil|eyering|bill|cere|claws|toes', keep=.3, tri=13000, edge=.045)
SSAK = dict(fine='iris|pupil|eye|cornea|nose|claws|ear|tuft', keep=.4, tri=13000, edge=.05, opts='{ tol: 0.035 }')
GAD = dict(tri=14000, edge=.04, fine='iris|pupil|eye|cornea', keep=.5)
MECH = dict(tri=14000, edge=.12, h=1.5, r=.75, cull=True, crease=.6)
ST = "import('/pokazy/lib/three-0.180/three.module.min.js')"
SUROWE = dict(raw=True, zero=True, opts='{ px: 1000, tol: 0.012 }')
POKAZ = dict(gpu=True, zero=True, opts='{ gpu: true }')
DRZEWO = dict(tri=11000, edge=.12, h=1.45, r=.92, leaves=10000, leaf=3.0, thick=.0007)
OPCJE = {'oak': {**DRZEWO, 'leafcol': ((138, 78, 30), (205, 140, 52))}, 'oak-beauty': {**DRZEWO, 'leafcol': ((58, 98, 32), (122, 160, 62))}, 'pelikan': {**POKAZ, 'page': 'pokazy/pelikan/index.html', 'wait': "document.body.classList.contains('on')", 'tri': 16000, 'edge': .05,
    'get': "async () => { const THREE = await " + ST + ", m = await import('/pokazy/pelikan/src/pelican.js'), p = window.__p; p.choose('stoi'); for (let i = 0; i < 240; i++) p.update(1 / 60); if (document.getElementById('pau').textContent === 'Pauza') document.getElementById('pau').click(); return { THREE, renderer: p.renderer, root: m.pel, gpu: true, far: 6, at: m.pel.position }; }"},
    'golab-pokaz': {**POKAZ, 'page': 'pokazy/golab/index.html', 'wait': "document.body.classList.contains('on')", 'tri': 20000, 'edge': .05,
    'get': "async () => { const THREE = await " + ST + ", p = window.__p; p.choose('grucha'); for (let i = 0; i < 345; i++) p.update(1 / 60); if (document.getElementById('pau').textContent === 'Pauza') document.getElementById('pau').click(); const r = p.hero.pel || p.hero.g || Object.values(p.hero).find((o) => o && o.isGroup); return { THREE, renderer: p.renderer, root: r, gpu: true, far: 6, at: r.position }; }"},
    'pszczola': {**POKAZ, 'page': 'pokazy/pszczola/index.html', 'wait': "document.body.classList.contains('on')", 'tri': 26000, 'edge': .06, 'top': .95, 'r': .95,
    'get': "async () => { const THREE = await " + ST + ", m = await import('/pokazy/pszczola/src/meadow.js'), p = window.__bee; p.seek(3); if (document.getElementById('play')) p.st.play = false; const h = p.scene.children.find((o) => o.isGroup && o.position.distanceTo(m.HERO.clone().add({ x: 0, y: -.26, z: 0 })) < .02), G = new THREE.Group(); p.scene.add(G); G.add(h, p.bee); return { THREE, renderer: p.renderer, root: G, gpu: true, far: 4, at: m.HERO }; }"},
    'twarz': {**POKAZ, 'page': 'pokazy/twarz/index.html', 'wait': "document.body.classList.contains('on')", 'tri': 26000, 'edge': .022, 'h': 1.4, 'r': .8, 'cull': True, 'opts': '{ gpu: true, mrt: 1, tol: 0.04 }',
    'get': "async () => { const THREE = await " + ST + ", m = await import('/pokazy/twarz/src/app.js'), p = window.__f; p.F.tour = false; p.setExp('usmiech'); for (let i = 0; i < 90; i++) p.face(1 / 60); p.draw(); const G = new THREE.Group(), L = p.scene.children, k = L.indexOf(m.skinM); const Lt = p.U; for (const k of ['uKey', 'uFill', 'uRim', 'uRimL']) if (Lt[k]) Lt[k].value.setScalar(0); Lt.uAmb.value.setScalar(1.15);  p.scene.add(G); for (const o of L.slice(k, -1)) if (o.visible) G.add(o); return { THREE, renderer: p.renderer, root: G, gpu: true, far: 6, skip: (o) => o.material.uniforms?.uKind?.value === 2, only: (o) => !(o.geometry.instanceCount > 5000 && o.geometry.instanceCount < 1e9) }; }"},
    'czlowiek': {**POKAZ, 'page': 'pokazy/czlowiek/index.html', 'wait': "document.body.classList.contains('on')", 'tri': 24000, 'edge': .03, 'h': 1.55, 'r': .8, 'cull': True, 'opts': '{ gpu: true, mrt: 1, tol: 0.02 }',
    'get': "async () => { const THREE = await " + ST + ", m = await import('/pokazy/czlowiek/src/app.js'), p = window.__c; p.DIR.on = 0; p.go('idzie', true); p.setView(0); for (let i = 0; i < 160; i++) p.update(1 / 60); p.U.uMA.value = p.U.uMB.value = 0; p.U.uRv.value = -99; p.draw(); const G = new THREE.Group(), L = p.scene.children, k = L.indexOf(m.skinM); const Lt = p.U; for (const k of ['uKey', 'uFill', 'uRim', 'uRimL']) if (Lt[k]) Lt[k].value.setScalar(0); Lt.uAmb.value.setScalar(1.15);  p.scene.add(G); for (const o of L.slice(k, k + 14)) if (o.visible) G.add(o); window.INFO = { n: G.children.length }; return { THREE, renderer: p.renderer, root: G, gpu: true, far: 14, at: { x: p.PF.h.x, y: 9, z: p.PF.h.z }, skip: (o) => o.material.uniforms?.uKind?.value === 2, only: (o) => !(o.geometry.instanceCount > 5000 && o.geometry.instanceCount < 1e9) }; }"},
    'siedem-sposobow': {**SUROWE, 'page': 'pokazy/siedem-sposobow/index.html#4', 'wait': "window.ksztalty && ksztalty.cur", 'tri': 20000, 'crease': .7, 'edge': .14, 'cull': True, 'h': 1.3, 'r': .95,
    'get': "async () => { const THREE = await " + ST + "; [...document.querySelectorAll('button')].find((b) => /od razu|at once/i.test(b.textContent))?.click(); await new Promise((r) => setTimeout(r, 12000)); const c = document.getElementById('c') || document.querySelector('canvas'); c.style.cssText = 'position:fixed;left:0;top:0;width:1000px;height:1000px;max-width:none;max-height:none'; return { THREE, renderer: new THREE.WebGLRenderer(), canvas: c, tick: () => ksztalty.E.render(), far: ksztalty.E.radius * 2.2, at: ksztalty.E.center }; }"},
    'swiat-z-funkcji': {**SUROWE, 'page': 'pokazy/swiat-z-funkcji/index.html', 'wait': "document.querySelector('canvas').width > 300", 'tri': 60000, 'edge': .012, 'h': 1.2, 'r': .92, 'small': 0,
    'get': "async () => { const THREE = await " + ST + "; const c = document.getElementById('c') || document.querySelector('canvas'); c.style.cssText = 'position:fixed;left:0;top:0;width:1000px;height:1000px;max-width:none;max-height:none'; for (let i = 0; i < 90; i++) window.__raf(performance.now() + 4000 + i * 40); let t = performance.now() + 9000; return { THREE, renderer: new THREE.WebGLRenderer(), canvas: c, tick: () => window.__raf(t), far: 30, at: [0, 0, 0] }; }"},
    'miod-i-sruby': {**POKAZ, 'page': 'pokazy/miod-i-sruby/index.html', 'wait': "window.__f && document.body.classList.contains('on')", 'tri': 18000, 'edge': .05, 'h': 1.35, 'r': .92, 'cull': True,
    'get': "async () => { const THREE = await " + ST + ", p = window.__f; const G = new THREE.Group(); p.P.root.updateWorldMatrix(true, true); p.scene.add(G); G.add(p.P.root, p.T.root); return { THREE, renderer: p.renderer, root: G, gpu: true, only: (o) => !(o.isInstancedMesh && o.count > 700), far: 6, at: { x: 0, y: 2, z: 0 } }; }"},
    'dab': {**POKAZ, 'page': 'pokazy/dab/index.html', 'wait': "document.body.classList.contains('on')", 'tri': 11000, 'edge': .1, 'h': 1.45, 'r': .9, 'leaves': 9000, 'thick': .0007, 'leafcol': ((70, 112, 38), (142, 176, 74)),
    'get': "async () => { const THREE = await " + ST + ", m = await import('/pokazy/dab/src/oak.js'), p = window.__d, L = m.oak.leafS.parent.children; p.st.film = false; p.st.paused = true; p.st.age = 140.52; p.st.sd = .52; for (let i = 0; i < 4; i++) p.update(1 / 60); p.updateCam(0, true); p.draw(false); const G = new THREE.Group(), S = m.oak.leafS.parent, k = L.indexOf(m.oak.leafS); S.add(G); G.add(L[k - 1], m.oak.leafS, m.oak.leafB); m.bench.visible = true; G.add(m.bench); return { THREE, renderer: p.renderer, root: G, gpu: true, far: 75, at: { x: 0, y: 30, z: 0 } }; }"},
    'forge': {**MECH, 'tri': 9000}, 'engine': {**MECH, 'tri': 20000}, 'rocket': {**MECH, 'r': .8, 'edge': .03}, 'sounding-rocket': {**MECH, 'h': 1.9, 'r': .9}, 'orbital-rocket': MECH, 'fireworks': {**MECH, 'r': .9, 'tri': 14000}, 'terrarium': {**MECH, 'tri': 9000, 'edge': .12, 'crease': 0, 'fine': 'fern|fittonia|Mesh', 'keep': .5}, 'animal-genetics': {**SSAK, 'fine': PTAK['fine'] + '|' + SSAK['fine']}, **{k: PTAK for k in ['pigeon', 'pigeon-peck', 'pigeon-fly', 'hen', 'mallard']}, **{k: SSAK for k in ['hamster', 'squirrel']}, **{k: {**GAD, 'r': .9} for k in ['sand-lizard', 'slow-worm']}, **{k: GAD for k in ['common-frog', 'tree-frog']}, 'chameleon': {**GAD, 'fine': 'iris|pupil|leaf', 'h': 1.2, 'r': .8}}
DOM = dict(tri=12000, weld=2e-4, turn=0, r=.72, h=1.35, page='tools/globe/blank.html', patch=None, get=None, wait=None, opts='{}', fine=None, keep=.4, edge=0, cull=False, crease=0, gpu=False, zero=False, top=0, small=6500, raw=False, leaves=0, leaf=1., thick=0, leafcol=None)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
def weld(P, eps):
    q = np.round(P / eps).astype(np.int64); _, i, inv = np.unique(q, axis=0, return_index=True, return_inverse=True); F = inv.reshape(-1, 3); ok = (F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2]); return P[i], F[ok]
def simplify(V, F, n): V, F = fast_simplification.simplify(V.astype(np.float32), F.astype(np.int32), target_count=n, agg=5); return np.asarray(V, np.float64), F
def normals(V, F):
    n = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); N = np.zeros_like(V); [np.add.at(N, F[:, c], n) for c in range(3)]; return N / (np.linalg.norm(N, axis=1)[:, None] + 1e-12)
def bake(p, name):
    o = {**DOM, **OPCJE.get(name, {})}
    if o['patch']:
        url, rep = o['patch']
        def fix(route):
            r = route.fetch(); s = r.text()
            for a, b in rep: assert a in s, ('brak miejsca do podmiany', url, a[:60]); s = s.replace(a, b, 1)
            route.fulfill(response=r, body=s)
        p.route(url, fix)
    if o['gpu'] or o['raw']: p.add_init_script(path='tools/globe/tf.js')
    p.goto(f'http://localhost:{PORT}/{o["page"]}', wait_until='commit')
    if o['wait']: p.wait_for_function(o['wait'], timeout=240000)
    p.wait_for_timeout(500); p.add_script_tag(path='tools/globe/bake.js')
    if o['get']: p.evaluate('async () => { window.__R = window.requestAnimationFrame; if (!window.ksztalty) window.requestAnimationFrame = (f) => { window.__raf = f; return 0; }; await new Promise((r) => setTimeout(r, 300)); window.B = await (' + o['get'] + ')(); }')
    else: p.evaluate("async (n) => { const m = await import('/tools/globe/recipes.js'), b = await m.R[n](); window.B = { ...b, THREE: m.THREE, renderer: new m.THREE.WebGLRenderer({ antialias: false }), root: b.root }; }", name)
    if o['raw']: s = p.evaluate('() => { const q = Bake.soupRaw(B.THREE, B, { far: B.far, at: B.at }); B.root = q.root; B.shoot = q.shoot; return { data: q.data, log: q.log }; }')
    else: s = p.evaluate('() => B.gpu ? Bake.soupGPU(B.THREE, B.renderer, B.root, { skip: B.skip, only: B.only, far: B.far, at: B.at }) : Bake.soup(B.THREE, B.root, { skip: B.skip, only: B.only, puff: B.puff })')
    P = np.frombuffer(base64.b64decode(s['data']), '<f4').reshape(-1, 3).astype(np.float64)
    LV = []   # liście: co któryś, powiększony i spłaszczony do rombu z dwóch trójkątów; barwa z miejsca prawdziwego liścia
    if o['leaves']:
        k = 0; rest, lg = [], []; R = np.random.default_rng(3)
        for a, b, *n in s['log']:
            T = P[k:k + int(b) * 3]; k += int(b) * 3; n = int(n[0]) if n else 1
            if n < 400 or int(b) % n:
                if o['thick']: t3 = T.reshape(-1, 3, 3); T = t3[np.min([np.linalg.norm(t3[:, i] - t3[:, i - 1], axis=1) for i in range(3)], 0) > o['thick'] * np.ptp(P, axis=0).max()].reshape(-1, 3); b = len(T) // 3   # cienkie gałązki odpadają, zasłaniają je liście
                rest.append(T); lg.append([a, b, n]); continue
            L = T.reshape(n, -1, 3); L = L[np.ptp(L, axis=1).max(1) > 1e-6]
            if not len(L): print('  bez liści', a, n); continue
            m = min(len(L), o['leaves']); sc = min(5, (len(L) / m) ** .5) * o['leaf']; L = L[R.choice(len(L), m, replace=False)]; c = L.mean(1); D = L - c[:, None]; i = np.linalg.norm(D, axis=2).argmax(1); u = D[np.arange(m), i]; e = u / np.linalg.norm(u, axis=1)[:, None]; W = D - (D * e[:, None]).sum(2, keepdims=True) * e[:, None]; w = W[np.arange(m), np.linalg.norm(W, axis=2).argmax(1)]
            LV.append((np.stack([c + u * sc, c + w * sc, c - u * sc, c - w * sc], 1), np.stack([c + u * .3, c + w * .3, c - u * .3, c - w * .3], 1))); print('  liście', a, n, '→', m, 'razy', round(sc, 2))
        P = np.concatenate(rest); s['log'] = lg
    if o['gpu'] or o['raw']: q = np.linalg.norm(P - np.median(P, 0), axis=1); lim = np.percentile(q, 97) * 2.5; ok = (q.reshape(-1, 3) < lim).all(1).repeat(3); print('  daleko:', int((~ok).sum() // 3)); part = np.repeat(np.array([b < o['small'] for a, b, *_ in s['log']]), [int(b) * 3 for a, b, *_ in s['log']]); P = P[ok]; part = part[ok]
    if o['top']: ok = (P[:, 1].reshape(-1, 3) > P[:, 1].max() - o['top']).any(1).repeat(3); P = P[ok]; part = part[ok]; P[:, 1] = np.maximum(P[:, 1], P[:, 1].max() - o['top'])   # tylko góra modelu
    print(name, 'części', [(a, int(b)) for a, b, *_ in s['log']][:60], 'razem', len(P) // 3); e = lambda a: base64.b64encode(a.astype('<f4').tobytes()).decode(); size = np.ptp(P, axis=0).max()
    # drobne, ważne części (oko, dziób) upraszczane osobno i mniej
    keep = np.ones(len(P), bool)
    if o['cull']:   # ściany, których z żadnej strony nie widać, odpadają
        n = np.cross(P[1::3] - P[::3], P[2::3] - P[::3]); n /= np.linalg.norm(n, axis=1)[:, None] + 1e-12; mid = P.reshape(-1, 3, 3).mean(1); Q = np.concatenate([mid, *(mid * .15 + P[i::3] * .85 for i in range(3))]); c = p.evaluate('([a, b]) => Bake.paint(B.THREE, B.renderer, B.root, a, b, { skip: B.skip, shoot: B.shoot, ...' + o['opts'] + ' }).data', [e(Q), e(np.tile(n, (4, 1)))]); keep = (np.frombuffer(base64.b64decode(c), np.uint8).reshape(-1, 4)[:, 3].reshape(4, -1) == 255).any(0).repeat(3); print('  widać', int(keep.sum() // 3), 'trójkątów')
    fine = np.concatenate([np.full(int(b), bool(o['fine']) and re.match(o['fine'], a) is not None) for a, b, *_ in s['log']] or [np.zeros(0, bool)]).repeat(3)[:len(P)] if not (o['gpu'] or o['raw']) else part; fine = fine[keep]; P = P[keep]; V, F = weld(P[~fine], size * o['weld']); full = len(F)
    if len(F) > o['tri']: V, F = simplify(V, F, o['tri'])
    if fine.any(): V2, F2 = weld(P[fine], size * o['weld'] / 4); full += len(F2); V2, F2 = simplify(V2, F2, int(len(F2) * o['keep'])) if o['keep'] < 1 else (V2, F2); F = np.concatenate([F, F2 + len(V)]); V = np.concatenate([V, V2])
    if o['edge']: V, F = trimesh.remesh.subdivide_to_size(V, F, size * o['edge'], max_iter=12); V, F = weld(V[F].reshape(-1, 3), size * 1e-5)   # długie trójkąty dzielone, żeby zmieścił się wzór barw
    used = np.unique(F); m = np.zeros(len(V), int); m[used] = np.arange(len(used)); V, F = V[used], m[F]; S = V
    if o['crease']:   # ostre krawędzie: osobne wierzchołki, a barwa zdjęta trochę w głąb ściany
        q = trimesh.graph.smooth_shade(trimesh.Trimesh(V, F, process=False), angle=o['crease'], facet_minarea=None); V, F = np.asarray(q.vertices, float), np.asarray(q.faces); mid = V[F].mean(1); S = np.zeros_like(V); w = np.zeros(len(V)); [(np.add.at(S, F[:, i], mid), np.add.at(w, F[:, i], 1)) for i in range(3)]; S = V * .85 + S / w[:, None] * .15
    if LV: Q, q = (np.concatenate(x).reshape(-1, 3) for x in zip(*LV)); j = np.arange(len(Q) // 4)[:, None] * 4 + len(V); F = np.concatenate([F, np.r_[j + [0, 1, 2], j + [0, 2, 3]]]); V = np.concatenate([V, Q]); S = np.concatenate([S, q])
    N = normals(V, F)
    c = p.evaluate('([a, b]) => Bake.paint(B.THREE, B.renderer, B.root, a, b, { skip: B.skip, shoot: B.shoot, ...' + o['opts'] + ' })', [e(S), e(N)]); C = np.frombuffer(base64.b64decode(c['data']), np.uint8).reshape(-1, 4).copy()
    if os.environ.get('PODGLAD'): open(f'{os.environ["PODGLAD"]}/{name}.png', 'wb').write(base64.b64decode(c['pic']))
    if LV and o['leafcol']: m = sum(len(x[0]) for x in LV); u = np.random.default_rng(5).random((m, 1)); C[-m * 4:, :3] = (np.array(o['leafcol'][0]) * (1 - u) + np.array(o['leafcol'][1]) * u).repeat(4, 0); C[-m * 4:, 3] = 255   # barwy liści z gatunku (species.js → look)
    # niewidoczne wierzchołki biorą barwę od sąsiadów
    for _ in range(12):
        bad = C[:, 3] == 0
        if not bad.any(): break
        S = np.zeros((len(V), 4)); [np.add.at(S, F[:, i], np.c_[C[F[:, j], :3], np.ones(len(F))] * (C[F[:, j], 3:] > 0)) for i in range(3) for j in range(3) if i != j]; ok = bad & (S[:, 3] > 0); C[ok, :3] = S[ok, :3] / S[ok, 3:]; C[ok, 3] = 255
    a = np.radians(o['turn']); X = V @ np.array([[np.cos(a), 0, -np.sin(a)], [0, 1, 0], [np.sin(a), 0, np.cos(a)]]); mid = (X.min(0) + X.max(0)) / 2; X[:, 0] -= mid[0]; X[:, 2] -= mid[2]; X[:, 1] -= X[:, 1].min() * o['zero']; k = min(o['r'] / np.linalg.norm(X[:, [0, 2]], axis=1).max(), o['h'] / X[:, 1].max()); X *= k
    print('  skala', round(k, 5), 'przesunięcie', mid[[0, 2]].round(4).tolist(), 'dane sceny', str(p.evaluate('() => window.INFO || null'))[:3000])
    lo, hi = X.min(0), X.max(0); q = np.round((X - lo) / (hi - lo + 1e-9) * 65535).astype('<u2'); big = len(V) > 65535; ix = F.astype('<u4' if big else '<u2')
    b = struct.pack('<II6f', len(V), len(F), *lo, *hi) + q.tobytes() + (b'\0\0' if len(q) % 2 else b'') + ix.tobytes(); b += b'\0' * (-len(b) % 4) + C[:, :3].tobytes(); open(f'assets/globe/{name}.bin', 'wb').write(b)
    print(f'  {full} → {len(F)} trójkątów, {len(V)} wierzchołków, bez barwy {c["miss"]}, {len(b) // 1024} kB, wysokość {hi[1]:.2f}, od {lo[1]:.3f}')
if __name__ == '__main__':
    srv = http.server.ThreadingHTTPServer(('localhost', PORT), functools.partial(H, directory='.')); threading.Thread(target=srv.serve_forever, daemon=True).start()
    with sync_playwright() as pw:
        br = pw.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        for n in sys.argv[1:]:
            t = time.time(); p = br.new_context(viewport={'width': 800, 'height': 600}, locale='pl-PL', bypass_csp=True).new_page(); p.set_default_timeout(300000); p.on('pageerror', lambda e: print('  błąd strony:', str(e)[:300])); p.on('console', lambda m: print('  konsola:', m.text[:300]) if m.type == 'error' else None); bake(p, n); p.context.close(); print(f'  {time.time() - t:.0f} s')
