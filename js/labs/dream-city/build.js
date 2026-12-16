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
const ellipse = (x, y, rx, ry) => { const p = new THREE.Path(); p.absellipse(x, y, rx, ry, 0, Math.PI * 2, true); return p; };
// otwór łukowy (prostokąt z półkolem u góry) w kształcie — jako ścieżka do holes
function archPath(x, y, w, h) {
  const p = new THREE.Path(), r = w / 2;
  p.moveTo(x - r, y); p.lineTo(x - r, y + h - r); p.absarc(x, y + h - r, r, Math.PI, 0, true); p.lineTo(x + r, y); p.lineTo(x - r, y);
  return p;
}

/* ---------------- pylon ----------------
   w — szerokość trzonu, h — wysokość, fw / fh — jak daleko i jak wysoko sięgają rozchylone u dołu ściany (wklęsły łuk),
   t — grubość, hole — eliptyczne okno { x, y, rx, ry }, notch — wcięcie w szczycie (dwa zęby), slot — ciemne drzwi w trzonie. */
export function pylonShape({ w, h, notch = 0.18, hole = null }) {
  const s = new THREE.Shape(), a = w / 2, p = w * 0.26, n = h * notch * 0.18;
  s.moveTo(-a, 0); s.lineTo(-a, h);
  if (notch > 0) { s.lineTo(-a + p, h); s.lineTo(-a + p, h - n); s.lineTo(a - p, h - n); s.lineTo(a - p, h); }
  s.lineTo(a, h); s.lineTo(a, 0); s.lineTo(-a, 0);
  if (hole) s.holes.push(ellipse(hole.x || 0, hole.y, hole.rx, hole.ry));
  return s;
}
// rozchylona ściana: wklęsły łuk od trzonu (wysokość fh) do ziemi w odległości fw
function skirtShape(fw, fh) {
  const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0, fh); s.bezierCurveTo(fw * 0.035, fh * 0.22, fw * 0.17, fh * 0.035, fw, 0); s.lineTo(0, 0);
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

/* Brama z dwiema archiwoltami i wolną przestrzenią między frontem a świecącymi drzwiami. */
function archFace(w, h, openingW, openingH) {
  const r = w / 2, r0 = openingW / 2;
  const s = new THREE.Shape();
  s.moveTo(-r, 0);
  s.lineTo(-r, h - r);
  s.absarc(0, h - r, r, Math.PI, 0, true);
  s.lineTo(r, 0);
  s.lineTo(r0, 0);
  s.lineTo(r0, openingH - r0);
  s.absarc(0, openingH - r0, r0, 0, Math.PI, false);
  s.lineTo(-r0, 0);
  s.closePath();
  return s;
}
export function gate({ w, h, d, doorW, doorH }, mat, glowMat, flameMat) {
  const g = new THREE.Group();
  const trim = new THREE.MeshStandardMaterial({ color: '#b76446', roughness: 0.54, metalness: 0.22 });
  const door = new THREE.Shape();
  const r = doorW / 2;
  door.moveTo(-r, 0);
  door.lineTo(-r, doorH - r);
  door.absarc(0, doorH - r, r, Math.PI, 0, true);
  door.lineTo(r, 0);
  door.closePath();
  const body = new THREE.Mesh(extrude(archFace(w, h, doorW * 1.75, doorH * 1.17), d, 0.075, 40), mat);
  body.castShadow = body.receiveShadow = true;
  g.add(body);
  const surround = new THREE.Mesh(extrude(archFace(doorW * 1.77, doorH * 1.18, doorW * 1.50, doorH * 1.13), 0.28, 0.055, 40), trim);
  surround.position.z = d / 2 + 0.06;
  g.add(surround);
  const innerJamb = new THREE.Mesh(extrude(archFace(doorW * 1.63, doorH * 1.17, doorW * 1.22, doorH * 1.05), 1.15, 0.04, 40), trim);
  innerJamb.position.z = d * 0.12;
  g.add(innerJamb);
  const doorGeo = new THREE.ShapeGeometry(door, 24);
  const pos = doorGeo.getAttribute('position'), uv = doorGeo.getAttribute('uv');
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / doorW + 0.5, pos.getY(i) / doorH);
  const inner = new THREE.Mesh(doorGeo, glowMat);
  inner.position.z = -d * 0.31;
  g.add(inner);
  const back = new THREE.Mesh(
    new THREE.PlaneGeometry(doorW * 1.65, doorH * 1.2),
    new THREE.MeshBasicMaterial({ color: '#231425' })
  );
  back.position.set(0, doorH * 0.57, inner.position.z - 0.07);
  g.add(back);
  for (const [y, radius] of [[doorH + 0.12, 0.13], [doorH + 0.55, 0.09]]) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(radius, 12, 8), flameMat);
    m.position.set(0, y, inner.position.z + 0.08);
    g.add(m);
  }
  const light = new THREE.PointLight('#ff8c49', 95, 29, 1.65);
  light.position.set(0, 1.4, d / 2 - 0.45);
  g.add(light);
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
export function stairs({ n = 20, w = 6, h = 5, len = 7, cheek = 0.5, lights = [-1, 1] }, mat, glow = null) {
  const g = new THREE.Group(), sh = h / n, sl = len / n;
  const geos = [];
  for (let i = 0; i < n; i++) { const b = new THREE.BoxGeometry(w, sh * (i + 1), sl); b.translate(0, sh * (i + 1) / 2, -sl * (i + 0.5)); geos.push(b); }
  const st = new THREE.Mesh(mergeBoxes(geos), mat); st.castShadow = st.receiveShadow = true; g.add(st);
  if (cheek > 0) for (const sx of [-1, 1]) {   // policzki schodów — skośne ściany z boku
    const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0, 0.35 + sh); s.lineTo(len, h + 0.35); s.lineTo(len, 0); s.lineTo(0, 0);
    const c = new THREE.Mesh(extrude(s, cheek, 0.03), mat); c.rotation.y = Math.PI / 2; c.position.set(sx * (w / 2 + cheek / 2), 0, 0); c.castShadow = true; g.add(c);
  }
  if (glow) for (let i = 0; i < n; i++) for (const x of lights) {
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.067, 8, 6), glow);
    l.position.set(x * (w / 2 - 0.25), sh * (i + 1) + 0.07, -sl * (i + 0.45));
    g.add(l);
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

/* Arkady mają wspólny pomost z płynnym wzniesieniem. Wysokości podpór liczymy z tego samego profilu. */
export function arcade({ len, profile, bays, thickness = 3.5 }, mat) {
  const heightAt = (x) => {
    const j = profile.findIndex(([end]) => end >= x);
    if (j <= 0) return profile[j < 0 ? profile.length - 1 : 0][1];
    const [a, h0] = profile[j - 1], [b, h1] = profile[j];
    const t = (x - a) / (b - a);
    return THREE.MathUtils.lerp(h0, h1, t * t * (3 - 2 * t));
  };
  const top = new THREE.Shape();
  top.moveTo(0, 0);
  top.lineTo(0, heightAt(0));
  for (let i = 1; i <= 96; i++) {
    const x = len * i / 96;
    top.lineTo(x, heightAt(x));
  }
  top.lineTo(len, 0);
  top.closePath();
  for (const [center, width, deck] of bays) {
    const h = Math.min(heightAt(center - width * 0.28), heightAt(center + width * 0.28)) - deck;
    top.holes.push(archPath(center, 0.04, width, h));
  }
  const mesh = new THREE.Mesh(extrude(top, thickness, 0.035, 28), mat);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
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
  const nb = new THREE.Mesh(new THREE.PlaneGeometry(niche.w, niche.h), new THREE.MeshBasicMaterial({ color: '#130e18' })); nb.position.set(niche.x, niche.y + niche.h / 2, d / 2 - niche.d + 0.02); g.add(nb);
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
  const lens = new THREE.Mesh(new THREE.CircleGeometry(r * 0.92, 40), glass);
  lens.position.z = -len / 2 + r * 0.85;
  lens.rotation.y = Math.PI;
  tube.add(lens);
  const lip = new THREE.Mesh(new THREE.RingGeometry(r * 0.88, r * 1.12, 48), brass);
  lip.position.z = -len / 2 - 0.255;
  lip.rotation.y = Math.PI;
  tube.add(lip);
  for (const [z, rr, w] of [[-len / 2, r * 1.12, 0.5], [-len * 0.18, r * 1.06, 0.18], [len * 0.05, r * 1.06, 0.18], [len * 0.25, r * 1.04, 0.14], [len / 2 - 0.25, r * 0.98, 0.3]]) {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr, w, 40, 1, z === -len / 2), z === -len / 2 ? metal : brass); ring.rotation.x = Math.PI / 2; ring.position.z = z; tube.add(ring);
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
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.30, 24), dark); face.scale.set(0.69, 1.28, 1); face.position.set(0.08, h * 0.92, r * 0.21 + 0.25); face.rotation.x = -0.49; grp.add(face);
  return grp;
}

/* Płaszcz meduzy: cztery wygięte końce połączone wklęsłymi krawędziami. */
export function bell(span, mat) {
  const points = [
    [-0.56, 0.07, 0.01], [-0.24, 0.17, -0.02], [0.105, 0.38, -0.01],
    [0.22, 0.14, 0.05], [0.44, 0.009, 0.02], [0.17, -0.09, 0.015],
    [-0.19, -0.39, -0.12], [-0.21, -0.17, -0.08], [-0.29, -0.025, 0.025],
  ].map(([x, y, z]) => new THREE.Vector3(x, y, z).multiplyScalar(span));
  const rim = new THREE.CatmullRomCurve3(points, true, 'centripetal');
  const columns = 112, rows = 22, pos = [], colors = [], indices = [];
  const center = new THREE.Vector3(0, 0.045, 0.14).multiplyScalar(span);
  const pearl = new THREE.Color('#a9a0f4'), rose = new THREE.Color('#ff9fac');
  for (let row = 0; row <= rows; row++) {
    const t = row / rows;
    for (let col = 0; col <= columns; col++) {
      const u = col / columns;
      const p = center.clone().lerp(rim.getPoint(u), t);
      p.z += Math.sin(Math.PI * t) * (0.075 + 0.038 * Math.cos(u * Math.PI * 8)) * span;
      pos.push(...p.toArray());
      const c = pearl.clone().lerp(rose, 0.20 + 0.53 * t ** 2 + 0.14 * Math.cos(u * Math.PI * 2));
      colors.push(c.r, c.g, c.b);
      if (row && col) {
        const a = row * (columns + 1) + col, b = a - columns - 1;
        indices.push(a, b, b - 1, a, b - 1, a - 1);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const group = new THREE.Group();
  group.add(new THREE.Mesh(geometry, mat));
  const edge = new THREE.Mesh(
    new THREE.TubeGeometry(rim, columns, span * 0.0032, 6, true),
    new THREE.MeshStandardMaterial({ color: '#f490ac', metalness: 0.22, roughness: 0.27, emissive: '#ab4c64', emissiveIntensity: 0.55 })
  );
  group.add(edge);
  return group;
}

/* Dwa płaty pod dzwonem są cienkimi zakrzywionymi siatkami, zwężającymi się ku końcowi. */
export function jellyRibbon(points, width, mat) {
  const center = new THREE.CatmullRomCurve3(points);
  const pos = [], indices = [], segments = 36;
  for (let i = 0; i <= segments; i++) {
    const t = i / segments, p = center.getPoint(t), tangent = center.getTangent(t);
    const across = new THREE.Vector3(-tangent.y, tangent.x, 0).normalize();
    const r = width * Math.max(0.014, Math.sin(Math.PI * t) ** 1.16);
    for (const k of [-1, 0, 1]) {
      const v = p.clone().addScaledVector(across, k * r);
      v.z += (1 - Math.abs(k)) * r * 0.6 + k * r * Math.sin(t * 9) * 0.42;
      pos.push(...v.toArray());
    }
    if (i) for (let j = 0; j < 2; j++) {
      const a = i * 3 + j, b = a - 3;
      indices.push(a, b, b + 1, a, b + 1, a + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return new THREE.Mesh(geometry, mat);
}
