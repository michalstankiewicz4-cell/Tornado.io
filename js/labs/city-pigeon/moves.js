import * as THREE from '../../../vendor/three/three.module.js';
import { C, U, clamp, lerp, patch, pick, scene, sst } from './core.js';
import { waterMat } from './env.js';
import { HEROP, PI, SCL, makeBird, v } from './bird.js';
import { PECK, UNIT, makeRig } from './data.js';
import { SPN, ripple, setSpI, spI, splash, updateCity } from './fx.js';
import { sfx } from './app.js';

/* ============================================================
   6. ZACHOWANIE STADA
   Z danych (js/models/life/move/bird.js): stanie, chód z kiwaniem głową, dziobanie, start, lot, szybowanie, lądowanie — prędkość,
   kroki, uderzenia skrzydeł i przechył. Z pokazu: gruchanie, czyszczenie piór, kąpiel, drzemka, rozglądanie, omijanie się —
   jako dodatek do pozy z danych. Wielkości w metrach i sekundach; 1 jednostka sceny = MW metra.
   ============================================================ */
const K = (t, a) => { if (t <= a[0][0]) return a[0][1]; for (let i = 1; i < a.length; i++) if (t < a[i][0]) return lerp(a[i - 1][1], a[i][1], sst(a[i - 1][0], a[i][0], t)); return a[a.length - 1][1]; };
const MW = UNIT / SCL, G = 9.81;
const HOME = v(-9, 0, -121), PUD = v(-4.6, 0, -116.4), FC = v(-2, 0, -148), rnd = (a, b) => a + Math.random() * (b - a);
const DEMO = [['idzie', 6], ['dziobie', 8], ['stoi', 3.5], ['grucha', 8], ['piora', 8], ['kapiel', 9], ['skrzydla', 0], ['lot', 15], ['spi', 6]].filter((a) => a[1]);
const NAME = { stoi: 'Rozgląda się', idzie: 'Spaceruje', dziobie: 'Szuka ziaren', grucha: 'Grucha i paraduje', piora: 'Czyści pióra', kapiel: 'Kąpie się w kałuży', spi: 'Drzemie', lot: 'Krąży nad rynkiem' };
/* okruszki */
const CN = 90, crM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.021, 1), patch(new THREE.MeshStandardMaterial({ roughness: .95 }), { key: 'crumb', color: 'diffuseColor.rgb*=.7+.5*vn(wPos().xz*90.+wPos().y*40.);' }), CN), crumbs = Array.from({ length: CN }, () => ({ on: false, p: v(0, -5, 0), v: v(0, 0, 0), s: 1 })); crM.castShadow = crM.receiveShadow = true; crM.frustumCulled = false; scene.add(crM); { const M = new THREE.Matrix4().makeTranslation(0, -5, 0); for (let i = 0; i < CN; i++) { crM.setMatrixAt(i, M); crM.setColorAt(i, C(pick(['#e2b872', '#c9924a', '#f0d6a0', '#b87f3c']))); } }
let crI = 0; function throwCrumbs(p, n = 14) { for (let i = 0; i < n; i++) { const c = crumbs[crI++ % CN]; c.on = true; c.s = rnd(.6, 1.5); c.p.set(p.x + rnd(-.2, .2), 2.2 + rnd(0, .5), p.z + rnd(-.2, .2)); c.v.set(rnd(-1.5, 1.5), rnd(-.5, 1), rnd(-1.5, 1.5)); c.by = null; } sfx('crumb', 1); }
function updateCrumbs(dt) { const M = new THREE.Matrix4(); crumbs.forEach((c, i) => { if (c.on) { c.v.y -= 16 * dt; c.p.addScaledVector(c.v, dt); if (c.p.y < .022 * c.s) { c.p.y = .022 * c.s; c.v.y *= -.32; c.v.x *= .55; c.v.z *= .55; if (Math.abs(c.v.y) < .25) c.v.set(0, 0, 0); } } M.makeScale(c.s, c.s * .75, c.s).setPosition(c.p.x, c.on ? c.p.y : -5, c.p.z); crM.setMatrixAt(i, M); }); crM.instanceMatrix.needsUpdate = true; }
const flock = []; let TT = 0;
const wrapA = (a) => ((a + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI;
const RING = 12, CRUISE = 8, BANK = 40 * PI / 180;   // krążenie: promień (m), prędkość (m/s), największy przechył — założenia; przechył wynika z v² / (g · R)
class Pigeon {
  constructor(i) {
    Object.assign(this, makeBird(i)); this.i = i; this.hero = i === 0; this.rig = makeRig(); this.k = this.hero ? 1 : .975 + .05 * Math.random(); this.pel.scale.setScalar(SCL * this.k); const a = i * 2.3 + .8, r = this.hero ? .6 : 2.6 + i * .85;
    Object.assign(this, { x: HOME.x + Math.sin(a) * r, z: HOME.z + Math.cos(a) * r, y: 0, vy: 0, psi: this.hero ? .9 : rnd(-3, 3), v: 0, turn: 0, act: 'stoi', want: this.hero ? 'pokaz' : 'stado', t: 0, air: '', di: -1, sw: 1, evt: {}, blink: rnd(1, 4), lv: 0, sac: [0, 0, 0], sc: [0, 0, 0], sn: 0, nx: rnd(1, 5), plan: 'dziobie', pecks: 0, msg: '', base: {}, off: null });
    this.wp = v(this.x, 0, this.z); this.pel.rotation.order = 'YXZ'; this.rig.step(1 / 80, { act: 'stand', speed: 0, curv: 0 }); this.D = this.rig.read({}); this.st = { act: 'stand', speed: 0, curv: 0 };
  }
  set(a) { if (this.act === a) return; this.act = a; this.t = 0; this.evt = {}; this.off = {}; for (const k in this.base) this.off[k] = this.D[k] - this.base[k]; this.sw = 0; }
  once(k) { return this.evt[k] ? false : (this.evt[k] = true); }
  loc(x, y, z) { return v(x, y, z).applyMatrix4(this.pel.matrixWorld); }
  /* ruch z danych: czynność, prędkość (m/s) i skręt (1/m) → krok szkieletu, droga i obrót ciała dokładnie takie, jakie wynikają z kroków */
  drive(dt, act, speed = 0, curv = 0) { const q = this.rig.step(dt, Object.assign(this.st, { act, speed, curv })), d = q.v * dt; this.turn = q.v * q.curv; this.psi += d * q.curv; const u = d * this.k / MW; this.x += Math.sin(this.psi) * u; this.z += Math.cos(this.psi) * u; this.v = q.v * this.k / MW; return q; }
  aim(tx, tz) { return wrapA(Math.atan2(tx - this.x, tz - this.z) - this.psi); }
  /* idzie do punktu; ostry skręt — drobnymi krokami prawie w miejscu */
  walkTo(dt, tx, tz, speed, rate = 2.4) { const d = this.aim(tx, tz), a = Math.abs(d), v_ = a > 1.1 ? .10 : a > .5 ? Math.min(speed, .18) : speed; this.drive(dt, 'walk', v_, clamp(clamp(d * 3.5, -rate, rate) / Math.max(this.rig.q ? this.rig.q.v : v_, .07), -13, 13)); return a; }
  look(D, dt, k = 1) { this.sn -= dt; if (this.sn < 0) { this.sn = rnd(.25, 1.5); this.sac = [rnd(-.95, .95), rnd(-.22, .20), rnd(-.22, .22)]; } for (let i = 0; i < 3; i++) this.sc[i] += (this.sac[i] - this.sc[i]) * Math.min(1, dt * 22); D.hyaw += this.sc[0] * k; D.hpit += this.sc[1] * k; D.hrol += this.sc[2] * k; }
  shake(D, k) { const t = TT * 52; D.roll += Math.sin(t) * .10 * k; D.hrol += Math.sin(t - .9) * .35 * k; D.ruf = Math.max(D.ruf, k); D.tail += .24 * k; }
  read() { this.rig.read(this.base); return { ...this.base }; }
  ground(dt) {
    let want = this.want; const mine = crumbs.filter((c) => c.on && c.p.y < .3); let cr = null, cd = 15; if (want !== 'lot') for (const c of mine) { const d = Math.hypot(c.p.x - this.x, c.p.z - this.z) + (c.by && c.by !== this ? 3 : 0); if (d < cd) { cd = d; cr = c; } }
    if (want === 'pokaz') { if (this.di < 0) { this.di = 0; this.dt = 0; } want = DEMO[this.di][0]; if (!cr) this.dt += this.transit ? 0 : dt; if (this.dt > DEMO[this.di][1]) { this.di = (this.di + 1) % DEMO.length; this.dt = 0; want = DEMO[this.di][0]; } } else if (want === 'stado') { this.nx -= dt; if (this.nx < 0) { const r = Math.random(); this.plan = r < .42 ? 'dziobie' : r < .68 ? 'idzie' : r < .86 ? 'stoi' : r < .95 ? 'piora' : 'grucha'; this.nx = rnd(3, 8); this.wp.set(HOME.x + rnd(-7, 7), 0, HOME.z + rnd(-6, 6)); } want = this.plan; }
    if (want === 'lot' && !cr) { this.transit = false; return this.fly(dt); }
    this.transit = false; if (cr) { cr.by = this; want = 'je'; }
    this.set(want); this.msg = cr ? 'Idzie do okruszków' : NAME[want]; const t = this.t, far = Math.hypot(this.wp.x - this.x, this.wp.z - this.z); let D, q = this.rig.q, after = () => {};
    // dziobanie: jedno schylenie z danych = opuszczenie, chwyt i uniesienie głowy; okruszek znika w chwili chwytu
    if (this.pecks > 0) { const was = q.pk; q = this.drive(dt, 'peck'); if (q.peck < .55) q.pk = 0; else if (was <= PECK.at && q.pk > PECK.at) { if (this.tgt && this.tgt.on) { this.tgt.on = false; this.gulpT = .35; } if (this.hero && (this.tgt || Math.random() < .5)) sfx('peck', 1); } if (q.pk < was - .5) { this.pecks--; this.tgt = null; } if (cr) this.msg = 'Je okruszki'; after = (D) => { D.jaw += .22 * q.peck * K(q.pk, [[PECK.at - .16, 0], [PECK.at - .04, 1], [PECK.at + .06, 0]]); D.tail += .04 * q.peck; }; }
    else if (want === 'je') { // staje tak, żeby koniec dzioba trafił w okruszek; za blisko — przechodzi obok i wraca
      const d = Math.hypot(cr.p.x - this.x, cr.p.z - this.z), reach = PECK.reach * this.k / MW, a = Math.abs(this.aim(cr.p.x, cr.p.z)); this.past = Math.max(0, (this.past || 0) - dt);
      if (this.past > 0) this.drive(dt, 'walk', .25, 0); else if (Math.abs(d - reach) < .12 && a < .2) { this.drive(dt, 'stand'); if (q && q.v < .03) { this.pecks = 1; this.tgt = cr; q.pk = 0; } } else if (d < reach - .06) { this.past = .9; this.drive(dt, 'walk', .2, 0); } else this.walkTo(dt, cr.p.x, cr.p.z, d - reach > 1.6 ? .5 : clamp((d - reach) * MW * 1.8, .06, .3), 4);
    }
    else if (want === 'idzie' || want === 'dziobie') {
      if (this.hero && far < .7) this.wp.set(HOME.x + rnd(-5, 5), 0, HOME.z + rnd(-4, 4)); this.walkTo(dt, this.wp.x, this.wp.z, far < .5 ? 0 : want === 'idzie' ? .28 : .16);
      if (want === 'dziobie') { this.pk = (this.pk ?? .6) - dt; if (this.pk < 0) { this.pecks = 1 + Math.floor(Math.random() * 3); this.tgt = null; if (this.rig.q) this.rig.q.pk = 0; this.pk = rnd(.9, 2.4); } } after = (D) => this.look(D, dt, this.v < .2 ? 1 : .45);
    }
    else if (want === 'kapiel') { const d = Math.hypot(PUD.x - this.x, PUD.z - this.z); if (d > .55 && !this.evt.in) { this.transit = true; this.t = 0; this.msg = 'Idzie do kałuży'; this.walkTo(dt, PUD.x, PUD.z, .34, 3); } else { this.evt.in = 1; this.drive(dt, 'stand'); after = (D) => this.bath(D, t, dt); } }
    else if (want === 'spi' && Math.hypot(PUD.x - this.x, PUD.z - this.z) < 2.3) { this.transit = true; this.t = 0; this.msg = 'Wychodzi z kałuży'; this.walkTo(dt, HOME.x, HOME.z, .3, 3); }
    else if (want === 'grucha') after = this.grucha(t, dt);
    else { this.drive(dt, 'stand'); after = (D) => this[want]?.(D, t, dt); }
    // omijanie się w stadzie
    for (const b of flock) if (b !== this && !b.air && this.v > .02) { const dx = this.x - b.x, dz = this.z - b.z, d = Math.hypot(dx, dz); if (d < .95 && d > .01) { const k = (.95 - d) * 1.2 * dt; this.x += dx / d * k; this.z += dz / d * k; } }
    this.y += (0 - this.y) * Math.min(1, dt * 12); D = this.read(); after(D); if (this.gulpT > 0) { this.gulpT -= dt; const g = 1 - this.gulpT / .35; D.gulp = Math.sin(clamp(g) * PI) * .16; D.gs = lerp(.95, .6, g); }
    return D;
  }
  stoi(D, t, dt) { this.look(D, dt); D.roll += Math.sin(TT * .8 + this.i) * .012; D.ruf = .05; if (Math.sin(TT * .37 + this.i * 2) > .93) { D.tail += .2; D.tp += Math.sin(TT * 30) * .08; } }
  grucha(t, dt) { // nadęta szyja, ukłony, obracanie się w kółko (drobnymi krokami) z rozłożonym ogonem
    const c = 2.6, u = (t % c) / c, on = sst(0, .5, t), bow = K(u, [[0, 0], [.16, 1], [.44, 1], [.62, 0]]) * on, n = Math.floor(t / c), w = K(u, [[.05, 0], [.2, 1], [.75, 1], [.9, 0]]); this.drive(dt, 'walk', .09 * w, (n % 2 ? -1 : 1) * 13); if (u > .04 && this.once('c' + n) && (this.hero || Math.random() < .4)) sfx('coo', this.hero ? 1 : .25);
    return (D) => { D.puff = on * (.62 + .38 * bow + .05 * Math.sin(t * 120)); D.pitch = lerp(D.pitch, .52 - .62 * bow, on); D.hx *= 1 - on; D.hy = lerp(D.hy, .50 - .34 * bow, on); D.hz = lerp(D.hz, .10 + .32 * bow, on); D.hpit = lerp(D.hpit, -.30 - .55 * bow, on); D.nb = lerp(D.nb, 1.35 - .8 * bow, on); D.ne = lerp(D.ne, 1.3, on); D.tail += (.43 + .43 * bow) * on; D.tp += (-.42 + .30 * bow) * on; D.ruf = .22 * on; D.fL -= .05 * on; D.fR -= .05 * on; D.lid = .12; };
  }
  piora(D, t, dt) { const c = 3.4, i = Math.floor(t / c), u = (t % c) / c, s = i % 2 ? -1 : 1, k = sst(0, .12, u) * (1 - sst(.88, 1, u)), nib = Math.sin(t * 40), mv = K(u, [[.12, 0], [.3, .5], [.38, .3], [.6, .9], [.68, .6], [.88, 1]]); D.hx = lerp(D.hx, s * lerp(.26, .24, mv), k); D.hy = lerp(D.hy, lerp(.17, .04, mv) + nib * .008, k); D.hz = lerp(D.hz, lerp(.0, -.24, mv), k); D.hyaw = lerp(D.hyaw, s * lerp(2.0, 2.45, mv), k); D.hpit = lerp(D.hpit, lerp(-.55, -.80, mv), k); D.hrol = lerp(D.hrol, s * -.3, k); D.nb = lerp(D.nb, 1.15, k); D.ne = lerp(D.ne, .9, k); D.jaw += k * (.06 + .06 * nib); D.ruf = Math.max(D.ruf, .30 * k); D.roll -= s * .10 * k; D[s > 0 ? 'fL' : 'fR'] -= .10 * k; D.lid = .4 * k; if (i % 2 && u > .9) this.shake(D, sst(.9, .93, u) * (1 - sst(.97, 1, u)) * .8); }
  spi(D, t) { const k = sst(0, 1.6, t); D.ruf = .55 * k; D.hy = lerp(D.hy, .22, k); D.hz = lerp(D.hz, .06, k); D.hpit = lerp(D.hpit, -.30, k); D.nb = lerp(D.nb, 1.4, k); D.ne = lerp(D.ne, 1.5, k); D.lid = Math.max(D.lid, sst(.8, 1.8, t) * (Math.sin(TT * .6) > .9 ? .3 : 1)); D.pitch = lerp(D.pitch, .30, k); D.drop = .16 * k + Math.sin(TT * 1.7) * .008; const leg = sst(1.2, 2, t); D.ly += .13 * leg; D.lz += .15 * leg; D.lp += .9 * leg; D.lt = lerp(D.lt, -1.15, leg); D.lc = Math.max(D.lc, leg); D.lx -= .03 * leg; D.rx += .085 * leg; D.roll -= .05 * leg; }
  bath(D, t, dt) { const u = t % 4.5, dip = K(u, [[0, 0], [.35, 1], [2.9, 1], [3.3, 0]]), fl = K(u, [[.6, 0], [.8, 1], [1.5, 1], [1.7, 0], [1.9, 0], [2.05, 1], [2.7, 1], [2.9, 0]]); D.drop = .26 * dip; D.ruf = Math.max(.35 * dip, D.ruf); D.pitch = lerp(D.pitch, .05 + .18 * Math.sin(t * 7), dip); D.hy = lerp(D.hy, .26 + .10 * Math.sin(t * 7 + 1), dip); D.hz = lerp(D.hz, .30, dip); D.hpit = lerp(D.hpit, -.35 + .5 * Math.sin(t * 7), dip); D.hrol += Math.sin(t * 19) * .25 * fl; const w = Math.sin(t * 41); D.fL = lerp(1, .52 + .10 * w, fl); D.fR = lerp(1, .52 - .10 * w, fl); D.phL = lerp(D.phL, .35 + .75 * w, fl); D.phR = lerp(D.phR, .35 - .75 * w, fl); D.fold = lerp(D.fold, .35, fl); D.tail += .55 * fl; D.lid = .3 * fl; if (fl > .3) { this.dr = (this.dr || 0) + dt * 190 * fl; while (this.dr > 1) { this.dr--; const s = Math.random() < .5 ? -1 : 1, p = this.loc(s * rnd(.3, .8), .1, rnd(-.6, .3)); drop1(p.x, .04, p.z, (p.x - this.x) * rnd(1, 3.4), rnd(1.2, 3.6), (p.z - this.z) * rnd(1, 3.4), rnd(.004, .017)); } if (Math.random() < dt * 9) ripple(this.x + rnd(-.3, .3), this.z + rnd(-.3, .3), TT, .35); if (this.hero && this.once('s' + Math.floor(t * 4))) sfx('splash', .5); } if (u > 3.3) { const k = K(u, [[3.3, 0], [3.45, 1], [4.0, 1], [4.2, 0]]); this.shake(D, k); if (k > .5 && Math.random() < dt * 80) { const p = this.loc(rnd(-.4, .4), .8, rnd(-.5, .5)); drop1(p.x, p.y, p.z, (p.x - this.x) * 5, rnd(.2, 1.6), (p.z - this.z) * 5, rnd(.003, .010)); } } }
  startUp(delay = 0) { if (!this.air) { this.air = 'przysiad'; this.set('start'); this.t = -delay; } }
  /* najmocniejszy skręt przy tej prędkości: przechył do 40° */
  bend(c) { const w = Math.max(this.rig.q.v, 2), k = G * Math.tan(BANK) / (w * w); return clamp(c, -k, k); }
  toRing() { const dx = (this.x - FC.x) * MW, dz = (this.z - FC.z) * MW, r = Math.hypot(dx, dz), R = RING + this.i * .5, e = wrapA(Math.atan2(dx, dz) + PI / 2 + clamp((r - R) / 7, -1, 1) * 1.0 - this.psi); return this.bend(1 / R + e * .14); }
  fly(dt) {
    if (!this.air) this.startUp(0); if (this.want === 'pokaz' && this.di < 0) { this.di = 0; this.dt = 0; } const stay = this.want === 'lot' || (this.want === 'pokaz' && DEMO[this.di][0] === 'lot') || (!this.hero && (flock[0].air === 'lot' || flock[0].air === 'gora') && this.follow), r0 = this.rig, wp0 = r0.q ? r0.q.wp : 0; let q, D, alt = 0;
    if (this.hero && this.want === 'pokaz' && this.air === 'lot') { this.dt += dt; if (this.dt > DEMO[this.di][1]) { this.di = (this.di + 1) % DEMO.length; this.dt = 0; } }
    if (this.air === 'przysiad') {
      this.msg = 'Startuje'; this.drive(dt, 'stand'); D = this.read(); const k = sst(0, .16, this.t); D.drop = .20 * k; D.pitch += .22 * k; if (this.t > .18) { this.air = 'gora'; this.t = 0; this.vy = 1.0; if (this.hero) for (const b of flock) if (b !== this && !b.air) { b.follow = Math.random() < .75; if (b.follow) b.startUp(rnd(.05, .5)); } } return D;
    }
    const sc = this.k / MW;
    if (this.air === 'gora') { this.msg = 'Startuje'; q = this.drive(dt, 'fly', CRUISE, this.t < .5 ? 0 : this.toRing()); this.vy += (2.1 - this.vy) * Math.min(1, dt * 4); if (this.y > 3.2 / MW) { this.air = 'lot'; this.t = 0; } }
    else if (this.air === 'lot') {
      this.msg = NAME.lot; q = this.drive(dt, 'fly', CRUISE + .4 * Math.sin(this.t * .3 + this.i), this.toRing()); alt = 4.4 + 1.1 * Math.sin(this.t * .35 + this.i) + this.i * .22; this.vy += (clamp((alt - this.y * MW) * .8, -1.6, 1.8) - this.vy) * Math.min(1, dt * 1.6);
      if (!stay) { this.air = 'podejscie'; this.t = 0; const s = rnd(0, 6.28), r = this.hero ? .5 : rnd(2, 6); this.lx = HOME.x + Math.sin(s) * r; this.lz = HOME.z + Math.cos(s) * r; this.away = 0; }
    } else if (this.air === 'podejscie') { // zwalnia i schodzi na wprost do miejsca; gdy nie zdąży skręcić — jeszcze jedno koło
      this.msg = 'Podchodzi do lądowania'; const v0 = r0.q.v, d = Math.hypot(this.lx - this.x, this.lz - this.z) * MW, e = this.aim(this.lx, this.lz), stop = Math.max(0, v0 * v0 - .36) / 12 + .25; this.away -= dt; if (d < 2.6 && Math.abs(e) > .5 && this.away < 0) this.away = 1.6;
      q = this.away > 0 ? this.drive(dt, 'fly', 5.5, this.bend(.04)) : this.drive(dt, 'fly', clamp(Math.sqrt(3 * d), 3.6, CRUISE), this.bend(e * .9)); alt = this.away > 0 ? 3 : clamp(.32 + (d - stop) * .34, .32, 4.5); this.vy += (clamp((alt - this.y * MW) * 2.2, -2.2, 1.5) - this.vy) * Math.min(1, dt * 5);
      if (this.away <= 0 && d < stop + .05 && Math.abs(e) < .3 && this.y * MW < .8) { this.air = 'laduje'; this.t = 0; this.y0 = this.y; this.v0 = Math.max(1, q.v); }
    } else { // lądowanie: hamuje skrzydłami (6 m/s² z danych ruchu), nogi w dół, ostatnie kroki po ziemi
      this.msg = 'Ląduje'; q = this.drive(dt, 'stand', 0, this.bend(this.aim(this.lx, this.lz) * .2)); this.vy = 0; this.y = this.y0 * sst(.75, this.v0, q.v) * (q.v > .9 ? 1 : 0) + (q.v > .9 ? 0 : this.y * Math.exp(-dt * 14)); if (q.v < .7 && q.air < .3) { this.y = 0; this.air = ''; this.nx = rnd(.5, 2); this.plan = 'stoi'; this.follow = false; if (this.hero && this.want === 'lot') this.want = 'stoi'; }
    }
    this.y = Math.max(0, this.y + this.vy * dt / MW); if (this.hero && q.air > .5 && q.glide < .5 && q.wp < wp0) { sfx('flap', this.air === 'gora' ? 1 : .45); if (this.air === 'gora' && this.t < 1.1) sfx('clap', 1); }
    D = this.read(); D.roll -= q.bank; D.pitch += clamp(Math.atan2(this.vy, Math.max(q.v, 2)) * .7, -.3, .45) * q.air; D.hyaw += clamp(this.turn * .15, -.4, .4) * q.air; D.tail += clamp(Math.abs(this.turn) * .12) * q.air; return D;
  }
  update(dt, last = true) {
    this.t += dt; this.sw = Math.min(1, this.sw + dt / .28); const D = this.air ? this.fly(dt) : this.ground(dt); this.blink -= dt; if (this.blink < 0) { this.blink = rnd(1.4, 4.5); this.lv = 1; } this.lv = Math.max(0, this.lv - dt * 7); D.lid = Math.max(D.lid, Math.sin(clamp(this.lv) * PI)); D.hyaw = clamp(D.hyaw, -2.6, 2.6);
    // przejście między zachowaniami: gaśnie dodatek poprzedniego, a poza z danych (kroki, trzymanie głowy) zostaje dokładna
    if (this.off && this.sw < 1) { const k = sst(0, 1, this.sw); for (const q in this.off) D[q] = this.base[q] + lerp(this.off[q], D[q] - this.base[q], k); } this.D = D;
    this.pel.position.set(this.x, this.y, this.z); this.pel.rotation.set(0, this.psi, 0); if (last) { this.apply(D); this.pel.updateMatrixWorld(true); }
  }
}
function drop1(x, y, z, vx, vy, vz, s) { const { iA, iB } = splash.geometry.attributes, k = (setSpI(spI + 1) - 1) % SPN; iA.setXYZW(k, x, y, z, TT); iB.setXYZW(k, vx, vy, vz, s); iA.needsUpdate = iB.needsUpdate = true; }
for (let i = 0; i < 5; i++) flock.push(new Pigeon(i)); const hero = flock[0];
/* kałuża do kąpieli */
{ const s = new THREE.Shape(); for (let i = 0; i <= 40; i++) { const a = i / 40 * PI * 2, r = 1.75 + .28 * Math.sin(a * 3 + 1) + .16 * Math.sin(a * 5); s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r * .8); } const m = waterMat('#2a2c2a', true); m.fragmentShader = m.fragmentShader.replace('max(-texture2D(uMap,(p+256.)/512.).r,0.)', '.42*smoothstep(0.,.45,ed)').replace('vec2 p=vW.xz;', `vec2 p=vW.xz; vec2 pq=(p-vec2(${PUD.x.toFixed(2)},${PUD.z.toFixed(2)}))*vec2(1.,-1.25); float pa=atan(pq.y,pq.x); float ed=1.-length(pq)/(1.75+.28*sin(pa*3.+1.)+.16*sin(pa*5.))+.05*(vn(p*5.)-.5);`).replace('a=max(a*smoothstep(0.,.10,dep),min(sp*sv,1.)*smoothstep(0.,.1,dep));', 'a*=smoothstep(0.,.05,ed);'); const p = new THREE.Mesh(new THREE.ShapeGeometry(s, 40).rotateX(-PI / 2), m); p.position.set(PUD.x, .014, PUD.z); p.layers.set(1); p.renderOrder = 6; scene.add(p); }
function update(dt, last = true) { TT += dt; U.uTime.value = TT; updateCrumbs(dt); for (const b of flock) b.update(dt, last); updateCity(TT, -80 + 72 * (.5 - .5 * Math.cos(TT * .055 + .9))); HEROP.copy(hero.pel.position); HEROP.y += .72 * SCL; U.uPelC.value.copy(HEROP); U.uBee.value.set(0, 99, 0); }

export { HOME, MW, NAME, TT, crumbs, flock, hero, rnd, throwCrumbs, update };
