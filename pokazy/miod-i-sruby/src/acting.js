import * as THREE from 'three';
import { DUR, E, EV, R, S, TR, back, camera, clamp, lerp, seed, sst, v } from './core.js';
import { btnP } from './set.js';
import { P, T } from './cast.js';

/* ============================================================
   4. GRA AKTORSKA: klucze min, spojrzeń i gestów + ruch ust z dźwięku
   ============================================================ */
/* pozy dłoni: [bok, wys, przód, kierunek palców, wnętrze dłoni, zgięcie palców(3)+kciuk]; bok liczony na zewnątrz od ciała */
const PO = {
  rest: [.52, 2.17, .92, [-.25, .08, 1], [0, -1, .1], [.28, .3, .34, .3]], rest2: [.30, 2.17, 1.0, [-.55, .1, .85], [0, -1, .1], [.35, .35, .4, .3]],
  lap: [.62, 2.16, .70, [-.5, 0, .85], [0, -1, 0], [.4, .4, .4, .3]], wave: [.98, 3.45, .55, [.12, 1, 0], [0, 0, 1], [.02, 0, .02, 0]], up: [.74, 3.2, .62, [0, 1, .15], [0, 0, 1], [0, 1, 1, .9]],
  shrug: [.98, 2.68, .72, [.9, .30, .45], [-.2, .95, .1], [.12, .1, .14, .05]], chest: [.13, 2.58, .56, [-.9, .3, .1], [0, 0, -1], [.15, .1, .15, .2]], fist: [.60, 2.75, .78, [-.2, .5, .8], [0, -.9, .4], [1, 1, 1, 1]],
  hips: [.62, 2.12, .45, [-.7, -.1, .6], [0, -.9, .3], [.7, .7, .7, .5]], cheek: [.44, 3.22, .60, [-.25, 1, -.1], [-.8, 0, -.7], [.2, .15, .2, .2]], hug: [-.22, 2.66, .60, [-.95, .35, -.05], [0, 0, -1], [.2, .15, .2, .2]], hug2: [-.24, 2.42, .68, [-.95, .25, -.05], [0, 0, -1], [.2, .15, .2, .2]],
  mate: [.95, 2.85, .70, [.95, .15, .35], [-.1, .75, .5], [.1, .05, .15, .1]], point: [.98, 2.95, .72, [1, .12, .2], [0, -.9, .3], [0, 1, 1, .7]], pointB: [.82, 3.35, -.10, [.45, .75, -.6], [0, 0, 1], [0, 1, 1, .7]], self: [.10, 2.66, .56, [-.7, .55, -.4], [.1, -.4, -.9], [.1, 1, 1, .6]],
  lens: [.66, 3.18, 1.25, [.1, .8, .6], [0, -.6, .8], [.05, .95, .95, .5]], thumb: [.55, 3.0, .95, [-.9, .1, .35], [0, .1, -1], [1, 1, 1, 0]], count: [.42, 2.9, .82, [0, 1, .1], [0, 0, 1], [0, 1, 1, .9]], beg: [.12, 2.85, .85, [-.1, 1, .1], [-1, 0, 0], [.1, .1, .1, .1]], open: [.85, 3.02, .95, [.45, .75, .5], [-.3, -.2, .95], [.05, 0, .05, .0]],
};
const DEF = { L: 'mate', hy: 0, hp: 0, hr: 0, by: 0, bp: 0, br: 0, bx: 0, bob: 0, lid: 1, sq: 0, bw: 0, bt: 0, sm: .45, pu: .5, wf: 0, O: 'rest', I: 'rest2', H: 0 };
const AK = { P: {}, T: {} }; for (const w of 'PT') for (const k in DEF) AK[w][k] = [[-9, DEF[k], .1]];
function act(w, t, o, d = .34) { for (const k in o) AK[w][k].push([t, o[k], d]); }
/* domyślnie: mówiący patrzy w obiektyw albo na partnera, słuchający patrzy na mówiącego */
const TOCAM = 'a1 b1 b2 b3 c1 c2 f1 f4 g1 g2 g3 h2 d2'.split(' ');
for (const l of TR.lines) { const o = l.w === 'P' ? 'T' : 'P'; act(l.w, l.t - .16, { L: TOCAM.includes(l.id) ? 'cam' : 'mate' }, .3); act(o, l.t + .18, { L: 'mate' }, .36); }
const p_ = (t, o, d) => act('P', t, o, d), t_ = (t, o, d) => act('T', t, o, d);
// 0. przed czołówką
p_(-8, { L: 'cam', bp: .36, hr: .16, lid: .72, sq: .35, bw: .3, bt: -.2, sm: -.1, O: 'lap', I: 'lens', bx: .10 }, .1); t_(-8, { L: 'cam', lid: .62, sm: 0, O: 'rest', I: 'rest2' }, .1);
p_(S('a1') + .1, { hr: -.12, bw: .8 }); p_(E('a1') + .1, { L: 'mate', hr: 0, lid: 1, sq: 0 }); t_(S('a2') - .1, { hp: .05, lid: .75, bw: .25 }); t_(E('a2') - .2, { L: 'mate', lid: .62 });
p_(E('a2') - .1, { lid: 1.28, bw: 1, bt: -.4, bp: .02, I: 'rest', sm: -.5, pu: .1, wf: .5 }, .2); p_(S('a3'), { I: 'shrug', O: 'shrug', hp: -.08, br: .06, sm: -.2 }, .2);
// 1. powitanie
p_(EV.title + 1, { L: 'cam', bp: 0, bx: 0, br: 0, hr: 0, hp: 0, lid: 1.05, bw: .4, bt: 0, sm: 1, O: 'rest', I: 'rest2', pu: .6, wf: 0 }, .1); t_(EV.title + 1, { L: 'cam', hp: 0, lid: 1, sm: .5, bw: .1, O: 'rest', I: 'rest2' }, .1);
p_(S('b1') - .1, { O: 'wave', hr: -.10, bob: .06, wf: .8 }, .28); p_(E('b1') + .1, { L: 'mate', wf: 0 }); t_(S('b2') - .15, { I: 'up', bw: .5, H: .5 }, .25); t_(E('b2') + .3, { I: 'rest2', H: 0, bw: .1 });
p_(S('b3'), { O: 'open', I: 'open', hr: 0, bob: 0, bw: .5 }, .3); p_(S('b3', .22), { O: 'chest', I: 'rest2' }); p_(S('b3', .60), { O: 'self', hr: .08, sq: .2 }); p_(S('b3', .80), { L: 'mate', I: 'mate', O: 'rest', br: -.05, sq: .35, bw: .6 }, .26);
t_(S('b3', .86), { lid: .42, bt: .35, bw: -.3, sm: -.35 }, .16); t_(S('b4') - .2, { by: -.12, bp: .05, I: 'count', lid: .7 }, .28); p_(S('b4', .15), { I: 'rest2', br: 0, sm: .9 }); t_(S('b4', .62), { L: 'cam', lid: .5, hp: .06, bt: .1 }, .2); p_(E('b4') - .5, { O: 'cheek', sm: 1, sq: .6, lid: .8 }); t_(E('b4') + .25, { I: 'rest2', by: 0, bp: 0 });
// 2. badania
t_(S('c1') - .1, { L: 'cam', lid: 1, bt: 0, bw: .3, sm: .3, O: 'rest', hp: 0 }); t_(S('c1', .10), { I: 'pointB', L: 'mon' }, .3); t_(S('c1', .34), { L: 'cam', I: 'shrug', O: 'shrug', bw: .7, bp: .06 }, .3); p_(S('c1'), { O: 'rest', sq: 0, lid: 1, sm: .4 }); p_(S('c1', .5), { L: 'mon', bw: .3 }); p_(E('c1') - .1, { L: 'cam', lid: .55, bw: -.05, sm: -.12, hr: 0, pu: .3 }, .12);
t_(E('c1') + .3, { I: 'rest2', O: 'rest', bp: 0 }); p_(S('c2', .5), { lid: .5, hp: .05 }); p_(E('c2') + .2, { lid: 1, bw: .2, hp: 0 });
t_(S('c3'), { I: 'up', L: 'mate', bw: .4 }); t_(S('c3', .24), { I: 'count', hr: .06 }, .2); t_(S('c3', .47), { I: 'up', hr: -.06, L: 'cam' }, .2); t_(S('c3', .72), { I: 'open', O: 'open', hr: 0, L: 'mate', bp: .08, H: .3 }, .26); p_(S('c3', .30), { hr: .14, bw: .5, sm: .1 }); p_(S('c3', .55), { hr: -.1, bt: -.3 }); p_(E('c3') - .25, { lid: 1.2, hr: 0, bw: .9, L: 'cam', sm: -.3 }, .16);
p_(S('c4') - .05, { L: 'mate', O: 'chest', I: 'chest', bt: .55, bw: -.2, bob: .05, br: -.05, hp: -.06, sm: -.1, wf: .7 }, .2); t_(E('c3') + .2, { O: 'rest', I: 'rest2', H: 0, bp: 0 }); t_(S('c4', .5), { lid: .75, sm: .6, bw: .1 });
t_(S('c5'), { L: 'mate', hr: .07, sm: .7, bt: .2 }); t_(S('c5', .55), { L: 'btn', bp: .10, br: .07 }, .3); p_(S('c5'), { wf: 0, bob: 0, bt: 0, bw: .3, sm: .1 }); p_(S('c5', .7), { L: 'btn', hr: -.1 });
// 3. siatka
p_(EV.wire + .22, { L: 'self', lid: 1.35, bw: 1, bt: -.6, pu: 0, O: 'open', I: 'open', sm: -.8, bob: .10, wf: 1, hp: 0 }, .14); p_(S('d1', .35), { L: 'cam', O: 'hug', I: 'hug2', br: -.05 }, .22); t_(EV.wire + .3, { L: 'mate', bp: 0, br: 0, sm: .8, lid: .9 }); t_(S('d2') - .1, { I: 'up', L: 'cam', lid: .75, bw: .3 }); t_(S('d2', .6), { L: 'mate', I: 'mate', sm: .7 });
p_(S('d2', .2), { L: 'mate', bt: .3, lid: 1.05, bw: 0, bob: 0, wf: .3, by: -.10 }); p_(S('d3'), { L: 'mate', bt: .8, bw: -.2, bp: .12, by: .1, sm: -.4 }, .2); p_(S('d3', .45), { L: 'cam', bw: .9, bt: -.5, lid: 1.2 }, .16); p_(S('d3', .72), { L: 'btn', bt: .7, bw: -.1, hr: .1 }, .16); t_(S('d3', .3), { lid: 1.2, bw: .9, sm: -.2, I: 'rest2', hr: -.1 }, .16); t_(S('d4'), { L: 'btn', bp: .10, br: .07, hr: 0, lid: 1, bw: .2, sm: 0 }, .24);
p_(EV.norm + .15, { L: 'self', O: 'shrug', I: 'shrug', by: 0, bp: 0, hr: 0, bt: 0, lid: 1.3, bw: 1 }, .18); p_(S('d5'), { L: 'mate', bt: .6, bw: .1, sm: -.4, hp: -.05 }, .15); t_(S('d5') + .1, { L: 'btn' }, .15); t_(S('d6'), { L: 'cam', hr: .1, lid: .7, bw: .4 }, .2); t_(E('d6') - .1, { L: 'btn', hr: 0, lid: 1 }, .2); p_(S('d6'), { L: 'cam', O: 'rest', I: 'rest2', lid: .6, bw: 0, bt: .2 }, .2);
// 4. taniec
p_(EV.disco + .25, { L: 'up', lid: 1.3, bw: 1, bt: 0, sm: .3, pu: 1 }, .18); t_(EV.disco + .3, { L: 'up', bp: 0, br: 0, lid: 1.2, bw: .8, sm: .4 }, .2); p_(S('d7') - .25, { L: 'mate', sm: 1, sq: .3, lid: 1.05 }, .2); t_(S('d7'), { L: 'mate', sm: 1, H: 1, bw: .4 }, .2); p_(E('d7') + .1, { L: 'cam', wf: 1, sq: .55, lid: .85 }, .2); t_(E('d7') + .1, { L: 'cam', H: 1 }, .2);
const DN = [E('d7') - .25, EV.danceEnd + .02];
p_(EV.danceEnd + .02, { L: 'mate', wf: 0, lid: 1, sq: 0, sm: .3, bw: .3, pu: .5, O: 'rest', I: 'rest2' }, .25); t_(EV.danceEnd + .02, { L: 'btn', H: 0, sm: .4, bw: .1, lid: 1 }, .2);
// 5. kod
p_(S('e1', .35), { I: 'mate', hr: .12, bw: .6, bt: -.2 }); p_(E('e1') + .1, { I: 'rest2' }); t_(S('e2') - .1, { hr: 0, sm: .2, O: 'rest', I: 'rest2' }); t_(S('e2', .30), { L: 'mon', I: 'pointB' }, .28); p_(S('e2', .36), { L: 'mon', hr: 0 }, .4); t_(S('e2', .62), { L: 'mate', I: 'count', bw: .4 }, .3); p_(S('e2', .85), { L: 'desk', bw: .5, bt: -.4, sm: -.05, lid: .85 }, .4); t_(E('e2') + .2, { I: 'rest2' });
p_(S('e3') - .1, { L: 'mate', lid: 1.1, O: 'self', hr: -.08 }); p_(S('e3', .62), { L: 'mon', O: 'pointB', hr: 0 }, .24); p_(E('e3') + .05, { L: 'mate', O: 'rest', bw: .9, lid: 1.15 }, .24); t_(E('e3') + .12, { L: 'cam', lid: 1.15, bw: .7, sm: 0, hr: .12 }, .2); t_(S('e4', .5), { hr: 0, lid: 1, bw: 0, L: 'fwd' }, .3);
p_(EV.load + .25, { L: 'mate', hr: .2, bw: .3, lid: .9, sm: 0 }); p_(EV.load + .85, { L: 'cam', lid: .7, hr: 0, bw: .5 }, .14); p_(EV.load + 1.25, { L: 'mate', lid: 1, br: -.16, by: .25, bx: .22 }, .24); p_(EV.bonk + .30, { br: 0, by: 0, bx: 0, sm: .3 }, .3); t_(EV.bonk + .45, { L: 'mate', lid: 1.1, sm: .4, bw: .4 }, .2); t_(S('e5'), { hp: .16, H: .7 }, .2); t_(E('e5') + .1, { hp: 0, H: 0 }); p_(S('e5'), { L: 'mate', sm: .9, sq: .4, hr: .08 });
// 6. uczucia
p_(S('f1') - .2, { L: 'cam', O: 'rest', I: 'rest2', hr: .06, sq: .1, lid: .95, bw: .25, bt: -.22, sm: .55, pu: .85 }, .5); p_(S('f1', .30), { O: 'mate', hr: -.05 }, .5); p_(S('f1', .62), { O: 'chest', L: 'mate', hr: .08 }, .5); p_(S('f1', .80), { L: 'cam', sm: .85, sq: .25 }, .4); t_(S('f1', .25), { sm: .25, bw: .2, lid: .92, hr: -.05 }, .5); t_(S('f1', .8), { hr: .08, bt: -.25 }, .5);
t_(S('f2') - .1, { hr: 0, L: 'mate', H: .5, bw: .3 }); t_(S('f2', .30), { L: 'mon', I: 'pointB', H: 0 }, .3); t_(S('f2', .72), { L: 'mate', I: 'rest2' }, .3); p_(S('f2', .4), { L: 'mon', O: 'rest', sq: 0, lid: 1.05 }); p_(S('f3') - .1, { L: 'mate', bw: 1, lid: 1.2, hr: .14, sm: .3 }, .22); t_(S('f4') - .3, { L: 'desk', hr: .1, bt: -.35, lid: .8, sm: .15 }, .3); t_(S('f4', .3), { L: 'mate', lid: 1.05, sm: .6 }, .3); p_(S('f4', .4), { sm: .9, bt: -.4, O: 'chest', I: 'chest', pu: 1 }, .3); t_(EV.heart, { bob: .06, sm: 1, hr: 0 }, .2); p_(EV.heart + .15, { wf: .7, sq: .5, hr: -.12, br: .07 }, .25);
// 7. pożegnanie
p_(S('g1') - .15, { L: 'cam', wf: 0, br: 0, hr: 0, O: 'thumb', I: 'rest2', sm: 1, sq: .15, lid: 1.05, bt: 0, bw: .5 }, .24); t_(S('g1'), { bob: 0, bt: 0 }); t_(S('g2') - .1, { L: 'cam', O: 'open', H: .4 }, .24); p_(S('g2', .15), { wf: 1 }, .2); t_(S('g2', .5), { I: 'count', O: 'rest' }, .22); p_(S('g2', .55), { wf: 0, L: 'mate', O: 'rest' }); p_(S('g3') - .2, { L: 'cam', O: 'wave', bob: .04, H: 0 }, .24); t_(S('g3') - .1, { L: 'cam', O: 'wave', I: 'rest2', H: 1 }, .24);
p_(EV.pull + 3.6, { O: 'rest', bob: 0, sm: .6 }, .5); t_(EV.pull + 3.9, { O: 'rest', H: 0, sm: .3 }, .5); t_(S('h1') - .2, { L: 'mate', hr: .06 }); p_(S('h2') - .5, { L: 'cam', lid: .7, sm: .5 }, .3);
for (const w of 'PT') for (const k in AK[w]) AK[w][k].sort((a, b) => a[0] - b[0]);
function chan(w, k, t) { const a = AK[w][k]; let i = a.length - 1; while (i > 0 && a[i][0] > t) i--; const [t0, b, d] = a[i], x = clamp((t - t0) / d); return [i ? a[i - 1][1] : b, b, x]; }
const num = (w, k, t) => { const [a, b, x] = chan(w, k, t); return lerp(a, b, back(x, k === 'lid' || k === 'sm' ? .5 : 1.5)); };

/* ruch ust: ścieżki policzone z próbek dźwięku */
const lipAt = (l, k, t) => { const s = l.l[k], x = clamp((t - l.t) * 50, 0, s.length - 1.001), i = Math.floor(x); return lerp(+s[i], +s[i + 1], x - i) / 9; };
function speech(w, t) { for (const l of TR.lines) if (l.w === w && t >= l.t - .04 && t <= l.e + .06) return [lipAt(l, 0, t + .025), lipAt(l, 1, t + .025), lipAt(l, 2, t + .025), clamp((t - l.t) * 6) * clamp((l.e - t) * 5 + .3)]; return [0, .4, 0, 0]; }
const energy = (w, t) => { let s = 0; for (let i = -3; i <= 3; i++) s += speech(w, t + i * .045)[0]; return s / 7; };
const blinkAt = {}; { seed(66); for (const w of 'PT') { blinkAt[w] = []; for (let t = 1.7 + R(1); t < DUR; t += R(1.7, 4.6)) blinkAt[w].push(t); } }
const blink = (w, t) => { let b = 0; for (const x of blinkAt[w]) if (Math.abs(t - x) < .16) b = Math.max(b, 1 - Math.abs(t - x) / (t < x ? .07 : .15)); return clamp(b * 1.3); };

const headW = { P: v(-1.45, 3.48, 0), T: v(1.45, 3.7, 0) }, TG = { mon: v(0, 4.6, -3.2), btn: v(.5, 2.1, 1.05), up: v(0, 6.2, 1.6), desk: v(.1, 2.1, 1.4) }, _w = v(0, 0, 0), _i = new THREE.Matrix4();
const PRESS = [EV.wire, EV.norm, EV.pix, EV.disco, EV.danceEnd];
const pressAt = (t) => { let k = 0; for (const p of PRESS) k = Math.max(k, sst(p - .09, p - .01, t) * (1 - sst(p + .10, p + .32, t))); return k; };
const reachAt = (t) => { let k = 0; for (const p of PRESS) k = Math.max(k, sst(p - (p === EV.wire ? .85 : .62), p - .22, t) * (1 - sst(p + .28, p + .62, t))); return k; };
function pose(c, t) {
  const w = c.w, o = w === 'P' ? T : P, n = (k) => num(w, k, t), sp = speech(w, t), en = energy(w, t), dance = sst(DN[0], DN[0] + .35, t) * (1 - sst(DN[1] - .1, DN[1] + .2, t)), bt = (t - EV.beat0) / EV.beat, ph = w === 'P' ? 0 : 1;
  const kick = w === 'T' && t > EV.bonk ? Math.exp(-(t - EV.bonk) * 5) * Math.sin((t - EV.bonk) * 26) : 0, br = Math.sin(t * 1.55 + ph * 2);
  // tułów
  const dB = Math.abs(Math.sin(bt * Math.PI)), dS = Math.sin(bt * Math.PI * .5 + ph * Math.PI * .5); c.body.position.set(n('bx') + dance * dS * .10, 1.5 + n('bob') + br * .012 + dance * (dB * .14 - .05), 0);
  c.body.rotation.set(n('bp') + en * .05 - (w === 'T' ? .02 : 0) + dance * .06 * dB, n('by') + dance * dS * .28 + Math.sin(t * .43 + ph * 3) * .025, n('br') + Math.sin(t * .61 + ph) * .012 + dance * dS * .13); c.body.scale.set(1 - br * .006, 1 + br * .008, 1 + br * .012); c.body.updateMatrix();
  // głowa i oczy: oczy wyprzedzają głowę
  const [La, Lb, lx] = chan(w, 'L', t); const dir = (k) => { const g = k === 'cam' ? camera.position : k === 'mate' ? headW[o.w] : k === 'fwd' ? _w.set(c.root.position.x, 3.6, 9) : k === 'self' ? _w.set(c.root.position.x + .1 * -c.side, 2.2, 1.0) : TG[k]; const h = headW[w], dx = g.x - h.x, dy = g.y - h.y, dz = g.z - h.z; return [Math.atan2(dx, dz) - c.root.rotation.y, -Math.atan2(dy, Math.hypot(dx, dz))]; };
  const A = dir(La), D = dir(Lb), raw = AK[w].L, kt = lx, ke = clamp(kt * 2.2), eh = back(kt, .7), ee = 1 - (1 - ke) ** 3; const HK = (k, a) => k === 'mate' ? clamp(a * .42, -.60, .60) : clamp(a * .66, -1.0, 1.0); const hyT = lerp(HK(La, A[0]), HK(Lb, D[0]), eh), hpT = lerp(A[1] * .55, D[1] * .55, eh), gy = lerp(A[0], D[0], ee), gp = lerp(A[1], D[1], ee);
  const by = c.body.rotation.y, tn = sp[3]; const nod = en * .15 * (w === 'P' ? 1 : .65), tilt = Math.sin(t * 2.3 + ph) * .035 * tn;
  const hy = hyT - by * .7 + n('hy') + Math.sin(t * 3.1 + ph * 2) * .035 * tn + dance * -dS * .2, hp = hpT + n('hp') + nod - .03 + dance * (dB * .16 - .08) + Math.max(0, kick) * .1, hr = n('hr') + tilt + dance * dS * .22 + kick * .30; c.head.rotation.set(hp, hy, hr, 'YXZ'); c.head.position.y = (w === 'P' ? 1.44 : 1.62) + en * .035 + dance * dB * .05;
  let gx = clamp((gy - hy - by) * .8, -.50, .50), gv = clamp(gp - hp - c.body.rotation.x, -.42, .42); const sac = Math.floor(t * 1.35 + ph * .5); seed(sac * 71 + ph * 997); gx += R(-.035, .035); gv += R(-.025, .025);
  const bl = blink(w, t), lid = n('lid') * (1 - bl), sq = clamp(n('sq') + bl * .3), o_ = clamp(sp[0] * 1.15), sm = n('sm');
  // dłonie
  const inv = c.root.matrixWorld.clone().invert(), out = c.side; for (const [i, k] of [[c.side < 0 ? 0 : 1, 'O'], [c.side < 0 ? 1 : 0, 'I']]) {
    const s = k === 'O' ? out : -out, [a, b, x] = chan(w, k, t), e = back(x, 1.1), pa = PO[a], pb = PO[b], q = (j) => lerp(pa[j], pb[j], e), arc = Math.sin(clamp(x) * Math.PI) * .09; const pos = v(q(0) * s + c.body.position.x * .7, q(1), q(2) + arc), f = v(lerp(pa[3][0], pb[3][0], e) * s, lerp(pa[3][1], pb[3][1], e), lerp(pa[3][2], pb[3][2], e)), nn = v(lerp(pa[4][0], pb[4][0], e) * s, lerp(pa[4][1], pb[4][1], e), lerp(pa[4][2], pb[4][2], e)), cu = pa[5].map((z, j) => clamp(lerp(z, pb[5][j], e)));
    const free = sst(2.25, 2.6, pos.y); pos.y += free * (br * .02 + en * .13 * Math.sin(t * 5.2 + i * 1.7) + n('bob') * .6); pos.x += free * (en * .07 * Math.sin(t * 4.1 + i * 2) * s + Math.sin(c.body.rotation.z) * -(pos.y - 1.5)); pos.z += free * (en * .06 + Math.sin(c.body.rotation.x) * (pos.y - 1.5));
    const wv = (b === 'wave' ? x : a === 'wave' ? 1 - x : 0); if (wv) { const z = Math.sin(t * 13 + ph) * wv; f.x += z * .42; pos.x += z * .07; }
    if (b === 'lens') { const tap = Math.max(0, Math.sin(t * 12)) * x * (t < .9 ? 1 : 0); pos.z += tap * .10; }
    if (dance > 0) { const q2 = bt + (k === 'O' ? 0 : 1), h2 = Math.abs(Math.sin(q2 * Math.PI * .5)); const late = bt > 11 && ph === 0 || bt > 11 && ph; const dp = late ? v(s * (.80 + .1 * dB), 3.65 + .22 * dB, .35) : v(s * (.72 + .12 * h2), 2.65 + .95 * h2, .75), df = v(s * (.2 + (late ? Math.sin(bt * Math.PI) * .5 : 0)), 1, .15); pos.lerp(dp, dance); f.lerp(df, dance); nn.lerp(v(0, 0, 1), dance); cu.forEach((z, j) => { cu[j] = lerp(z, late ? 0 : j === 0 ? 0 : .95, dance); }); }
    if (k === 'I' && w === 'T') { const r = reachAt(t), pr = pressAt(t); if (r > 0) { const g = _w.copy(btnP).add(v(.06, lerp(.62, .335, pr), .02)).applyMatrix4(inv); pos.lerp(g, r); pos.y += Math.sin(r * Math.PI) * .18; f.lerp(v(-.25, -.35, .9), r); nn.lerp(v(0, -1, -.3), r); cu.forEach((z, j) => { cu[j] = lerp(z, 1, r); }); } }
    if (k === 'I' && w === 'P') { const r = sst(EV.bonk - .62, EV.bonk - .28, t) * (1 - sst(EV.bonk + .22, EV.bonk + .6, t)), hit = sst(EV.bonk - .12, EV.bonk, t) * (1 - sst(EV.bonk + .03, EV.bonk + .2, t)); if (r > 0) { const g = _w.set(lerp(.18, .56, hit), lerp(4.35, 4.02, hit), .32).applyMatrix4(inv); pos.lerp(g, r); f.lerp(v(.9, .25 - hit * .5, 0), r); nn.lerp(v(.2, -1, 0), r); cu.forEach((z, j) => { cu[j] = lerp(z, 1, r); }); } }
    pos.y = Math.max(pos.y, Math.abs(pos.z) < 1.5 && pos.z > .5 && !(k === 'I' && w === 'T' && reachAt(t) > .3) ? 2.10 : 0); c.hand[i].set(pos, f, nn, cu); const sh = c.sh[i].clone().applyMatrix4(c.body.matrix), wr = pos.clone().addScaledVector(f.normalize(), w === 'T' ? -.05 : -.06); c.arm[i](sh, wr, v(s * .85, -.62, -.15).normalize(), c.len);
  }
  if (w === 'P') {
    P.mu.uO.value = o_; P.mu.uW.value = clamp(lerp(.28 + .5 * clamp(sm), .25 + sp[1] * .75, tn * .8)); P.mu.uS.value = clamp(sm * (1 - o_ * .25), -1, 1); P.mu.uB.value = sp[2]; P.eu.uPu.value = clamp(n('pu'));
    for (const e of P.eyes) { e.b.rotation.set(gv, gx - e.s * .03, 0); const op = lerp(-.36, .60, clamp(lid / 1.3)) + (lid > 1 ? (lid - 1) * .5 : 0); e.up.rotation.x = -op + gv * .35; e.up.rotation.z = e.s * clamp(num('P', 'bt', t)) * -.22; e.lo.rotation.x = lerp(1.02, .14, sq) - bl * .32 - clamp(sm - .5) * .12; const bw = num('P', 'bw', t), b2 = num('P', 'bt', t); e.br.position.y = .945 + bw * .075 + en * .02; e.br.rotation.set(-.35, e.s * .35, e.s * (b2 * .42 - .06)); }
    const q = (d) => num('P', 'hr', t - d) + energy('P', t - d) * .5; P.ant.forEach((a, i) => a.rotation.set(Math.sin(t * 2.1 + i) * .06 - (num('P', 'bw', t - .1)) * .10 + energy('P', t - .12) * .35 - en * .25 + dance * Math.sin(bt * Math.PI * 2 - .6) * .22, 0, (i ? -1 : 1) * num('P', 'bt', t - .08) * -.25 + (q(.14) - q(0)) * 1.2 + Math.sin(t * 1.7 + i * 2) * .04));
    const wf = clamp(num('P', 'wf', t) + dance); P.wing.forEach(([g, s, k]) => g.rotation.set(.1, s * (.42 + .10 * Math.sin(t * 1.3) - Math.sin(t * 88 + k) * .55 * wf), s * (.10 + k * -.30 + .05 * Math.sin(t * 1.5 + k)) + Math.sin(t * 88 + k) * .12 * wf));
  } else {
    const f = T.fu, m = t > EV.load && t < EV.bonk ? 1 : t >= EV.bonk && t < EV.bonk + .34 ? 3 : t > EV.heart && t < EV.heart + 1.5 ? 2 : t > EV.danceEnd - .02 && t < EV.danceEnd + .2 ? 3 : 0; const kE = clamp(lid * 1.0, .03, 1.35); f.uE.value = kE; f.uH.value = clamp(n('H') + dance) * (1 - bl); f.uBr.value = n('bw') + en * .5; f.uBt.value = n('bt') * .5; f.uG.value.set(clamp(gx * 1.5, -1, 1), clamp(-gv * 2.2, -1, 1)); f.uM.value = m; f.uO.value = o_; f.uW.value = clamp(lerp(.35 + .5 * clamp(sm), .2 + sp[1] * .8, tn * .8)); f.uS.value = sm; f.uB.value = sp[2]; f.uP.value = clamp((t - EV.load) / (EV.bonk - EV.load) * .97);
    T.needle.rotation.z = 2.2 - 3.6 * clamp(.22 + en * 1.1 + dance * (.3 + .4 * dB) + kick * .4) - Math.sin(t * 31) * .02; T.knob.forEach((k, i) => { k.rotation.z = Math.sin(t * .5 + i) * .4 + dance * bt; }); T.led.forEach((l, i) => { l.emissiveIntensity = .3 + 3 * (Math.sin(t * (2.1 + i) + i * 2) > .2 ? 1 : 0); }); T.bolt.forEach((g, i) => { g.rotation.z = (i ? -1 : 1) * (t * .25 + dance * bt * .8 + kick * 1.4 + (m === 1 ? t * 5 : 0)); }); T.ant.rotation.z = -hr * .7 + kick * .7 + Math.sin(t * 2.2) * .03 + en * .15 * Math.sin(t * 17); T.bulb.emissiveIntensity = .4 + en * 9 + (m === 1 ? 5 * (Math.sin(t * 18) > 0 ? 1 : 0) : 0) + dance * 6 * (1 - dB);
    const H = v(0, c.head.position.y, 0); T.neck.forEach((r, i) => { const k = (i + .5) / 6; r.position.set(Math.sin(hr) * -.03 * k, 1.44 + (H.y + .06 - 1.44) * k, 0); r.rotation.set(hp * k * .5, 0, hr * k * .5); });
  }
}

export { PRESS, pose, pressAt };
