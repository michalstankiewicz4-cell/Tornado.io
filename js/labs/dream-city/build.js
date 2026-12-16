// Bryły sceny z obrazu: pylony z rozchylonymi u dołu ścianami i okrągłym oknem, brama z kopułą i świecącymi
// drzwiami, podest ze schodami, arkady mostów, nabrzeże, wieża ze schodkowym szczytem i niszą na głowę, luneta,
// postacie w płaszczach, rzeźby na wysepce (pomarańczowy stożek z bąbli i biała „zasłona”), meduzy z postaciami.
// Wszystko w metrach; przód brył to oś +z (w stronę oka), podstawa na y = 0.
import * as THREE from '../../../vendor/three/three.module.js';

const V2 = (x, y) => new THREE.Vector2(x, y);
export function extrude(shape, depth, bevel = 0.08, curve = 24) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1, curveSegments: curve });
  g.translate(0, 0, -depth / 2); g.computeVertexNormals();
  return g;
}
const circle = (x, y, r, n = 40) => { const p = new THREE.Path(); p.absarc(x, y, r, 0, Math.PI * 2, true); return p; };
// otwór łukowy (prostokąt z półkolem u góry) w kształcie — jako ścieżka do holes
function archPath(x, y, w, h) {
  const p = new THREE.Path(), r = w / 2;
  p.moveTo(x - r, y); p.lineTo(x - r, y + h - r); p.absarc(x, y + h - r, r, Math.PI, 0, true); p.lineTo(x + r, y); p.lineTo(x - r, y);
  return p;
}

/* ---------------- pylon ----------------
   w — szerokość trzonu, h — wysokość, fw / fh — jak daleko i jak wysoko sięgają rozchylone u dołu ściany (wklęsły łuk),
   t — grubość, hole — okrągłe okno { y, r, x }, notch — wcięcie w szczycie (dwa zęby), slot — ciemne drzwi w trzonie. */
export function pylonShape({ w, h, notch = 0.18, hole = null }) {
  const s = new THREE.Shape(), a = w / 2, p = w * 0.26, n = h * notch * 0.18;
  s.moveTo(-a, 0); s.lineTo(-a, h);
  if (notch > 0) { s.lineTo(-a + p, h); s.lineTo(-a + p, h - n); s.lineTo(a - p, h - n); s.lineTo(a - p, h); }
  s.lineTo(a, h); s.lineTo(a, 0); s.lineTo(-a, 0);
  if (hole) s.holes.push(circle(hole.x || 0, hole.y, hole.r));
  return s;
}
// rozchylona ściana: wklęsły łuk od trzonu (wysokość fh) do ziemi w odległości fw
function skirtShape(fw, fh) {
  const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0, fh); s.quadraticCurveTo(fw * 0.3, fh * 0.3, fw, 0); s.lineTo(0, 0);
  return s;
}
export function pylon(opts, mat, dark) {
  const g = new THREE.Group(), t = opts.t || opts.w * 0.5, bev = Math.min(0.25, opts.w * 0.03);
  const m = new THREE.Mesh(extrude(pylonShape(opts), t, bev), mat); g.add(m);
  const ft = t * 0.55;      // ściany cieńsze od trzonu
  if (opts.fw > 0.05 && opts.fh > 0.05) { const L = new THREE.Mesh(extrude(skirtShape(opts.fw, opts.fh), ft, bev), mat); L.scale.x = -1; L.position.x = -opts.w / 2 + 0.02; g.add(L); }
  if (opts.fwR > 0.05 && opts.fhR > 0.05) { const R = new THREE.Mesh(extrude(skirtShape(opts.fwR, opts.fhR), ft, bev), mat); R.position.x = opts.w / 2 - 0.02; g.add(R); }
  if (opts.slot) {   // ciemne drzwi: płytka tuż przed przodem trzonu
    const { w: sw, h: sh, y: sy = 0 } = opts.slot;
    const d = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), dark); d.position.set(opts.slotX || 0, sy + sh / 2, t / 2 + 0.12); g.add(d);
  }
  if (opts.rib) {     // pionowe listwy na przodzie trzonu (wąskie żebra po bokach drzwi)
    for (const sx of [-1, 1]) {
      const r = new THREE.Mesh(new THREE.BoxGeometry(opts.w * 0.07, opts.h * 0.8, 0.3), mat);
      r.position.set(sx * opts.w * 0.36, opts.h * 0.4, t / 2 + 0.12); g.add(r);
    }
  }
  g.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  return g;
}

/* ---------------- brama z kopułą: blok z półkolistym szczytem, głęboki łuk drzwi (dwie archiwolty), świecące wnętrze ---------------- */
export function gate({ w = 12, h = 8.5, d = 7, doorW = 2.8, doorH = 6.4 }, mat, glowMat, flameMat) {
  const g = new THREE.Group();
  const s = new THREE.Shape(), r = w / 2, base = h - r;
  s.moveTo(-r, 0); s.lineTo(-r, base); s.absarc(0, base, r, Math.PI, 0, true); s.lineTo(r, 0); s.lineTo(-r, 0);
  s.holes.push(archPath(0, 0, doorW + 1.6, doorH + 1.0));
  const body = new THREE.Mesh(extrude(s, d, 0.12, 40), mat); body.castShadow = body.receiveShadow = true; g.add(body);
  // archiwolta: drugi, węższy łuk cofnięty w głąb
  const s2 = new THREE.Shape(); s2.moveTo(-(doorW + 1.6) / 2, 0); s2.lineTo(-(doorW + 1.6) / 2, doorH + 1.0 - (doorW + 1.6) / 2);
  s2.absarc(0, doorH + 1.0 - (doorW + 1.6) / 2, (doorW + 1.6) / 2, Math.PI, 0, true); s2.lineTo((doorW + 1.6) / 2, 0); s2.lineTo(-(doorW + 1.6) / 2, 0);
  s2.holes.push(archPath(0, 0, doorW, doorH));
  const arch = new THREE.Mesh(extrude(s2, 1.2, 0.06, 40), mat); arch.position.z = -0.4; arch.castShadow = arch.receiveShadow = true; g.add(arch);
  // wnętrze: świecąca ściana w głębi i płomień (świeca) — drzwi świecą pomarańczowo
  const inner = new THREE.Mesh(new THREE.PlaneGeometry(doorW, doorH), glowMat); inner.position.set(0, doorH / 2, -d / 2 + 0.3); g.add(inner);
  const flame = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 2.6, 6, 12), flameMat); flame.position.set(0, 1.6, -d / 2 + 0.7); g.add(flame);
  const light = new THREE.PointLight(0xff8a3a, 60, 26, 1.6); light.position.set(0, 2.6, -d / 2 + 2.2); g.add(light);
  // dwie małe nisze po bokach bramy
  for (const sx of [-1, 1]) {
    const n = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.4), new THREE.MeshBasicMaterial({ color: 0x2a1626 }));
    n.position.set(sx * (doorW / 2 + 2.3), 0.75, d / 2 + 0.13); g.add(n);
  }
  return g;
}

// skrzydło: wklęsły trójkąt opadający od boku bramy (wysokość h) do ziemi w odległości len
export function wing(len, h, t, mat, side = 1) {
  const s = new THREE.Shape();
  s.moveTo(0, 0); s.lineTo(0, h); s.quadraticCurveTo(len * 0.18, h * 0.08, len, 0); s.lineTo(0, 0);
  const m = new THREE.Mesh(extrude(s, t, 0.06), mat); m.scale.x = side; m.castShadow = m.receiveShadow = true;
  return m;
}

/* ---------------- schody: n stopni szerokości w, od (0,0,0) w górę i w głąb (−z) do wysokości h na długości len ---------------- */
export function stairs({ n = 20, w = 6, h = 5, len = 7, cheek = 0.5 }, mat, glow = null) {
  const g = new THREE.Group(), sh = h / n, sl = len / n;
  const geos = [];
  for (let i = 0; i < n; i++) { const b = new THREE.BoxGeometry(w, sh * (i + 1), sl); b.translate(0, sh * (i + 1) / 2, -sl * (i + 0.5)); geos.push(b); }
  const st = new THREE.Mesh(mergeBoxes(geos), mat); st.castShadow = st.receiveShadow = true; g.add(st);
  if (cheek > 0) for (const sx of [-1, 1]) {   // policzki schodów — skośne ściany z boku
    const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0, 0.35 + sh); s.lineTo(len, h + 0.35); s.lineTo(len, 0); s.lineTo(0, 0);
    const c = new THREE.Mesh(extrude(s, cheek, 0.03), mat); c.rotation.y = Math.PI / 2; c.position.set(sx * (w / 2 + cheek / 2), 0, 0); c.castShadow = true; g.add(c);
  }
  if (glow) for (let i = 1; i < n; i += 2) for (const sx of [-1, 1]) {   // światełka na stopniach (jak na obrazie)
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 4), glow); l.position.set(sx * (w / 2 - 0.25), sh * (i + 1) + 0.06, -sl * (i + 0.2)); g.add(l);
  }
  return g;
}
export function mergeBoxes(geos) {
  let n = 0, ni = 0; for (const g of geos) { n += g.attributes.position.count; ni += g.index.count; }
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), idx = new Uint32Array(ni);
  let o = 0, oi = 0;
  for (const g of geos) {
    pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); uv.set(g.attributes.uv.array, o * 2);
    const I = g.index.array; for (let k = 0; k < I.length; k++) idx[oi + k] = I[k] + o;
    o += g.attributes.position.count; oi += I.length; g.dispose();
  }
  const m = new THREE.BufferGeometry();
  m.setAttribute('position', new THREE.BufferAttribute(pos, 3)); m.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); m.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  m.setIndex(new THREE.BufferAttribute(idx, 1));
  return m;
}

/* ---------------- arkada mostu: pas z otworami łukowymi (n łuków), długość len, wysokość h, grubość (szerokość mostu) t ---------------- */
export function arcade({ len = 20, h = 4, n = 4, archH = 0.7, pier = 0.3, t = 3.5, deck = 0.5 }, mat) {
  const s = new THREE.Shape(); s.moveTo(-len / 2, 0); s.lineTo(-len / 2, h); s.lineTo(len / 2, h); s.lineTo(len / 2, 0); s.lineTo(-len / 2, 0);
  const bay = len / n, aw = bay * (1 - pier), ah = (h - deck) * archH;
  for (let i = 0; i < n; i++) s.holes.push(archPath(-len / 2 + bay * (i + 0.5), 0.05, aw, Math.min(h - deck - 0.1, Math.max(ah, aw / 2 + 0.1))));
  const m = new THREE.Mesh(extrude(s, t, 0.05, 32), mat); m.castShadow = m.receiveShadow = true;
  return m;
}

/* ---------------- nabrzeże: wstęga po krzywej (punkty xz) — wierzch na wysokości top, ściana od strony wody i od strony oka ---------------- */
export function quay(pts, { w = 3, top = 1.6, bottom = -0.4, inner = 0.4 }, mat) {
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)));
  const N = 120, P = curve.getSpacedPoints(N), pos = [], uv = [], idx = [];
  let vi = 0, along = 0;
  const quad = (a, b, c, d, ua, ub) => {   // a-b górna krawędź, c-d dolna (kolejno wzdłuż)
    pos.push(...a, ...b, ...c, ...d); uv.push(ua[0], ua[1], ub[0], ub[1], ua[0], ua[2], ub[0], ub[2]);
    idx.push(vi, vi + 2, vi + 1, vi + 1, vi + 2, vi + 3); vi += 4;
  };
  for (let i = 0; i < N; i++) {
    const p0 = P[i], p1 = P[i + 1], t0 = curve.getTangentAt(i / N), t1 = curve.getTangentAt((i + 1) / N);
    const n0 = new THREE.Vector3(-t0.z, 0, t0.x), n1 = new THREE.Vector3(-t1.z, 0, t1.x);   // normalna w lewo od kierunku (od wody — strona oka)
    const L = p0.distanceTo(p1), a = along, b = along + L; along = b;
    const o0 = p0, o1 = p1, i0 = p0.clone().addScaledVector(n0, w), i1 = p1.clone().addScaledVector(n1, w);
    // wierzch (od krawędzi wody do krawędzi wewnętrznej)
    quad([o0.x, top, o0.z], [o1.x, top, o1.z], [i0.x, top, i0.z], [i1.x, top, i1.z], [a, 0, w], [b, 0, w]);
    // ściana od strony wody (w dół do bottom)
    quad([o1.x, top, o1.z], [o0.x, top, o0.z], [o1.x, bottom, o1.z], [o0.x, bottom, o0.z], [b, 0, top - bottom], [a, 0, top - bottom]);
    // ściana wewnętrzna (w stronę oka) do niższego terenu (inner)
    quad([i0.x, top, i0.z], [i1.x, top, i1.z], [i0.x, inner - 0.3, i0.z], [i1.x, inner - 0.3, i1.z], [a, 0, top - inner], [b, 0, top - inner]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.material.side = THREE.DoubleSide;
  return m;
}

/* ---------------- wieża z niszą: prostopadłościan, schodkowy szczyt, nisza z przodu, przejście u dołu ---------------- */
export function tower({ w = 9, d = 7, h = 9, steps = 7, stepH = 0.8, niche = { x: -0.6, y: 5.6, w: 4.4, h: 5.4, d: 2.6 }, pass = { x: -1.8, w: 2.8, h: 5.4 } }, mat, dark) {
  const g = new THREE.Group();
  // trzon z otworami: nisza (z tyłu zamknięta) i przejście na wylot — trzon jako kształt z otworami wyciągnięty w głąb
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(-w / 2, h); s.lineTo(w / 2, h); s.lineTo(w / 2, 0); s.lineTo(-w / 2, 0);
  const nh = new THREE.Path(); nh.moveTo(niche.x - niche.w / 2, niche.y); nh.lineTo(niche.x + niche.w / 2, niche.y); nh.lineTo(niche.x + niche.w / 2, niche.y + niche.h); nh.lineTo(niche.x - niche.w / 2, niche.y + niche.h); nh.lineTo(niche.x - niche.w / 2, niche.y);
  const front = new THREE.Shape(s.getPoints()); front.holes.push(nh);
  const fr = new THREE.Mesh(extrude(front, niche.d, 0.04), mat); fr.position.z = d / 2 - niche.d / 2; g.add(fr);
  const back = new THREE.Shape(s.getPoints());
  const ph = new THREE.Path(); ph.moveTo(pass.x - pass.w / 2, 0.01); ph.lineTo(pass.x + pass.w / 2, 0.01); ph.lineTo(pass.x + pass.w / 2, pass.h); ph.lineTo(pass.x - pass.w / 2, pass.h); ph.lineTo(pass.x - pass.w / 2, 0.01);
  back.holes.push(ph);
  const bk = new THREE.Mesh(extrude(back, d - niche.d, 0.04), mat); bk.position.z = -niche.d / 2; g.add(bk);
  // przejście na wylot także w przedniej części (pod niszą)
  const fr2 = fr.geometry; fr2.dispose();
  const front2 = new THREE.Shape(s.getPoints()); front2.holes.push(nh); front2.holes.push(ph);
  fr.geometry = extrude(front2, niche.d, 0.04);
  // tło niszy: cień w głębi
  const nb = new THREE.Mesh(new THREE.PlaneGeometry(niche.w, niche.h), dark); nb.position.set(niche.x, niche.y + niche.h / 2, d / 2 - niche.d + 0.02); g.add(nb);
  // schodkowy szczyt
  for (let i = 0; i < steps; i++) {
    const k = 1 - (i + 0.6) / steps, bw = w * (0.03 + 0.9 * k), bd = d * (0.06 + 0.86 * k);
    const b = new THREE.Mesh(new THREE.BoxGeometry(bw, stepH, bd), mat); b.position.y = h + stepH * (i + 0.5); g.add(b);
  }
  g.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } });
  return g;
}

/* ---------------- luneta na kolumnie: rura z pierścieniami, okular, widełki, kolumna ---------------- */
export function telescope({ len = 6.6, r = 0.34, pillarH = 5.6, forkH = 1.85 }, metal, brass, glass) {
  const g = new THREE.Group();
  const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, pillarH, 32), metal); pil.position.y = pillarH / 2; g.add(pil);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.3, 32), metal); cap.position.y = pillarH; g.add(cap);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.06, 8, 32), metal); ring2.rotation.x = Math.PI / 2; ring2.position.y = pillarH - 0.6; g.add(ring2);
  // widełki (półokrągłe ramię) i oś
  const head = new THREE.Group(); head.position.y = pillarH + 0.15; g.add(head);
  const f = forkH / 1.85, forkS = new THREE.Shape(); forkS.moveTo(-0.25, 0); forkS.lineTo(0.25, 0); forkS.lineTo(0.25, 0.9 * f); forkS.quadraticCurveTo(0.25, 1.6 * f, 0.9, 1.7 * f); forkS.lineTo(0.9, 1.95 * f); forkS.quadraticCurveTo(-0.25, 1.85 * f, -0.25, 0.9 * f); forkS.lineTo(-0.25, 0);
  const fork = new THREE.Mesh(extrude(forkS, 0.22, 0.03), metal); fork.position.set(0, 0, 0); fork.rotation.y = Math.PI / 2; head.add(fork);
  const tube = new THREE.Group(); tube.position.set(0, forkH, 0.0); head.add(tube);
  const T = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.92, len, 40, 1, true), metal); T.rotation.x = Math.PI / 2; tube.add(T);
  const lens = new THREE.Mesh(new THREE.CircleGeometry(r * 0.9, 32), glass); lens.position.z = -len / 2 - 0.02; lens.rotation.y = Math.PI; tube.add(lens);
  for (const [z, rr, w] of [[-len / 2, r * 1.12, 0.5], [-len * 0.18, r * 1.06, 0.18], [len * 0.05, r * 1.06, 0.18], [len * 0.25, r * 1.04, 0.14], [len / 2 - 0.25, r * 0.98, 0.3]]) {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr, w, 40), z === -len / 2 ? metal : brass); ring.rotation.x = Math.PI / 2; ring.position.z = z; tube.add(ring);
  }
  const eye = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.45, r * 0.55, 1.1, 24), metal); eye.rotation.x = Math.PI / 2; eye.position.z = len / 2 + 0.5; tube.add(eye);
  const cradle = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.2, r * 1.2, 0.7, 32), metal); cradle.rotation.x = Math.PI / 2; cradle.position.z = 0.4; tube.add(cradle);
  g.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  return { group: g, head, tube };
}

/* ---------------- postać w płaszczu z kapturem (bryła obrotowa, kaptur spiczasty) ---------------- */
export function robed(h = 1.8, mat) {
  const pts = [V2(0, 0), V2(0.34, 0), V2(0.33, 0.06), V2(0.28, 0.5), V2(0.24, 1.0), V2(0.2, 1.3), V2(0.17, 1.46), V2(0.13, 1.6), V2(0.06, 1.74), V2(0.0, 1.8)].map((p) => V2(p.x * h / 1.8, p.y * h / 1.8));
  const g = new THREE.LatheGeometry(pts, 28);
  // fałdy: promień falowany wokół osi i lekki szpic kaptura w przód
  const P = g.attributes.position;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = Math.atan2(z, x), r = Math.hypot(x, z);
    const k = 1 + 0.06 * Math.sin(a * 7) * (1 - y / h) + 0.03 * Math.sin(a * 13);
    P.setXYZ(i, Math.cos(a) * r * k, y, Math.sin(a) * r * k + (y > h * 0.78 ? (y - h * 0.78) * 0.4 : 0)); }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.castShadow = true;
  return m;
}

/* ---------------- pomarańczowy stożek z bąbli: rzędy kulek na stożku, gładki czubek ---------------- */
export function blobCone({ h = 8, r = 2.1 }, mat) {
  const g = new THREE.Group();
  const tipH = h * 0.36, coneR = (y) => r * (1 - y / h) ** 0.9;
  // gładki rdzeń i czubek
  const core = new THREE.Mesh(new THREE.LatheGeometry([V2(0, 0), V2(r * 0.8, 0), ...Array.from({ length: 16 }, (_, i) => { const y = h * (i + 1) / 16; return V2(coneR(y) * (y > h - tipH ? 1.05 : 0.86), y); }), V2(0, h + 0.05)], 40), mat);
  g.add(core);
  // bąble: rzędy po spirali, mniejsze ku górze, tylko poniżej czubka
  const sph = new THREE.SphereGeometry(1, 20, 14), rows = 11;
  for (let j = 0; j < rows; j++) {
    const y = (h - tipH) * (j + 0.5) / rows, rr = coneR(y), br = Math.min(0.62, rr * 0.36) * (1.05 - 0.35 * j / rows), n = Math.max(5, Math.round(2 * Math.PI * rr / (br * 1.7)));
    for (let i = 0; i < n; i++) {
      const a = (i + (j % 2) * 0.5) / n * Math.PI * 2, b = new THREE.Mesh(sph, mat);
      b.scale.set(br, br * 1.12, br); b.position.set(Math.cos(a) * (rr * 0.92), y, Math.sin(a) * (rr * 0.92)); g.add(b);
    }
  }
  g.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  return g;
}

/* ---------------- biała „zasłona”: stożek z fałdami rozlewającymi się u dołu, z kapturem i ciemnym otworem twarzy ---------------- */
export function veil({ h = 7, r = 2.7 }, mat, dark) {
  const prof = [];
  for (let i = 0; i <= 30; i++) { const t = i / 30, y = h * t; const rr = r * (0.16 + 0.84 * (1 - t) ** 2.2) + (t > 0.86 ? -r * 0.6 * (t - 0.86) : 0); prof.push(V2(Math.max(0.01, rr), y)); }
  prof.unshift(V2(0, 0)); prof.push(V2(0, h + 0.02));
  const g = new THREE.LatheGeometry(prof, 72), P = g.attributes.position;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = Math.atan2(z, x), r0 = Math.hypot(x, z), t = y / h;
    const fold = 1 + (0.07 * Math.sin(a * 9) + 0.035 * Math.sin(a * 17 + 1.3)) * Math.max(0, 1 - t) ** 0.8;
    const hood = t > 0.78 ? 1 + 0.35 * Math.max(0, Math.cos(a - Math.PI / 2)) * (t - 0.78) * 4 : 1;   // kaptur wysunięty w przód (+z)
    P.setXYZ(i, Math.cos(a) * r0 * fold * hood, y, Math.sin(a) * r0 * fold * hood); }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true;
  const grp = new THREE.Group(); grp.add(m);
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.38, 24), dark); face.scale.set(0.8, 1.25, 1); face.position.set(0, h * 0.88, r * 0.24 + 0.33); face.rotation.x = -0.25; grp.add(face);
  return grp;
}

/* ---------------- dzwon meduzy: czworokątna płachta jak namiot — szczyt nad głową, cztery ostre rogi wyciągnięte w bok,
   brzegi między rogami wklęsłe, cienka i przezroczysta ---------------- */
export function bell({ span = 1, h = 0.45 }, mat) {
  const N = 96, M = 22, pos = [], idx = [];
  for (let j = 0; j <= M; j++) {
    const v = j / M;                                // 0 szczyt … 1 brzeg
    for (let i = 0; i <= N; i++) {
      const a = i / N * Math.PI * 2, c = Math.pow(Math.abs(Math.cos(2 * a)), 3.5);    // 1 w rogu, 0 między rogami
      const R = span * (0.42 + 0.58 * c);
      const rr = R * Math.pow(v, 0.85);
      const y = h * (1 - Math.pow(v, 0.7)) + h * 0.35 * c * v * v - h * 0.25 * (1 - c) * v * v;
      pos.push(Math.cos(a) * rr, y, Math.sin(a) * rr);
    }
  }
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return new THREE.Mesh(g, mat);
}
