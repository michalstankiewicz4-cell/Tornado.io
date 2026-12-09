// Szkło laboratoryjne (ChemKit): zlewki z dzióbkiem (100, 250, 600 ml), kolby stożkowe Erlenmeyera (250, 500 ml),
// cylinder miarowy (menzurka) 100 ml na sześciokątnej stopce, probówka 16 × 160 mm, butelki na odczynniki
// (szkło bezbarwne i oranżowe, korek), butelka-wkraplacz z pipetą, słoiki (250 i 100 ml), grubościenna butelka 30 ml (rtęć). Wymiary jak w katalogach szkła borokrzemowego
// 3.3; ścianka 1,2–1,8 mm. Bryła to obrót przekroju ścianki (wewnątrz, krawędź z zaokrągleniem, na zewnątrz), dzióbek —
// wygięcie krawędzi w stronę +x (tam naczynie się przechyla przy przelewaniu). Podziałka z białej emalii (kreski
// i liczby na wysokości wyliczonej z objętości wnętrza), napis producenta.
// glassware(id) → { group, id, def, inner (przekrój wnętrza [[y, r]…] od dna wnętrza), H (wysokość wnętrza), rim (r, y),
//   spout (punkt wylewu, lokalnie), y0 (dno wnętrza nad podstawą), glassKg, volAt(y), yAt(V), cap (ml) }
import * as THREE from '../../../vendor/three/three.module.js';

export const GLASS = {
  beaker100: { kind: 'beaker', cap: 100, name: 'Zlewka 100 ml', nameEn: 'Beaker 100 ml', D: 0.050, H: 0.070, t: 0.0012, grad: [20, 100, 20] },
  beaker250: { kind: 'beaker', cap: 250, name: 'Zlewka 250 ml', nameEn: 'Beaker 250 ml', D: 0.070, H: 0.095, t: 0.0014, grad: [50, 250, 25] },
  beaker600: { kind: 'beaker', cap: 600, name: 'Zlewka 600 ml', nameEn: 'Beaker 600 ml', D: 0.090, H: 0.125, t: 0.0016, grad: [100, 600, 50] },
  flask250: { kind: 'flask', cap: 250, name: 'Kolba stożkowa 250 ml', nameEn: 'Erlenmeyer flask 250 ml', D: 0.085, H: 0.145, neck: 0.034, neckH: 0.032, t: 0.0014, grad: [50, 250, 25] },
  flask500: { kind: 'flask', cap: 500, name: 'Kolba stożkowa 500 ml', nameEn: 'Erlenmeyer flask 500 ml', D: 0.105, H: 0.180, neck: 0.042, neckH: 0.036, t: 0.0016, grad: [100, 500, 50] },
  cylinder100: { kind: 'cylinder', cap: 100, name: 'Cylinder miarowy (menzurka) 100 ml', nameEn: 'Measuring cylinder 100 ml', D: 0.0298, H: 0.215, t: 0.0012, grad: [1, 100, 1], fine: true },
  rbf250: { kind: 'round', cap: 250, name: 'Kolba okrągłodenna 250 ml (szlif NS 29)', nameEn: 'Round-bottom flask 250 ml (NS 29 joint)', D: 0.085, H: 0.125, neck: 0.032, neckH: 0.04, t: 0.0016, grad: null },
  funnel: { kind: 'funnel', cap: 150, name: 'Lejek Ø 100 mm z sączkiem', nameEn: 'Funnel Ø 100 mm with filter paper', D: 0.1, H: 0.157, t: 0.0015, grad: null },
  burette: { kind: 'burette', cap: 50, name: 'Biureta 50 ml', nameEn: 'Burette 50 ml', D: 0.0145, H: 0.62, t: 0.0015, grad: [1, 50, 0.1] },
  // rozdzielacz gruszkowy: stożkowe dno przechodzi w kurek (jak w biurecie), szyjka na korek szlifowany
  sep250: { kind: 'sep', cap: 250, name: 'Rozdzielacz gruszkowy 250 ml', nameEn: 'Separatory funnel 250 ml', D: 0.082, H: 0.19, neck: 0.024, neckH: 0.022, t: 0.0016, grad: null },
  tube: { kind: 'tube', cap: 20, name: 'Probówka 16 × 160 mm', nameEn: 'Test tube 16 × 160 mm', D: 0.016, H: 0.16, t: 0.0008, grad: null },
  bottle: { kind: 'bottle', cap: 250, name: 'Butelka na odczynniki 250 ml', nameEn: 'Reagent bottle 250 ml', D: 0.068, H: 0.135, neck: 0.026, neckH: 0.022, t: 0.002, grad: null },
  dropper: { kind: 'dropper', cap: 50, name: 'Butelka-wkraplacz 50 ml', nameEn: 'Dropper bottle 50 ml', D: 0.040, H: 0.078, neck: 0.018, neckH: 0.014, t: 0.0016, grad: null },
  jarS: { kind: 'jar', cap: 100, name: 'Słoik 100 ml', nameEn: 'Jar 100 ml', D: 0.052, H: 0.07, neck: 0.044, neckH: 0.01, t: 0.0018, grad: null },
  vial: { kind: 'jar', cap: 30, name: 'Butelka grubościenna 30 ml', nameEn: 'Thick-walled bottle 30 ml', D: 0.036, H: 0.052, neck: 0.022, neckH: 0.012, t: 0.003, grad: null },
  jar: { kind: 'jar', cap: 250, name: 'Słoik', nameEn: 'Jar', D: 0.072, H: 0.085, neck: 0.062, neckH: 0.012, t: 0.002, grad: null },
};

/* ---------------- materiały ---------------- */
// szkło: odbicia dodawane w całości, tło przyciemniane tylko o krycie (mieszanie ONE, 1 − α); krycie rośnie przy krawędziach
// (Fresnel) — cienka ścianka jest prawie niewidoczna na wprost, a jasna i wyraźna na obrysie
function fresnelGlass(m, base = 0.05, edge = 0.6, back = false) {
  m.blending = THREE.CustomBlending; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.blendEquation = THREE.AddEquation;
  const k = back ? 0.45 : 1;   // tylne ścianki widziane przez przednie — słabsze odbicia
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float glNy;').replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nglNy = objectNormal.y;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float glNy;').replace('#include <opaque_fragment>', `
      float glFr = pow(1.0 - clamp(abs(dot(normalize(vViewPosition), normal)), 0.0, 1.0), 2.2);
      // dno: zwykle pod cieczą albo na blacie — prawie nie odbija (woda i szkło mają podobny współczynnik załamania)
      float glFlat = smoothstep(0.8, 0.97, abs(glNy));
      glFr *= mix(1.0, 0.18, glFlat);
      diffuseColor.a = clamp((${base.toFixed(3)} + glFr * ${edge.toFixed(3)}) * ${k.toFixed(2)}, 0.0, 0.97);
      outgoingLight *= (0.55 + glFr * 1.2) * mix(1.0, 0.35, glFlat) * ${k.toFixed(2)};
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `glass${base}${edge}${back}`;
  return m;
}
const MAT = {};
export const isGlassMat = (m) => Object.values(MAT).includes(m);   // wspólny materiał szkła (instancje w laboratorium)
export function glassMat(kind = 'clear', side = THREE.FrontSide) {
  const key = kind + side; if (MAT[key]) return MAT[key];
  const amber = kind === 'amber';
  const m = new THREE.MeshPhysicalMaterial({ color: amber ? 0x5a2a06 : 0x0b0f0e, roughness: 0.02, metalness: 0, ior: 1.47, specularIntensity: 1, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.8, transparent: true, depthWrite: false, side });
  fresnelGlass(m, amber ? 0.62 : 0.035, amber ? 0.3 : 0.62, side === THREE.BackSide);
  return (MAT[key] = m);
}
const std = (o) => new THREE.MeshStandardMaterial(o);
const ENAMEL = () => MAT.enamel || (MAT.enamel = null);
void ENAMEL;

/* ---------------- przekroje ---------------- */
// łamana z zaokrągleniami: pts [[r, y, promień zaokrąglenia]…]
function rounded(pts, steps = 6) {
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const [r, y, f] = pts[i];
    if (!f || i === 0 || i === pts.length - 1) { out.push([r, y]); continue; }
    const p = new THREE.Vector2(r, y), a = new THREE.Vector2(...pts[i - 1]).sub(p), b = new THREE.Vector2(...pts[i + 1]).sub(p);
    const la = a.length(), lb = b.length(); a.normalize(); b.normalize();
    const ang = Math.acos(Math.max(-1, Math.min(1, a.dot(b)))), d = Math.min(f / Math.tan(ang / 2), la * 0.49, lb * 0.49);
    const A = p.clone().addScaledVector(a, d), B = p.clone().addScaledVector(b, d);
    for (let k = 0; k <= steps; k++) { const t = k / steps, q = A.clone().multiplyScalar((1 - t) ** 2).addScaledVector(p, 2 * t * (1 - t)).addScaledVector(B, t * t); out.push([q.x, q.y]); }
  }
  return out;
}
// przekrój wnętrza (r od osi, y od dna wnętrza) według rodzaju naczynia
function innerOf(d) {
  const R = d.D / 2 - d.t, H = d.H - d.t;
  if (d.kind === 'beaker' || d.kind === 'cylinder') return rounded([[0, 0], [R, 0, 0.004], [R, H]]);
  if (d.kind === 'burette') return [[0, 0], [0.0007, 0], [R, 0.025], [R, H]];
  if (d.kind === 'round') {   // kula i szyjka
    const rn = d.neck / 2 - d.t, Rs = d.D / 2 - d.t, pn = Math.acos(rn / Rs), out = [];
    for (let k = 0; k <= 18; k++) { const a = -Math.PI / 2 + (Math.PI / 2 + pn) * k / 18; out.push([Rs * Math.cos(a), Rs + Rs * Math.sin(a)]); }
    const yn = out[out.length - 1][1]; out.push([rn, yn + d.neckH]); return out;
  }
  if (d.kind === 'sep') { const rn = d.neck / 2 - d.t; return rounded([[0, 0], [0.0018, 0], [0.0032, 0.004, 0.002], [R, 0.1, 0.03], [rn, H - d.neckH, 0.014], [rn, H]]); }
  if (d.kind === 'funnel') { const rs = 0.0025, ys = 0.075; return [[0, 0], [rs, 0], [rs, ys], [R, ys + (R - rs) * Math.sqrt(3)]]; }   // nóżka i stożek 60°   // stożek do kurka i rura kalibrowana
  if (d.kind === 'tube') { const out = []; for (let k = 0; k <= 10; k++) { const a = (k / 10) * Math.PI / 2; out.push([R * Math.sin(a), R - R * Math.cos(a)]); } out.push([R, H]); return out; }
  const rn = d.neck / 2 - d.t, hn = H - d.neckH;
  if (d.kind === 'flask') return rounded([[0, 0], [R, 0, 0.008], [R * 0.97, 0.012, 0.01], [rn, hn, 0.012], [rn, H]]);
  if (d.kind === 'jar') return rounded([[0, 0], [R, 0, 0.006], [R, H - d.neckH, 0.006], [rn, H - d.neckH * 0.5, 0.003], [rn, H]], 4);
  // butelki: walec, bark, szyjka
  const sh = H - d.neckH - (R - rn) * 0.9;
  return rounded([[0, 0], [R, 0, 0.005], [R, sh, 0.012], [rn, H - d.neckH, 0.006], [rn, H]], 4);   // narożniki po 4 odcinki (półki)
}

const rAt = (inner, y) => { if (y <= inner[0][1]) return inner[0][0]; for (let i = 1; i < inner.length; i++) if (y <= inner[i][1]) { const [r0, y0] = inner[i - 1], [r1, y1] = inner[i]; return y1 > y0 ? r0 + (r1 - r0) * (y - y0) / (y1 - y0) : r1; } return inner[inner.length - 1][0]; };
// tablica objętości: V(y) całkowana warstwami (m³)
function volTable(inner, H, n = 400) { const ys = [], vs = []; let v = 0; for (let i = 0; i <= n; i++) { const y = H * i / n; if (i) { const ym = y - H / n / 2, r = rAt(inner, ym); v += Math.PI * r * r * H / n; } ys.push(y); vs.push(v); } return { ys, vs }; }

/* ---------------- podziałka i napisy (biała emalia na zewnątrz) ---------------- */
function gradDecal(d, inner, y0, tab, outerR) {
  if (d.kind === 'burette') return buretteDecal(d, y0, tab, outerR);
  const W = 512, Hc = 1024, c = document.createElement('canvas'); c.width = W; c.height = Hc; const g = c.getContext('2d');
  const yTop = d.H * 0.96, yBot = y0 + 0.002, toV = (y) => (y - yBot) / (yTop - yBot);
  const yOfV = (Vml) => { const V = Vml * 1e-6; for (let i = 1; i < tab.vs.length; i++) if (tab.vs[i] >= V) { const t = (V - tab.vs[i - 1]) / (tab.vs[i] - tab.vs[i - 1]); return y0 + tab.ys[i - 1] + (tab.ys[i] - tab.ys[i - 1]) * t; } return null; };
  g.fillStyle = '#fff'; g.strokeStyle = '#fff';
  const [step, max, sub] = d.grad, x0 = W * 0.42;
  const mmPx = Hc / (yTop - yBot) / 1000;   // pikseli na mm wysokości
  for (let v = sub; v <= max + 1e-6; v += sub) {
    const y = yOfV(v); if (y === null || y > yTop) continue; const py = Hc * (1 - toV(y));
    const major = Math.abs(v / step - Math.round(v / step)) < 1e-6, mid = d.fine && v % 5 === 0;
    const len = (major ? 9 : mid ? 6 : 3.5) * mmPx * (d.fine ? 0.8 : 1);
    g.lineWidth = Math.max(1.5, 0.35 * mmPx); g.beginPath(); g.moveTo(x0, py); g.lineTo(x0 + len, py); g.stroke();
    if (major && (!d.fine || v % 10 === 0)) { g.font = `600 ${Math.round(3.2 * mmPx)}px "Space Grotesk", sans-serif`; g.textBaseline = 'middle'; g.fillText(String(v), x0 + len + 1.2 * mmPx, py); }
  }
  // napis: pojemność i szkło
  g.font = `600 ${Math.round(3.6 * mmPx)}px "Space Grotesk", sans-serif`; g.textAlign = 'center';
  const ty = Hc * (1 - toV(y0 + (d.kind === 'cylinder' ? 0.19 : d.H * 0.86)));
  if (d.kind !== 'cylinder') g.fillText(`${d.cap} ml`, W * 0.2, Hc * 0.08 + 0 * ty);
  else g.fillText('100 : 1 ml', W * 0.2, Math.max(Hc * 0.04, ty));
  g.font = `500 ${Math.round(2.4 * mmPx)}px "Space Grotesk", sans-serif`; g.fillText('BORO 3.3', W * 0.2, Hc * (d.kind === 'cylinder' ? 0.12 : 0.15)); g.fillText(d.kind === 'cylinder' ? 'In 20 °C  B' : 'approx.', W * 0.2, Hc * (d.kind === 'cylinder' ? 0.155 : 0.2));
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  // pas łuku od −35° do +35° wokół +z (przód), na promieniu zewnętrznym + 0,1 mm
  const nu = 24, nv = 48, pos = [], uv = [], idx = [], a0 = -0.62, a1 = 0.62;
  for (let j = 0; j <= nv; j++) { const y = yBot + (yTop - yBot) * j / nv, r = outerR(y) + 0.00012; for (let i = 0; i <= nu; i++) { const a = a0 + (a1 - a0) * i / nu; pos.push(r * Math.sin(a), y, r * Math.cos(a)); uv.push(i / nu, j / nv); } }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ map: tex, color: 0xffffff, roughness: 0.45, transparent: true, alphaTest: 0.3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  m.alphaMap = tex; const mesh = new THREE.Mesh(geo, m); mesh.renderOrder = 12; mesh.userData.doctorOk = ['clash', 'seethrough']; return mesh;
}

// biureta: 0 na górze, 50 ml na dole, kreski co 0,1 ml, liczby co 1 ml (odczyt od góry — ile wypłynęło)
const yOfVol = (tab, y0, V) => { for (let i = 1; i < tab.vs.length; i++) if (tab.vs[i] >= V) { const t = (V - tab.vs[i - 1]) / (tab.vs[i] - tab.vs[i - 1]); return y0 + tab.ys[i - 1] + (tab.ys[i] - tab.ys[i - 1]) * t; } return null; };
export function buretteZero(g) { const Vd = g.volAt(0.03); return { Vd, y50: yOfVol(g.tab, g.y0, Vd), y0: yOfVol(g.tab, g.y0, Vd + 50e-6) }; }
function buretteDecal(d, y0, tab, outerR) {
  const Vd = (() => { for (let i = 1; i < tab.ys.length; i++) if (tab.ys[i] >= 0.03) return tab.vs[i]; return 0; })();
  const yA = yOfVol(tab, y0, Vd) - 0.006, yB = yOfVol(tab, y0, Vd + 50e-6) + 0.03, W = 256, Hc = 4096, c = document.createElement('canvas'); c.width = W; c.height = Hc; const g = c.getContext('2d');
  const py = (y) => Hc * (1 - (y - yA) / (yB - yA)), mmPx = Hc / (yB - yA) / 1000;
  g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.font = `600 ${Math.round(3.4 * mmPx)}px "Space Grotesk", sans-serif`; g.textBaseline = 'middle';
  for (let i = 0; i <= 500; i++) {
    const r = i / 10, y = yOfVol(tab, y0, Vd + (50 - r) * 1e-6), p = py(y), major = i % 10 === 0, half = i % 5 === 0;
    g.lineWidth = Math.max(1.2, 0.25 * mmPx); g.beginPath(); g.moveTo(W * 0.3, p); g.lineTo(W * 0.3 + (major ? 7 : half ? 5 : 3) * mmPx, p); g.stroke();
    if (major) g.fillText(String(r), W * 0.3 + 8.5 * mmPx, p);
  }
  g.font = `500 ${Math.round(2.6 * mmPx)}px "Space Grotesk", sans-serif`; g.fillText('50 ml : 0,1', W * 0.05, py(yB - 0.012)); g.fillText('Ex 20 °C  ± 0,05', W * 0.05, py(yB - 0.02));
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const nu = 12, nv = 96, pos = [], uv = [], idx = [], a0 = -0.9, a1 = 0.9;
  for (let j = 0; j <= nv; j++) { const y = yA + (yB - yA) * j / nv, r = outerR(y) + 0.0001; for (let i = 0; i <= nu; i++) { const a = a0 + (a1 - a0) * i / nu; pos.push(r * Math.sin(a), y, r * Math.cos(a)); uv.push(i / nu, j / nv); } }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ map: tex, alphaMap: tex, roughness: 0.45, transparent: true, alphaTest: 0.3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const mesh = new THREE.Mesh(geo, m); mesh.renderOrder = 12; mesh.userData.doctorOk = ['clash', 'seethrough']; return mesh;
}

/* ---------------- bryła ---------------- */
export function glassware(id, { amber = false } = {}) {
  const d = GLASS[id]; if (!d) throw new Error('glassware: ' + id);
  const group = new THREE.Group(); group.name = d.name;
  const base = d.kind === 'cylinder' ? 0.012 : 0;   // cylinder stoi na stopce
  const t = d.t, y0 = base + t;   // dno wnętrza nad podstawą (dno tej samej grubości co ścianka)
  const inner = innerOf(d), H = inner[inner.length - 1][1];
  // ścianka: wnętrze od osi w górę, zaokrąglona krawędź, zewnątrz w dół — zewnętrzny przekrój to wewnętrzny przesunięty
  // o grubość wzdłuż normalnej (N = (Ty, −Tx) wskazuje na zewnątrz)
  const prof = [], n = inner.length, N = inner.map((p, i) => { const a = inner[Math.max(0, i - 1)], c = inner[Math.min(n - 1, i + 1)], tx = c[0] - a[0], ty = c[1] - a[1], l = Math.hypot(tx, ty) || 1; return [ty / l, -tx / l]; });
  for (const [r, y] of inner) prof.push(new THREE.Vector2(Math.max(r, 1e-5), y0 + y));
  const rr = inner[n - 1][0], yr = y0 + H, lip = d.kind === 'flask' ? 0.0016 : d.kind === 'tube' ? 0.0004 : 0.0009;
  for (let k = 1; k < 8; k++) { const a = Math.PI * k / 8, c = rr + t / 2; prof.push(new THREE.Vector2(c - Math.cos(a) * (t / 2 + lip * 0.3), yr + Math.sin(a) * (t / 2 + lip * 0.5))); }
  for (let i = n - 1; i >= 0; i--) { const [r, y] = inner[i], [nx, ny] = N[i]; prof.push(new THREE.Vector2(Math.max(1e-5, r + nx * t), y0 + y + ny * t)); }
  prof[prof.length - 1].x = 1e-5;
  const outerR = (y) => rAt(inner, y - y0) + t;
  // przekrój od osi na zewnątrz w dół, potem wnętrzem w górę: tak obrócony daje ścianki zwrócone na zewnątrz szkła
  // (tylna warstwa — dalsze ścianki, przednia — bliższe)
  // butelki, wkraplacze i słoiki (ok. 60 na półkach i w szafie) — 40 kolumn zamiast 72 (wydajność; gładkie normalne)
  const shelf = d.kind === 'bottle' || d.kind === 'dropper' || d.kind === 'jar';
  const lathe = new THREE.LatheGeometry(prof.reverse(), shelf ? 40 : 72);
  // dzióbek: krawędź zlewki i cylindra wygięta na zewnątrz w stronę +x (φ = 90°) i lekko w dół
  if (d.spoutBend !== false && (d.kind === 'beaker' || d.kind === 'cylinder')) {
    const p = lathe.attributes.position, sw = 0.5;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), phi = Math.atan2(x, z), dphi = Math.abs(((phi - Math.PI / 2 + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI);
      const w = Math.max(0, 1 - dphi / sw) ** 2, rise = Math.max(0, (y - (yr - 0.012)) / 0.012); if (w <= 0 || rise <= 0) continue;
      const r = Math.hypot(x, z), k = 1 + w * rise * rise * (d.kind === 'cylinder' ? 0.28 : 0.13);
      p.setXYZ(i, x * k, y - w * rise * rise * 0.0015, z * (1 + (k - 1) * 0.3)); void r;
    }
    lathe.computeVertexNormals();
  }
  const kind = amber ? 'amber' : 'clear';
  const back = new THREE.Mesh(lathe, glassMat(kind, THREE.BackSide)), front = new THREE.Mesh(lathe, glassMat(kind, THREE.FrontSide));
  back.renderOrder = 10; front.renderOrder = 14; back.userData.doctorOk = front.userData.doctorOk = ['clash', 'seethrough', 'zfight'];   // tylne i przednie ścianki to ta sama bryła (dwa przebiegi rysowania)
  front.userData.pickGlass = back.userData.pickGlass = true;
  group.add(back, front);
  // stopka cylindra: sześciokąt ze szkła
  if (d.kind === 'cylinder') {
    const sh = new THREE.Shape(); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + Math.PI / 6, r = 0.036; k ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    const fg = new THREE.ExtrudeGeometry(sh, { depth: base - 0.002, bevelEnabled: true, bevelThickness: 0.001, bevelSize: 0.0015, bevelSegments: 2, curveSegments: 1 }).rotateX(-Math.PI / 2).translate(0, 0.001, 0);
    const fb = new THREE.Mesh(fg, glassMat('clear', THREE.BackSide)), ff = new THREE.Mesh(fg, glassMat('clear', THREE.FrontSide)); fb.renderOrder = 10; ff.renderOrder = 14; fb.userData.doctorOk = ff.userData.doctorOk = ['clash', 'seethrough', 'zfight']; group.add(fb, ff);
  }
  const tab = volTable(inner, H);
  if (d.grad) group.add(gradDecal(d, inner, y0, tab, outerR));
  // masa szkła: objętość bryły (różnica przekrojów) × 2230 kg/m³
  let vg = 0; { const n = 120; for (let i = 0; i < n; i++) { const y = H * (i + 0.5) / n, r = rAt(inner, y); vg += Math.PI * ((r + t) ** 2 - r * r) * H / n; } vg += Math.PI * (inner[1] ? inner[1][0] + t : d.D / 2) ** 2 * (y0 - base); }
  const glassKg = vg * 2230 + (d.kind === 'cylinder' ? 0.045 : 0);
  const volAt = (y) => { if (y <= 0) return 0; for (let i = 1; i < tab.ys.length; i++) if (tab.ys[i] >= y) { const f = (y - tab.ys[i - 1]) / (tab.ys[i] - tab.ys[i - 1]); return tab.vs[i - 1] + (tab.vs[i] - tab.vs[i - 1]) * f; } return tab.vs[tab.vs.length - 1]; };
  const yAt = (V) => { if (V <= 0) return 0; for (let i = 1; i < tab.vs.length; i++) if (tab.vs[i] >= V) { const f = (V - tab.vs[i - 1]) / (tab.vs[i] - tab.vs[i - 1]); return tab.ys[i - 1] + (tab.ys[i] - tab.ys[i - 1]) * f; } return H; };
  const rimR = rr + t / 2, spout = new THREE.Vector3((d.kind === 'beaker' ? rimR * 1.1 : d.kind === 'cylinder' ? rimR * 1.25 : rimR), yr + t * 0.3, 0);
  if (d.kind === 'funnel') group.userData.stemTip = new THREE.Vector3(0, 0, 0);
  const out = { group, id, def: d, liqSeg: shelf ? 32 : 0, tab, inner, H, y0, base, rim: { r: rimR, y: yr }, spout, glassKg, volAt, yAt, cap: d.cap, outerR, volMax: tab.vs[tab.vs.length - 1], rAt: (y) => rAt(inner, y) };
  group.userData.glass = out;
  return out;
}

/* ---------------- zamknięcia butelek ---------------- */
// korek szlifowany (szkło) albo nakrętka z tworzywa; wkraplacz: nakrętka z gumową gruszką i pipetą
export function stopper(g, kind = 'glass') {
  const { rim } = g, grp = new THREE.Group();
  if (kind === 'dropper') {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(rim.r + 0.003, rim.r + 0.003, 0.014, 32), std({ color: 0x1a1c1e, roughness: 0.55 })); cap.position.y = 0.007;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.009, 24, 16).scale(1, 1.5, 1), std({ color: 0x6b3a24, roughness: 0.6 })); bulb.position.y = 0.026;
    const pip = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0012, 0.06, 16), glassMat('clear')); pip.position.y = -0.03; pip.renderOrder = 14;
    grp.add(cap, bulb, pip);
  } else if (kind === 'cap') {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(rim.r + 0.004, rim.r + 0.004, 0.018, 40, 1), std({ color: 0x1f4e9a, roughness: 0.5 })); cap.position.y = 0.009; grp.add(cap);
  } else {
    const pts = [new THREE.Vector2(1e-4, -0.016), new THREE.Vector2(rim.r * 0.86, -0.016), new THREE.Vector2(rim.r * 1.02, 0.001), new THREE.Vector2(rim.r * 1.25, 0.004), new THREE.Vector2(rim.r * 1.25, 0.009), new THREE.Vector2(rim.r * 0.5, 0.012), new THREE.Vector2(rim.r * 0.55, 0.02), new THREE.Vector2(rim.r * 1.1, 0.024), new THREE.Vector2(rim.r * 1.1, 0.03), new THREE.Vector2(1e-4, 0.031)];
    const geo = new THREE.LatheGeometry(pts, 40), b = new THREE.Mesh(geo, glassMat('clear', THREE.BackSide)), f = new THREE.Mesh(geo, glassMat('clear', THREE.FrontSide)); b.renderOrder = 10; f.renderOrder = 14; grp.add(b, f);
  }
  grp.position.y = rim.y; grp.traverse((o) => { if (o.isMesh) o.userData.doctorOk = ['clash', 'seethrough', 'zfight']; });   // korek szklany: dwa przebiegi tej samej bryły
  return grp;
}

// szkiełko zegarkowe: wycinek sfery (szkło 1,5 mm), wypukłością w dół — średnica d, ugięcie 8 % średnicy; leży na brzegu
// naczynia (y = 0 — krawędź); kg — masa ze szkła (2500 kg/m³)
export const WATCH = { t: 0.0015, sag: 0.08 };
export function watchGlass(d) {
  const R = d / 2, sag = d * WATCH.sag, t = WATCH.t, n = 10, pts = [];
  for (let i = 0; i <= n; i++) { const r = R * i / n; pts.push(new THREE.Vector2(Math.max(1e-4, r), -sag * (1 - (r / R) ** 2))); }
  for (let i = n; i >= 0; i--) { const r = R * i / n; pts.push(new THREE.Vector2(Math.max(1e-4, r), -sag * (1 - (r / R) ** 2) + t)); }
  const geo = new THREE.LatheGeometry(pts, 48), grp = new THREE.Group();
  const b = new THREE.Mesh(geo, glassMat('clear', THREE.BackSide)), f = new THREE.Mesh(geo, glassMat('clear', THREE.FrontSide)); b.renderOrder = 10; f.renderOrder = 14; grp.add(b, f);
  grp.traverse((o) => { if (o.isMesh) o.userData.doctorOk = ['clash', 'seethrough', 'zfight']; });
  grp.userData.kg = Math.PI * R * R * t * 2500; grp.userData.sag = sag;
  return grp;
}

/* ---------------- etykieta odczynnika ---------------- */
const HAZ = { corr: 'Żrący', ox: 'Utleniający', tox: 'Toksyczny', env: 'Szkodliwy dla środowiska', flam: 'Łatwopalny', water: 'Z wodą: gaz palny' };
export function labelTex({ title, formula, sub, hazard, band = '#2d5ea8' }) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 320; const g = c.getContext('2d');
  g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, 512, 320); g.fillStyle = band; g.fillRect(0, 0, 512, 46);
  g.fillStyle = '#fff'; g.font = '600 26px "Space Grotesk", sans-serif'; g.fillText('ODCZYNNIK CZ.D.A.', 18, 32);
  g.fillStyle = '#1b1e22'; g.font = '700 74px "Space Grotesk", sans-serif'; g.fillText(formula, 18, 130);
  g.font = '500 28px "Space Grotesk", sans-serif'; const words = String(title).split(' '); let line = '', y = 178;
  for (const w of words) { if (g.measureText(line + w).width > (hazard ? 340 : 470)) { g.fillText(line, 18, y); line = ''; y += 34; } line += w + ' '; } g.fillText(line, 18, y);
  if (sub) { g.font = '400 22px "IBM Plex Mono", monospace'; g.fillStyle = '#545a60'; g.fillText(sub, 18, 296); }
  if (hazard) { // piktogram GHS: czerwony romb z symbolem
    g.save(); g.translate(428, 210); g.rotate(Math.PI / 4); g.fillStyle = '#fff'; g.strokeStyle = '#d0141c'; g.lineWidth = 9; g.fillRect(-50, -50, 100, 100); g.strokeRect(-50, -50, 100, 100); g.restore();
    g.fillStyle = '#111'; g.font = '700 54px "Space Grotesk", sans-serif'; g.textAlign = 'center'; g.fillText({ corr: '⚗', ox: '◯', tox: '☠', env: '♣', flam: '🔥', water: '🔥' }[hazard] || '!', 428, 230); g.textAlign = 'start';
    g.font = '500 16px "Space Grotesk", sans-serif'; g.fillStyle = '#d0141c'; g.fillText(HAZ[hazard] || '', 372, 300);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
// etykieta naklejona na walec butelki (łuk z przodu)
export function label(g, tex, { y0 = 0.025, h = 0.055, arc = 1.5 } = {}) {
  const nu = 24, nv = 4, pos = [], uv = [], idx = [];
  for (let j = 0; j <= nv; j++) { const y = g.y0 + y0 + h * j / nv, r = g.outerR(y) + 0.0003; for (let i = 0; i <= nu; i++) { const a = -arc / 2 + arc * i / nu; pos.push(r * Math.sin(a), y, r * Math.cos(a)); uv.push(i / nu, j / nv); } }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, side: THREE.DoubleSide })); m.castShadow = true; m.userData.doctorOk = 'clash'; return m;
}
