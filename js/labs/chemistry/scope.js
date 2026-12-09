// Mikroskop w laboratorium chemicznym: pipeta Pasteura pobiera kroplę z naczynia (z powierzchni, ze środka albo z dna
// — z osadem), kropla trafia na szkiełko podstawowe (można przykryć nakrywkowym), szkiełko na stolik mikroskopu; okno
// okularu pokazuje cząstki osadów i kryształy z chemii kropli (pokrój i rozmiar z crystals.js, liczba z masy i pola
// widzenia), ruchy Browna (D = kT/6πηr), opadanie na szkiełko, krystalizację przy odparowaniu (kropla to zwykła
// mieszanina — paruje i krystalizuje jak w naczyniu), głębię ostrości obiektywu i obraz fluorescencyjny pod lampą UV.
//   createScope(C) → { step(dt, cdt), pipetteRow(v) → [elementy do panelu naczynia], open(), close(), api }
import { microscope, slide as makeSlide, pasteur, SCOPE, SLIDE } from '../../models/chem/instruments.js';
import { HABIT, brownD } from '../../behaviors/chem/crystals.js';

const DROP = 0.04e-3;   // L — kropla z pipety Pasteura (ok. 40 µl)
// obiektywy: powiększenie, apertura numeryczna (100× — immersja olejowa), głębia ostrości λ·n/NA² (µm, λ 0,55 µm)
const OBJ = SCOPE.objectives.map(([x, na]) => ({ x, na, dof: 0.55 * (x === 100 ? 1.515 : 1) / (na * na) }));
const SHAPE_V = { cube: 1, hexplate: 0.35, needle: 0.03, rhomb: 0.8, prism: 0.4, plate: 0.2, floc: 0.15, gel: 0.1, grain: 0.5, cell: 0.4, dendrite: 0.05, blob: 0.5 };

export function createScope(C) {
  const { THREE, scene, camera, cv, TOP, T, num, el, status } = C;
  // mikroskop na lewym końcu stołu, szkiełko i pipeta obok
  const M = microscope(); M.group.position.set(-1.22, TOP, -0.06); M.group.rotation.y = 0.35; scene.add(M.group);
  const SL = makeSlide(); const slideHome = new THREE.Vector3(-1.02, TOP, 0.12); SL.position.copy(slideHome); SL.rotation.y = 0.2; scene.add(SL);
  const PIP = pasteur(); PIP.rotation.z = Math.PI / 2; PIP.position.set(-1.05, TOP + 0.008, 0.22); scene.add(PIP);
  M.group.traverse((o) => { o.userData.scopePick = true; }); SL.traverse((o) => { o.userData.scopePick = true; });
  const S = { obj: 1, focus: 0.5, lamp: 0.7, oil: false, open: false };
  const slide = { sample: null, covered: false, onStage: false, t: 0 };
  let pip = null;   // { p — porcja z takeAq, from — nazwa naczynia, part }

  /* ---------- pipeta ---------- */
  function suck(v, part) {
    if (pip) return status(T('Pipeta jest pełna — najpierw upuść kroplę na szkiełko.', 'The pipette is full — drop it on the slide first.'));
    if (!v || v.reagent || v.mix.V < DROP * 1.5) return status(T('W naczyniu jest za mało cieczy na kroplę.', 'Not enough liquid in the vessel for a drop.'));
    if (v.stopper) return status(T('Najpierw zdejmij korek.', 'Take the stopper off first.'));
    const m = v.mix, f = DROP / m.V;
    // z dna: zasysa też osad (upakowanie ok. 30 % — objętość pozorna osadu); z powierzchni i ze środka: ciecz z zawiesiną
    let sed = {};
    if (part === 'bottom') {
      let vs = 0; for (const z of m.zones) for (const k in z.sed) vs += z.sed[k] * C.SOLIDS[k].M / 1000 / C.SOLIDS[k].rho / 0.3;
      const fs = vs > 0 ? Math.min(1, DROP / 1000 / Math.max(DROP / 1000, vs)) : 0;
      for (const z of m.zones) for (const k in z.sed) { const d = z.sed[k] * fs; sed[k] = (sed[k] || 0) + d; z.sed[k] -= d; }
    }
    const p = m.takeAq(DROP); if (!p) return;
    for (const k in sed) p.s[k] = (p.s[k] || 0) + sed[k];
    pip = { p, from: v.name, part }; PIP.userData.fill(0.03, [0.85, 0.9, 0.95]);
    status(T(`Pipeta: kropla (${num(DROP * 1e6, 0)} µl) ${part === 'bottom' ? 'z dna, z osadem' : part === 'top' ? 'z powierzchni' : 'ze środka'} — ${v.name}. Upuść ją na szkiełko (mikroskop).`, `Pipette: a drop (${num(DROP * 1e6, 0)} µl) ${part === 'bottom' ? 'from the bottom, with sediment' : part === 'top' ? 'from the surface' : 'from the middle'} — ${v.name}. Drop it on the slide (microscope).`));
    C.vesselUI(); refreshUI();
    void f;
  }
  function dropOnSlide() {
    if (!pip) return status(T('Pipeta jest pusta — pobierz kroplę z naczynia (panel naczynia).', 'The pipette is empty — take a drop from a vessel (vessel panel).'));
    if (!slide.sample) { slide.sample = new C.Mixture({ glassKg: 0.005, area: SLIDE.L * SLIDE.W * 2, path: 0.01 }); slide.sample.T = pip.p.T; }
    slide.sample.pourIn(pip.p); slide.t = 0; pip = null; PIP.userData.fill(0); pop = null; showDrop(); refreshUI();
  }
  function showDrop() {
    const s = slide.sample, V = s ? s.V + (s.iceV || 0) * 1000 : 0, lk = s && s.V > 1e-9 ? s.look(s.main) : null;
    SL.userData.setDrop(V > 1e-9 ? (slide.covered ? SLIDE.cover / 2 * 0.95 : Math.min(0.009, Math.cbrt(V / 1000 * 3 / (2 * Math.PI) / 0.35) * 1.1)) : (s && hasSolids(s) ? 0.004 : 0), lk ? lk.T.map((x) => 0.75 + 0.25 * x) : [0.9, 0.9, 0.9], slide.covered);
  }
  const hasSolids = (s) => s.zones.some((z) => Object.values(z.s).some((x) => x > 1e-12) || Object.values(z.sed).some((x) => x > 1e-12));
  function setStage(on) {
    slide.onStage = on;
    if (on) { const p = new THREE.Vector3(0, M.stageTop, 0.02).applyAxisAngle(new THREE.Vector3(0, 1, 0), M.group.rotation.y).add(M.group.position); SL.position.copy(p).add(new THREE.Vector3(-0.006, 0, 0)); SL.rotation.y = M.group.rotation.y + Math.PI / 2; }
    else { SL.position.copy(slideHome); SL.rotation.y = 0.2; }
    pop = null; refreshUI();
  }

  /* ---------- populacja cząstek w polu widzenia ---------- */
  let pop = null;   // { obj, fov (µm), h (µm), parts: [...], kinds: { k: { mass0, n } } }
  function geom() {
    const s = slide.sample, V = s ? Math.max(s.V, 1e-12) / 1000 : 0;   // m³
    const A = slide.covered ? SLIDE.cover * SLIDE.cover : Math.PI * Math.min(0.009, Math.cbrt(V * 3 / (2 * Math.PI) / 0.35) * 1.1) ** 2;
    return { A, h: Math.max(2, Math.min(slide.covered ? 120 : 400, V / A * 1e6)) };   // m², µm
  }
  function rebuild() {
    const s = slide.sample, o = OBJ[S.obj], fov = SCOPE.fieldNumber / o.x * 1e6, g = geom();
    const kinds = {}, parts = [];
    if (s) for (const z of s.zones) for (const src of ['s', 'sed']) for (const k in z[src]) { const n = z[src][k]; if (n > 1e-15) { const q = kinds[k] || (kinds[k] = { s: 0, sed: 0 }); q[src] += n; } }
    let rnd = 1234567 + Math.round((s ? s.V : 0) * 1e9); const R = () => ((rnd = (rnd * 16807) % 2147483647) / 2147483647);
    const out = { obj: S.obj, fov, h: g.h, parts, kinds: {}, haze: 0 };
    for (const k in kinds) {
      const D = C.SOLIDS[k], H = HABIT[k] || { shape: 'grain', size: [2, 10] }, mol = kinds[k].s + kinds[k].sed, mass = mol * D.M / 1000;   // kg
      const sz = Math.sqrt(H.size[0] * H.size[1]), vP = (SHAPE_V[H.shape] || 0.5) * sz ** 3;   // µm³
      const Ntot = mass / D.rho * 1e18 / vP, Nf = Ntot * Math.PI * (fov / 2) ** 2 / (g.A * 1e12);
      const N = Math.min(700, Math.round(Nf)); if (Nf > 700) out.haze = Math.min(0.8, out.haze + 0.15 * Math.log10(Nf / 700));
      out.kinds[k] = { mass, N, Nf };
      const fsed = kinds[k].sed / Math.max(1e-30, mol);
      for (let i = 0; i < N; i++) {
        const r = Math.sqrt(R()) * fov / 2, a = R() * Math.PI * 2, size = H.size[0] * (H.size[1] / H.size[0]) ** R();
        parts.push({ k, shape: H.shape, size, s0: size, x: Math.cos(a) * r, y: Math.sin(a) * r, z: R() < fsed ? R() * Math.min(3, size) : R() * g.h, rot: R() * Math.PI, seed: Math.floor(R() * 1e6), col: D.col, grow: !!D.sol, settle: D.settle || 0.02 });
      }
    }
    pop = out;
  }
  // kryształy rosnące przy odparowaniu (sole z rozpuszczalnością): ta sama liczba zarodków, rozmiar ∝ (masa)^(1/3)
  function updatePop(dt) {
    const s = slide.sample; if (!s) { pop = null; return; }
    if (!pop || pop.obj !== S.obj) { rebuild(); return; }
    const now = {}; for (const z of s.zones) for (const src of ['s', 'sed']) for (const k in z[src]) now[k] = (now[k] || 0) + z[src][k];
    let need = false;
    for (const k in now) { const D = C.SOLIDS[k], mass = now[k] * D.M / 1000, q = pop.kinds[k]; if (!q) { if (mass > 1e-15) need = true; continue; } if (D.sol) { const f = Math.cbrt(Math.max(0, mass) / Math.max(1e-30, q.mass)); for (const p of pop.parts) if (p.k === k) p.size = Math.min(HABIT[k] ? HABIT[k].size[1] * 3 : 500, p.s0 * f); } else if (Math.abs(mass - q.mass) / Math.max(1e-30, q.mass) > 0.3) need = true; }
    for (const k in pop.kinds) if (!(now[k] > 1e-16)) need = true;
    if (need) rebuild();
    // ruchy Browna i opadanie (prędkość opadania z tabeli osadu, m/s → µm/s, skalowana rozmiarem — Stokes ∝ d²)
    const Tc = s.T, g = geom(); pop.h = g.h;
    for (const p of pop.parts) {
      if (p.z > 0.5) { const Dm = brownD(p.size, Tc), sd = Math.sqrt(2 * Dm * dt); p.x += gauss() * sd; p.y += gauss() * sd; p.z += gauss() * sd - Math.min(50, p.settle * 1e6 * 0.002 * (p.size / 10) ** 2) * dt; if (p.z < 0) p.z = 0; if (p.z > g.h) p.z = g.h; }
    }
  }
  const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };

  /* ---------- okno okularu ---------- */
  const win = el('section', { className: 'chemScope', hidden: true });
  const cvs = el('canvas', { width: 520, height: 520, className: 'chemScopeView' }), ctx = cvs.getContext('2d');
  const info = el('p', { className: 'note chemScopeInfo' }), ctl = el('div', { className: 'chemScopeCtl' });
  const head = el('header', {}, el('b', { textContent: T('Mikroskop', 'Microscope') }), (() => { const b = el('button', { type: 'button', className: 'chemScopeX', textContent: '×' }); b.onclick = () => close(); return b; })());
  win.append(head, cvs, info, ctl); document.body.append(win);
  function refreshUI() {
    if (!S.open) return;
    const objB = OBJ.map((o, i) => { const b = el('button', { type: 'button', textContent: `${o.x}×`, className: i === S.obj ? 'on' : '' }); b.onclick = () => { S.obj = i; M.setObjective(i); pop = null; refreshUI(); }; return b; });
    const fs = el('input', { type: 'range', min: 0, max: 1, step: 0.002, value: S.focus }); fs.oninput = () => { S.focus = +fs.value; };
    const ls = el('input', { type: 'range', min: 0, max: 1, step: 0.02, value: S.lamp }); ls.oninput = () => { S.lamp = +ls.value; M.setLamp(S.lamp > 0.02); };
    const oil = el('input', { type: 'checkbox', checked: S.oil }); oil.onchange = () => { S.oil = oil.checked; };
    const B = (t, fn, dis = false) => { const b = el('button', { type: 'button', textContent: t, disabled: dis }); b.onclick = fn; return b; };
    ctl.replaceChildren(
      el('div', { className: 'btns' }, el('span', { textContent: T('Obiektyw', 'Objective') }), ...objB),
      el('div', { className: 'chemRow' }, el('span', { textContent: T('Ostrość (śruba mikro)', 'Focus (fine)') }), fs),
      el('div', { className: 'chemRow' }, el('span', { textContent: T('Oświetlenie', 'Light') }), ls, el('label', {}, oil, document.createTextNode(' ' + T('olejek immersyjny', 'immersion oil')))),
      el('div', { className: 'btns' },
        B(T('Upuść kroplę z pipety', 'Drop from the pipette'), dropOnSlide, !pip),
        B(slide.covered ? T('Zdejmij nakrywkowe', 'Remove the cover slip') : T('Przykryj nakrywkowym', 'Put on a cover slip'), () => { slide.covered = !slide.covered; pop = null; showDrop(); refreshUI(); }, !slide.sample),
        B(slide.onStage ? T('Zdejmij ze stolika', 'Take off the stage') : T('Połóż na stoliku', 'Put on the stage'), () => setStage(!slide.onStage)),
        B(T('Umyj szkiełko', 'Wash the slide'), () => { slide.sample = null; slide.covered = false; pop = null; showDrop(); refreshUI(); }, !slide.sample)),
    );
  }
  function open() { S.open = true; win.hidden = false; M.setObjective(S.obj); refreshUI(); }
  function close() { S.open = false; win.hidden = true; }

  // rysowanie cząstki (px — rozmiar w pikselach)
  function shape(p, px, x, y, bright) {
    const c = p.col, fill = `rgba(${c.map((v) => Math.round(255 * v)).join(',')},`, edge = 'rgba(20,24,28,';
    ctx.save(); ctx.translate(x, y); ctx.rotate(p.rot);
    const poly = (pts, a, e) => { ctx.beginPath(); pts.forEach(([u, w], i) => (i ? ctx.lineTo(u * px, w * px) : ctx.moveTo(u * px, w * px))); ctx.closePath(); ctx.fillStyle = fill + a + ')'; ctx.fill(); ctx.lineWidth = Math.max(0.6, px * 0.06); ctx.strokeStyle = edge + e + ')'; ctx.stroke(); };
    let r = p.seed; const R = () => ((r = (r * 16807) % 2147483647) / 2147483647);
    const dark = (c[0] + c[1] + c[2]) / 3 < 0.35, a0 = dark ? 0.95 : bright ? 0.35 : 0.55;
    switch (p.shape) {
      case 'cube': poly([[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]], a0, 0.8); ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.strokeRect(-0.3 * px, -0.3 * px, 0.6 * px, 0.6 * px); break;
      case 'hexplate': case 'plate': poly(Array.from({ length: 6 }, (_, i) => [Math.cos(i * Math.PI / 3) * 0.5 * (p.shape === 'plate' ? 1.4 : 1), Math.sin(i * Math.PI / 3) * 0.5]), dark ? 0.9 : 0.5, 0.7); break;
      case 'needle': poly([[-0.5, -0.04], [0.5, -0.03], [0.55, 0], [0.5, 0.03], [-0.5, 0.04]], a0, 0.9); break;
      case 'rhomb': poly([[-0.5, -0.32], [0.35, -0.32], [0.5, 0.32], [-0.35, 0.32]], a0, 0.8); break;
      case 'prism': poly([[-0.5, -0.18], [0.3, -0.25], [0.5, 0], [0.3, 0.25], [-0.5, 0.18], [-0.6, 0]], a0, 0.8); break;
      case 'floc': for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc((R() - 0.5) * 0.8 * px, (R() - 0.5) * 0.8 * px, (0.12 + R() * 0.15) * px, 0, 7); ctx.fillStyle = fill + (dark ? 0.9 : 0.55) + ')'; ctx.fill(); } break;
      case 'gel': { ctx.beginPath(); for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI * 2, rr = (0.35 + R() * 0.2) * px; i ? ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.fillStyle = fill + '0.35)'; ctx.fill(); ctx.strokeStyle = edge + '0.25)'; ctx.stroke(); break; }
      case 'cell': { ctx.beginPath(); ctx.ellipse(0, 0, 0.5 * px, 0.4 * px, 0, 0, 7); ctx.fillStyle = fill + '0.5)'; ctx.fill(); ctx.lineWidth = Math.max(0.8, px * 0.07); ctx.strokeStyle = edge + '0.7)'; ctx.stroke(); if (R() < 0.3) { ctx.beginPath(); ctx.ellipse(0.55 * px, 0, 0.2 * px, 0.16 * px, 0, 0, 7); ctx.fill(); ctx.stroke(); } ctx.beginPath(); ctx.arc(-0.1 * px, 0.05 * px, 0.12 * px, 0, 7); ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fill(); break; }
      case 'dendrite': { ctx.strokeStyle = fill + '0.95)'; ctx.lineWidth = Math.max(0.7, px * 0.04); const br = (x0, y0, a, l, d) => { if (d > 3 || l < 0.05) return; const x1 = x0 + Math.cos(a) * l, y1 = y0 + Math.sin(a) * l; ctx.beginPath(); ctx.moveTo(x0 * px, y0 * px); ctx.lineTo(x1 * px, y1 * px); ctx.stroke(); br(x1, y1, a + 0.6, l * 0.6, d + 1); br(x1, y1, a - 0.6, l * 0.6, d + 1); }; br(-0.5, 0, 0, 0.45, 0); break; }
      default: poly(Array.from({ length: 7 }, (_, i) => { const a = i / 7 * Math.PI * 2, rr = 0.3 + R() * 0.25; return [Math.cos(a) * rr, Math.sin(a) * rr]; }), dark ? 0.95 : 0.6, 0.6);
    }
    ctx.restore();
  }
  function draw() {
    const W = cvs.width, R0 = W / 2 - 4, s = slide.sample, o = OBJ[S.obj];
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, W);
    ctx.save(); ctx.beginPath(); ctx.arc(W / 2, W / 2, R0, 0, 7); ctx.clip();
    const lam = C.uvLam(), fl = lam && s && s.V > 1e-9 ? C.fluoOf(s, lam) : null, bright = S.lamp * (slide.onStage ? 1 : 0);
    // tło: jasne pole (światło przez kroplę) albo fluorescencja pod lampą UV (ciemne pole)
    let bg;
    if (lam) { const c = fl && fl.aq ? fl.aq.rgb.map((x) => Math.min(1, x * 2.2)) : [0, 0, 0]; bg = c.map((x) => Math.round(255 * Math.sqrt(x) * (slide.onStage ? 1 : 0))); }
    else { const lk = s && s.V > 1e-9 ? s.look(s.main) : { T: [1, 1, 1] }, tint = lk.T.map((x) => x ** 0.02); bg = tint.map((x) => Math.round(255 * Math.min(1, x * (0.25 + 0.85 * bright)))); }
    ctx.fillStyle = `rgb(${bg.join(',')})`; ctx.fillRect(0, 0, W, W);
    if (slide.onStage && pop) {
      const umPx = pop.fov / (2 * R0), noOil = S.obj === 3 && !S.oil, fz = S.focus * pop.h;
      if (pop.haze > 0) { ctx.fillStyle = `rgba(120,120,120,${pop.haze * 0.6})`; ctx.fillRect(0, 0, W, W); }
      const bins = [[], [], [], [], []];
      for (const p of pop.parts) { const b = Math.abs(p.z - fz) / o.dof; bins[b < 0.6 ? 0 : b < 1.5 ? 1 : b < 3 ? 2 : b < 6 ? 3 : 4].push(p); }
      bins.forEach((list, bi) => {
        if (!list.length) return; const blur = [0, 1.2, 2.8, 5, 9][bi] + (noOil ? 5 : 0);
        ctx.filter = blur > 0 ? `blur(${blur}px)` : 'none'; ctx.globalAlpha = [1, 0.85, 0.6, 0.4, 0.2][bi] * (noOil ? 0.5 : 1) * (lam ? 0.7 : 1);
        for (const p of list) { const px = p.size / umPx; if (px < 0.4) continue; const x = W / 2 + p.x / umPx, y = W / 2 + p.y / umPx; if (Math.hypot(x - W / 2, y - W / 2) > R0 + px) continue; shape(lam ? { ...p, col: [0.05, 0.05, 0.06] } : p, px, x, y, bright > 0.6); }
      });
      ctx.filter = 'none'; ctx.globalAlpha = 1;
      // podziałka (pasek skali)
      const bar = [1000, 500, 200, 100, 50, 20, 10, 5, 2, 1].find((v) => v / umPx < W * 0.3) || 1;
      ctx.fillStyle = lam ? '#ddd' : '#111'; ctx.fillRect(W / 2 + R0 * 0.25, W / 2 + R0 * 0.75, bar / umPx, 3); ctx.font = '13px IBM Plex Mono, monospace'; ctx.fillText(`${bar} µm`, W / 2 + R0 * 0.25, W / 2 + R0 * 0.75 - 6);
    }
    ctx.restore();
    // winieta okularu
    const gr = ctx.createRadialGradient(W / 2, W / 2, R0 * 0.75, W / 2, W / 2, R0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.65)');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(W / 2, W / 2, R0, 0, 7); ctx.fill();
    // opis
    const kinds = pop ? Object.entries(pop.kinds).filter(([, q]) => q.Nf > 0.01) : [];
    info.textContent = !slide.onStage ? T('Połóż szkiełko na stoliku.', 'Put the slide on the stage.')
      : !s ? T('Szkiełko jest puste — pobierz kroplę pipetą (panel naczynia) i upuść ją tutaj.', 'The slide is empty — take a drop with the pipette (vessel panel) and drop it here.')
      : `${o.x}× (${o.x * SCOPE.eyepiece}×) · ${T('pole', 'field')} ${num(pop ? pop.fov / 1000 : 0, 2)} mm · ${T('głębia ostrości', 'depth of field')} ${num(o.dof, o.dof < 1 ? 2 : 1)} µm · ${T('kropla', 'drop')} ${num(pop ? pop.h : 0, 0)} µm${s.V < 1e-9 ? T(' (wyschła)', ' (dried)') : ''} · ${num(s.T, 1)} °C${S.obj === 3 && !S.oil ? T(' — bez olejku obraz jest nieostry i ciemny', ' — without oil the image is blurred and dim') : ''}${kinds.length ? ' · ' + kinds.map(([k, q]) => `${C.SOLIDS[k].f || k}: ${q.Nf < 1 ? '<1' : num(q.Nf, 0)}`).join(', ') : T(' · brak cząstek stałych', ' · no solid particles')}`;
  }

  /* ---------- krok: parowanie kropli, cząstki, obraz ---------- */
  function step(dt, cdt) {
    const s = slide.sample;
    if (s && (s.V > 1e-10 || s.ice > 0)) {
      // parowanie: odkryta kropla — cała powierzchnia; pod nakrywkowym — tylko brzeg (obwód × grubość warstwy)
      const g = geom(); s.area0 = slide.covered ? 4 * SLIDE.cover * g.h * 1e-6 : g.A; s.area = 2 * g.A + 0.002;
      s.step(cdt, { tAir: C.ENV.T }); slide.t += cdt;
      if ((slide.dropT = (slide.dropT || 0) - dt) <= 0) { slide.dropT = 0.5; showDrop(); }
    }
    if (S.open) { updatePop(cdt); draw(); }
  }

  // klik w mikroskop albo szkiełko otwiera okno okularu
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); let down = null;
  cv.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; });
  cv.addEventListener('pointerup', (e) => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5 || e.button !== 0) return; down = null;
    const r = cv.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects([M.group, SL, PIP], true)[0]; if (hit) open();
  });

  // przyciski pipety w panelu naczynia
  function pipetteRow(v) {
    const B = (t, part) => { const b = el('button', { type: 'button', textContent: t, disabled: !!pip }); b.onclick = () => suck(v, part); return b; };
    return [el('h3', { className: 'chemH', textContent: T('Pipeta → mikroskop', 'Pipette → microscope') }),
      el('div', { className: 'btns' }, B(T('Kropla z powierzchni', 'Drop from the surface'), 'top'), B(T('Ze środka', 'From the middle'), 'mid'), B(T('Z dna (z osadem)', 'From the bottom (with sediment)'), 'bottom'),
        (() => { const b = el('button', { type: 'button', textContent: T('Mikroskop…', 'Microscope…') }); b.onclick = () => open(); return b; })()),
      ...(pip ? [el('p', { className: 'note', textContent: T(`W pipecie: kropla z „${pip.from}”.`, `In the pipette: a drop from “${pip.from}”.`) })] : [])];
  }
  return {
    step, pipetteRow, open, close, group: M.group,
    api: {
      suck: (v, part = 'mid') => { suck(v, part); return !!pip; }, drop: () => { dropOnSlide(); return !!slide.sample; }, stage: (on = true) => { setStage(on); return slide.onStage; },
      cover: (on = true) => { slide.covered = on; pop = null; showDrop(); return on; }, obj: (i) => { S.obj = i; M.setObjective(i); pop = null; refreshUI(); return OBJ[i].x; }, focus: (f) => { S.focus = f; return f; }, oil: (on) => { S.oil = on; return on; },
      reset: () => { slide.sample = null; slide.covered = false; pip = null; PIP.userData.fill(0); setStage(false); showDrop(); close(); return true; },
      open, close, state: () => ({ pip: !!pip, slide: !!slide.sample, V: slide.sample ? slide.sample.V * 1e6 : 0, T: slide.sample ? slide.sample.T : null, onStage: slide.onStage, covered: slide.covered, kinds: pop ? pop.kinds : null, parts: pop ? pop.parts.length : 0 }),
    },
  };
}
