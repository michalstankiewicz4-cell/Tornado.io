// Mikroskop w laboratorium chemicznym: pipeta Pasteura pobiera kroplę z naczynia (z powierzchni, ze środka albo z dna
// — z osadem), kropla trafia na szkiełko podstawowe (można przykryć nakrywkowym), szkiełko na stolik mikroskopu; okno
// okularu pokazuje cząstki osadów i kryształy z chemii kropli (pokrój i rozmiar z crystals.js, liczba z masy i pola
// widzenia), ruchy Browna (D = kT/6πηr), opadanie na szkiełko, krystalizację przy odparowaniu (kropla to zwykła
// mieszanina — paruje i krystalizuje jak w naczyniu), głębię ostrości obiektywu i obraz fluorescencyjny pod lampą UV.
//   createScope(C) → { step(dt, cdt), pipetteRow(v) → [elementy do panelu naczynia], open(), close(), api }
import { microscope, slide as makeSlide, pasteur, SCOPE, SLIDE } from '../../models/chem/instruments.js';
import { createField } from './scope-field.js';
import { onGestureEnd } from '../../core/gesture.js';

const DROP = 0.04e-3;   // L — kropla z pipety Pasteura (ok. 40 µl)
// obiektywy: powiększenie, apertura numeryczna (100× — immersja olejowa), głębia ostrości λ·n/NA² (µm, λ 0,55 µm)
const need = (ok, msg) => { if (!ok) throw new Error(msg); };
const OBJ = SCOPE.objectives.map(([x, na]) => ({ x, na, dof: 0.55 * (x === 100 ? 1.515 : 1) / (na * na) }));

export function createScope(C) {
  const { THREE, scene, camera, cv, TOP, T, num, el, status } = C;
  // mikroskop na lewym końcu stołu, szkiełko i pipeta obok
  const M = microscope(); M.group.position.set(-1.22, TOP, -0.06); M.group.rotation.y = 0.35; scene.add(M.group);
  const SL = makeSlide(); const slideHome = new THREE.Vector3(-1.02, TOP, 0.12); SL.position.copy(slideHome); SL.rotation.y = 0.2; scene.add(SL);
  const PIP = pasteur(); PIP.rotation.z = Math.PI / 2; PIP.position.set(-1.05, TOP + 0.008, 0.22); scene.add(PIP);
  M.group.traverse((o) => { o.userData.scopePick = true; }); SL.traverse((o) => { o.userData.scopePick = true; });
  const S = { obj: 1, focus: 0.5, lamp: 0.7, oil: false, open: false, pan: { x: 0, y: 0 } };
  const field = createField(C.SOLIDS); let view = null;   // view — wynik ostatniego kroku pola (cząstki, kryształy, pierścień, front)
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
    slide.sample.pourIn(pip.p); slide.t = 0; slide.V0 = slide.sample.V / 1000; pip = null; PIP.userData.fill(0); field.reset(); showDrop(); refreshUI();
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
    refreshUI();
  }

  /* ---------- geometria kropli ---------- */
  // promień plamki (odkryta kropla — czasza o kącie zwilżania ok. 40°; pod nakrywkowym — pół boku szkiełka), grubość
  function geom() {
    const s = slide.sample, V = s ? Math.max(s.V, 1e-12) / 1000 : 0;   // m³
    const Rm = slide.covered ? SLIDE.cover / 2 : Math.min(0.009, Math.cbrt(Math.max(V, (slide.V0 || V)) * 3 / (2 * Math.PI) / 0.35) * 1.1);   // linia zwilżania zostaje na miejscu (przypięta)
    const A = slide.covered ? SLIDE.cover * SLIDE.cover : Math.PI * Rm * Rm;
    return { A, R: Rm * 1e6, covered: slide.covered, h: Math.max(0.5, Math.min(slide.covered ? 120 : 400, V / A * 1e6)) };   // R, h — µm
  }

  /* ---------- okno okularu ---------- */
  const win = el('section', { className: 'chemScope', hidden: true });
  const cvs = el('canvas', { width: 520, height: 520, className: 'chemScopeView' }), ctx = cvs.getContext('2d');
  const info = el('p', { className: 'note chemScopeInfo' }), ctl = el('div', { className: 'chemScopeCtl' });
  const head = el('header', {}, el('b', { textContent: T('Mikroskop', 'Microscope') }), (() => { const b = el('button', { type: 'button', className: 'chemScopeX', textContent: '×' }); b.onclick = () => close(); return b; })());
  win.append(head, cvs, info, ctl); document.body.append(win);
  // przesuwanie stolika: przeciąganie obrazu (obraz w mikroskopie jest odwrócony — stolik w przeciwną stronę niż ruch obrazu)
  let drag = null;
  cvs.addEventListener('pointerdown', (e) => { drag = [e.clientX, e.clientY]; cvs.setPointerCapture(e.pointerId); });
  cvs.addEventListener('pointermove', (e) => { if (!drag) return; const r = cvs.getBoundingClientRect(), umPx = SCOPE.fieldNumber / OBJ[S.obj].x * 1e6 / (r.width - 8); S.pan.x -= (e.clientX - drag[0]) * umPx; S.pan.y -= (e.clientY - drag[1]) * umPx; drag = [e.clientX, e.clientY]; });
  onGestureEnd(cvs, () => { drag = null; });   // puszczenie, anulowanie, utrata przechwycenia
  function refreshUI() {
    if (!S.open) return;
    const objB = OBJ.map((o, i) => { const b = el('button', { type: 'button', textContent: `${o.x}×`, className: i === S.obj ? 'on' : '' }); b.onclick = () => { S.obj = i; M.setObjective(i); refreshUI(); }; return b; });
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
        B(slide.covered ? T('Zdejmij nakrywkowe', 'Remove the cover slip') : T('Przykryj nakrywkowym', 'Put on a cover slip'), () => { slide.covered = !slide.covered; field.reset(); showDrop(); refreshUI(); }, !slide.sample),
        B(slide.onStage ? T('Zdejmij ze stolika', 'Take off the stage') : T('Połóż na stoliku', 'Put on the stage'), () => setStage(!slide.onStage)),
        B(T('Umyj szkiełko', 'Wash the slide'), () => { slide.sample = null; slide.covered = false; field.reset(); showDrop(); refreshUI(); }, !slide.sample)),
    );
  }
  function open() { S.open = true; win.hidden = false; M.setObjective(S.obj); refreshUI(); }
  function close() { S.open = false; win.hidden = true; }

  // rysowanie cząstki (px — rozmiar w pikselach)
  function shape(p, px, x, y, bright, blur = 0, bright0 = false) {
    // w jasnym polu drobne, rozpraszające cząstki (kłaczki, galarety, ziarna) wyglądają ciemno — światło omija obiektyw
    const scat = p.shape === 'floc' || p.shape === 'gel' || p.shape === 'grain' || p.shape === 'blob', c = scat && !bright0 ? p.col.map((v) => v * 0.45) : p.col, fill = `rgba(${c.map((v) => Math.round(255 * v)).join(',')},`, edge = 'rgba(20,24,28,';
    ctx.save(); ctx.translate(x, y); ctx.rotate(p.rot);
    const poly = (pts, a, e) => { ctx.beginPath(); pts.forEach(([u, w], i) => (i ? ctx.lineTo(u * px, w * px) : ctx.moveTo(u * px, w * px))); ctx.closePath(); ctx.fillStyle = fill + a + ')'; ctx.fill(); ctx.lineWidth = Math.max(0.6, px * 0.06) + blur; ctx.strokeStyle = edge + (blur ? e * 0.4 : e) + ')'; ctx.stroke(); };
    let r = p.seed; const R = () => ((r = (r * 16807) % 2147483647) / 2147483647);
    const dark = (c[0] + c[1] + c[2]) / 3 < 0.35, a0 = dark ? 0.95 : bright ? 0.35 : 0.55;
    // pokrój szkieletowy i dendrytyczny (kryształy z szybkiego odparowania)
    if (p.morph === 'hopper' && (p.shape === 'cube' || p.shape === 'prism' || p.shape === 'hexplate')) {
      const n = p.shape === 'hexplate' ? 6 : 4, ring = (f) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2 + Math.PI / n; return [Math.cos(a) * 0.7 * f, Math.sin(a) * 0.7 * f * (p.shape === 'prism' ? 0.5 : 1)]; });
      for (const f of [1, 0.72, 0.46, 0.22]) poly(ring(f), f === 1 ? a0 * 0.8 : 0.08, 0.75);   // schodkowe ściany, zagłębiony środek
      ctx.restore(); return;
    }
    if (p.morph === 'dendritic') {
      ctx.strokeStyle = dark ? fill + '0.95)' : edge + '0.75)'; ctx.lineWidth = Math.max(0.7, px * 0.035);
      if (p.shape === 'needle') { for (let i = 0; i < 7; i++) { const a = (R() - 0.5) * 1.1; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * px * (0.6 + R() * 0.5), Math.sin(a) * px * (0.6 + R() * 0.5)); ctx.stroke(); } ctx.restore(); return; }   // wachlarz igieł
      const arms = p.shape === 'hexplate' ? 6 : 4, br = (x0, y0, a, l, d) => { if (d > 3 || l * px < 1.5) return; const x1 = x0 + Math.cos(a) * l, y1 = y0 + Math.sin(a) * l; ctx.beginPath(); ctx.moveTo(x0 * px, y0 * px); ctx.lineTo(x1 * px, y1 * px); ctx.stroke(); for (let t = 0.35; t < 1; t += 0.3) { const xm = x0 + (x1 - x0) * t, ym = y0 + (y1 - y0) * t; br(xm, ym, a + Math.PI / 2, l * 0.3, d + 1); br(xm, ym, a - Math.PI / 2, l * 0.3, d + 1); } };
      for (let i = 0; i < arms; i++) br(0, 0, i / arms * Math.PI * 2 + (p.shape === 'cube' ? Math.PI / 4 : 0), 0.55, 0);   // szkielet: ramiona wzdłuż przekątnych / osi z odgałęzieniami
      ctx.restore(); return;
    }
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
    if (slide.onStage && view) {
      const fov = SCOPE.fieldNumber / o.x * 1e6, umPx = fov / (2 * R0), noOil = S.obj === 3 && !S.oil, g = geom(), fz = S.focus * g.h;
      const toX = (x) => W / 2 + (x - S.pan.x) / umPx, toY = (y) => W / 2 + (y - S.pan.y) / umPx;
      // brzeg kropli (linia zwilżania) albo krawędź szkiełka nakrywkowego; za nim suche szkło
      ctx.lineWidth = Math.max(1.5, 3 * (1 - S.obj * 0.2)); ctx.strokeStyle = lam ? 'rgba(200,200,220,0.25)' : 'rgba(30,34,40,0.55)';
      if (g.covered) ctx.strokeRect(toX(-g.R), toY(-g.R), 2 * g.R / umPx, 2 * g.R / umPx); else { ctx.beginPath(); ctx.arc(toX(0), toY(0), g.R / umPx, 0, 7); ctx.stroke(); }
      if (view.front && s.V > 1e-10) { ctx.setLineDash([6, 6]); ctx.strokeStyle = lam ? 'rgba(200,200,220,0.2)' : 'rgba(40,60,80,0.35)'; ctx.beginPath(); ctx.arc(toX(0), toY(0), view.front / umPx, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
      const all = view.parts.concat(view.cryst), bins = [[], [], [], [], []];
      for (const p of all) { const x = toX(p.x), y = toY(p.y), px = p.size / umPx; if (px < 0.35 || x < -px || y < -px || x > W + px || y > W + px) continue; const b = Math.abs(p.z - fz) / o.dof; bins[b < 0.6 ? 0 : b < 1.5 ? 1 : b < 3 ? 2 : b < 6 ? 3 : 4].push([p, x, y, px]); }
      if (view.haze > 0) { ctx.fillStyle = lam ? `rgba(0,0,0,${view.haze * 0.4})` : `rgba(110,110,110,${view.haze * 0.3})`; ctx.fillRect(0, 0, W, W); }
      // nieostrość poza głębią ostrości: obraz cząstki rozmyty (większy, bledszy) — taniej niż filtr rozmycia
      bins.forEach((list, bi) => {
        if (!list.length) return; const blur = [0, 1.2, 2.8, 5, 9][bi] + (noOil ? 5 : 0);
        ctx.globalAlpha = [1, 0.8, 0.5, 0.3, 0.15][bi] * (noOil ? 0.5 : 1) * (lam ? 0.7 : 1);
        for (const [p, x, y, px] of list) shape(lam ? { ...p, col: [0.05, 0.05, 0.06] } : p, px + blur, x, y, bright > 0.6, blur);
      });
      ctx.globalAlpha = 1;
      // podziałka (pasek skali)
      const bar = [2000, 1000, 500, 200, 100, 50, 20, 10, 5, 2, 1].find((v) => v / umPx < W * 0.3) || 1;
      ctx.fillStyle = lam ? '#ddd' : '#111'; ctx.fillRect(W / 2 + R0 * 0.25, W / 2 + R0 * 0.75, bar / umPx, 3); ctx.font = '13px IBM Plex Mono, monospace'; ctx.fillText(`${bar} µm`, W / 2 + R0 * 0.25, W / 2 + R0 * 0.75 - 6);
    }
    ctx.restore();
    // winieta okularu
    const gr = ctx.createRadialGradient(W / 2, W / 2, R0 * 0.75, W / 2, W / 2, R0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.65)');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(W / 2, W / 2, R0, 0, 7); ctx.fill();
    // opis
    const g = geom(), cnt = {}; if (view) for (const p of view.parts.concat(view.cryst)) cnt[p.k] = (cnt[p.k] || 0) + 1;
    info.textContent = !slide.onStage ? T('Połóż szkiełko na stoliku.', 'Put the slide on the stage.')
      : !s ? T('Szkiełko jest puste — pobierz kroplę pipetą (panel naczynia) i upuść ją tutaj.', 'The slide is empty — take a drop with the pipette (vessel panel) and drop it here.')
      : `${o.x}× (${o.x * SCOPE.eyepiece}×) · ${T('pole', 'field')} ${num(SCOPE.fieldNumber / o.x * 1000, 2)} mm · ${T('głębia ostrości', 'depth of field')} ${num(o.dof, o.dof < 1 ? 2 : 1)} µm · ${T('warstwa', 'layer')} ${num(g.h, 0)} µm${s.V < 1e-10 ? T(' (wyschła)', ' (dried)') : ''} · ${num(s.T, 1)} °C${view && view.clusters ? ` · ${T('skupisk', 'clusters')} ${view.clusters}` : ''}${view && view.fRing > 0.02 ? ` · ${T('przy brzegu', 'at the rim')} ${Math.round(view.fRing * 100)} %` : ''}${S.obj === 3 && !S.oil ? T(' — bez olejku obraz jest nieostry i ciemny', ' — without oil the image is blurred and dim') : ''} · ${Object.keys(cnt).length ? Object.entries(cnt).map(([k, n]) => `${C.SOLIDS[k].f || k}: ${n}`).join(', ') : T('brak cząstek stałych w polu', 'no solid particles in view')} · ${T('przeciągnij — przesuwa stolik', 'drag — moves the stage')}`;
  }

  /* ---------- krok: parowanie kropli, cząstki, obraz ---------- */
  function step(dt, cdt) {
    const s = slide.sample;
    if (s && (s.V > 1e-10 || s.ice > 0)) {
      // parowanie: odkryta kropla — cała powierzchnia; pod nakrywkowym — tylko brzeg (obwód × grubość warstwy)
      // odkryta kropla paruje jak przy dyfuzji pary w powietrzu wokół płaskiej czaszy: dm/dt = 4·R·D·c_s (D pary wodnej
      // 2,5·10⁻⁵ m²/s) — przeliczone na „powierzchnię równoważną” wzoru parowania z chem.js (1,2·10⁻³ kg/(m²·s·atm))
      const g = geom(), Rm = g.R * 1e-6, cs1 = 0.018015 * 101325 / (8.314 * (s.T + 273.15));
      s.area0 = slide.covered ? 4 * SLIDE.cover * g.h * 1e-6 : 4 * Rm * 2.5e-5 * cs1 / 1.2e-3; s.area = 2 * g.A + 0.002;
      s.step(cdt, { tAir: C.ENV.T }); slide.t += cdt; field.tick(s, geom(), cdt);
      if ((slide.dropT = (slide.dropT || 0) - dt) <= 0) { slide.dropT = 0.5; showDrop(); }
    }
    if (S.open && slide.onStage) view = field.update(slide.sample, geom(), cdt, { obj: S.obj, fov: SCOPE.fieldNumber / OBJ[S.obj].x * 1e6, x: S.pan.x, y: S.pan.y });
    if (S.open) draw();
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
    // dla AI i testów (ChemApi.scope); zły argument — błąd z opisem, zanim cokolwiek się zmieni
    api: {
      suck: (v, part = 'mid') => { need(v && typeof v === 'object' && v.mix && Number.isFinite(v.mix.V), 'scope.suck: a vessel (ChemApi._v(id))'); need(['top', 'mid', 'bottom'].includes(part), 'scope.suck: part "top", "mid" or "bottom"'); suck(v, part); return !!pip; },
      drop: () => { dropOnSlide(); return !!slide.sample; }, stage: (on = true) => { setStage(!!on); return slide.onStage; },
      cover: (on = true) => { slide.covered = !!on; field.reset(); showDrop(); return slide.covered; },
      obj: (i) => { need(Number.isInteger(i) && i >= 0 && i < OBJ.length, `scope.obj: objective 0–${OBJ.length - 1}`); S.obj = i; M.setObjective(i); refreshUI(); return OBJ[i].x; },
      pan: (x, y) => { need([x, y].every((a) => Number.isFinite(a) && Math.abs(a) <= 5e4), 'scope.pan: x, y — µm within ±50 000'); S.pan.x = x; S.pan.y = y; return S.pan; },
      focus: (f) => { need(Number.isFinite(f) && f >= 0 && f <= 1, 'scope.focus: 0–1'); S.focus = f; return f; }, oil: (on) => { S.oil = !!on; return S.oil; },
      // test: czas na szkiełku bez rysowania; sec 0–3600, krok h 0,01–60 s, najwyżej 100 000 kroków
      run: (sec, h = 5) => {
        need(Number.isFinite(sec) && sec >= 0 && sec <= 3600, 'scope.run: seconds 0–3600'); need(Number.isFinite(h) && h >= 0.01 && h <= 60, 'scope.run: step 0.01–60 s');
        need(sec / h <= 1e5, 'scope.run: too many steps (sec / h over 100 000)');
        const o = S.open; S.open = false; for (let t = 0; t < sec; t += h) step(0, h); S.open = o; return slide.sample ? slide.sample.V * 1e6 : 0;
      },
      reset: () => { slide.sample = null; slide.covered = false; field.reset(); pip = null; PIP.userData.fill(0); setStage(false); showDrop(); close(); return true; },
      open, close, state: () => ({ pip: !!pip, slide: !!slide.sample, V: slide.sample ? slide.sample.V * 1e6 : 0, T: slide.sample ? slide.sample.T : null, onStage: slide.onStage, covered: slide.covered, parts: view ? view.parts.length : 0, cryst: view ? view.cryst.length : 0, clusters: view ? view.clusters : 0, fRing: view ? view.fRing : 0, front: view ? view.front : null }),
    },
  };
}
