import * as THREE from 'three';
import { M, blend, clamp, gaze, ss } from './mesh.js';
import { U, skinU } from './look.js';
import { jawU, mouthU, moveRooted } from './parts.js';
import { eyes, skinM } from './app.js';

/* ============================================================
   4. MIMIKA: miny złożone z ruchów mięśni, mruganie, wzrok, oddech
   ============================================================ */
const both = (o) => { const r = {}; for (const k in o) if (k.endsWith('*')) { r[k.slice(0, -1) + 'L'] = r[k.slice(0, -1) + 'R'] = o[k]; } else r[k] = o[k]; return r; };
const EXP = {
  spokoj: { n: 'Spokój', w: both({ 'op*': .30 }) },
  usmiech: { n: 'Uśmiech', w: both({ 'cp*': 1.0, 'ur*': .22, 'el*': .10, 'sl*': .24, 'be*': .10 }), h: [.03, .05, .04], pu: .46 },
  smiech: { n: 'Śmiech', w: both({ 'cp*': .85, 'ur*': .35, 'el*': .42, op: .36, 'sl*': .50, 'be*': .22, 'ne*': .12 }), h: [-.12, .04, .05], pu: .46, sh: 1 },
  zdziwienie: { n: 'Zdziwienie', w: both({ op: .46, 'bu*': .80, 'bi*': .72, 'be*': .70, 'op*': .85, pu: .15 }), h: [-.05, 0, 0], pu: .52 },
  smutek: { n: 'Smutek', w: both({ 'bi*': .95, 'bd*': .18, 'de*': .62, 'dr*': .20, co: .10, 'bl*': .18 }), h: [.14, -.04, -.05], pu: .44, g: [0, -.16] },
  zlosc: { n: 'Złość', w: both({ 'bd*': 1.05, 'sl*': .42, 'op*': .25, co: .45, 'ne*': .28, 'da*': .55, 'dr*': .22, 'de*': .38 }), h: [.10, 0, 0], pu: .36 },
  wstret: { n: 'Wstręt', w: both({ 'ne*': .95, nc: .5, 'el*': .62, 'bd*': .55, 'sl*': .55, 'de*': .30 }), h: [-.06, -.16, .05], pu: .38 },
  strach: { n: 'Strach', w: both({ 'bi*': .95, 'bu*': .55, 'bd*': .25, 'op*': 1.0, op: .20, 're*': .42, 'dr*': .30, pt: .45 }), h: [-.08, .06, 0], pu: .58 },
  watpliwosc: { n: 'Wątpliwość', w: { ...both({ co: .25 }), beL: 1.0, buL: .75, biL: .25, bdR: .60, slR: .32, cpL: .05, reR: .30, deR: .25 }, h: [.02, .14, -.09], pu: .42 },
  polusmiech: { n: 'Półuśmiech', w: { cpL: 1.0, urL: .20, slL: .34, slR: .10, beL: .32, co: .10 }, h: [.04, -.12, .07], pu: .44 },
  mrugniecie: { n: 'Mrugnięcie', w: { cpR: .95, cpL: .55, slL: .2, beL: .15, neR: .12 }, h: [.03, .08, -.08], pu: .44, wink: 1 },
  calus: { n: 'Całus', w: both({ pu: 1.12, co: .22, 'sl*': .28, 'be*': .20 }), h: [.02, 0, .06], pu: .46 },
};
const ORDER = ['spokoj', 'usmiech', 'zdziwienie', 'watpliwosc', 'smiech', 'mrugniecie', 'smutek', 'strach', 'zlosc', 'wstret', 'polusmiech', 'calus'];
const F = { cur: 'spokoj', tour: true, t: 0, ti: 0, W: {}, tgt: {}, amt: 1, bl: 0, blT: 1.4, blA: 0, sac: new THREE.Vector2(), sacT: 0, look: new THREE.Vector2(), want: new THREE.Vector2(), mouse: null, mT: 0, h: [0, 0, 0], hv: [0, 0, 0], pu: .43, flush: 0 };
const KEYS = Object.keys(DATA.tg), rn = Math.random;
function setExp(k) { F.cur = k; F.ti = 0; F.sw = F.t; F.dly = {}; for (const q of KEYS) F.dly[q] = rn() * .10 + (/^(b|sl|op[LR])/.test(q) ? 0 : .05); if (F.blT > .25 && rn() < .6) F.blT = .02; }
const wob = (t, s) => Math.sin(t * .73 + s * 1.7) * .5 + Math.sin(t * 1.31 + s * 4.1) * .3 + Math.sin(t * 2.9 + s * 2.3) * .2;
const eyeQ = [new THREE.Quaternion(), new THREE.Quaternion()], E3 = new THREE.Euler();
function face(dt, draw_ = true) {
  F.t += dt; F.ti += dt; const e = EXP[F.cur], t = F.t; if (F.tour && F.ti > (F.cur === 'spokoj' ? 3.0 : F.cur === 'smiech' ? 4.6 : 3.7)) setExp(ORDER[(ORDER.indexOf(F.cur) + 1) % ORDER.length]);
  const laugh = e.sh ? ss(.3, .8, F.ti) : 0, beat = laugh * (.5 + .5 * Math.sin(t * 27)) * (.55 + .45 * Math.sin(t * 2.1)); const W = {};
  for (const k of KEYS) { let w = (e.w[k] || 0) * F.amt; if (w && F.ti > .9) w *= 1 + .05 * wob(t, k.charCodeAt(1)); const up = w > (F.tgt[k] || 0), sp = F.ti < (F.dly?.[k] || 0) ? 0 : up ? 8.5 : 6; F.tgt[k] = (F.tgt[k] || 0) + (w - (F.tgt[k] || 0)) * (1 - Math.exp(-dt * sp)); F.W[k] = (F.W[k] || 0) + (F.tgt[k] - (F.W[k] || 0)) * (1 - Math.exp(-dt * 16)); W[k] = F.W[k]; }
  W.op += beat * .16; W.cpL += beat * .06; W.cpR += beat * .06; W.op += .012 * (1 + Math.sin(t * 1.5)); W.biL += .03 * wob(t, 3); W.biR += .03 * wob(t, 3.4); W.cpR += .015 * wob(t, 6); W.cpL += .015 * wob(t, 6.3);
  // wzrok: skoki (sakkady), czasem na kursor
  F.sacT -= dt; F.mT -= dt; if (F.sacT < 0) { F.sacT = .35 + rn() * 1.9; const far = rn() < .16 && !F.mouse; F.sac.set((rn() - .5) * (far ? .75 : .10), (rn() - .5) * (far ? .30 : .07)); if (far && rn() < .4) F.blT = 0; } const base = F.mouse && F.mT > 0 ? F.mouse : F.cam || { x: 0, y: 0 }; F.want.set(base.x + F.sac.x + (e.g ? e.g[0] : 0), base.y + F.sac.y + (e.g ? e.g[1] : 0)); F.look.x += clamp(F.want.x - F.look.x, -dt * 9, dt * 9); F.look.y += clamp(F.want.y - F.look.y, -dt * 9, dt * 9);
  // głowa: sprężyna goni za miną i za wzrokiem
  const nod = laugh * .035 * Math.sin(t * 13.5), T = [(e.h?.[0] || 0) * F.amt - base.y * .30 + .022 * wob(t * .8, 1) + nod, (e.h?.[1] || 0) * F.amt + base.x * .42 + .035 * wob(t * .7, 2), (e.h?.[2] || 0) * F.amt + .020 * wob(t * .6, 5)]; for (let i = 0; i < 3; i++) { F.hv[i] += ((T[i] - F.h[i]) * 26 - F.hv[i] * 8.6) * dt; F.h[i] += F.hv[i] * dt; }
  E3.set(F.h[0] * .62, F.h[1] * .62, F.h[2] * .6, 'YXZ'); U.uQ2.value.setFromEuler(E3); E3.set(F.h[0] * .38, F.h[1] * .38, F.h[2] * .4, 'YXZ'); U.uQ1.value.setFromEuler(E3); U.uBr.value = .011 * Math.sin(t * 1.55) + laugh * .010 * Math.sin(t * 27);
  // mruganie
  F.blT -= dt; if (F.blT < 0 && F.blA <= 0) { F.blA = 1e-3; F.blT = 1.6 + rn() * 3.8; if (rn() < .14) F.blT = .32; } let b = 0; if (F.blA > 0) { F.blA += dt; const a = F.blA; b = a < .075 ? ss(0, .075, a) : a < .105 ? 1 : 1 - ss(.105, .27, a); if (a > .28) F.blA = 0; }
  const gx = clamp(F.look.x - F.h[1], -.55, .55), gy = clamp(F.look.y + F.h[0], -.42, .40), dn = clamp(-gy, 0, .5), upk = clamp(gy, 0, .5); let wink = 0; if (e.wink) { const a = F.ti - .45; wink = ss(0, .12, a) * (1 - ss(.62, .85, a)); }
  for (const s of ['L', 'R']) { const open = 1 - .55 * (W['op' + s] || 0) * 0; W['bl' + s] = clamp(W['bl' + s] + dn * .50 + b * 1.06 * open + (s === 'R' ? wink * 1.08 : 0), 0, 1.08); W['op' + s] = clamp(W['op' + s] + upk * .6, 0, 1.2) * (1 - b) * (s === 'R' ? 1 - wink : 1); if (s === 'R') { W.slR += wink * .5; W.bdR += wink * .25; } W['sl' + s] = clamp(W['sl' + s] + b * .12, 0, 1) * (1 - .55 * b); }
  F.pu += ((e.pu || .43) * (1 + .03 * wob(t * 1.7, 8)) - F.pu) * (1 - Math.exp(-dt * 2.2)); F.flush += ((/smiech|zlosc|calus/.test(F.cur) ? .5 : .10) - F.flush) * (1 - Math.exp(-dt * .6));
  [0, 1].forEach((s) => { const v = (s ? -1 : 1) * .018; E3.set(-gy, gx - v, 0, 'YXZ'); eyeQ[s].setFromEuler(E3); gaze[s].set(0, 0, 1).applyQuaternion(eyeQ[s]); }); if (draw_) apply(W);
}
function apply(W) {
  F.last = W; blend(W); const u = skinU; const fo = (s) => clamp(W['bu' + s] * .8 + W['be' + s] * .45 + W['bi' + s] * .5) * (1 - .5 * W['bd' + s]); u.uWa.value.set(fo('L'), fo('R'), clamp((W.bdL + W.bdR) * .5 + (W.biL + W.biR) * .10 + (W.neL + W.neR) * .28 + W.nc * .4), 0); const cr = (s) => clamp(W['cp' + s] * .72 + W['sl' + s] * .42 + W['ur' + s] * .3 + W['ne' + s] * .25 + (W['bl' + s] || 0) * .10); u.uWb.value.set(cr('L'), cr('R'), 0, 0); u.uFl.value = F.flush;
  mouthU.value = .10 + .90 * clamp(2.6 * W.op + .9 * (W.urL + W.urR) + .28 * (W.cpL + W.cpR) + 1.2 * W.pu + .5 * (W.elL + W.elR) + .8 * (W.reL + W.reR) - .05); let J = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]; for (const k in DATA.jaw) { const w = W[k] || 0; DATA.jaw[k].forEach((r, i) => r.forEach((v, j) => { J[i * 4 + j] += v * w; })); } jawU.uJ0.value.set(J[0], J[1], J[2], J[3]); jawU.uJ1.value.set(J[4], J[5], J[6], J[7]); jawU.uJ2.value.set(J[8], J[9], J[10], J[11]);
  skinM.geometry.attributes.position.needsUpdate = skinM.geometry.attributes.normal.needsUpdate = true; moveRooted(); eyes.forEach((m, s) => { m.material.uniforms.uG.value.copy(eyeQ[s]); m.material.uniforms.uPu.value = F.pu; const [a, b] = M.lidMid[s], e = DATA.eye[s]; m.material.uniforms.uLid.value.set((M.p[a * 3 + 1] - e[1]) / .153, (M.p[b * 3 + 1] - e[1]) / .153); });
}

export { EXP, F, KEYS, ORDER, apply, face, setExp };
