import * as THREE from 'three';
import { U, V3, bakeClouds, bakeEnv, camera, canvas, clamp, height, lerp, renderer, scene, seed, sst, sun, sunNear } from './core.js';
import { HERO, grassFar, grassNear } from './meadow.js';
import { HERO2, _e, cityMeshes, colliders } from './city.js';
import { bee, poseBee } from './bee.js';
import { H, MAXPX, PU, Q, RT, SPN, W, birdT0, draw, histOK, jets, resize, setBirdT0, setHistOK, splash, splashAt, updateCity, updateFlocks } from './fx.js';

/* ============================================================
   7. FILM: tor lotu, ujęcia, zwolnione tempo
   ============================================================ */
const DUR = 91, SIT = .098;
const gy = (x, y, z) => height(x, z) + y;
const KEYS = [
  [0, HERO.x, HERO.y + SIT, HERO.z], [6.5, HERO.x, HERO.y + SIT, HERO.z], [7.2, HERO.x + .10, HERO.y + .42, HERO.z - .16], [8.1, HERO.x + .55, HERO.y + .72, HERO.z - 1.2], [9.2, -3.4, HERO.y + .1, 181.4],
  ...[[10.4, -1.4, 1.25, 176], [11.7, 1.3, .95, 170.3], [13.1, .1, 1.3, 164], [14.6, -2.3, 1.0, 157], [16.1, -.4, 1.25, 150.5], [17.6, 1.8, 1.7, 144.4], [19.2, 2, 3.6, 139], [21, .2, 6, 133.5], [22.8, .4, 4.6, 129]].map(([t, x, y, z]) => [t, x, gy(x, y, z), z]),
  [24, .9, 3.1, 124.5], [25.2, .2, .85, 117], [26.2, -.2, .10, 111.6], [27.05, -.1, .46, 106.2], [27.9, 0, .085, 103.4], [28.9, .15, .36, 102.2], [30, .5, .62, 97], [31.5, 0, .10, 87], [32.3, -.1, .42, 82.6], [33, 0, .10, 79], [34, 0, 1.1, 73], [35.2, 0, 3.0, 65],
  [36.8, -.4, 5.6, 56.5], [38.8, -1, 9.2, 47], [40.6, .2, 11.5, 38], [42.2, .7, 9, 28], [44.2, .9, 4.4, 11], [46.2, .8, 2.3, -7], [48.2, .8, 1.35, -25], [50, .7, 3.2, -42], [52, -.6, 8, -62], [54.2, -3, 9, -85], [56.2, -9, 4.4, -105],
  [57.6, -14, 3.0, -118], [58.8, -13.2, 4.6, -132], [60, -9.8, 4.6, -146.4], [61.2, -5, 4.7, -144.2], [62.3, .2, 4.9, -143.4], [63.4, 5.4, 5.6, -144.8], [64.6, 10.2, 8.0, -151.4], [66, 9.4, 14, -163], [67.8, -2, 22, -170], [69.6, -20, 30, -160], [71.6, -31, 39, -141], [73.6, -31, 47, -123], [75.6, -27.5, 50.6, -111], [77.4, -25.6, HERO2.y + 1.3, -103.6], [79, -26.2, HERO2.y + .62, -99], [80.2, -26.8, HERO2.y + .34, -97.5], [81.2, HERO2.x, HERO2.y + SIT * .97, HERO2.z], [DUR + 1, HERO2.x, HERO2.y + SIT * .97, HERO2.z],
];
const tang = KEYS.map((k, i) => { if (i === 0 || i === KEYS.length - 1) return [0, 0, 0]; const a = KEYS[i - 1], b = KEYS[i + 1]; if (Math.abs(k[1] - a[1]) + Math.abs(k[3] - a[3]) < 1e-6 || Math.abs(k[1] - b[1]) + Math.abs(k[3] - b[3]) < 1e-6) return [0, 0, 0]; const h0 = k[0] - a[0], h1 = b[0] - k[0]; return [1, 2, 3].map((j) => ((k[j] - a[j]) / h0 * h1 + (b[j] - k[j]) / h1 * h0) / (h0 + h1)); });
const seated = (t) => Math.max(1 - sst(6.3, 6.75, t), sst(80.7, 81.25, t));
function B(t, out = new V3()) {
  t = clamp(t, 0, DUR); let i = 0; while (i < KEYS.length - 2 && KEYS[i + 1][0] <= t) i++; const a = KEYS[i], b = KEYS[i + 1], h = b[0] - a[0], u = (t - a[0]) / h, u2 = u * u, u3 = u2 * u; const p = [1, 2, 3].map((j) => (2 * u3 - 3 * u2 + 1) * a[j] + (u3 - 2 * u2 + u) * h * tang[i][j - 1] + (-2 * u3 + 3 * u2) * b[j] + (u3 - u2) * h * tang[i + 1][j - 1]);
  const f = 1 - seated(t), near = t > 24.6 && t < 34 ? .25 : 1, w = .045 * f * near; out.set(p[0] + (Math.sin(t * 5.3) + Math.sin(t * 8.9 + 1)) * w, p[1] + (Math.sin(t * 6.7 + 2) + Math.sin(t * 11.3)) * w * .8, p[2] + Math.sin(t * 7.7 + 4) * w);
  if (out.z > 36 && f > .9) { const g = height(out.x, out.z); if (g > .2) out.y = Math.max(out.y, g + .45); } return out;
}
const smooth = (t, w = .5) => { const o = new V3(), q = new V3(); for (let i = -2; i <= 2; i++) o.add(B(t + i * w * .25, q)); return o.multiplyScalar(.2); };
const SLOW = [[27.35, 29.9, .28], [59.5, 63.6, .26]];
const rate = (t) => { let r = 1; for (const [a, b, k] of SLOW) r = Math.min(r, 1 - (1 - k) * sst(a, a + .5, t) * (1 - sst(b - .5, b, t))); return r; };
const TAB = [20]; for (let i = 0; i < DUR * 50 + 60; i++) TAB.push(TAB[i] + rate(i / 50) / 50);
const sceneAt = (t) => { const x = clamp(t, 0, DUR + 1) * 50, i = Math.floor(x); return lerp(TAB[i], TAB[i + 1], x - i); };
const EVENTS = [[26.2, .95, 170], [27.9, 1.2, 340], [31.5, .95, 180], [33, 1.05, 200]];
const tramFilm = (t) => -64 + (t - 42) * 8.2;

const v = (x, y, z) => new V3(x, y, z);
/* każde ujęcie: [od, do, funkcja(t, u 0..1, pszczoła) -> {p, l, fov, ap, exp, f?, roll?}] */
const SHOTS = [
  [0, 9.0, (t, u, b) => { const e = sst(0, 7.5, t), a = lerp(-1.25, .22, e), r = lerp(1.35, .80, sst(0, 5.5, t)) + sst(6.4, 9, t) * .9, c = HERO.clone().add(v(0, .10, 0)); const l = c.lerp(b, sst(6.4, 7.6, t) * .8); return { p: HERO.clone().add(v(Math.sin(a) * r, lerp(.44, .20, e) + sst(6.5, 9, t) * .1, Math.cos(a) * r)), l, fov: 30 + 8 * sst(6.4, 9, t), ap: .030, exp: 1.05 }; }],
  [9.0, 13.3, (t, u) => { const c = smooth(t - .24, .5); return { p: c.add(v(.22, .14, .22)), l: smooth(t + .30, .4).add(v(0, .02, 0)), fov: 54, ap: .015, exp: 1.08, roll: Math.sin(t * 1.3) * .05 }; }],
  [13.3, 18.2, (t, u, b) => ({ p: smooth(t + .40, .5).add(v(lerp(.75, -.5, u), .06, -.2)), l: smooth(t + .02, .25), fov: 44, ap: .018, exp: .98 })],
  [18.2, 24.6, (t, u, b) => { const c = smooth(t, 1.2); return { p: c.clone().add(v(lerp(-3.2, -1.6, u), lerp(-.5, 1.0, sst(0, .7, u)), lerp(3.4, 4.6, u))), l: c.add(v(1.6, lerp(.4, -.3, u), -5)), fov: 52, ap: .0055, exp: 1 }; }],
  [24.6, 30.2, (t, u, b) => { const c = smooth(t, .5); return { p: v(c.x + lerp(1.5, 1.30, u), lerp(.42, .24, sst(0, .5, u)), c.z + lerp(2.2, 1.05, sst(.1, .6, u))), l: v(c.x - .05, Math.max(c.y, .14) + .05, c.z + .10 * sst(.3, .6, u)), fov: 44, ap: .014, exp: 1.02 }; }],
  [30.2, 35.0, (t, u, b) => { const c = smooth(t - .24, .5); return { p: v(c.x + .3, Math.max(c.y + .16, .24), c.z + .3), l: smooth(t + .35, .4).add(v(0, .12, 0)), fov: 56, ap: .009, exp: 1, roll: Math.sin(t * 2) * .04 }; }],
  [35.0, 42.4, (t, u, b) => { const c = smooth(t - .35, 1); return { p: c.clone().add(v(lerp(1.2, .2, u), lerp(-.4, 1.0, sst(0, .8, u)), lerp(2.2, 3.4, u))), l: smooth(t + .7, .9).add(v(0, lerp(1.0, -.2, u), -2)), fov: 56, ap: .004, exp: 1.02 }; }],
  [42.4, 47.4, (t, u) => { const c = smooth(t - .16, .5); return { p: c.add(v(-.12, .30, .55)), l: smooth(t + .4, .5), fov: 60, ap: .007, exp: 1.12, roll: Math.sin(t * 1.7) * .07 }; }],
  [47.4, 50.0, (t, u, b) => ({ p: v(.2 + u * .5, .55, -33.6), l: smooth(t, .35).add(v(-.4, .25, 0)), fov: 50, ap: .009, exp: 1.0 })],
  [50.0, 55.4, (t, u) => { const c = smooth(t - .22, .7); return { p: c.add(v(.45, .22, .7)), l: smooth(t + .5, .6).add(v(0, .1, 0)), fov: 58, ap: .006, exp: 1.12, roll: Math.sin(t * 1.4) * .08 }; }],
  [55.4, 59.2, (t, u, b) => { const c = smooth(t - .2, .8); return { p: c.add(v(lerp(.9, .3, u), lerp(-.35, -.1, u), 1.15)), l: smooth(t + .4, .7).add(v(0, lerp(.1, .5, u), -1)), fov: 62, ap: .004, exp: 1.04, roll: -.06 }; }],
  [59.2, 64.2, (t, u, b) => { const c = smooth(t, .7), a = lerp(-.75, .5, sst(0, 1, u)); return { p: c.clone().add(v(Math.sin(a) * 1.25, .12 + .2 * u, Math.cos(a) * 1.25)), l: c.add(v(0, .03, 0)), fov: 46, ap: .013, exp: 1.02 }; }],
  [64.2, 69.0, (t, u, b) => { const c = smooth(t, 1); return { p: v(lerp(14, 6, u), lerp(11, 30, sst(0, 1, u)), lerp(-176, -186, u)), l: c.lerp(v(0, 6, -152), .55), fov: 58, ap: .003, exp: .95, f: 24 }; }],
  [69.0, 77.2, (t, u, b) => { const c = smooth(t, .9); const a = lerp(2.4, 6.05, sst(0, 1, u)); return { p: c.clone().add(v(Math.sin(a) * 1.9, lerp(-.5, .55, u), Math.cos(a) * 1.9)), l: c.add(v(0, .1, 0)), fov: 58, ap: .0055, exp: .98, roll: lerp(-.12, .05, u) }; }],
  [77.2, DUR + 2, (t, u, b) => { const e = sst(82.5, 90.5, t), a = lerp(-.55, -.32, sst(77, 84, t)) - e * .05, r = lerp(1.75, 1.05, sst(77.2, 81.5, t)) + e * 7.5; const c = HERO2.clone().add(v(0, .12, 0)).lerp(b, 1 - sst(79, 81.2, t)); return { p: HERO2.clone().add(v(Math.sin(a) * r, .20 + e * 1.5, Math.cos(a) * r)), l: c.add(v(e * 3.0, e * 1.95, -e * 2)), fov: lerp(36, 56, e), ap: lerp(.022, .0025, sst(0, .5, e)), exp: .98 }; }],
];
const st = { mode: 'film', playing: true, t: 0, sc: 20, shot: -1, last: null, yaw: 0, vel: new V3() };
const _d = new V3(), _up = new V3(0, 1, 0), qBee = new THREE.Quaternion(), YSIT = [1.15, -2.0];
const angL = (a, b, k) => a + (((b - a + Math.PI) % 6.28319 + 6.28319) % 6.28319 - Math.PI) * k;
function orient(vel, acc, sitK, sitYaw) {
  const sp = Math.hypot(vel.x, vel.z), yaw = Math.atan2(vel.x, vel.z), y = angL(yaw, sitYaw, sitK), rx = Math.cos(yaw), rz = -Math.sin(yaw), lat = acc.x * rx + acc.z * rz;
  const roll = clamp(-lat * .055, -.75, .75) * (1 - sitK), pitch = clamp(-Math.atan2(vel.y, sp + 2.5) * .6 - .20 + sp * .018, -.7, .5) * (1 - sitK) - .06 * sitK; bee.quaternion.setFromEuler(_e.set(pitch, y, roll, 'YXZ')); _e.order = 'XYZ';
}
function setFilm(t, dt) {
  st.t = t; st.sc = sceneAt(t); U.uTime.value = st.sc; const r = rate(t), sit = seated(t); B(t, bee.position); const a = B(t - .12), c = B(t + .12), vel = c.clone().sub(a).multiplyScalar(1 / .24), acc = B(t + .2).add(B(t - .2)).addScaledVector(bee.position, -2).multiplyScalar(1 / .04); st.vel.copy(vel);
  orient(vel, acc, t < 40 ? 1 - sst(6.8, 8.2, t) : sst(79.4, 81, t), t < 40 ? YSIT[0] + Math.sin(t * .7) * .12 : YSIT[1] + .1 * Math.sin(t * .6)); U.uBee.value.copy(bee.position);
  poseBee(st.sc, dt * r, sit, sst(.25, .85, r)); setBirdT0(sceneAt(56.7)); updateFlocks(st.sc); updateCity(st.sc, tramFilm(t));
  const i = SHOTS.findIndex((s) => t < s[1]), s = SHOTS[i], u = clamp((t - s[0]) / (s[1] - s[0])), k = s[2](t, u, bee.position.clone()); if (i !== st.shot) { st.shot = i; setHistOK(false); }
  const hh = .012 * Math.min(1, camera.position.distanceTo(bee.position)); k.p.add(v(Math.sin(t * 1.9) + Math.sin(t * 3.7 + 1), Math.sin(t * 2.3 + 2) + Math.sin(t * 4.1), Math.sin(t * 1.7 + 3)).multiplyScalar(hh)); if (k.p.z > 36) { const g = height(k.p.x, k.p.z); k.p.y = Math.max(k.p.y, g > 0 ? g + .32 : .13); }
  camera.position.copy(k.p); camera.up.set(Math.sin(k.roll || 0), Math.cos(k.roll || 0), 0).applyAxisAngle(_up, Math.atan2(k.p.x - k.l.x, k.p.z - k.l.z)); camera.lookAt(k.l); camera.fov = k.fov * (camera.aspect < 1 ? 1.35 : 1);
  _d.set(0, 0, -1).applyQuaternion(camera.quaternion); U.uFocus.value = Math.max(.25, k.f || bee.position.clone().sub(camera.position).dot(_d)); U.uAp.value = k.ap; PU.uExp.value = k.exp; PU.uMB.value = r < .6 ? .3 : .75;
  PU.uWet.value = sst(61.2, 61.7, t) * (1 - sst(63.2, 64.2, t)); PU.uFade.value = Math.max(1 - sst(0, 1.6, t), sst(DUR - 1.5, DUR, t)); PU.uBar.value = camera.aspect > 1.5 ? .055 : 0;
}
function fireEvents(t0, t1) { for (const [t, p, n] of EVENTS) if (t > t0 && t <= t1) { const c = B(t), w = B(t + .1).sub(B(t - .1)).multiplyScalar(5); seed(t * 1000); splashAt(c, w.multiplyScalar(.45), sceneAt(t), p, n); } }
function seek(t) { for (const r of U.uRip.value) r.w = 0; const a = splash.geometry.attributes.iB; for (let i = 0; i < SPN; i++) a.setW(i, 0); a.needsUpdate = true; st.shot = -1; setHistOK(false); fireEvents(t - 9, t); setFilm(t, 1 / 60); }

/* ============================================================
   8. LOT WŁASNY
   ============================================================ */
const keys = new Set(), fly = { yaw: Math.PI, pitch: 0, sp: 0, cam: new V3(), mx: 0, my: 0, wet: 0, rip: 0, tt: 0, touch: null };
function startFly() { st.mode = 'fly'; const s = seated(st.t) > .5; fly.yaw = s ? Math.PI : Math.atan2(st.vel.x, st.vel.z); fly.pitch = 0; fly.sp = 3; fly.p = bee.position.clone(); if (s) fly.p.y += .5; fly.v = st.vel.clone(); fly.cam.copy(camera.position); fly.mx = fly.my = 0; if (st.sc < birdT0) setBirdT0(1e9); setHistOK(false); }
function setFly(dt) {
  st.sc += dt; U.uTime.value = st.sc; const K = (...a) => a.some((k) => keys.has(k)) ? 1 : 0; const tx = fly.mx + K('KeyD', 'ArrowRight') - K('KeyA', 'ArrowLeft'), ty = fly.my + K('ArrowUp', 'KeyE') - K('ArrowDown', 'KeyQ');
  fly.yaw -= clamp(tx, -1, 1) * 1.9 * dt; fly.pitch += (clamp(ty, -1, 1) * .95 - fly.pitch) * Math.min(1, dt * 4); const want = K('KeyS') ? 1.2 : K('ShiftLeft', 'ShiftRight') || fly.boost ? 19 : K('KeyW') ? 12 : 6.5; fly.sp += (want - fly.sp) * Math.min(1, dt * 1.6);
  const d = v(Math.sin(fly.yaw) * Math.cos(fly.pitch), Math.sin(fly.pitch), Math.cos(fly.yaw) * Math.cos(fly.pitch)).multiplyScalar(fly.sp), acc = d.clone().sub(fly.v).multiplyScalar(5); fly.v.lerp(d, Math.min(1, dt * 5)); const p = fly.p.addScaledVector(fly.v, dt);
  p.x = clamp(p.x, -170, 170); p.z = clamp(p.z, -330, 235); p.y = Math.min(p.y, 120); const g = p.z > 34 ? height(p.x, p.z) : 0; const wet = p.z > 34 && g < 0; if (p.y < Math.max(g, 0) + .22) { if (wet && p.y < .14 && st.sc - fly.rip > .35) { fly.rip = st.sc; splashAt(v(p.x, 0, p.z), fly.v.clone().multiplyScalar(.4), st.sc, clamp(fly.sp / 9, .7, 1.3), 130); } p.y = Math.max(p.y, wet ? .08 : Math.max(g, 0) + .22); }
  for (const [x0, x1, z0, z1, h] of colliders) { const m = .35; if (p.x > x0 - m && p.x < x1 + m && p.z > z0 - m && p.z < z1 + m && p.y < h) { const q = [p.x - x0 + m, x1 + m - p.x, p.z - z0 + m, z1 + m - p.z, h - p.y], i = q.indexOf(Math.min(...q)); if (i === 0) p.x = x0 - m; else if (i === 1) p.x = x1 + m; else if (i === 2) p.z = z0 - m; else if (i === 3) p.z = z1 + m; else p.y = h; } }
  bee.position.copy(p); bee.position.y += Math.sin(st.sc * 7) * .02; orient(fly.v, acc.multiplyScalar(.6), 0, 0); U.uBee.value.copy(bee.position); poseBee(st.sc, dt, 0, 1); if (birdT0 > 1e8 && Math.hypot(p.x + 13, p.z + 119) < 15 && p.y < 9) setBirdT0(st.sc); if (st.sc - birdT0 > 25) setBirdT0(1e9); updateFlocks(st.sc);
  fly.tt += dt; updateCity(st.sc, -240 + (fly.tt * 9) % 330);
  const back = 1.15 + fly.sp * .045, dir = fly.v.clone().normalize(); const want2 = p.clone().addScaledVector(dir, -back).add(v(0, .34, 0)); fly.cam.lerp(want2, 1 - Math.exp(-dt * 9)); const cg = fly.cam.z > 34 ? height(fly.cam.x, fly.cam.z) : 0; fly.cam.y = Math.max(fly.cam.y, Math.max(cg, 0) + .2); camera.position.copy(fly.cam); camera.up.set(0, 1, 0); camera.lookAt(p.clone().addScaledVector(dir, 1.6).add(v(0, .1, 0))); camera.fov = 58 + fly.sp * .5; _d.set(0, 0, -1).applyQuaternion(camera.quaternion);
  U.uFocus.value = Math.max(.3, p.clone().sub(camera.position).dot(_d)); U.uAp.value = .0055; PU.uExp.value = 1.06; PU.uMB.value = .6; const fd = Math.hypot(p.x, p.z + 155); fly.wet += ((fd < 13 && p.y < 15 ? 1 : 0) - fly.wet) * Math.min(1, dt * .8); PU.uWet.value = fly.wet; PU.uFade.value *= .9; PU.uBar.value = 0; st.vel.copy(fly.v);
}

/* ============================================================
   9. DŹWIĘK: wszystko syntezowane, startuje dopiero po kliknięciu
   ============================================================ */
let snd = null;
function sound(on) {
  if (on && !snd) {
    const a = new AudioContext(), out = a.createGain(), g = (v0 = 0, d = out) => { const n = a.createGain(); n.gain.value = v0; n.connect(d); return n; }; out.gain.value = 0; out.connect(a.destination);
    const nb = a.createBuffer(1, a.sampleRate * 3, a.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const noise = (type, f, q, dst) => { const s = a.createBufferSource(), b = a.createBiquadFilter(); s.buffer = nb; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; s.connect(b).connect(dst); s.start(Math.random()); return b; };
    const bz = g(), lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1500; lp.connect(bz); const os = [1, 1.012, 2.01].map((k, i) => { const o = a.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 215 * k; const q = g(i === 2 ? .22 : .5, lp); o.connect(q); o.start(); return [o, k]; });
    const wd = g(), wf = noise('bandpass', 420, .5, wd), wa = g(); noise('bandpass', 1900, .35, wa); const ci = g(); noise('lowpass', 170, .6, ci); const bi = g(.0); snd = { a, out, bz, os, lp, wd, wf, wa, ci, bi, next: 0, last: 0 };
  }
  if (snd) { snd.on = on; snd.a.resume(); snd.out.gain.linearRampToValueAtTime(on ? .55 : 0, snd.a.currentTime + .4); }
}
function updateSound() {
  if (!snd || !snd.on) return; const { a } = snd, T = a.currentTime, s = (p, x) => p.setTargetAtTime(x, T, .08), run = st.mode === 'fly' || st.playing, r = st.mode === 'film' ? rate(st.t) : 1, sit = st.mode === 'film' ? seated(st.t) : 0, sp = st.vel.length(), d = camera.position.distanceTo(bee.position), f = lerp(60, 205 + Math.min(sp, 18) * 3.4, sst(.2, 1, r)) + Math.sin(T * 9) * 4; snd.os.forEach(([o, k]) => s(o.frequency, f * k)); s(snd.lp.frequency, 700 + 1500 / (1 + d * .25)); s(snd.bz.gain, run ? .16 * (1 - sit) / (1 + d * d * .10) : 0);
  const c = camera.position, fo = Math.hypot(c.x, c.y - 5, c.z + 155), po = Math.hypot(c.x - 4, c.z - 92); s(snd.wd.gain, run ? .03 + Math.min(sp, 18) * .0035 : 0); s(snd.wf.frequency, 300 + sp * 26); s(snd.wa.gain, run ? .34 / (1 + fo * fo * .006) + .03 * sst(45, 20, po) : 0); s(snd.ci.gain, run ? .30 * sst(60, -30, c.z) : 0);
  if (run && c.z > 30 && T > snd.next) { snd.next = T + .25 + Math.random() * 1.8; const n = 2 + Math.floor(Math.random() * 4), b = 2600 + Math.random() * 2200; for (let i = 0; i < n; i++) { const o = a.createOscillator(), g = a.createGain(), t = T + i * .11; o.frequency.setValueAtTime(b * (1 + .2 * Math.random()), t); o.frequency.exponentialRampToValueAtTime(b * (.75 + .5 * Math.random()), t + .08); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.018 + .02 * Math.random(), t + .015); g.gain.linearRampToValueAtTime(0, t + .09); o.connect(g).connect(snd.out); o.start(t); o.stop(t + .1); } }
  for (const [t] of EVENTS) if (st.mode === 'film' && snd.last < t && st.t >= t && st.t - t < .3) plop(); snd.last = st.t;
}
function plop() { const { a, out } = snd, T = a.currentTime, o = a.createOscillator(), g = a.createGain(); o.frequency.setValueAtTime(420, T); o.frequency.exponentialRampToValueAtTime(1300, T + .09); g.gain.setValueAtTime(.22, T); g.gain.exponentialRampToValueAtTime(.001, T + .22); o.connect(g).connect(out); o.start(); o.stop(T + .25); }

/* ============================================================
   10. START, PĘTLA, STEROWANIE
   ============================================================ */
const $ = (i) => document.getElementById(i), ui = $('ui'); let idleT = 0, lastT = 0, drew = false, fN = 0, fT = 0, ready = false;
const prog = (k, s) => { $('bar').style.width = (k * 100).toFixed(0) + '%'; $('lt').textContent = s; return new Promise((r) => setTimeout(r, 0)); };
function setShadowRes(l, n) { n = Math.min(n, renderer.capabilities.maxTextureSize); if (l.shadow.mapSize.x === n) return; l.shadow.map?.dispose(); l.shadow.map = null; l.shadow.mapSize.set(n, n); if (l === sun) U.uSM.value = null; }
const pxNative = () => innerWidth * innerHeight * Q.dpr * Q.dpr, capScale = (k) => Math.min(k, Math.sqrt(MAXPX / pxNative()));
function setQuality(m, fresh = true) { // Auto: zmienna skala; Wysoka: piksel w piksel; Ultra: 1,5x na bok i pomniejszenie
  Q.mode = m; Q.dpr = Math.min(window.devicePixelRatio || 1, 2); const u = m === 'ultra'; Q.refl = u ? 1 : m === 'high' ? .75 : .5; Q.dof = u ? .75 : .5;
  if (m === 'auto') Q.scale = fresh ? Math.min(1, Math.sqrt(2.8e6 / pxNative())) : Math.min(Q.scale, capScale(1)); else Q.scale = capScale(u ? 1.5 : 1); if (fresh || m !== 'auto') Q.level = 2;
  setShadowRes(sun, u ? 6144 : 4096); setShadowRes(sunNear, u ? 4096 : 2048); AD.reset(); if (fresh) AD.cool = 20000; applyQuality(); st.dirty = true;
}
function applyQuality() { const g = [.4, .7, 1][Q.level]; for (const m of [grassNear, grassFar]) m.geometry.instanceCount = Math.floor(m.userData.max * g); jets.geometry.instanceCount = Math.floor(jets.userData.max * (.5 + .5 * g)); resize(); setHistOK(false); }
/* Auto: schodzi, gdy brakuje płynności, i wraca, gdy jest zapas. Zapasu nie widać wprost (przeglądarka
   czeka na odświeżenie ekranu), więc co jakiś czas próbuje wyżej, a po nieudanej próbie czeka dwa razy dłużej. */
const AD = { avg: 17, n: 0, good: 0, up: -1e9, next: 0, cool: 20000, reset() { this.avg = 17; this.n = 0; this.good = 0; } };
function adapt(ms, now) {
  if (window.__fixed && !window.__adapt || Q.mode !== 'auto' || ms > 1500) return; AD.avg += (Math.min(ms, AD.avg * 3) - AD.avg) * .06; if (++AD.n < (AD.avg > 60 ? 24 : 70)) return;
  if (AD.avg > 25) {
    AD.good = 0; if (Q.scale <= .5 && Q.level === 0) return; if (now - AD.up < 9000) { AD.next = now + AD.cool; AD.cool = Math.min(AD.cool * 2, 300000); }
    if (Q.scale > .5) Q.scale = Math.max(.5, Q.scale * (AD.avg > 45 ? .72 : .87)); if (Q.scale < .72 && Q.level > 0) Q.level--; AD.reset(); applyQuality(); return;
  }
  AD.good = AD.avg < 19.5 ? AD.good + ms : 0; const top = capScale(1); if (AD.good < 3500 || now < AD.next || (Q.scale >= top - .005 && Q.level === 2)) return;
  if (Q.level < 2 && Q.scale >= .7) Q.level++; else Q.scale = Math.min(top, Q.scale * 1.15); AD.up = now; AD.reset(); applyQuality();
}
const reflOn = () => { const c = camera.position; return c.z < 36 ? c.y < 26 && c.z > -240 : c.z < 150 && c.y < 16; };
function loop(now) {
  requestAnimationFrame(loop); const ms = now - lastT; lastT = now; if (!ready || document.hidden) return; const dt = Math.min(ms / 1000, .05); if (drew) { adapt(ms, now); fN++; fT += ms; } drew = false;
  if (fT > 600) { $('fps').textContent = `${W}×${H}, ${Math.round(1000 * fN / fT)} kl./s`; fN = fT = 0; }
  if (st.mode === 'fly') setFly(dt); else if (st.playing) { let t = st.t + dt; if (t >= DUR) { t -= DUR; seek(t); } else { fireEvents(st.t, t); setFilm(t, dt); } $('seek').value = t / DUR * 1000; } else if (!st.dirty) { updateSound(); return; }
  st.dirty = false; drew = true; draw(reflOn()); updateSound(); if (now - idleT > 2600 && (st.playing || st.mode === 'fly') && !ui.matches(':focus-within')) document.body.classList.add('idle');
}
const setPlay = (p) => { st.playing = p; $('play').textContent = p ? 'Pauza' : 'Odtwórz'; };
function setMode(m) { if (m === 'fly') { startFly(); setPlay(true); } else { st.mode = 'film'; seek(st.t); } document.body.classList.toggle('fly', m === 'fly'); $('fly').textContent = m === 'fly' ? 'Wróć do filmu' : 'Leć sam'; }
function wire() {
  const wake = () => { idleT = performance.now(); document.body.classList.remove('idle'); }; for (const e of ['pointermove', 'pointerdown', 'keydown']) addEventListener(e, wake); wake();
  $('play').onclick = () => setPlay(!st.playing); $('seek').oninput = (e) => { if (st.mode === 'fly') setMode('film'); seek(e.target.value / 1000 * DUR); st.dirty = true; }; $('fly').onclick = () => { setMode(st.mode === 'fly' ? 'film' : 'fly'); $('fly').blur(); };
  $('q').onchange = (e) => { setQuality(e.target.value); try { localStorage.setItem('tornado.pokazy.pszczola.jakosc', Q.mode); } catch (_) {} e.target.blur(); };
  $('snd').onclick = () => { const on = !(snd && snd.on); try { sound(on); $('snd').textContent = on ? 'Wycisz' : 'Dźwięk'; } catch (e) { $('snd').textContent = 'Brak dźwięku'; } }; $('full').onclick = () => { const p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); p?.catch?.(() => {}); };
  const G = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight']; addEventListener('keydown', (e) => { if (st.mode === 'fly' && G.includes(e.code)) { keys.add(e.code); e.preventDefault(); } else if (e.code === 'Space' && e.target.tagName !== 'BUTTON' && st.mode === 'film') { setPlay(!st.playing); e.preventDefault(); } else if (e.code === 'Escape' && st.mode === 'fly') setMode('film'); }); addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
  addEventListener('pointermove', (e) => { if (st.mode !== 'fly') return; if (e.pointerType === 'mouse') { const f = (x) => Math.sign(x) * Math.max(0, Math.abs(x) - .06) * 1.15; fly.mx = f(e.clientX / innerWidth * 2 - 1); fly.my = -f(e.clientY / innerHeight * 2 - 1); } else if (fly.touch) { fly.mx = clamp((e.clientX - fly.touch[0]) / 90, -1, 1); fly.my = clamp((fly.touch[1] - e.clientY) / 90, -1, 1); } });
  canvas.addEventListener('pointerdown', (e) => { if (st.mode !== 'fly') return; if (e.pointerType === 'mouse') fly.boost = true; else fly.touch = [e.clientX, e.clientY]; }); addEventListener('pointerup', (e) => { fly.boost = false; if (e.pointerType !== 'mouse') { fly.touch = null; fly.mx = fly.my = 0; } });
  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => setQuality(Q.mode, false), 120); });
}
async function boot() {
  try {
    await prog(.12, 'Wypalam chmury'); bakeClouds(); bakeEnv(); await prog(.3, 'Stawiam kamienice'); cityMeshes(); await prog(.5, 'Sieję łąkę'); let q = 'auto'; try { q = localStorage.getItem('tornado.pokazy.pszczola.jakosc') || q; } catch (e) {} if (!['auto', 'high', 'ultra'].includes(q)) q = 'auto'; $('q').value = q; setQuality(q);
    await prog(.62, 'Kompiluję światło i cienie'); setFilm(0, 1 / 60); camera.updateMatrixWorld(); if (!window.__fixed) await renderer.compileAsync(scene, camera); await prog(.9, 'Budzę pszczołę');
    if (!window.__fixed) for (const t of [30, 50, 61, 0]) { seek(t); draw(true); } else { seek(0); } wire(); ready = true; if (matchMedia('(prefers-reduced-motion: reduce)').matches) { seek(3); setPlay(false); st.dirty = true; } document.body.classList.add('on');
    if (!window.__fixed) requestAnimationFrame((n) => { lastT = n; requestAnimationFrame(loop); });
  } catch (e) { console.error(e); $('lt').textContent = 'Nie udało się uruchomić WebGL 2 w tej przeglądarce: ' + e.message; }
}
window.__bee = { seek, draw, st, renderer, setFilm, camera, bee, B, scene, setFly, startFly, reflOn, Q, resize, U, PU, SHOTS, setQuality, adapt, AD, RT, sun, sunNear };
renderer.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); ready = false; try { localStorage.setItem('tornado.pokazy.pszczola.jakosc', 'auto'); } catch (_) {} document.body.classList.remove('on'); $('lt').textContent = 'Karta graficzna przerwała rysowanie. Odśwież stronę: wrócę do jakości Auto.'; });
boot();
