// Ręce z widoku pierwszej osoby: dłoń z przegubami (śródręcze, cztery palce po trzy paliczki, kciuk z kością
// śródręcza i dwoma paliczkami), przedramię z podwiniętym rękawem, ramię w rękawie; łokieć z IK dwóch kości.
// Proporcje dłoni z LifeKit (GameLaboratory, js/models/human/human.js, wzrost 1,75 m): palce od kłykci — wskazujący
// 86 mm, środkowy 96, serdeczny 89, mały 71 mm; grubość 9,2 / 9,5 / 9,0 / 8,0 mm; podział na paliczki 0,45 / 0,30 /
// 0,25; kciuk 66 mm (bez kości śródręcza). Przedramię 26 cm, ramię 29 cm.
// Układ dłoni (prawej): początek w nadgarstku, +Y ku palcom, +Z wnętrze dłoni, +X strona kciuka; lewa = odbicie
// prawej (macierz z odbiciem x — tę samą dłoń można „przyłożyć” do odbitego lustrzanie przedmiotu).
//
// makeArm({ side, skin, armSkin, nail, sleeve }); bakeHand(hand) — dłoń jako zwykła siatka (doktor modeli) → { group, hand: { root, pose(P), points(), solveGrip(inside) }, update(shoulder, M, pole) }
//   M — macierz dłoni w świecie (z odbiciem dla lewej), shoulder — bark w świecie, pole — kierunek łokcia
//   POSES — ułożenia palców: relaxed, point, flat, fist
import * as THREE from '../../../vendor/three/three.module.js';

export const HAND = {
  fingers: [   // x kłykcia, y kłykcia, długość, promień
    [0.029, 0.094, 0.086, 0.0092], [0.009, 0.097, 0.096, 0.0095], [-0.012, 0.094, 0.089, 0.009], [-0.031, 0.086, 0.071, 0.008],
  ],
  split: [0.45, 0.3, 0.25],
  thumb: { base: [0.03, 0.026, 0.008], meta: 0.046, prox: 0.034, dist: 0.029, r: [0.0135, 0.0118, 0.0108] },
  forearm: 0.26, upper: 0.29,
};
// ułożenia: f — [MCP, PIP, DIP, rozstaw] dla palców (rad), t — [przeciwstawienie, zgięcie podstawy, MCP, IP]
export const POSES = {
  relaxed: { f: [[0.35, 0.45, 0.25, 0.05], [0.4, 0.5, 0.28, 0.01], [0.45, 0.55, 0.3, -0.03], [0.5, 0.6, 0.32, -0.07]], t: [0.25, 0.15, 0.2, 0.2] },
  point: { f: [[0.05, 0.05, 0.03, 0.02], [1.35, 1.5, 0.9, 0], [1.4, 1.55, 0.9, -0.03], [1.45, 1.55, 0.85, -0.06]], t: [0.75, 0.35, 0.5, 0.4] },
  flat: { f: [[0.05, 0.05, 0.03, 0.06], [0.05, 0.05, 0.03, 0.01], [0.05, 0.05, 0.03, -0.04], [0.05, 0.05, 0.03, -0.09]], t: [0.05, 0.0, 0.05, 0.05] },
  fist: { f: [[1.4, 1.6, 0.9, 0], [1.45, 1.6, 0.9, 0], [1.5, 1.6, 0.9, 0], [1.5, 1.6, 0.9, 0]], t: [0.9, 0.5, 0.6, 0.5] },
};
export const lerpPose = (a, b, s) => ({ f: a.f.map((q, i) => q.map((v, k) => v + (b.f[i][k] - v) * s)), t: a.t.map((v, k) => v + (b.t[k] - v) * s) });

// zaokrąglony prostopadłościan z kuli (superelipsoida) — śródręcze
function roundedBlock(rx, ry, rz, e = 0.45, seg = 28) {
  const g = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.75)), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const f = (v) => Math.sign(v) * Math.abs(v) ** e; p.setXYZ(i, f(p.getX(i)) * rx, f(p.getY(i)) * ry, f(p.getZ(i)) * rz); }
  g.computeVertexNormals(); return g;
}
// rura o przekroju eliptycznym, zwężająca się: od y = 0 (a0, b0) do y = 1 (a1, b1) — przedramię, rękaw
function taperTube(a0, b0, a1, b1, seg = 28, rows = 8, open = false) {
  const g = new THREE.CylinderGeometry(1, 1, 1, seg, rows, open).translate(0, 0.5, 0), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), t = y, k = 1 + 0.08 * Math.sin(Math.PI * t) ; p.setX(i, p.getX(i) * (a0 + (a1 - a0) * t) * k); p.setZ(i, p.getZ(i) * (b0 + (b1 - b0) * t) * k); }
  g.computeVertexNormals(); return g;
}

export function makeHand({ skin, nail }) {
  const root = new THREE.Group(); root.name = 'hand'; root.matrixAutoUpdate = false;
  // kości: dłoń → kłykieć (rozstaw) → 3 paliczki w każdym palcu; kciuk: staw siodełkowy → kość śródręcza → 2 paliczki
  const bones = [], bone = (parent, name) => { const b = new THREE.Bone(); b.name = name; parent.add(b); bones.push(b); return b; };
  const hb = bone(root, 'handBone');
  const fingers = HAND.fingers.map(([x, y, len, r], i) => {
    const knuckle = bone(hb, `knuckle${i}`); knuckle.position.set(x, y, -0.002);
    const joints = []; let parent = knuckle;
    HAND.split.forEach((f, k) => { const j = bone(parent, `finger${i}-${k}`); if (k > 0) j.position.y = len * HAND.split[k - 1]; joints.push(j); parent = j; });
    const tip = new THREE.Object3D(); tip.position.y = len * HAND.split[2] + r * 0.86; parent.add(tip);
    return { knuckle, joints, tip, r, len, x, y };
  });
  // kciuk: podstawa (staw siodełkowy) — kierunek na zewnątrz, w górę i ku wnętrzu dłoni; zgięcie w stronę palca wskazującego
  const T = HAND.thumb, cmc = bone(hb, 'thumbCmc'); cmc.position.set(...T.base);
  const tY = new THREE.Vector3(0.62, 0.72, 0.3).normalize(), tZ = new THREE.Vector3(-0.55, 0.05, 0.83); tZ.addScaledVector(tY, -tZ.dot(tY)).normalize();
  const tX = new THREE.Vector3().crossVectors(tY, tZ), baseQ = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(tX, tY, tZ));
  cmc.quaternion.copy(baseQ);
  const tJ = []; { let parent = cmc; [T.meta, T.prox, T.dist].forEach((L, k) => { const j = bone(parent, `thumb-${k}`); if (k > 0) j.position.y = [T.meta, T.prox][k - 1]; tJ.push(j); parent = j; }); }
  const tTip = new THREE.Object3D(); tTip.position.y = T.dist + T.r[2] * 0.86; tJ[2].add(tTip);
  root.updateMatrixWorld(true);

  /* jedna skóra (SkinnedMesh) w położeniu spoczynkowym (palce proste): śródręcze z kłykciami, palce jako ciągłe rurki
     (przekrój spłaszczony, pogrubienia przy stawach, opuszka), kciuk z kłębem; wagi kości przechodzą płynnie przez staw */
  const P = [], I = [], SI = [], SW = [], C = [], bi = (b) => bones.indexOf(b);
  const vert = (v, w, col) => { P.push(v.x, v.y, v.z); const ws = w.slice(0, 4); while (ws.length < 4) ws.push([0, 0]); const sum = ws.reduce((a, q) => a + q[1], 0) || 1;
    for (const [b, x] of ws) { SI.push(b); SW.push(x / sum); } C.push(...col); return P.length / 3 - 1; };
  const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const BACK = [1, 1, 1], PALM = [1.07, 0.97, 0.93];
  const skinCol = (zSide, red = 0) => { const f = Math.max(0, Math.min(1, zSide * 0.5 + 0.5)); return [BACK[0] + (PALM[0] - BACK[0]) * f + red * 0.04, BACK[1] + (PALM[1] - BACK[1]) * f - red * 0.05, BACK[2] + (PALM[2] - BACK[2]) * f - red * 0.06]; };
  // rurka wzdłuż kości: frame(s) → macierz układu w dłoni, rad(s) → [rx, rz], wagi(s)
  function tube(frame, s0, s1, rad, weights, red, nR = 18) {
    const ss = []; for (let s = s0; s < s1; s += 0.0032) ss.push(s); ss.push(s1);
    const [, rEnd] = [0, rad(s1)];
    for (let k = 1; k <= 6; k++) { const ph = (k / 6) * Math.PI / 2; ss.push(s1 + rEnd[0] * 0.95 * Math.sin(ph) * (k === 6 ? 1 : 1)); }
    const rings = [];
    ss.forEach((s, ri) => {
      const cap = ri >= ss.length - 6 ? Math.cos(((ri - (ss.length - 7)) / 6) * Math.PI / 2) : 1, [rx, rz] = rad(Math.min(s, s1)), M = frame(Math.min(s, s1)), w = weights(Math.min(s, s1));
      const ring = []; for (let k = 0; k < nR; k++) {
        const a = (k / nR) * Math.PI * 2, cz = Math.sin(a), pad = cz > 0 ? 0.9 : 1;   // wnętrze palca (opuszka) bardziej płaskie
        const v = new THREE.Vector3(Math.cos(a) * rx * cap, s - Math.min(s, s1), cz * rz * pad * cap).applyMatrix4(M);
        ring.push(vert(v, w, skinCol(cz, red(s))));
      }
      rings.push(ring);
    });
    for (let r = 0; r + 1 < rings.length; r++) for (let k = 0; k < nR; k++) { const a = rings[r][k], b = rings[r][(k + 1) % nR], c = rings[r + 1][k], d = rings[r + 1][(k + 1) % nR]; I.push(a, c, b, b, c, d); }
    const tipC = vert(new THREE.Vector3(0, ss[ss.length - 1] - s1 + 0.0004, 0).applyMatrix4(frame(s1)), weights(s1), skinCol(0, 1));
    const last = rings[rings.length - 1]; for (let k = 0; k < nR; k++) I.push(last[k], tipC, last[(k + 1) % nR]);
    // początek rurki (w śródręczu) zamknięty
    const st = vert(new THREE.Vector3(0, 0, 0).applyMatrix4(frame(s0)), weights(s0), skinCol(0)); const first = rings[0]; for (let k = 0; k < nR; k++) I.push(first[(k + 1) % nR], st, first[k]);
  }
  // przejście wag: przed stawem kość A, za nim B (szerokość h)
  const blend = (A, B, sj, h) => (s) => { const w = sm(sj - h, sj + h, s); return [[A, 1 - w], [B, w]]; };
  fingers.forEach((F) => {
    const L1 = F.len * HAND.split[0], L2 = F.len * HAND.split[1], r = F.r, h = r * 0.7;
    const frame = (s) => new THREE.Matrix4().makeTranslation(F.x, F.y + s, -0.002);
    const bump = (s, sj) => Math.exp(-(((s - sj) / (r * 0.7)) ** 2));
    const rad = (s) => { const t = Math.max(0, s / F.len), base = r * (1.08 - 0.14 * t) * (1 + 0.1 * sm(0, -0.012, s)) + r * 0.06 * (bump(s, L1) + 0.7 * bump(s, L1 + L2)); return [base * 1.05, base * 0.9]; };
    const w0 = blend(bi(hb), bi(F.joints[0]), 0, h), w1 = blend(bi(F.joints[0]), bi(F.joints[1]), L1, h), w2 = blend(bi(F.joints[1]), bi(F.joints[2]), L1 + L2, h);
    const weights = (s) => (s < L1 / 2 ? w0(s) : s < L1 + L2 / 2 ? w1(s) : w2(s));
    tube(frame, -0.016, F.len, rad, weights, (s) => sm(F.len - 0.016, F.len, s));
  });
  { // kciuk: kość śródręcza w kłębie (gruba), paliczki cieńsze
    const Lm = T.meta, Lp = T.prox, Ld = T.dist, h = 0.008, hb0 = 0.018, base = new THREE.Matrix4().compose(new THREE.Vector3(...T.base), baseQ, new THREE.Vector3(1, 1, 1));
    // hb0 — u podstawy szerokie przejście wag (staw siodełkowy w kłębie — bez fałdy)
    const frame = (s) => base.clone().multiply(new THREE.Matrix4().makeTranslation(0, s, 0));
    const rad = (s) => { const r = s < Lm ? 0.0128 + 0.002 * Math.sin(Math.PI * Math.max(0, s) / Lm) : s < Lm + Lp ? 0.0118 : 0.0118 - 0.0012 * (s - Lm - Lp) / Ld; return [r * 1.04, r * 0.92]; };
    const w0 = blend(bi(hb), bi(tJ[0]), 0.006, hb0), w1 = blend(bi(tJ[0]), bi(tJ[1]), Lm, h), w2 = blend(bi(tJ[1]), bi(tJ[2]), Lm + Lp, h);
    const weights = (s) => (s < Lm / 2 ? w0(s) : s < Lm + Lp / 2 ? w1(s) : w2(s));
    tube(frame, -0.006, Lm + Lp + Ld, rad, weights, (s) => sm(Lm + Lp + Ld - 0.014, Lm + Lp + Ld, s));
  }
  // śródręcze: blok zaokrąglony, węższy przy nadgarstku; na grzbiecie kłykcie; górna krawędź idzie trochę za palcami
  const addGeo = (g, weightOf, colOf) => { const p = g.attributes.position, off = P.length / 3; const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); vert(v, weightOf(v), colOf(v)); } const ix = g.index.array; for (let i = 0; i < ix.length; i++) I.push(ix[i] + off); };
  { const g = roundedBlock(0.043, 0.05, 0.0145, 0.42, 36), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i), t = (y + 0.05) / 0.1; let x = p.getX(i) * (0.8 + 0.2 * t), z = p.getZ(i);
      if (z > 0) z += 0.004 * (z / 0.0145) * Math.sin(Math.PI * t);   // wnętrze dłoni wypukłe
      if (z < 0) for (const F of fingers) { const d = ((x - F.x) / 0.009) ** 2 + ((y + 0.05 - (F.y - 0.004)) / 0.008) ** 2; z -= 0.0032 * Math.exp(-d) * (-z / 0.0145); }   // kłykcie
      p.setXYZ(i, x, y + 0.05, z);
    }
    addGeo(g, (v) => { let best = null, bd = 1e9; for (const F of fingers) { const d = Math.abs(v.x - F.x); if (d < bd) { bd = d; best = F; } } const w = sm(0.078, 0.1, v.y) * 0.55; return [[bi(hb), 1 - w], [bi(best.joints[0]), w]]; },
      (v) => skinCol(Math.sign(v.z) * Math.min(1, Math.abs(v.z) / 0.008)));
  }
  { const g = new THREE.SphereGeometry(1, 24, 16); g.scale(0.019, 0.032, 0.013); g.rotateZ(-0.5); g.translate(0.023, 0.034, 0.008);   // kłąb kciuka
    addGeo(g, (v) => { const w = sm(0.02, 0.05, v.y + v.x * 0.5) * 0.5; return [[bi(hb), 1 - w], [bi(tJ[0]), w]]; }, () => skinCol(1)); }
  { const g = new THREE.SphereGeometry(1, 24, 16); g.scale(0.029, 0.016, 0.0158); g.translate(0, 0.006, 0); addGeo(g, () => [[bi(hb), 1]], (v) => skinCol(Math.sign(v.z) * 0.5)); }   // nadgarstek
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI, 4)); geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(SW, 4));
  geo.setIndex(I); geo.computeVertexNormals();
  skin.vertexColors = true;
  const mesh = new THREE.SkinnedMesh(geo, skin); mesh.name = 'handSkin'; mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
  root.add(mesh); root.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(bones));
  // paznokcie — sztywno na ostatnich paliczkach
  const addNail = (j, rr, L, name) => { const n = new THREE.SphereGeometry(1, 16, 8); n.scale(rr * 0.8, L * 0.42, 0.0011); n.translate(0, L * 0.6, -rr * 0.86); const m = new THREE.Mesh(n, nail); m.name = name; m.castShadow = true; m.userData.doctorOk = ['clash']; j.add(m); };
  fingers.forEach((F, i) => addNail(F.joints[2], F.r * 0.88 * 0.9, F.len * HAND.split[2], `nail${i}`));
  addNail(tJ[2], 0.0108 * 0.92, T.dist, 'nailThumb');
  let cur = POSES.relaxed;
  const pose = (P) => {
    cur = P;
    fingers.forEach((F, i) => { const [a, b, c, s] = P.f[i]; F.knuckle.rotation.z = -s; F.joints[0].rotation.x = a; F.joints[1].rotation.x = b; F.joints[2].rotation.x = c; });
    const [opp, base, m, ip] = P.t;
    cmc.quaternion.copy(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -opp * 0.9).multiply(baseQ));
    tJ[0].rotation.x = base; tJ[1].rotation.x = m; tJ[2].rotation.x = ip;
  };
  pose(cur);
  // punkty w układzie dłoni (do chwytu i przycisków): opuszki, stawy, środek wnętrza dłoni
  const points = () => {
    const keep = root.matrix.clone(); root.matrix.identity(); root.updateMatrixWorld(true);
    const P = (o) => o.getWorldPosition(new THREE.Vector3());
    const out = { tips: fingers.map((F) => P(F.tip)), joints: fingers.map((F) => F.joints.map(P)), thumbTip: P(tTip), thumbJoints: tJ.map(P) };
    root.matrix.copy(keep); root.updateMatrixWorld(true); return out;
  };
  // chwyt: palce zginają się po kolei w stawach (MCP, PIP, DIP), aż paliczek dotknie przedmiotu — inside(p, r)
  // w układzie dłoni; kciuk tak samo (insideThumb — może mieć inne granice; przeciwstawienie z ułożenia start)
  const solveGrip = (inside, start = POSES.flat, maxA = [1.45, 1.75, 1.2], insideThumb = inside) => {
    const P = { f: start.f.map((q) => q.slice()), t: start.t.slice() };
    const keep = root.matrix.clone(); root.matrix.identity();
    const hitsF = (fn) => (objs, r) => { root.updateMatrixWorld(true); const v = new THREE.Vector3(); for (const o of objs) { o.getWorldPosition(v); if (fn(v, r)) return true; } return false; };
    const hits = hitsF(inside), hitsT = hitsF(insideThumb);
    fingers.forEach((F, i) => {
      // sprawdzane: koniec każdego paliczka od zginanego stawu dalej (i środek, żeby nie przeskoczyć przez cienką krawędź)
      const probe = (k) => { const o = []; for (let q = k; q < 3; q++) { const j = F.joints[q], L = F.len * HAND.split[q]; for (const f of [0.5, 1]) { const t = new THREE.Object3D(); t.position.y = L * f; j.add(t); o.push(t); } } return o; };
      for (let k = 0; k < 3; k++) {
        const pr = probe(k); let a = P.f[i][k];
        pose(P);
        if (hits(pr, F.r * 0.9)) { while (a > -0.35 && hits(pr, F.r * 0.9)) { a -= 0.04; F.joints[k].rotation.x = a; } }
        else { while (a < maxA[k]) { F.joints[k].rotation.x = a + 0.03; if (hits(pr, F.r * 0.9)) break; a += 0.03; } }
        P.f[i][k] = a; F.joints[k].rotation.x = a;
        for (const t of pr) t.parent.remove(t);
      }
    });
    { const pr = []; for (let k = 1; k < 3; k++) { const L = [T.meta, T.prox, T.dist][k]; for (const f of [0.5, 1]) { const t = new THREE.Object3D(); t.position.y = L * f; tJ[k].add(t); pr.push(t); } }
      for (const k of [1, 2, 3]) { let a = P.t[k]; pose(P); const set = (v) => { if (k === 1) tJ[0].rotation.x = v; else tJ[k - 1].rotation.x = v; };
        while (a < 1.2) { set(a + 0.03); if (hitsT(pr, 0.011)) break; a += 0.03; } P.t[k] = a; }
      for (const t of pr) t.parent.remove(t); }
    root.matrix.copy(keep); pose(P); root.updateMatrixWorld(true);
    return P;
  };
  return { root, mesh, bones, pose, points, solveGrip, get current() { return cur; } };
}

export function makeArm({ side = 1, skin, armSkin = skin, nail, sleeve }) {
  const group = new THREE.Group(); group.name = side > 0 ? 'armR' : 'armL';
  const hand = makeHand({ skin, nail }); group.add(hand.root);
  const mk = (geo, mat, name) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; m.name = name; m.userData.doctorOk = ['clash']; m.matrixAutoUpdate = false; group.add(m); return m; };
  // przedramię: skóra od nadgarstka do połowy, dalej podwinięty rękaw (mankiet z wałkiem materiału)
  const skinFore = mk(taperTube(0.03, 0.021, 0.041, 0.036, 28, 10, true), armSkin, 'forearm');
  const sleeveFore = mk(taperTube(0.05, 0.046, 0.052, 0.048, 28, 4, true), sleeve, 'sleeveForearm');
  const cuff = mk(new THREE.TorusGeometry(1, 0.22, 10, 32).rotateX(Math.PI / 2), sleeve, 'cuff');
  const upper = mk(taperTube(0.054, 0.05, 0.058, 0.055, 28, 4, false), sleeve, 'sleeveUpper');   // zamknięty — koniec przy kamerze bez „wachlarza”
  const elbow = mk(new THREE.SphereGeometry(0.053, 24, 16), sleeve, 'elbow');
  const fA = new THREE.Vector3(), fB = new THREE.Vector3(), E = new THREE.Vector3(), W = new THREE.Vector3(), tmp = new THREE.Vector3(), q = new THREE.Quaternion(), M4 = new THREE.Matrix4(), s3 = new THREE.Vector3();
  // ustawienie odcinka a → b: oś Y wzdłuż, oś Z jak „ref” (spłaszczenie przekroju), skala długości
  const lay = (mesh, a, b, ref, sx = 1, sz = 1) => {
    const Y = tmp.copy(b).sub(a), L = Y.length(); Y.divideScalar(L || 1);
    const Z = ref.clone().addScaledVector(Y, -ref.dot(Y)); if (Z.lengthSq() < 1e-8) Z.set(0, 0, 1); Z.normalize(); const X = new THREE.Vector3().crossVectors(Y, Z);
    M4.makeBasis(X, Y, Z); q.setFromRotationMatrix(M4); mesh.matrix.compose(a, q, s3.set(sx, L, sz)); mesh.matrixWorldNeedsUpdate = true;
  };
  return {
    group, hand, side,
    // shoulder — bark (świat), Mh — macierz dłoni (świat), pole — kierunek, w który ma iść łokieć
    update(shoulder, Mh, pole) {
      hand.root.matrix.copy(Mh); hand.root.matrixWorldNeedsUpdate = true;
      W.setFromMatrixPosition(Mh);
      const L1 = HAND.upper, L2 = HAND.forearm, d0 = W.distanceTo(shoulder), u = W.clone().sub(shoulder).divideScalar(d0 || 1);
      const d = Math.min(L1 + L2 - 1e-4, Math.max(Math.abs(L1 - L2) + 1e-3, d0)), a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
      const p = pole.clone().addScaledVector(u, -pole.dot(u)).normalize();
      E.copy(shoulder).addScaledVector(u, a).addScaledVector(p, h);
      const palm = new THREE.Vector3().setFromMatrixColumn(Mh, 2).normalize();   // wnętrze dłoni — spłaszczenie przedramienia
      // przedramię od nadgarstka do łokcia (długość z IK; jeśli bark za daleko — rozciąga się, żeby dłoń trzymała przedmiot)
      fA.copy(W); fB.copy(E);
      const mid = fA.clone().lerp(fB, 0.5);
      lay(skinFore, fA, mid, palm); lay(sleeveFore, mid, fB, palm);
      cuff.matrix.compose(mid, q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), fB.clone().sub(fA).normalize()), s3.set(0.05, 0.05, 0.05)); cuff.matrixWorldNeedsUpdate = true;
      elbow.matrix.makeTranslation(E.x, E.y, E.z); elbow.matrixWorldNeedsUpdate = true;
      lay(upper, E, shoulder.clone().addScaledVector(shoulder.clone().sub(E).normalize(), 0.12), p);   // rękaw sięga za bark (koniec poza kadrem)
    },
  };
}

// dłoń „upieczona” w bieżącym ułożeniu (zwykła siatka zamiast skóry na kościach) — dla doktora modeli
export function bakeHand(hand) {
  const g = new THREE.Group(), m = hand.mesh, src = m.geometry, p = src.attributes.position, out = new Float32Array(p.count * 3), v = new THREE.Vector3();
  hand.root.updateMatrixWorld(true); m.skeleton.update();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); m.applyBoneTransform(i, v); out[i * 3] = v.x; out[i * 3 + 1] = v.y; out[i * 3 + 2] = v.z; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(out, 3)); geo.setIndex(src.index.clone()); geo.computeVertexNormals();
  const baked = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xc58c63 })); baked.name = 'handSkin'; g.add(baked);
  const inv = new THREE.Matrix4().copy(hand.root.matrixWorld).invert();
  hand.root.traverse((o) => { if (o.isMesh && !o.isSkinnedMesh) { const c = new THREE.Mesh(o.geometry, o.material); c.name = o.name; c.matrixAutoUpdate = false; c.matrix.copy(inv).multiply(o.matrixWorld); c.userData.doctorOk = ['clash']; g.add(c); } });
  return g;
}
