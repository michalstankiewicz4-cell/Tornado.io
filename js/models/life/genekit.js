/* LifeKit — zwierzę z DNA (GeneKit, js/models/life/genekit.js): składa zwierzę z części różnych gatunków (laboratorium
   genetyczne zwierząt, labs/animal-genetics.html, opis docs/labs/animal-genetics.md). Części robią te same funkcje, które
   budują gatunki naturalne (MammalKit, BirdKit, HerpKit), a pokrycie i barwy — te same materiały i strefy.

   Jak części się łączą:
   - wielkość: każda część zachowuje proporcję do tułowia, jaką miała u dawcy (miara tułowia: pierwiastek sześcienny
     z objętości); całość powstaje w wielkości dawcy pokrycia (włos i pióro mają wtedy swój prawdziwy wymiar), na końcu
     jest skalowana do dawcy wielkości;
   - ciało: jedna ciągła skóra z przekrojów ogona, tułowia, szyi i głowy; biodra i barki w tym samym ułamku przekroju;
   - pokrycie i barwy: miejsce na nowym ciele odpowiada miejscu na ciele dawcy (donors.js → s wzdłuż ciała, kąt dookoła);
   - postawa: nogi mają wysokość dawcy, więc pochylenie tułowia wynika z różnicy nóg, a u dwunożnych ze środka masy.
   Ruch: move/gene.js. */
import { THREE } from '../../core/three-global.js';
import './lifekit.js';
import { MammalKit } from './mammalkit.js';
import { BirdKit } from './birdkit.js';
import { HerpKit } from './herpkit.js';
import { donor, dense, arcs, nearest, sample, S_TAIL, S_NECK, S_HEAD } from './genes/donors.js';
import { coat, featherAt, legFeatherAt, furAt, legFurAt } from './genes/coat.js';
import { parseCode, speciesDNA, dnaCode, fixDNA } from './genes/dna.js';
import './move/gene.js';

const LK = window.LifeKit, U = LK.util, TAU = Math.PI * 2, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, hex = (h) => new THREE.Color(h);
const LN = ['LF', 'RF', 'LH', 'RH'];
const NEUTRAL = { id: 'gene-plain', glsl: '', film: [595, 530] };   // pióra z barwą zwierzęcia, które piór nie ma: bez wzoru

export function buildGene(P, opts = {}) {
  const dna = fixDNA(parseCode(P.dna) || speciesDNA('hamster')), det = opts.detail || 1, r = U.rng(P.seed * 61 + 17), seg = Math.round(52 * det);
  const F = donor(dna.form), H = donor(dna.head), T = donor(dna.tail), C = donor(dna.cover), Z = donor(dna.size), CD = donor(dna.color), G = donor(dna.gait), leg0 = { fore: dna.fore === '-' ? null : donor(dna.fore), hind: dna.hind === '-' ? null : donor(dna.hind) };
  const KIND = C.kit === 'mammal' ? 'fur' : C.kit === 'bird' ? 'feather' : 'skin', k = (d) => C.L / d.L, scale = Z.L / C.L * (0.97 + 0.06 * r());   // k — z metrów dawcy na metry budowy
  const paint = coat(dna.color, dna.head === dna.color), mats = U.materials(), group = new THREE.Group(); group.name = 'gene-animal';
  const Sof = (d) => { const q = k(d) * d.u; return (v) => v * q; }, add0 = (par, geo, mat, name, sh = true) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = sh; m.receiveShadow = true; par.add(m); return m; }, physOf = (pre) => (key, o) => mats.own(pre + key, false, () => new THREE.MeshPhysicalMaterial(o));

  // ---------- bryła osiowa: ogon, tułów z szyją, głowa ----------
  const kF = k(F), kH = k(H), kT = k(T), up = (q, s, z = 0, y = 0) => ({ z: q.z * s + z, y: q.y * s + y, rx: q.rx * s, vt: q.vt * s, vb: q.vb * s }), wing = !!(leg0.fore && leg0.fore.fore.type === 'wing');
  let trunk = F.form.rings.map((q) => up(q, kF)); const joints = F.form.joints.map((j) => ({ z: j.z * kF, y: j.y * kF })), headAt = { z: F.form.head.z * kF, y: F.form.head.y * kF }, hipZ = joints[0].z, own = dna.tail === dna.form;
  const chain = T.tail.kind === 'chain'; let tail = [], tailJ = [], rear = trunk[0];
  if (chain) {   // nasada ogona: zad cieńszy od niej odpada, ogon wyrasta z pierwszego grubszego przekroju
    const R0 = T.tail.rings[0], w = R0.rx * kT; if (!own) while (trunk.length > 3 && trunk[0].rx < w * 0.98 && trunk[1].z < hipZ + 0.2 * (joints[1].z - hipZ)) trunk = trunk.slice(1);
    rear = trunk[0]; const b0 = T.tail.base || T.tail.rings[0], same = own && !!T.tail.base, off = same ? { z: 0, y: 0 } : own ? { z: 0, y: 0 } : { z: rear.z - b0.z * kT - (T.tail.base ? 0 : 0.6 * rear.rx), y: rear.y - b0.y * kT + 0.15 * rear.vt };
    tail = T.tail.rings.map((q) => up(q, kT, off.z, off.y)); tailJ = T.tail.joints.map((j) => ({ z: j.z * kT + off.z, y: j.y * kT + off.y }));
  } else tailJ = T.kit === 'bird' && F.kit === 'bird' ? [{ z: F.D.tail.at[1] * F.u * kF, y: (F.D.hip + F.D.tail.at[0]) * F.u * kF }] : [{ z: rear.z + 0.35 * rear.rx, y: rear.y + 0.35 * rear.vt }];
  const head = H.head.map((q) => up(q, kH, headAt.z, headAt.y)), split = F.form.perp;   // szyja ptaka dochodzi do głowy od dołu: głowa jest osobną bryłą
  const neckS = (() => { const q = dense(trunk, 6), a = arcs(q); return { at: nearest(q, a, joints[F.form.neck]), len: a[a.length - 1] }; })();
  let body = dense([...tail.slice().reverse(), ...trunk], 6), Ab = arcs(body); const sR = chain ? nearest(body, Ab, rear) : 0, Lb = Ab[Ab.length - 1] - sR;
  const sN = sR + neckS.at / neckS.len * Lb, bodyS = (a) => (a < sR ? S_TAIL * a / Math.max(1e-9, sR) : a < sN ? lerp(S_TAIL, S_NECK, (a - sR) / (sN - sR)) : lerp(S_NECK, F.form.s1, (a - sN) / Math.max(1e-9, sR + Lb - sN)));
  const HS = split ? head : head.filter((q) => q.z >= headAt.z - 0.12 * H.L * kH); let hd = dense(HS, 6); const Ah = arcs(hd);
  body.forEach((q, i) => { q.s = bodyS(Ab[i]); }); hd.forEach((q, i) => { q.s = lerp(S_HEAD, 1, Ah[i] / Ah[Ah.length - 1]); });
  if (split) { const e = body[body.length - 1]; body = body.slice(); body[body.length - 1] = { ...e }; }
  else { const e = body[body.length - 1], h = hd[0], n = 7, br = []; for (let i = 1; i < n; i++) { const t = i / n, q = {}; for (const f of ['z', 'y', 'rx', 'vt', 'vb']) q[f] = lerp(e[f], h[f], f === 'z' ? t : sm(0, 1, t)); q.s = lerp(F.form.s1, S_HEAD, t); br.push(q); } body = [...body, ...br, ...hd]; hd = null; }
  const volumeOf = (R) => { const A = arcs(R); let v = 0, z = 0, y = 0; for (let i = 1; i < R.length; i++) { const d = Math.PI / 4 * (R[i].rx * (R[i].vt + R[i].vb) + R[i - 1].rx * (R[i - 1].vt + R[i - 1].vb)) * (A[i] - A[i - 1]); v += d; z += d * (R[i].z + R[i - 1].z) / 2; y += d * (R[i].y + R[i - 1].y) / 2; } return { v, z, y }; };

  // ---------- nogi: długości, miejsce bioder i barków ----------
  const tr = dense(trunk, 6), At = arcs(tr), spot = (q) => { const g = sample(tr, At, q.t * At[At.length - 1]); return V(q.px * g.rx, g.y + q.py * (q.py > 0 ? g.vt : g.vb), g.z); }, hipP = spot(F.form.hip), shP = spot(F.form.sh), legs = [], chest = joints.length > F.form.neck && F.form.neck > 0 ? F.form.neck - 1 : 0;
  // kość, na której wisi bark: ostatnia kość tułowia przed szyją (u ptaka cały tułów to jedna kość)
  for (const [row, D0] of [['fore', leg0.fore], ['hind', leg0.hind]]) { if (!D0 || D0[row].type === 'wing') continue; const front = row === 'fore', q = D0[row], m = k(D0), at = front ? shP : hipP;
    for (const sg of [1, -1]) legs.push({ n: LN[(front ? 0 : 2) + (sg > 0 ? 0 : 1)], D: D0, q, front, sg, k: m, at: V(at.x * sg, at.y, at.z), a: q.a * m, b: q.b * m, c: q.c * m, ball: (q.ball || 0) * m, ank: (q.ank || 0) * m, mh: (q.mh || 0) * m, yN: (q.yN || 0) * m, len: (q.a + q.b + q.c) * m }); }

  // ---------- szkielet ----------
  const nB = joints.length, bn = (i) => (i === 0 ? 'root' : i >= F.form.neck ? 'neck' + (i - F.form.neck + 1) : 'back' + i), spec = joints.map((j, i) => (i ? { name: bn(i), parent: bn(i - 1), at: [0, j.y, j.z] } : { name: 'root', at: [0, j.y, j.z] })); spec.push({ name: 'head', parent: bn(nB - 1), at: [0, headAt.y, headAt.z] });
  tailJ.forEach((j, i) => spec.push({ name: 'tail' + (i + 1), parent: i ? 'tail' + i : 'root', at: [0, j.y, j.z] }));
  for (const g of legs) { const y = g.at.y; [['hip', 0], ['knee', g.a], ['foot', g.a + g.b], ['toe', g.a + g.b + g.c]].forEach(([b, d], i) => spec.push({ name: b + g.n, parent: i ? ['hip', 'knee', 'foot'][i - 1] + g.n : g.front ? bn(chest) : 'root', at: [g.at.x, y - d, g.at.z] })); }
  let wS = null; if (wing) { const D = leg0.fore.D; wS = Sof(leg0.fore); spec.push(...BirdKit.wingBones(Object.fromEntries(Object.entries(D.arm).map(([n, v]) => [n, wS(v)])), [shP.x, shP.y, shP.z], bn(chest))); }
  const skel = U.skeleton(spec), B = skel.byName, ix = skel.index, abs = skel.abs; group.add(skel.root);

  // ---------- wagi: miejsce na łuku osi między stawami ----------
  const AB = arcs(body), stop = [...tailJ.map((j, i) => ['tail' + (i + 1), nearest(body, AB, j)]).reverse(), ...joints.slice(1).map((j, i) => [bn(i + 1), nearest(body, AB, j)]), ['head', nearest(body, AB, headAt)]];
  const order = [...tailJ.map((_, i) => 'tail' + (i + 1)).reverse(), 'root', ...joints.slice(1).map((_, i) => bn(i + 1)), 'head']; if (!chain) { stop.shift(); order.shift(); }   // sterówki siedzą na kości ogona, skóra zadu — na miednicy
  const wAt = (a) => { let i = 0; while (i < stop.length && a > stop[i][1]) i++; const w = {}, put = (n, v) => { if (v > 1e-3) w[n] = (w[n] || 0) + v; }, lo = i ? stop[i - 1][1] : -1, hi = i < stop.length ? stop[i][1] : 1e3, len = (j) => (j < 0 || j >= stop.length ? 0 : Math.min(j ? stop[j][1] - stop[j - 1][1] : 1e3, j < stop.length - 1 ? stop[j + 1][1] - stop[j][1] : 1e3)) * 0.48;
    const p = lo > -1 ? 0.5 * (1 - sm(0, Math.max(1e-6, len(i - 1)), a - lo)) : 0, q = hi < 1e3 ? 0.5 * (1 - sm(0, Math.max(1e-6, len(i)), hi - a)) : 0; put(order[Math.max(0, i - 1)], p); put(order[Math.min(order.length - 1, i + 1)], q); put(order[i], 1 - p - q); return Object.entries(w).map(([n, v]) => [ix[n], v]); };

  // ---------- pokrycie: dane każdego wierzchołka ----------
  const X = V(1, 0, 0), Y = V(0, 1, 0), pieces = [], eyes = [];   // eyes: { p, r } — wokół oka nie rosną pióra, a włos jest krótki
  { const E = H.D.eye, S = Sof(H), base = H.kit === 'bird' ? V() : V(0, H.form.head.y, H.form.head.z); for (const sg of [1, -1]) eyes.push({ p: V(sg * S(E.at[0]), S(E.at[1] - base.y), S(E.at[2] - base.z)).add(abs.head), r: S(E.r), d: E.r }); }
  const eyeD = (p) => { let m = 9; for (const e of eyes) m = Math.min(m, e.p.distanceTo(p) / e.r); return m; };
  const SkinC = HerpKit.Skin, around = KIND === 'skin' ? C.D.skin.around : 60, o = { c: new THREE.Color(), f: V(), L: 1, tk: 0 }, pv = V(), nv = V();
  function finish(sk, rows, cols, meta) {   // meta: { axis: [s wiersza], leg: { front, t: [] }, bare, tan: [kierunek wzdłuż] }
    const g = sk.geometry(), n = sk.count, uv = new Float32Array(n * 2), hair = new Float32Array(n), tick = new Float32Array(n), flow = new Float32Array(n * 3), col = new Float32Array(n * 3).fill(KIND === 'feather' ? 0.6 : 1), P0 = g.attributes.position, N0 = g.attributes.normal;
    for (let i = 0; i < n; i++) {
      const row = Math.floor(i / cols), v = (i % cols) / (cols - 1), a = v * TAU - Math.PI / 2, fix = meta.at; if (fix) uv.set(paint.uvAxis(fix[0], fix[1]), i * 2); else if (meta.leg) uv.set(paint.uvLeg(meta.leg.front, meta.leg.t[row], v), i * 2); else uv.set(paint.uvAxis(meta.axis[row], v), i * 2);
      if (KIND !== 'fur') continue; pv.fromBufferAttribute(P0, i); nv.fromBufferAttribute(N0, i);
      if (meta.bare || fix) { hair[i] = 0.03; continue; }
      if (meta.leg) { legFurAt(C, meta.leg.front, clamp(meta.leg.t[row] * meta.leg.over, 0, 1), a, o); o.f.set(o.f.x, o.f.y, o.f.z); }
      else { const e = eyeD(pv); furAt(C, meta.axis[row], a, o, H === C ? e * C.D.eye.r : 1); if (H !== C) o.L *= sm(0.95, 1.6, e) * 0.9 + 0.1; const tn = meta.tan[row], fy = o.f.y, fz = o.f.z; o.f.y = fy * tn[0] + fz * tn[1]; o.f.z = -fy * tn[1] + fz * tn[0]; }
      o.f.addScaledVector(nv, -o.f.dot(nv)); if (o.f.lengthSq() > 1e-6) o.f.multiplyScalar(Math.min(1, 1 / o.f.length())); hair[i] = Math.max(0.03, o.L); tick[i] = o.tk; flow.set([o.f.x, o.f.y, o.f.z], i * 3);
    }
    const A = (name, arr, z) => g.setAttribute(name, new THREE.BufferAttribute(arr, z)); A('uv', uv, 2); A('aC', uv.slice(), 2); A('color', col, 3); A('aHair', hair, 1); A('aTick', tick, 1); A('aFlow', flow, 3); return g;
  }
  // pióra pokrywowe na bryle: długość i szerokość od dawcy pokrycia, barwa, wzór i połysk od dawcy barw
  const cards = [], kC = 1, bc = CD.kit === 'bird', oc = { c: new THREE.Color() };
  function plumes(g, rows, cols, meta, dir) {
    const src = new THREE.BufferGeometry(); for (const n of ['position', 'normal', 'skinIndex', 'skinWeight']) src.setAttribute(n, g.attributes[n]);
    const row = (R, arr) => { const i = Math.min(rows - 2, Math.floor(R)); return lerp(arr[i], arr[i + 1], R - i); };
    const card = BirdKit.contour(src, cols - 1, (p, n, out, R, J) => {
      const v = ((J / (cols - 1)) % 1 + 1) % 1, a = v * TAU - Math.PI / 2;
      if (meta.leg) { const t = row(R, meta.leg.t); legFeatherAt(C, clamp(t, 0, 1), out, r); const len = out.len, w = out.w; if (bc) legFeatherAt(CD, clamp(t, 0, 1), out, r); else { out.k = out.iri = 0; paint.leg(meta.leg.front, t, v, out.c); } out.len = len * kC * meta.leg.fit; out.w = w * kC * meta.leg.fit; out.skip = t > 0.985; return; }
      const s = row(R, meta.axis); featherAt(C, s, a, out, r); const len = out.len, w = out.w; if (bc) featherAt(CD, s, a, out, r); else { out.k = out.iri = 0; paint.axis(s, v, out.c); }
      const f = s < S_TAIL ? clamp(row(R, meta.rx) / meta.r0 * 1.4, 0.18, 1) : 1; out.len = len * f; out.w = w * f; out.skip = s >= S_NECK && eyeD(p) < 1.28;   // na cieniejącym ogonie pióra maleją z jego obwodem
    }, r, dir);
    if (meta.leg && meta.leg.sg > 0) { const q = card.index.array; for (let i = 0; i < q.length; i += 3) { const h = q[i]; q[i] = q[i + 1]; q[i + 1] = h; } }   // lewa noga ma siatkę w lustrze: przód pióra na zewnątrz
    cards.push(card);
  }
  const end = (R, last, m) => { const q = last ? R[R.length - 1] : R[0], out = []; for (const a of [0.3, 0.6, 0.9, 1.2, 1.4, Math.PI / 2]) { const c = Math.max(0.002, Math.cos(a)); out.push({ ...q, z: q.z + (last ? 1 : -1) * m * Math.min(q.rx, (q.vt + q.vb) / 2) * Math.sin(a), rx: q.rx * c, vt: q.vt * c, vb: q.vb * c }); } return last ? [...R, ...out] : [...out.reverse(), ...R]; };
  function tube(R, perp, wOf, part = 0) {
    const tan = R.map((q, i) => { const p = R[Math.max(0, i - 2)], e = R[Math.min(R.length - 1, i + 2)], l = Math.hypot(e.z - p.z, e.y - p.y) || 1; return perp ? [(e.z - p.z) / l, (e.y - p.y) / l] : [1, 0]; });
    const sk = new SkinC(), rg = R.map((q, i) => ({ c: V(0, q.y, q.z), u: X, v: V(0, tan[i][0], -tan[i][1]), ru: q.rx, vt: q.vt, vb: q.vb, w: wOf(q, i) })); sk.loft(rg, seg, part, around);
    const meta = { axis: R.map((q) => q.s), tan, rx: R.map((q) => q.rx), r0: rear.rx }, g = finish(sk, R.length, seg + 1, meta); pieces.push(g); if (KIND === 'feather') plumes(g, R.length, seg + 1, meta, -1);
  }
  { const capR = chain ? 0.7 : F.kit === 'herp' ? 0.9 : 0.75, R = end(end(body, false, capR), true, split ? 0.7 : H.kit === 'herp' ? (H.D.cap || [0, 0.7])[1] : 0.65), A0 = AB[AB.length - 1]; tube(R, split, (q, i) => wAt(clamp(AB[clamp(i - 6, 0, AB.length - 1)] ?? A0, 0, A0))); }
  if (hd) tube(end(end(hd, false, 0.7), true, 0.6), false, () => [[ix.head, 1]]);

  // ---------- nogi ----------
  const bareD = KIND === 'skin' ? C : (legs.find((g) => g.q.type === 'h') || {}).D || (H.kit === 'herp' ? H : null), bare = new SkinC(), claws = [], bareUv = [];
  let legVol = 0; const cre = {}, uni = { uAtlas: { type: 'sampler2D', value: paint.tex }, uSeed: { type: 'float', value: 1 }, uScale: { type: 'float', value: 1 } };
  const skinD = (d) => ({ id: 'gene-' + d.id, dynamic: true, skin: { ...d.D.skin, extraRelief: false, bump: (d.D.skin.bump ?? 0.0001) * k(d) * scale }, glsl: 'vec3 pattern(vec3 p, vec3 n, float part, vec4 id) { return texture2D(uAtlas, vC).rgb; }' });
  for (const g of legs) {
    const q = g.q, I = (b) => ix[b + g.n], L = q.r[q.r.length - 1][0] * g.k, par = ix[g.front ? bn(chest) : 'root'], R = q.r.map(([d, w]) => [d * g.k, w * g.k]), side = V(g.sg, 0, 0), fwd = V(0, 0, 1), rows = [];
    const J1 = g.a, J2 = g.a + g.b, bl = 0.16, wL = (d) => { const f = (j, len) => sm(-len, len, d - j), k1 = f(J1, bl * Math.min(g.a, g.b)), k2 = f(J2, bl * Math.min(g.b, Math.max(g.c, g.b * 0.3))); return [[I('hip'), 1 - k1], [I('knee'), k1 * (1 - k2)], [I('foot'), k1 * k2]].filter((w) => w[1] > 1e-3); };
    const put = (d, w, wt) => rows.push({ d, w, wt }); put(-R[0][1] * 1.1, 1e-5, [[par, 0.5], [I('hip'), 0.5]]); put(-R[0][1] * 0.75, R[0][1] * 0.72, [[par, 0.5], [I('hip'), 0.5]]);
    for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < 5; j++) { const h = [i - 1, i, i + 1, i + 2].map((n) => R[clamp(n, 0, R.length - 1)]), t = j / 5, d = lerp(R[i][0], R[i + 1][0], t), cr = (a, b, c, e) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - e) * t * t + (3 * b - a - 3 * c + e) * t * t * t); put(d, Math.max(1e-5, cr(h[0][1], h[1][1], h[2][1], h[3][1])), wL(d)); }
    const rE = R[R.length - 1][1], wE = q.type === 'h' ? [[I('toe'), 1]] : wL(L); put(L, rE, wE); put(L + rE * 0.7, rE * 0.7, wE); put(L + rE, 1e-5, wE);
    const cols = Math.max(16, Math.round(seg * 0.5)) + 1, sk = new SkinC(); legVol += 0.55 * sk.loft(rows.map((w) => ({ c: V(g.at.x, g.at.y - w.d, g.at.z), u: fwd, v: side, ru: w.w, vt: w.w, vb: w.w, w: w.wt })), cols - 1, g.front ? 1 : 2, Math.round(around * 0.45));   // ok. połowa nogi leży w tułowiu (założenie do masy)
    const meta = { leg: { front: g.front, sg: g.sg, t: rows.map((w) => clamp(w.d / L, 0, 1)), over: 1, fit: clamp(R[1][1] / (((C.kit === 'bird' ? C.D.thigh[1] : 0.01) * C.u)), 0.3, 1.2) } }, geo = finish(sk, rows.length, cols, meta); pieces.push(geo); if (KIND === 'feather') plumes(geo, rows.length, cols, meta, 1);
    // stopa i palce od dawcy nogi
    const S = Sof(g.D), ctx = { D: g.D.D, mats, S, r, phys: physOf(g.D.id), add: add0 };
    if (q.type === 'm') MammalKit.footParts(ctx, B['foot' + g.n], { front: g.front, ball: g.ball, ank: g.ank });
    else if (q.type === 'b') BirdKit.footParts(ctx, B['foot' + g.n], B['toe' + g.n], g.sg, g.c, g.D.D.leg.mh);
    else { const from = bare.count, o1 = V(g.at.x, g.at.y - J2 - g.c, g.at.z), map = (x, y, z) => V(o1.x + S(x), o1.y + S(y), o1.z + S(z)), Gf = q.grip ? flatGrip(q.G) : q.G; HerpKit.toes({ skin: bare, S, claws }, Gf, { map, o: o1, tw: [[I('toe'), 1]], sg: g.sg, part: g.front ? 1 : 2, bone: I('toe') }); bareUv.push([from, bare.count, paint.uvLeg(g.front, 0.97, 0.75)]); g.claw = g.D.D.claw; }
  }
  // ---------- oczodoły gada, grzebień kameleona ----------
  const hp = H.kit === 'bird' ? null : V(0, Sof(H)(H.form.head.y), Sof(H)(H.form.head.z));
  if (H.kit === 'herp' && !H.D.turret) { const from = bare.count; HerpKit.socket({ D: H.D, S: Sof(H), skin: bare }, ix.head, (sg) => eyes[sg > 0 ? 0 : 1].p.clone()); bareUv.push([from, bare.count, null]); }
  if (dna.form === 'chameleon' && KIND === 'skin') { const from = bare.count, m = kF; for (let i = 8; i < tr.length - 4; i += 1) { const q = tr[i], h = 0.0030 * m; if (i % 2) continue; const w = wAt(nearest(body, AB, q)); bare.tube([V(0, q.y + q.vt - 0.0008 * m, q.z), V(0, q.y + q.vt + h * 0.5, q.z - 0.0004 * m), V(0, q.y + q.vt + h, q.z - 0.0012 * m)], [0.0013 * m, 0.0008 * m, 0.0002 * m], 8, 0, 8, w); } bareUv.push([from, bare.count, paint.uvAxis(0.45, 0.5)]); }

  // ---------- materiały i siatki ----------
  const under = KIND === 'skin' ? mats.own('skin', true, () => HerpKit.skinMaterial(skinD(C), uni)) : KIND === 'fur' ? mats.own('skin', true, () => { const m = MammalKit.skinMaterial(); m.map = paint.tex; return m; }) : mats.own('under', true, () => new THREE.MeshStandardMaterial({ map: paint.tex, vertexColors: true, roughness: 0.9, envMapIntensity: 0.4 }));
  if (KIND === 'feather') for (const g of pieces) { const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const q = 0.0012; p.setXYZ(i, p.getX(i) - n.getX(i) * q, p.getY(i) - n.getY(i) * q, p.getZ(i) - n.getZ(i) * q); } }
  const { meshes, skeleton } = U.skinned(group, skel, pieces.map((geo) => ({ geo, mat: under }))), extra = []; meshes[0].name = 'skin'; meshes[0].userData.doctorOk = ['uvstretch', 'seethrough'];   // UV to mapa miejsc na ciele dawcy, nie materiał; w mocno zgiętych kolanach skóra zachodzi na siebie (poniżej 1 % widoków)
  const skinnedMesh = (geo, mat, name) => { const m = new THREE.SkinnedMesh(geo, mat); m.name = name; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; group.add(m); m.bind(skeleton, meshes[0].bindMatrix); extra.push(m); return m; };
  if (KIND === 'fur') { const n = P.shells | 0, W = { uFur: { value: C.D.hair }, uCell: { value: 0.0004 }, uSlate: { value: hex(C.D.slate) } }; for (let i = 0; i < n; i++) { const m = skinnedMesh(meshes[0].geometry, mats.own('fur' + i, true, () => { const q = MammalKit.furMaterial(i, n, W); q.map = paint.tex; return q; }), 'fur'); m.castShadow = false; m.userData.doctorSkip = true; m.renderOrder = n - i; } meshes[0].customDepthMaterial = MammalKit.furDepth(W.uFur); }
  const Dc = bc ? CD.D : NEUTRAL; if (KIND === 'feather') skinnedMesh(U.merge(cards), mats.own('feather', true, () => BirdKit.featherMaterial(Dc, false)), 'contour').userData.doctorSkip = true;
  if (bare.count) { const g = bare.geometry(), a = new Float32Array(bare.count * 2), p = g.attributes.position; for (const [f, t, uv] of bareUv) for (let i = f; i < t; i++) { if (uv) a.set(uv, i * 2); else { const e = eyes[p.getX(i) > 0 ? 0 : 1], dz = (p.getZ(i) - abs.head.z), Lh = Ah[Ah.length - 1]; a.set(paint.uvAxis(clamp(S_HEAD + (1 - S_HEAD) * dz / Lh, S_HEAD, 1), p.getX(i) > 0 ? 0.36 - 0.05 * (p.getY(i) - e.p.y) / e.r * -1 : 0.64 + 0.05 * (p.getY(i) - e.p.y) / e.r * -1), i * 2); } } g.setAttribute('aC', new THREE.BufferAttribute(a, 2)); skinnedMesh(g, mats.own('bare', true, () => HerpKit.skinMaterial(skinD(bareD), uni)), 'bare'); }
  { const by = {}; for (const [p, d, L, b, rad] of claws) { const c = new THREE.ConeGeometry(rad, L, 7); c.translate(0, L * 0.4, 0); c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Y, d)); const q = abs[skeleton.bones[b].name]; c.translate(p.x - q.x, p.y - q.y, p.z - q.z); (by[b] = by[b] || []).push(U.plain(c)); }
    for (const b in by) { const g = legs.find((q) => q.n === skeleton.bones[b].name.slice(3)); add0(skeleton.bones[b], U.merge(by[b]), physOf(g.D.id)('claw', { color: hex(g.claw || '#3a322a'), roughness: 0.4 }), 'claws').userData.doctorOk = ['floating']; } }   // stoją na palcach, a palce są osobną siatką

  // ---------- głowa ----------
  const face = { eyes: [], ears: [], whiskers: [], kit: H.kit }, hs = Sof(H), hphys = physOf('head'), hctx = { D: H.D, mats, S: hs, r, phys: hphys, add: add0 };
  if (H.kit === 'mammal') { Object.assign(face, MammalKit.headParts(hctx, B.head, hp)); if (H.D.extra) H.D.extra({ THREE, U, S: hs, r, add: add0, hex, head: B.head, ears: face.ears, mats, phys: hphys }); }
  else if (H.kit === 'bird') { H.D.beak({ THREE, U, H: B.head, S: hs, add: add0, phys: hphys, hex, ...BirdKit.sticks(hs) }); BirdKit.eyeParts(hctx, B.head); }
  else { const DT = H.D.turret ? { ...skinD(KIND === 'skin' ? C : H), eye: H.D.eye, turret: H.D.turret } : H.D; face.eyes = HerpKit.eyeParts({ D: DT, S: hs, phys: hphys, add: add0, mats, uni }, B.head, hp); for (const e of face.eyes) if (e.userData.skin) { const a = e.userData.skin.geometry.attributes.aC; for (let i = 0; i < a.count; i++) a.setXY(i, ...paint.uvAxis(0.84, 0.4)); } }

  // ---------- skrzydła i ogon z piór ----------
  const cHex = (f) => { const c = new THREE.Color(); f(c); return '#' + c.getHexString(); }, plume = () => mats.own('featherI', false, () => BirdKit.featherMaterial(Dc, true)); let wings = null, area = 0, fan = null;
  if (wing) {
    const W0 = leg0.fore, D = W0.D, s = k(W0) * W0.u, J = abs[bn(chest)], WC = CD.D.wing, col = bc ? { cov: WC.cov, hand: WC.hand, primC: WC.primC, secC: WC.secC, tertC: WC.tertC } : { cov: cHex((c) => paint.axis(0.46, 0.36, c)), hand: cHex((c) => paint.leg(true, 0.4, 0.75, c)), primC: cHex((c) => paint.leg(true, 0.9, 0.75, c)), secC: cHex((c) => paint.leg(true, 0.6, 0.75, c)), tertC: cHex((c) => paint.axis(0.42, 0.45, c)) };
    let wide = tr[0]; for (const q of tr) if (q.rx > wide.rx && q.z < shP.z + 1e-6) wide = q; const span = tr[tr.length - 1].z - tr[0].z, D2 = { ...D, SH: [shP.x / s, (shP.y - J.y) / s, (shP.z - J.z) / s], wing: { ...D.wing, ...col, wrap: { hw: wide.rx / s, zc: (wide.z - J.z) / s, zr: Math.max(0.6 * span, shP.z - wide.z + 0.35 * span) / s, back: 0.55 * wide.rx / s, yc: (wide.y - J.y) / s, yr: 0.5 * (wide.vt + wide.vb) / s } } };
    const w = BirdKit.buildWings({ D: D2, S: wS, s, B, r, mats, add: add0, phys: physOf('wing'), feaI: plume(), parent: B[bn(chest)] }); wings = w.wing;
    // powierzchnia nośna i rozpiętość z ustawionych piór: rzut z góry na siatkę 2 mm × skala
    wings({ open: 1, flap: 0, fold: 0, pitch: 0, hand: 0, twist: 0, sweep: 0 }); const cell = 0.002 * s, seen = new Set(), M = new THREE.Matrix4(); let half = 0; for (const id of ['prim1', 'sec1', 'tert1', 'gcov1', 'cov1']) { const m = w.inst[id]; for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, M); for (let u = 0; u <= 1.001; u += 0.02) for (let x = -0.45; x <= 0.46; x += 0.09) { pv.set(x, 0, u).applyMatrix4(M); half = Math.max(half, pv.x); seen.add(Math.round(pv.x / cell) * 100003 + Math.round(pv.z / cell)); } } }
    area = 2 * seen.size * cell * cell; cre.half = half; wings({ open: 0, flap: 0, fold: 1, pitch: 0, hand: 0, twist: 0, sweep: 0 });
  }
  if (T.tail.kind === 'fan') { const S = Sof(T), D = { ...T.D, tail: { ...T.D.tail, color: bc ? CD.D.tail.color : cHex((c) => paint.axis(0.05, 0.5, c)) } }; fan = BirdKit.buildTail({ D, S, feaI: plume(), parent: B.tail1 }); fan(0.06); if (T.D.extra) T.D.extra({ THREE, U, H: B.head, S, add: add0, phys: physOf('tail'), hex, ...BirdKit.sticks(S), B: { tail: B.tail1 }, r, sm, lerp }); }

  // ---------- masa, środek masy, opis dla ruchu ----------
  const vb = volumeOf(body), vh = hd ? volumeOf(hd) : { v: 0, z: 0, y: 0 }, vol = vb.v + vh.v + legVol, wingM = wing ? area * 0.9 : 0, mass = (vol * F.density) * scale ** 3 + wingM * scale * scale;   // skrzydła: ok. 0,9 kg na m² (założenie)
  const com = { z: (vb.z + vh.z + legVol * hipP.z) / vol, y: (vb.y + vh.y + legVol * (hipP.y - 0.3 * (legs[0] ? legs[0].len : 0))) / vol }; group.scale.setScalar(scale);
  const belly = tr.filter((_, i) => i % 3 === 0).map((q) => ({ z: q.z, y: q.y - q.vb })), low = Math.min(...belly.map((q) => q.y)), rig = { root: B.root, back: joints.slice(1, F.form.neck).map((_, i) => B[bn(i + 1)]), neck: joints.slice(F.form.neck).map((_, i) => B[bn(i + F.form.neck)]).filter((b) => b !== B.root), head: B.head, tail: tailJ.map((_, i) => B['tail' + (i + 1)]), tailR: tailJ.map((j) => (chain ? sample(body, AB, nearest(body, AB, j)).vb : 0)), wing: wings, fan,
    legs: legs.map((g) => ({ ...g, hip: B['hip' + g.n], knee: B['knee' + g.n], foot: B['foot' + g.n], toe: B['toe' + g.n], h: g.q.h * g.k, dz: g.q.dz * g.k, dx: g.q.dx * g.k * (g.q.grip ? 3 : 1), type: g.q.type, pole: g.q.pole, heel: g.q.grip ? [0.05, 1, 0.05] : g.q.heel, turn: g.q.turn, psi: g.q.psi })) };
  const tipT = chain ? body[0] : { z: tailJ[0].z - (fan ? Sof(T)(T.D.tail.len) : 0.2 * rear.rx), y: tailJ[0].y }, tn = 'tail' + tailJ.length, noseZ = Math.max(...(hd || body).map((q) => q.z)), noseY = (hd || body)[(hd || body).length - 1].y;
  Object.assign(cre, { group, rig, dna, donors: { F, H, T, C, Z, CD, G, fore: leg0.fore, hind: leg0.hind }, mats, skeleton: skel, meshes: [...meshes, ...extra], params: P, scale, com, belly, low, face: null, faceParts: face, k: { F: kF, H: kH, T: kT }, tipLen: Math.abs(tipT.z - tailJ[tailJ.length - 1].z), fanLen: fan ? Sof(T)(T.D.tail.len) : 0, trunkLen: tr[tr.length - 1].z - tr[0].z, headR: Math.max(...(hd || body).filter((q) => q.s >= S_HEAD).map((q) => q.rx)), side: [...body.filter((q, i) => i % 4 === 0 && q.s > S_TAIL), ...(hd || []).slice(0, 12)].map((q) => ({ z: q.z, y: q.y, rx: q.rx, s: q.s })), dims: { s: 1 },
    tips: [['head', 0, noseY - abs.head.y, noseZ - abs.head.z], [tn, 0, tipT.y - abs[tn].y, tipT.z - abs[tn].z], ...legs.map((g) => (g.q.type === 'm' ? ['foot' + g.n, 0, -g.ank, g.ball + S1(g)] : ['toe' + g.n, 0, 0, S1(g)]))],
    info: { dna: dnaCode(dna), mass, length: (noseZ - tipT.z) * scale, span: wing ? cre.half * 2 * scale : 0, area: area * scale * scale, legs: legs.length, legF: (legs.find((g) => g.front) || { len: 0 }).len * scale, legH: (legs.find((g) => !g.front) || { len: 0 }).len * scale, stall: wing ? Math.sqrt(2 * mass * 9.81 / (1.225 * area * scale * scale * 1.5)) : 0 } });
  LK.MOVES.gene.prepare(cre); return cre;
}
const S1 = (g) => (g.q.type === 'm' ? g.q.foot.tl : g.q.type === 'b' ? Math.max(...g.D.D.foot.toes.map((t) => t[1])) * g.D.u : g.q.grip ? 0.008 : Math.max(...g.q.foot.toes.map((t) => t[1]))) * g.k;
// stopa kameleona na ziemi: dwa pęki palców rozłożone płasko w przód i w tył od osi (na gałęzi obejmują ją z boków)
function flatGrip(G) { const F = G.foot, toes = [], put = (n, a0) => { for (let i = 0; i < n; i++) toes.push([a0 + (i - (n - 1) / 2) * 0.34, 0.0125]); }; put(F.out, 1.05); put(F.in, -1.05); return { ...G, yT: F.r * 0.6, foot: { r: F.r, arch: 0.05, claw: F.claw, toes } }; }

LK.register({ id: 'gene-animal', name: 'Zwierzę z DNA', group: 'Genetics', media: ['land', 'air'], moves: ['gene'], blurb: 'Zwierzę złożone z genów dziesięciu gatunków.', params: [{ key: 'dna', name: 'DNA', value: dnaCode(speciesDNA('hamster')) }, { key: 'seed', name: 'Osobnik', seed: true, value: 1 }, { key: 'shells', name: 'Warstwy sierści', min: 8, max: 40, step: 1, value: 24 }], build: buildGene });
export const GeneKit = { buildGene };
