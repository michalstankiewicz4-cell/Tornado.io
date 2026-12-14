// Ręce z widoku pierwszej osoby: dłoń z przegubami (śródręcze, cztery palce po trzy paliczki, kciuk z kością
// śródręcza i dwoma paliczkami), przedramię z podwiniętym rękawem, ramię w rękawie; łokieć z IK dwóch kości.
// Proporcje dłoni z LifeKit (GameLaboratory, js/models/human/human.js, wzrost 1,75 m): palce od kłykci — wskazujący
// 86 mm, środkowy 96, serdeczny 89, mały 71 mm; grubość 9,2 / 9,5 / 9,0 / 8,0 mm; podział na paliczki 0,45 / 0,30 /
// 0,25; kciuk 66 mm (bez kości śródręcza). Przedramię 26 cm, ramię 29 cm.
// Układ dłoni (prawej): początek w nadgarstku, +Y ku palcom, +Z wnętrze dłoni, +X strona kciuka; lewa = odbicie
// prawej (macierz z odbiciem x — tę samą dłoń można „przyłożyć” do odbitego lustrzanie przedmiotu).
//
// makeArm({ side, skin, armSkin, nail, sleeve }) → { group, hand: { root, pose(P), points(), solveGrip(inside) }, update(shoulder, M, pole) }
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
  const add = (geo, mat, parent, name) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; m.name = name; m.userData.doctorOk = ['clash']; parent.add(m); return m; };
  // śródręcze: blok z zaokrągleniami, węższy przy nadgarstku; kłąb kciuka; nadgarstek
  { const g = roundedBlock(0.043, 0.05, 0.0145), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const t = (p.getY(i) + 0.05) / 0.1; p.setX(i, p.getX(i) * (0.78 + 0.22 * t)); p.setZ(i, p.getZ(i) + 0.003 * Math.max(0, p.getZ(i) / 0.0145) * Math.sin(Math.PI * t)); }
    g.computeVertexNormals(); g.translate(0, 0.05, 0); add(g, skin, root, 'palm'); }
  { const g = new THREE.SphereGeometry(1, 20, 14); g.scale(0.018, 0.03, 0.012); g.rotateZ(-0.5); g.translate(0.024, 0.032, 0.008); add(g, skin, root, 'thenar'); }
  { const g = new THREE.SphereGeometry(1, 20, 14); g.scale(0.032, 0.02, 0.017); g.translate(0, 0.002, 0); add(g, skin, root, 'wrist'); }
  const fingers = HAND.fingers.map(([x, y, len, r], i) => {
    const knuckle = new THREE.Group(); knuckle.position.set(x, y, -0.002); root.add(knuckle);
    const joints = []; let parent = knuckle;
    HAND.split.forEach((f, k) => {
      const j = new THREE.Group(); parent.add(j); if (k > 0) j.position.y = len * HAND.split[k - 1];
      const rr = r * (1 - k * 0.07), L = len * f, cap = new THREE.CapsuleGeometry(rr, Math.max(0.001, L), 6, 14).translate(0, L / 2, 0);
      add(cap, skin, j, `finger${i}-${k}`);
      if (k === 2) { const n = new THREE.SphereGeometry(1, 14, 8); n.scale(rr * 0.78, L * 0.42, 0.0011); n.translate(0, L * 0.62, -rr * 0.9); add(n, nail, j, `nail${i}`); }
      joints.push(j); parent = j;
    });
    const tip = new THREE.Object3D(); tip.position.y = len * HAND.split[2] + r * 0.86; parent.add(tip);
    return { knuckle, joints, tip, r, len };
  });
  // kciuk: podstawa (staw siodełkowy) — kierunek na zewnątrz, w górę i ku wnętrzu dłoni; zgięcie w stronę palca wskazującego
  const T = HAND.thumb, cmc = new THREE.Group(); cmc.position.set(...T.base); root.add(cmc);
  const tY = new THREE.Vector3(0.62, 0.72, 0.3).normalize(), tZ = new THREE.Vector3(-0.55, 0.05, 0.83); tZ.addScaledVector(tY, -tZ.dot(tY)).normalize();
  const tX = new THREE.Vector3().crossVectors(tY, tZ), baseQ = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(tX, tY, tZ));
  const tJ = []; { let parent = cmc; [T.meta, T.prox, T.dist].forEach((L, k) => {
    const j = new THREE.Group(); parent.add(j); if (k > 0) j.position.y = [T.meta, T.prox][k - 1];
    add(new THREE.CapsuleGeometry(T.r[k], L, 6, 14).translate(0, L / 2, 0), skin, j, `thumb-${k}`);
    if (k === 2) { const n = new THREE.SphereGeometry(1, 14, 8); n.scale(T.r[2] * 0.8, L * 0.4, 0.0011); n.translate(0, L * 0.62, -T.r[2] * 0.92); add(n, nail, j, 'nailThumb'); }
    tJ.push(j); parent = j; }); }
  const tTip = new THREE.Object3D(); tTip.position.y = T.dist + T.r[2] * 0.86; tJ[2].add(tTip);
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
  return { root, pose, points, solveGrip, get current() { return cur; } };
}

export function makeArm({ side = 1, skin, armSkin = skin, nail, sleeve }) {
  const group = new THREE.Group(); group.name = side > 0 ? 'armR' : 'armL';
  const hand = makeHand({ skin, nail }); group.add(hand.root);
  const mk = (geo, mat, name) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; m.name = name; m.userData.doctorOk = ['clash']; m.matrixAutoUpdate = false; group.add(m); return m; };
  // przedramię: skóra od nadgarstka do połowy, dalej podwinięty rękaw (mankiet z wałkiem materiału)
  const skinFore = mk(taperTube(0.03, 0.021, 0.041, 0.036, 28, 10, true), armSkin, 'forearm');
  const sleeveFore = mk(taperTube(0.05, 0.046, 0.052, 0.048, 28, 4, true), sleeve, 'sleeveForearm');
  const cuff = mk(new THREE.TorusGeometry(1, 0.22, 10, 32).rotateX(Math.PI / 2), sleeve, 'cuff');
  const upper = mk(taperTube(0.054, 0.05, 0.058, 0.055, 28, 4, true), sleeve, 'sleeveUpper');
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
