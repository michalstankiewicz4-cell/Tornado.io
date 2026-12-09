// Katalog modeli laboratorium chemicznego (ChemKit) — wspólny dla laboratorium modeli (js/labs/chem-models/) i doktora
// modeli (tools/doctor/sources.js). Każdy model: { id, cat, name, nameEn, opts, build(o) → { root, data, tick? } }.
// opts: [{ key, name, nameEn, type: 'select' | 'check' | 'range', values?: [[v, pl, en]], min, max, step, def }];
// data: [[pl, en, wartość]] — wymiary i dane z modelu (pojemność, masa szkła…); tick(dt, o) — ruch (płomień, mieszadło).
import * as THREE from '../../../vendor/three/three.module.js';
import { GLASS, glassware, stopper, labelTex, label, watchGlass, WATCH } from '../../models/chem/glassware.js';
import { createBurner, hose } from '../../models/chem/burner.js';
import { createStand, attachment, ATTACH, ROD } from '../../models/chem/stand.js';
import { thermometer, stopcock, rubberStopper, bentTube, spatula, tweezers, pasteur, stirrer, stirBar, THERMO, STIRRER, microscope, slide, SCOPE, SLIDE } from '../../models/chem/instruments.js';
import { corkRing, buildDistill, filterPaper, splint } from '../../models/chem/distill.js';
import { electrode, meter, supply, bridge, wire, ELECTRODE } from '../../models/chem/electro.js';
import { jarContents } from '../../render/chem/metal-pieces.js';
import { rack, hood, cabinet, cupboard, RACK } from '../../models/chem/furniture.js';
import { REAGENTS, REAGENT_CATS, reagentCat } from '../../behaviors/chem/chem.js';
import { METALS, SHELF } from '../../behaviors/chem/metals.js';
import { ELECTRODES } from '../../behaviors/chem/electro.js';

export const CATS = [
  { id: 'glass', name: 'Szkło laboratoryjne', nameEn: 'Laboratory glassware' },
  { id: 'bottles', name: 'Odczynniki', nameEn: 'Reagents' },
  { id: 'metals', name: 'Metale w słoikach', nameEn: 'Metals in jars' },
  { id: 'tools', name: 'Przyrządy', nameEn: 'Instruments' },
  { id: 'heat', name: 'Palnik, statyw, mieszadło', nameEn: 'Burner, stand, stirrer' },
  { id: 'distill', name: 'Destylacja i sączenie', nameEn: 'Distillation and filtration' },
  { id: 'electro', name: 'Elektrochemia', nameEn: 'Electrochemistry' },
  { id: 'furniture', name: 'Meble i stojaki', nameEn: 'Furniture and racks' },
];
const mm = (m) => `${(m * 1000).toFixed(m < 0.01 ? 1 : 0)} mm`;
const G = (...objs) => { const g = new THREE.Group(); objs.forEach((o) => g.add(o)); return g; };
// dane naczynia z jego opisu (GLASS) i z bryły (pojemność do kreski i do brzegu, masa szkła)
const glassData = (g) => [
  ['Pojemność nominalna', 'Nominal capacity', `${g.cap} ml`], ['Pojemność do brzegu', 'Brim capacity', `${(g.volMax * 1e6).toFixed(0)} ml`],
  ['Średnica zewnętrzna', 'Outer diameter', mm(g.def.D)], ['Wysokość', 'Height', mm(g.H + g.base)], ['Ścianka', 'Wall', mm(g.def.t)],
  ['Masa szkła (2230 kg/m³)', 'Glass mass (2230 kg/m³)', `${(g.glassKg * 1000).toFixed(0)} g`],
];
const NAMES = { glass: ['szlif', 'ground glass'], cap: ['nakrętka', 'screw cap'], rubber0: ['korek gumowy', 'rubber stopper'], rubber1: ['korek gumowy z otworem', 'rubber stopper, one hole'], rubber2: ['korek gumowy z dwoma otworami', 'rubber stopper, two holes'] };
function closure(g, kind) {
  if (!kind || kind === 'none') return null;
  if (kind.startsWith('rubber')) { const s = rubberStopper(g.rim.r - g.def.t / 2, +kind.slice(6)); s.position.y = g.rim.y; return s; }
  return stopper(g, kind);
}

export const MODELS = [];
// szkło: zlewki, kolby, cylinder, kolba okrągłodenna, lejek, biureta, probówka, butelki, słoiki
for (const [id, d] of Object.entries(GLASS)) {
  const narrow = ['flask', 'round', 'tube', 'cylinder'].includes(d.kind), bottle = ['bottle', 'dropper', 'jar'].includes(d.kind);
  const opts = [];
  if (bottle || d.kind === 'flask' || d.kind === 'round') opts.push({ key: 'amber', name: 'Szkło brunatne', nameEn: 'Amber glass', type: 'check', def: false });
  if (narrow || bottle) opts.push({ key: 'close', name: 'Zamknięcie', nameEn: 'Closure', type: 'select', def: 'none', values: [['none', 'brak', 'none'], ...(narrow ? ['rubber0', 'rubber1', 'rubber2'] : d.kind === 'dropper' ? ['dropper'] : ['glass', 'cap']).map((k) => [k, ...(NAMES[k] || ['wkraplacz z gruszką', 'dropper with bulb'])])] });
  MODELS.push({ id: 'glass/' + id, cat: 'glass', name: d.name, nameEn: d.nameEn, opts, build(o) {
    const g = glassware(id, { amber: !!o.amber }), root = G(g.group);
    const c = closure(g, o.close); if (c) g.group.add(c);
    if (id === 'rbf250') g.group.add(corkRing());
    if (id === 'funnel') { const pf = filterPaper(0.0455, 0.0755); pf.position.y = g.y0 + 0.077; g.group.add(pf); }
    if (id === 'burette') { const sc = stopcock(); g.group.add(sc.group); }
    return { root, data: glassData(g), glass: g };
  } });
}
// odczynniki: butelka z etykietą (roztwory), wkraplacz (wskaźniki), słoik (ciała stałe) — jak na półce
const bottleOf = (R) => (R.solid ? 'jar' : R.drops ? 'dropper' : 'bottle');
MODELS.push({ id: 'bottles/reagent', cat: 'bottles', name: 'Butelka z odczynnikiem (z półki)', nameEn: 'Reagent container (from the shelf)',
  opts: [{ key: 'r', name: 'Odczynnik', nameEn: 'Reagent', type: 'select', def: 'HCl', values: REAGENT_CATS.flatMap(([c]) => Object.entries(REAGENTS).filter(([k]) => reagentCat(k) === c).map(([k, R]) => [k, R.name, R.nameEn, c])), groups: REAGENT_CATS }],
  build(o, T = (a) => a) {
    const R = REAGENTS[o.r] || REAGENTS.HCl, kind = bottleOf(R), g = glassware(kind, { amber: !!R.amber && kind !== 'jar' }), root = G(g.group);
    if (kind === 'bottle') { g.group.add(stopper(g, R.plastic ? 'cap' : 'glass')); g.group.add(label(g, labelTex({ title: T(R.name, R.nameEn), formula: R.f, sub: R.comp && Object.keys(R.comp).length ? 'cz.d.a. · 250 ml' : '250 ml', hazard: R.hazard, band: R.amber ? '#8a4b12' : '#2d5ea8' }))); }
    else if (kind === 'dropper') { g.group.add(stopper(g, 'dropper')); g.group.add(label(g, labelTex({ title: T(R.name, R.nameEn), formula: R.f, sub: '50 ml', band: '#6b4fa8' }), { y0: 0.012, h: 0.035, arc: 1.8 })); }
    else { const c = stopper(g, 'cap'); c.children[0].scale.set(1.05, 0.7, 1.05); g.group.add(c); g.group.add(label(g, labelTex({ title: T(R.name, R.nameEn), formula: R.f, sub: R.solid === 'Mg' ? '25 g' : '500 g', band: '#3b7d4a' }), { y0: 0.015, h: 0.045, arc: 1.6 })); }
    return { root, data: [['Naczynie', 'Container', T(g.def.name, g.def.nameEn)], ['Wzór', 'Formula', R.f], ...glassData(g)] };
  } });
// metale w słoikach: litowce pod olejem parafinowym, granulki, sztabka galu, rtęć w grubościennej butelce
MODELS.push({ id: 'metals/jar', cat: 'metals', name: 'Słoik z metalem', nameEn: 'Jar with a metal',
  opts: [{ key: 'm', name: 'Metal', nameEn: 'Metal', type: 'select', def: 'Na', values: SHELF.map((s) => [s, `${s} — ${METALS[s].name}`, `${s} — ${METALS[s].nameEn}`]) }],
  build(o) {
    const sym = METALS[o.m] ? o.m : 'Na', D = METALS[sym], g = glassware(sym === 'Hg' ? 'vial' : 'jarS'); g.group.add(jarContents(g, sym));
    return { root: G(g.group), data: [['Przechowywanie', 'Storage', D.store === 'oil' ? 'pod olejem parafinowym' : sym === 'Hg' ? 'butelka grubościenna' : 'słoik'], ['Zapas', 'Stock', `${D.stock} g`], ['Gęstość', 'Density', `${D.rhoS.toFixed(0)} kg/m³`], ...glassData(g)] };
  } });
// przyrządy
const tool = (id, name, nameEn, make, data = () => [], opts = [], tick = null) => MODELS.push({ id: 'tools/' + id, cat: 'tools', name, nameEn, opts, build(o) { const r = make(o); return { root: r.root || r, data: data(o, r), tick: tick && ((dt) => tick(dt, o, r)) }; } });
tool('thermometer', 'Termometr laboratoryjny −10…110 °C', 'Lab thermometer −10…110 °C', (o) => { const t = thermometer(); t.set(o.t); return { root: G(t.group), t }; },
  () => [['Długość', 'Length', mm(THERMO.L)], ['Średnica', 'Diameter', mm(THERMO.D)], ['Zakres', 'Range', `${THERMO.tMin}…${THERMO.tMax} °C`]],
  [{ key: 't', name: 'Temperatura', nameEn: 'Temperature', type: 'range', min: -10, max: 110, step: 1, def: 20, unit: '°C' }], (dt, o, r) => r.t.set(o.t));
tool('stopcock', 'Kranik biurety (PTFE)', 'Burette stopcock (PTFE)', (o) => { const s = stopcock(); s.set(o.open ? 1 : 0); s.group.position.y = 0.12; return { root: G(s.group), s }; }, () => [],
  [{ key: 'open', name: 'Otwarty', nameEn: 'Open', type: 'check', def: false }], (dt, o, r) => r.s.set(o.open ? 1 : 0));
tool('rubber', 'Korek gumowy', 'Rubber stopper', (o) => { const s = rubberStopper(o.r / 1000, +o.holes); s.position.y = s.userData.H * 0.62; return G(s); }, (o) => [['Średnica dołu', 'Bottom diameter', mm(o.r / 1000 * 1.84)]],
  [{ key: 'r', name: 'Promień szyjki', nameEn: 'Neck radius', type: 'range', min: 6, max: 20, step: 0.5, def: 11, unit: 'mm' }, { key: 'holes', name: 'Otwory', nameEn: 'Holes', type: 'select', def: '1', values: [['0', 'bez', 'none'], ['1', 'jeden', 'one'], ['2', 'dwa', 'two']] }]);
tool('watch', 'Szkiełko zegarkowe', 'Watch glass', (o) => { const w = watchGlass(o.d / 1000); w.position.y = w.userData.sag + 0.002; return G(w); }, (o) => [['Średnica', 'Diameter', mm(o.d / 1000)], ['Grubość', 'Thickness', mm(WATCH.t)], ['Masa', 'Mass', `${(Math.PI * (o.d / 2000) ** 2 * WATCH.t * 2500 * 1000).toFixed(0)} g`]],
  [{ key: 'd', name: 'Średnica', nameEn: 'Diameter', type: 'range', min: 50, max: 120, step: 1, def: 82, unit: 'mm' }]);
tool('tube', 'Rurka odprowadzająca (gięta)', 'Delivery tube (bent)', () => bentTube([new THREE.Vector3(-0.08, 0.02, 0), new THREE.Vector3(-0.08, 0.14, 0), new THREE.Vector3(0.08, 0.14, 0), new THREE.Vector3(0.08, 0.04, 0)]));
tool('spatula', 'Łopatka (szpatułka)', 'Spatula', () => G(spatula()));
tool('tweezers', 'Pęseta', 'Tweezers', () => G(tweezers()));
tool('pasteur', 'Pipeta Pasteura z gruszką', 'Pasteur pipette with bulb', () => G(pasteur()));
tool('microscope', 'Mikroskop (obiektywy 4×–100×)', 'Microscope (objectives 4×–100×)', (o) => { const m = microscope(); m.setObjective(+o.obj); m.setLamp(o.lamp); return { root: G(m.group), m }; },
  () => [['Wysokość stolika', 'Stage height', mm(SCOPE.stageY)], ['Okular', 'Eyepiece', `${SCOPE.eyepiece}× (${mm(SCOPE.fieldNumber)})`], ...SCOPE.objectives.map(([x, na]) => [`Obiektyw ${x}×`, `Objective ${x}×`, `NA ${na} · pole ${(SCOPE.fieldNumber / x * 1000).toFixed(2)} mm`])],
  [{ key: 'obj', name: 'Obiektyw', nameEn: 'Objective', type: 'select', def: '1', values: SCOPE.objectives.map(([x], i) => [String(i), `${x}×`, `${x}×`]) }, { key: 'lamp', name: 'Oświetlacz', nameEn: 'Illuminator', type: 'check', def: true }],
  (dt, o, r) => { r.m.setObjective(+o.obj); r.m.setLamp(o.lamp); });
tool('slide', 'Szkiełko podstawowe z nakrywkowym', 'Microscope slide with cover slip', (o) => { const s = slide(); s.userData.setDrop(o.drop ? (o.cover ? SLIDE.cover / 2 * 0.9 : 0.003) : 0, [0.85, 0.92, 1], o.cover); return G(s); },
  () => [['Szkiełko podstawowe', 'Slide', `${mm(SLIDE.L)} × ${mm(SLIDE.W)} × ${mm(SLIDE.t)}`], ['Nakrywkowe', 'Cover slip', `${mm(SLIDE.cover)} × ${mm(SLIDE.cover)} × 0,17 mm`]],
  [{ key: 'drop', name: 'Kropla', nameEn: 'Drop', type: 'check', def: true }, { key: 'cover', name: 'Szkiełko nakrywkowe', nameEn: 'Cover slip', type: 'check', def: true }]);
tool('splint', 'Łuczywko', 'Wooden splint', (o) => { const s = splint(); s.group.rotation.z = -1.1; s.group.position.y = 0.01; return { root: G(s.group), s }; }, () => [],
  [{ key: 'state', name: 'Stan', nameEn: 'State', type: 'select', def: 'burning', values: [['cold', 'zgaszone', 'out'], ['glowing', 'tlące się', 'glowing'], ['burning', 'płonące', 'burning']] }],
  (dt, o, r) => { r.s.upright(); r.s.update(dt, o.state); });
// palnik, statyw, mieszadło
MODELS.push({ id: 'heat/burner', cat: 'heat', name: 'Palnik Bunsena z trójnogiem i siatką', nameEn: 'Bunsen burner with tripod and gauze',
  opts: [{ key: 'gas', name: 'Gaz', nameEn: 'Gas', type: 'range', min: 0, max: 1, step: 0.05, def: 0.7 }, { key: 'air', name: 'Powietrze', nameEn: 'Air', type: 'range', min: 0, max: 1, step: 0.05, def: 0.8 }],
  build(o) { const b = createBurner(), root = G(b.group); root.add(hose(b.nozzle.clone(), new THREE.Vector3(-0.25, 0.01, 0.05))); return { root, data: [['Wysokość siatki', 'Gauze height', mm(b.tripodTop)], ['Moc (metan, 150 l/h)', 'Power (methane, 150 l/h)', '≈ 1,5 kW']], tick: (dt) => b.update(dt, { gas: o.gas, air: o.air }) }; } });
MODELS.push({ id: 'heat/stand', cat: 'heat', name: 'Statyw z uchwytem', nameEn: 'Stand with a holder',
  opts: [{ key: 'a', name: 'Uchwyt', nameEn: 'Holder', type: 'select', def: 'clamp', values: [['none', 'bez', 'none'], ...Object.entries(ATTACH).map(([k, A]) => [k, A.name, A.nameEn])] }, { key: 'h', name: 'Wysokość uchwytu', nameEn: 'Holder height', type: 'range', min: 0.08, max: 0.55, step: 0.01, def: 0.3, unit: 'm' }],
  build(o) {
    const s = createStand(), root = G(s.group);
    if (o.a && o.a !== 'none') { const a = attachment(o.a); a.group.position.set(ROD.x, o.h, ROD.z); root.add(a.group); }
    return { root, data: [['Pręt', 'Rod', `${mm(ROD.h)} × Ø ${mm(ROD.r * 2)}`], ...(o.a && o.a !== 'none' ? [['Zasięg uchwytu', 'Holder reach', mm(ATTACH[o.a].reach)]] : [])] };
  } });
MODELS.push({ id: 'heat/stirrer', cat: 'heat', name: 'Mieszadło magnetyczne z grzaniem i dipolikiem', nameEn: 'Hot-plate magnetic stirrer with stir bar',
  opts: [{ key: 'speed', name: 'Obroty', nameEn: 'Speed', type: 'range', min: 0, max: STIRRER.rpmMax, step: 50, def: 600, unit: '/min' }, { key: 'heat', name: 'Grzanie', nameEn: 'Heating', type: 'range', min: 0, max: 1, step: 0.05, def: 0 }],
  build(o) { const s = stirrer(), b = stirBar(), root = G(s.group, b); b.position.y = STIRRER.top + 0.004; return { root, data: [['Płyta', 'Plate', `Ø ${mm(STIRRER.r * 2)}`], ['Moc grzania', 'Heating power', `${STIRRER.W} W`], ['Obroty maks.', 'Max speed', `${STIRRER.rpmMax} /min`]], tick: (dt) => { s.set(dt, o.speed / STIRRER.rpmMax, +o.heat); b.rotation.y += o.speed / 60 * 6.283 * dt; } }; } });
// destylacja i sączenie
MODELS.push({ id: 'distill/condenser', cat: 'distill', name: 'Kolba okrągłodenna z chłodnicą Liebiga', nameEn: 'Round-bottom flask with a Liebig condenser',
  opts: [{ key: 'mode', name: 'Układ', nameEn: 'Set-up', type: 'select', def: 'distill', values: [['distill', 'destylacja', 'distillation'], ['reflux', 'pod chłodnicą zwrotną', 'reflux'], ['column', 'destylacja frakcyjna (kolumna Vigreux)', 'fractional distillation (Vigreux column)']] }, { key: 'water', name: 'Woda w płaszczu', nameEn: 'Water in the jacket', type: 'check', def: true }],
  build(o) { const g = glassware('rbf250'), root = G(g.group); g.group.add(corkRing()); const c = buildDistill({ neck: new THREE.Vector3(0, g.rim.y, 0), dir: new THREE.Vector3(1, 0, 0), mode: o.mode, water: !!o.water }); root.add(c.group); return { root, data: glassData(g) }; } });
MODELS.push({ id: 'distill/filter', cat: 'distill', name: 'Sączek z bibuły (składany)', nameEn: 'Folded filter paper', opts: [], build() { const f = filterPaper(0.0455, 0.0755); f.position.y = 0.08; return { root: G(f), data: [['Średnica', 'Diameter', '≈ 125 mm (rozłożony)']] }; } });
// elektrochemia
MODELS.push({ id: 'electro/electrode', cat: 'electro', name: 'Elektroda z zaciskiem', nameEn: 'Electrode with a clip',
  opts: [{ key: 'k', name: 'Materiał', nameEn: 'Material', type: 'select', def: 'Zn', values: ELECTRODES.map((k) => [k, k === 'C' ? 'grafit' : `${k} — ${METALS[k].name}`, k === 'C' ? 'graphite' : `${k} — ${METALS[k].nameEn}`]) }],
  build(o) { const e = electrode(o.k, o.k === 'C' ? null : METALS[o.k].col); return { root: G(e.group), data: [['Blaszka', 'Plate', o.k === 'C' ? `pręt Ø ${mm(0.006)} × ${mm(ELECTRODE.L)}` : `${mm(ELECTRODE.L)} × ${mm(ELECTRODE.W)} × ${mm(ELECTRODE.T)}`]] }; } });
MODELS.push({ id: 'electro/meter', cat: 'electro', name: 'Multimetr', nameEn: 'Multimeter', opts: [], build() { const m = meter(); m.setText('1.100', 'V'); return { root: G(m.group), data: [] }; } });
MODELS.push({ id: 'electro/supply', cat: 'electro', name: 'Zasilacz laboratoryjny 0–12 V', nameEn: 'Bench power supply 0–12 V', opts: [{ key: 'u', name: 'Napięcie', nameEn: 'Voltage', type: 'range', min: 0, max: 12, step: 0.1, def: 6, unit: 'V' }],
  build(o) { const s = supply(); s.setText(o.u.toFixed(1), '0.00'); return { root: G(s.group), data: [], tick: () => s.setText((+o.u).toFixed(1), '0.00') }; } });
MODELS.push({ id: 'electro/bridge', cat: 'electro', name: 'Klucz elektrolityczny (rurka U z żelem)', nameEn: 'Salt bridge (U-tube with gel)', opts: [], build() { return { root: G(bridge(new THREE.Vector3(-0.07, 0.11, 0), new THREE.Vector3(0.07, 0.11, 0), 0.06)), data: [['Opór (w obwodzie)', 'Resistance (in the circuit)', '≈ 200 Ω']] }; } });
MODELS.push({ id: 'electro/wire', cat: 'electro', name: 'Przewód z wtykami', nameEn: 'Lead with plugs', opts: [{ key: 'red', name: 'Czerwony', nameEn: 'Red', type: 'check', def: true }], build(o) { return { root: G(wire([new THREE.Vector3(-0.1, 0.12, 0), new THREE.Vector3(0.1, 0.03, 0.05)], o.red ? 0xc0201a : 0x1a1a1a, 0)), data: [] }; } });

// meble i stojaki
MODELS.push({ id: 'furniture/rack', cat: 'furniture', name: 'Stojak na probówki (2 × 6)', nameEn: 'Test-tube rack (2 × 6)', opts: [{ key: 'n', name: 'Probówki', nameEn: 'Test tubes', type: 'range', min: 0, max: 12, step: 1, def: 6 }],
  build(o) { const r = rack(), root = G(r.group); for (let i = 0; i < Math.min(o.n, r.slots.length); i++) { const g = glassware('tube'); g.group.position.set(r.slots[i].x, r.base, r.slots[i].z); root.add(g.group); } return { root, data: [['Gniazda', 'Slots', `${RACK.rows} × ${RACK.cols}, Ø ${mm(RACK.hole * 2)}`], ['Rozstaw', 'Pitch', mm(RACK.pitch)]] }; } });
MODELS.push({ id: 'furniture/hood', cat: 'furniture', name: 'Dygestorium (szafa wyciągowa)', nameEn: 'Fume hood', opts: [{ key: 'sash', name: 'Otwarcie okna', nameEn: 'Sash opening', type: 'range', min: 0, max: 0.75, step: 0.01, def: 0.45, unit: 'm' }],
  build(o) { const h = hood(); h.setSash(o.sash); return { root: G(h.group), data: [['Wyciąg', 'Extraction', `${Math.round(h.Q * 3600)} m³/h`], ['Prędkość w otworze', 'Face velocity', o.sash > 0.01 ? `${(h.Q / (h.open.w * o.sash)).toFixed(2)} m/s` : '—'], ['Komora', 'Chamber', `${mm(h.open.w)} × ${mm(h.height)}`]] }; } });
MODELS.push({ id: 'furniture/cabinet', cat: 'furniture', name: 'Szafa na odczynniki', nameEn: 'Reagent cabinet', opts: [{ key: 'open', name: 'Drzwi otwarte', nameEn: 'Doors open', type: 'check', def: false }],
  build(o) { const c = cabinet(); c.setOpen(o.open ? 1 : 0); return { root: G(c.group), data: [['Półki', 'Shelves', String(c.shelves.length)], ['Wymiary', 'Size', `${mm(c.width)} × ${mm(c.depth)}`]] }; } });
MODELS.push({ id: 'furniture/cupboard', cat: 'furniture', name: 'Szafka pod blatem', nameEn: 'Under-bench cupboard', opts: [{ key: 'open', name: 'Drzwiczki otwarte', nameEn: 'Door open', type: 'check', def: true }],
  build(o) { const c = cupboard(); c.setOpen(o.open ? 1 : 0); return { root: G(c.group), data: [] }; } });

export const defaults = (m) => Object.fromEntries((m.opts || []).map((q) => [q.key, q.def]));
