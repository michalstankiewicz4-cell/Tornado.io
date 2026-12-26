// Model doctor (kopia z GameLaboratory: tools/doctor/modeldoctor.js) — modele Tornado.io: HouseKit (budynki z części DestructKit, każda część
// jako osobna siatka), beczka JunkKit, kuźnia, rośliny, terrarium, zwierzęta, rakiety, silnik, karty, fajerwerki i gra strategiczna.
// Każdy model: { id, label, family, build() → { root, measured, opts } }.
import * as THREE from '../../vendor/three/three.module.js';
import { countDraw } from './common.js';
import { HOUSE_IDS, HOUSE_TYPES, buildHouse } from '../../js/models/houses/housekit.js';
import { extrude } from '../../js/destruct/extrude.js';
import { MATS, tileOf } from '../../js/destruct/materials.js';
import * as BARREL from '../../js/models/junkyard/items/barrel.js';

const done = (root, opts = {}) => { root.updateMatrixWorld(true); return { root, measured: countDraw(root), opts: { planeEps: 0.01, ...opts } }; };
const G = (...objs) => { const g = new THREE.Group(); objs.forEach((o) => g.add(o)); return g; };
export const models = [];
// budynki HouseKit: każda część (wielokąt wyciągnięty na grubość) jako osobna siatka, jak w DestructKit przed zniszczeniem
const matCache = {};
const houseMat = (m) => (matCache[m] ||= new THREE.MeshStandardMaterial({ color: new THREE.Color().setHSL((Object.keys(MATS).indexOf(m) * 0.137) % 1, 0.4, 0.55), name: m }));
for (const id of HOUSE_IDS) models.push({
  id: 'houses/' + id, label: HOUSE_TYPES[id].name, family: 'house',
  build: () => {
    const h = buildHouse(id), root = new THREE.Group();
    h.parts.forEach((sp, i) => {
      const g = extrude(sp.poly, { t: sp.t, orig: sp.poly, tile: tileOf(sp.mat), frac: MATS[sp.mat].frac }), c = g.userData.c;
      const m = new THREE.Mesh(g, houseMat(sp.mat)); m.name = (sp.name || sp.mat) + ' #' + i;
      m.matrixAutoUpdate = false;
      m.matrix.compose(new THREE.Vector3(...sp.pos), new THREE.Quaternion(...sp.quat), new THREE.Vector3(1, 1, 1)).multiply(new THREE.Matrix4().makeTranslation(c[0], c[1], 0));
      root.add(m);
    });
    return done(root, { ground: 0 });
  },
});

// beczka 200 l (JunkKit) — stoi na ziemi (y = 0)
BARREL.VARIANTS.forEach((v, k) => [0, 1].forEach((lod) => models.push({
  id: `deform/barrel-${k}${lod ? '-lod' + lod : ''}`, label: `Beczka 200 l: ${v.name || v.label || 'wariant ' + k}${lod ? ' (daleka)' : ''}`, family: 'deform',
  build: () => { const g = BARREL.build(lod, k); g.position.y -= new THREE.Box3().setFromObject(g).min.y; return done(G(g), { ground: 0, planeEps: 0.0002 }); },
})));

// piła do kamienia na mokro (js/models/workshop/stone-saw.js) i dłoń z przegubami
// (js/models/human/fps-hands.js) w kilku ułożeniach
import { makeStoneSaw } from '../../js/models/workshop/stone-saw.js';
import { makeHand, bakeHand, POSES as HAND_POSES } from '../../js/models/human/fps-hands.js';
models.push({ id: 'workshop/stone-saw', label: 'Piła do kamienia na mokro (tarcza 250 mm)', family: 'workshop', build: () => done(makeStoneSaw().group, { planeEps: 0.0004 }) });
for (const p of Object.keys(HAND_POSES)) models.push({ id: `human/fps-hand-${p}`, label: `Dłoń z przegubami (${p})`, family: 'human',
  build: () => { const h = makeHand({ skin: new THREE.MeshStandardMaterial({ color: 0xc58c63 }), nail: new THREE.MeshStandardMaterial({ color: 0xe6b9a8 }) }); h.pose(HAND_POSES[p]); h.root.updateMatrixWorld(true); return done(bakeHand(h)); } });   // skóra na kościach — doktor bada ją „upieczoną” w ułożeniu
// kuźnia (js/models/workshop/forge-tools.js): kowadło na pniu, młotki, kleszcze, piec gazowy, zbiorniki, stół
import { makeAnvil, makeHammer, makeTongs, makeGasForge, makeQuench, makeBench, HAMMERS as FORGE_HAMMERS } from '../../js/models/workshop/forge-tools.js';
models.push({ id: 'workshop/anvil', label: 'Kowadło 50 kg na pniu', family: 'workshop', build: () => done(makeAnvil().group, { ground: 0, planeEps: 0.0003 }) });
for (const k of Object.keys(FORGE_HAMMERS)) models.push({ id: `workshop/hammer-${k}`, label: `Młot: ${FORGE_HAMMERS[k].name[0]}`, family: 'workshop', build: () => done(makeHammer(undefined, { kind: k }).group, { planeEps: 0.0002 }) });
models.push({ id: 'workshop/tongs', label: 'Kleszcze kowalskie', family: 'workshop', build: () => done(makeTongs().group, { planeEps: 0.0002 }) });
models.push({ id: 'workshop/gas-forge', label: 'Piec gazowy (dwa palniki)', family: 'workshop', build: () => done(makeGasForge().group, { ground: 0, planeEps: 0.0004 }) });
for (const k of ['oil', 'water']) models.push({ id: `workshop/quench-${k}`, label: `Zbiornik do hartowania (${k})`, family: 'workshop', build: () => done(makeQuench(undefined, k).group, { ground: 0, planeEps: 0.0003 }) });
models.push({ id: 'workshop/forge-bench', label: 'Stół kowala (szlifierka, piekarnik, trawienie)', family: 'workshop', build: () => done(makeBench().group, { ground: 0, planeEps: 0.0004 }) });

// kęs z kuźni (js/behaviors/forge/billet.js + js/render/forge/billet-mesh.js): świeży pakiet, po kuciu, po złożeniu,
// skręcony i skręcony po szlifie, kuty i gięty na rogu, szlifowany (skos, bok, koniec) — powierzchnia siatki materiału
// (czy ściany patrzą na zewnątrz po każdej zmianie)
import { createBillet } from '../../js/behaviors/forge/billet.js';
import { createBilletMesh } from '../../js/render/forge/billet-mesh.js';
import { STEELS as FORGE_STEELS } from '../../js/behaviors/forge/steel.js';
function forgeBillet(step) {
  const stack = []; for (let q = 0; q < 15; q++) stack.push({ s: q % 2, t: q % 2 ? 0.0012 : 0.0025 });
  const b = createBillet({ steels: [FORGE_STEELS['1084'], FORGE_STEELS['15N20']], stack, L: 0.1, W: 0.038 });
  b.col.T.fill(1150); b.col.a.fill(1); b.col.p.fill(0);
  const blows = (n, up = 0) => { for (let r = 0; r < n; r++) for (let x = -0.04; x <= 0.04; x += 0.008) b.blow({ x, l: up ? -0.014 : (r % 3 - 1) * 0.006, up, face: r % 2 ? 'peen' : 'flat', v: 6, m: 1.5, R: 0.021 }); };
  if (step !== 'fresh') blows(3);
  if (step === 'stacked' || step === 'edge') b.stackCut(2);
  if (step === 'edge') blows(2, 1);
  if (step === 'twisted' || step === 'twisted-ground' || step === 'twisted-forged') b.twist(-0.03, 0.03, 1.5);
  if (step === 'twisted-forged') blows(2);
  if (step === 'twisted-ground') b.grind(b.stats().H * 0.5);
  // róg kowadła: wyciąganie nad rogiem (walec R = 15 mm), gięcie na płask i na krawędzi; szlifierka: skos, bok, koniec
  if (step === 'horn-drawn') for (let x = -0.03; x <= 0.03; x += 0.006) b.blow({ x, l: 0, up: 0, face: 'flat', v: 6, m: 1.5, R: 0.021, support: { x, R: 0.015 } });
  if (step === 'horn-bent') for (let r = 0; r < 6; r++) b.bend({ x: 0.045, xc: 0.01 + r * 0.004, R: 0.015, up: 0, v: 5, m: 1 });
  if (step === 'machete') { for (let r = 0; r < 20; r++) b.bend({ x: 0.045, xc: -0.02 + r * 0.003, R: 0.015, up: 1, v: 5, m: 1 }); b.col.T.fill(20); b.grindFace('top', 0.0003); b.grindBevel({ side: 1, angle: 15, te: 0.0005 }); }
  if (step === 'ground-sides') { b.col.T.fill(20); b.grindSide(-1, 0.002); b.grindEnd(1, 0.005); b.grindBevel({ side: 1, angle: 25, te: 0.0004, faces: 'top' }); }
  // wielokrotne skręcanie i składanie (zgłoszenie właściciela: „za częste skręcanie i łamanie psuje figurę”)
  const tw = (n) => { const L = b.stats().L, g = Math.min(0.03, 0.2 * L); return b.twist(-L / 2 + g, L / 2 - g, n); };   // jak przycisk w kuźni
  if (step === 'twist-stack') for (let r = 0; r < 3; r++) { tw(1.5); b.stackCut(2); blows(1); }
  if (step === 'twist-many') { for (let r = 0; r < 4; r++) b.twist(-0.03, 0.03, 1.5); blows(2); }
  const v = createBilletMesh(b); v.update(true); v.mesh.name = 'billet';
  return done(G(v.mesh), { planeEps: 0.0002 });
}
for (const st of ['fresh', 'forged', 'stacked', 'edge', 'twisted', 'twisted-forged', 'twisted-ground', 'horn-drawn', 'horn-bent', 'machete', 'ground-sides', 'twist-stack', 'twist-many']) models.push({ id: `forge/billet-${st}`, label: `Kęs (${st})`, family: 'forge', build: () => forgeBillet(st) });

// laboratorium biologiczne: dąb GrowKit (js/models/plants/growkit/) na kilku etapach rozwoju — siewka, młode drzewo,
// drzewo w sile wieku, stare; lato (z liśćmi) i zima (bez); dwa osobniki (ziarna) i drzewo po cięciach (skrócenie,
// usunięcie przy obrączce, na równo z pniem) w chwili, gdy odrosty już rosną, a rany jeszcze nie zarosły.
// Kora: siatka widoku przycięta do tego, co jest rysowane (bufor widoku ma zapas na wzrost); liście: InstancedMesh.
import { growTree } from '../../js/models/plants/growkit/grow.js';
import { createTreeView } from '../../js/models/plants/growkit/mesh.js';
import { SPECIES as PLANT_SPECIES } from '../../js/models/plants/growkit/species.js';
function treeModel(seed, t, cuts = [], species = 'oak') {
  const sp = typeof species === 'string' ? PLANT_SPECIES[species] : species;   // obiekt — roślina z DNA (dna.js)
  const tree = growTree(sp, { years: Math.floor(t) + 1, seed, cuts }), view = createTreeView(tree);
  view.update(t);
  const src = view.bark.geometry, n = src.drawRange.count, idx = src.index.array.slice(0, n);
  let nv = 0; for (let i = 0; i < n; i++) if (idx[i] >= nv) nv = idx[i] + 1;
  const g = new THREE.BufferGeometry();
  for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2]]) g.setAttribute(name, new THREE.BufferAttribute(src.getAttribute(name).array.slice(0, nv * size), size));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  const bark = new THREE.Mesh(g, view.bark.material); bark.name = 'kora';
  const root = G(bark);
  if (view.leaves && view.leaves.count) { view.leaves.name = 'liście'; view.group.remove(view.leaves); root.add(view.leaves); }
  for (const o of [...view.group.children]) if (o.name === 'kwiaty' && o.count) { view.group.remove(o); root.add(o); }
  return done(root, { ground: 0, planeEps: 0.0002 });
}
const OAK_CUTS = [{ t: 12.1, node: 116, pos: 0.01, kind: 'bud', angle: 0 }, { t: 12.1, node: 232, pos: 0, kind: 'collar', angle: 0 }];
for (const seed of [1, 7]) for (const [t, what] of [[1.6, 'siewka, lato'], [5.6, 'młody, lato'], [12.05, 'młody, zima'], [20.6, 'w sile wieku, lato'], [40.05, 'stary, zima'], [40.6, 'stary, lato']])
  models.push({ id: `plants/oak-${seed}-${t}`, label: `Dąb ${seed}: ${Math.floor(t)} lat (${what})`, family: 'plants', build: () => treeModel(seed, t) });
models.push({ id: 'plants/oak-7-cut-14.6', label: 'Dąb 7 po cięciach w 12. roku: 14 lat, lato (odrosty, rany)', family: 'plants', build: () => treeModel(7, 14.6, OAK_CUTS) });
// lagerstremia (krzew wielopniowy, pędy kończone wiechą): etapy 2, 6, 12 i 20 lat — lato (kwitnie) i zima (torebki);
// ogłowiona w 6. roku („crape murder”), oglądana w 7. (odrosty spod cięć i z pni)
for (const seed of [1, 2]) for (const [t, what] of [[2.6, 'młoda, kwitnie'], [6.05, 'zima'], [12.62, 'kwitnie'], [20.62, 'kwitnie'], [20.05, 'zima']])
  models.push({ id: `plants/crape-${seed}-${t}`, label: `Lagerstremia ${seed}: ${Math.floor(t)} lat (${what})`, family: 'plants', build: () => treeModel(seed, t, [], 'crape') });
models.push({ id: 'plants/crape-1-topped-7.6', label: 'Lagerstremia 1 ogłowiona w 6. roku: 7 lat, lato', family: 'plants', build: () => {
  const T = growTree(PLANT_SPECIES.crape, { years: 7, seed: 1 }), R = (n, y) => n.r[Math.max(0, Math.min(n.r.length - 1, y - n.y))];
  const cuts = T.nodes.filter((n) => n.dead > 6 && n.p0[1] <= 1.35 && n.p1[1] > 1.35 && 2 * R(n, 5) >= 0.012).map((n) => ({ t: 6.2, node: n.i, pos: 0.01, kind: 'bud', angle: 0 }));
  return treeModel(1, 7.6, cuts, 'crape');
} });
// brzoza brodawkowata: etapy 2, 10, 25 lat — lato i zima (kotki, biała i czarna kora)
for (const [t, what] of [[2.6, 'młoda, lato'], [10.6, 'lato'], [25.05, 'zima, kotki'], [25.6, 'lato']])
  models.push({ id: `plants/birch-1-${t}`, label: `Brzoza 1: ${Math.floor(t)} lat (${what})`, family: 'plants', build: () => treeModel(1, t, [], 'birch') });
// dzika róża: krzew 3 i 8 lat — kwitnie (VI), owoce (IX), zima (owoce na bezlistnych pędach)
for (const [t, what] of [[3.47, "kwitnie"], [9.47, "kwitnie"], [9.75, "owoce"], [10.05, "zima, owoce"]])
  models.push({ id: `plants/rose-1-${t}`, label: `Róża dzika 1: ${Math.floor(t)} lat (${what})`, family: 'plants', build: () => treeModel(1, t, [], 'rose') });
// laboratorium genetyczne (dna.js): rośliny z jednego DNA — dąb z liśćmi brzozy i kwiatami róży, róża z koszyczkami
// słonecznika, słonecznik z liśćmi brzozy i kwiatem tulipana, wierzba z kwiatami tulipana i kolcami
import { fromDNA, parseCode } from '../../js/models/plants/growkit/dna.js';
for (const [code, t, what] of [['D---BDR-D', 12.47, 'dąb, liście brzozy, kwiaty róży'], ['RRR-RRSRR', 6.6, 'róża z koszyczkami słonecznika'], ['S---BDT--', 0.58, 'słonecznik, liście brzozy, kwiat tulipana'], ['W-W-WWTRW', 8.36, 'wierzba z kwiatami tulipana i kolcami']])
  models.push({ id: `plants/gmo-${code.replace(/-/g, '_')}-${t}`, label: `DNA ${code}: ${what}`, family: 'plants', build: () => treeModel(1, t, [], fromDNA(parseCode(code))) });
// wierzba płacząca: etapy 5, 10, 20 lat — lato i zima (zwisające gałązki, złote pędy, kotki wiosną)
for (const [t, what] of [[5.6, 'młoda, lato'], [10.3, 'kotki, wiosna'], [20.6, 'lato'], [20.05, 'zima']])
  models.push({ id: `plants/willow-1-${t}`, label: `Wierzba płacząca 1: ${Math.floor(t)} lat (${what})`, family: 'plants', build: () => treeModel(1, t, [], 'willow') });
// rośliny zielne (herb.js): etapy sezonu — liście, kwitnienie, dojrzewanie (kwiaty z części, liście zasychają)
for (const [sp, name, stages] of [['sunflower', 'Słonecznik', [[0.45, 'liście'], [0.58, 'kwitnie'], [0.68, 'dojrzewa']]], ['wheat', 'Pszenica', [[0.4, 'strzelanie w źdźbło'], [0.46, 'kłos'], [0.53, 'dojrzała']]],
  ['tulip', 'Tulipan', [[0.25, 'pąk'], [1.32, 'kwitnie'], [2.4, 'torebka']]], ['thistle', 'Oset', [[0.7, 'rozeta'], [1.56, 'kwitnie'], [1.66, 'puch']]], ['grass', 'Życica', [[0.6, 'kępa'], [2.44, 'kłosy']]]])
  for (const [t, what] of stages) models.push({ id: `plants/${sp}-1-${t}`, label: `${name} 1: ${what} (${t})`, family: 'plants', build: () => treeModel(1, t, [], sp) });

// terrarium w słoiku (js/models/terrarium/terrarium-mesh.js, zwierzęta js/models/terrarium/fauna.js) w stanach symulacji (js/behaviors/terrarium/terrarium.js):
// świeżo założone, po 60 dniach, po roku, otwarte (zakrętka na stole), słoik 3 l z równonogami i bez separatora
import { createTerrarium, stepTerrarium } from '../../js/behaviors/terrarium/terrarium.js';
import { createTerrariumMesh } from '../../js/models/terrarium/terrarium-mesh.js';
// (+ dżdżownice i ślimaki — w dzień schowane, nocą żerują; mały słoik po roku z lampą — liście opierają się o szkło)
const TERR = {
  fresh: [{ worms: 2, snails: 2 }, 0], 'day60': [{ worms: 2, snails: 2 }, 60], year: [{ worms: 2, snails: 2 }, 365],
  'night-fauna': [{ worms: 2, snails: 2 }, 15 / 24], open: [{ lid: 'open', worms: 1, snails: 1 }, 20],
  'jar3-isopods': [{ jar: 'jar3', isopods: 6, separator: false, plants: { moss: 0.7, fern: 2, fittonia: 2 }, rocks: 3, worms: 4, snails: 2 }, 90],
  'jar05-wall': [{ jar: 'jar05', plants: { moss: 0.5, fern: 1, fittonia: 2 }, light: { kind: 'lamp', ppfd: 200, hours: 14 }, worms: 1, snails: 1 }, 365],
};
for (const [id, [o, days]] of Object.entries(TERR)) models.push({
  id: `terrarium/${id}`, label: `Terrarium w słoiku (${id})`, family: 'terrarium',
  build: () => { const T = createTerrarium(o); if (days) stepTerrarium(T, days * 86400); const m = createTerrariumMesh(T); return done(m.group, { ground: 0, planeEps: 0.0002 }); },
});

// chomik syryjski (js/models/life/creatures/hamster.js) w ruchu i w spoczynku: bryła zginana zamrożona w pozie (warstwy
// sierści to shader na tej samej bryle — pomijane)
import { LifeKit } from '../../js/models/life/lifekit.js';
import '../../js/models/life/creatures/hamster.js';
const frozen = (c) => {   // zginana bryła (u zwierzęcia z DNA także naga skóra stóp i oczodołów) zamrożona w pozie jako zwykła siatka
    c.group.updateMatrixWorld(true);
    for (const src of [c.meshes[0], ...c.meshes.slice(1).filter((m) => m.name === 'bare')]) {
      const g = src.geometry.clone(), p = g.attributes.position, v = src.position.clone(); src.skeleton.update();
      for (let i = 0; i < p.count; i++) { src.getVertexPosition(i, v); p.setXYZ(i, v.x, v.y, v.z); }
      for (const a of ['skinIndex', 'skinWeight']) g.deleteAttribute(a); g.computeVertexNormals();
      const skin = new src.constructor.__proto__(g, src.material); skin.name = src.name || 'skin'; skin.userData.doctorOk = src.userData.doctorOk; c.group.remove(src); c.group.add(skin);
    }
    return done(c.group, { ground: 0, planeEps: 0.0002 });
};
for (const [id, st] of [['stand', { speed: 0 }], ['walk', { speed: 0.12, curv: 2.2 }], ['run', { speed: 0.6, curv: 2.2 }], ['sleep', { speed: 0, sleep: 1 }]]) models.push({
  id: `life/hamster-${id}`, label: `Chomik syryjski (${id})`, family: 'life',
  build: () => {
    const c = LifeKit.build('hamster', { shells: 8, morph: 1, seed: 1 }); for (let t = 0; t < 3; t += 1 / 60) c.animate(t, 1 / 60, st);
    c.shells.forEach((m) => c.group.remove(m)); return frozen(c);
  },
});
// gołąb skalny (js/models/life/creatures/pigeon.js): na ziemi i w locie (pióra pokrywowe to rząd blaszek na bryle — pomijane)
import '../../js/models/life/creatures/pigeon.js';
for (const [id, st, sec] of [['stand', { act: 'stand' }, 1], ['walk', { act: 'walk', speed: 0.3, curv: 0.4 }, 2.1], ['peck', { act: 'peck' }, 2.4], ['fly', { act: 'fly', speed: 11 }, 4.02], ['glide', { act: 'glide', speed: 14 }, 5]]) models.push({
  id: `life/pigeon-${id}`, label: `Gołąb skalny (${id})`, family: 'life',
  build: () => { const c = LifeKit.build('pigeon', { seed: 1 }); for (let t = 0; t < sec; t += 1 / 120) c.animate(t, 1 / 120, st); return frozen(c); },
});
// kura, kaczka (BirdKit) i wiewiórka (MammalKit)
import '../../js/models/life/creatures/hen.js';
import '../../js/models/life/creatures/mallard.js';
import '../../js/models/life/creatures/squirrel.js';
// gady i płazy (js/models/life/herpkit.js): spoczynek i ruch, żaba w odbiciu, w locie i przy lądowaniu
import '../../js/models/life/creatures/sand-lizard.js';
import '../../js/models/life/creatures/slow-worm.js';
import '../../js/models/life/creatures/common-frog.js';
import '../../js/models/life/creatures/tree-frog.js';
import '../../js/models/life/creatures/chameleon.js';
for (const [kind, name, id, st, sec] of [['hen', 'Kura', 'stand', { act: 'stand' }, 1], ['hen', 'Kura', 'walk', { act: 'walk', speed: 0.4, curv: 0.4 }, 2.1], ['hen', 'Kura', 'peck', { act: 'peck' }, 2.4],
  ['mallard', 'Kaczka', 'stand', { act: 'stand' }, 1], ['mallard', 'Kaczka', 'walk', { act: 'walk', speed: 0.35, curv: 0.4 }, 2.1], ['mallard', 'Kaczka', 'swim', { act: 'swim', speed: 0.3, curv: 0.4 }, 3], ['mallard', 'Kaczka', 'fly', { act: 'fly', speed: 14 }, 4.02],
  ['squirrel', 'Wiewiórka', 'sit', { act: 'sit' }, 3], ['squirrel', 'Wiewiórka', 'stand', { act: 'stand' }, 1], ['squirrel', 'Wiewiórka', 'run', { act: 'run', speed: 1.5, curv: 0.45 }, 2.1],
  ['sand-lizard', 'Jaszczurka zwinka', 'stand', { act: 'stand' }, 1], ['sand-lizard', 'Jaszczurka zwinka', 'run', { act: 'run', speed: 0.4, curv: 1.1 }, 1.3],
  ['slow-worm', 'Padalec', 'crawl', { act: 'walk', speed: 0.08 }, 2],
  ['common-frog', 'Żaba trawna', 'sit', { act: 'sit' }, 1], ['common-frog', 'Żaba trawna', 'push', { act: 'hop', speed: 0.45 }, 0.95], ['common-frog', 'Żaba trawna', 'fly', { act: 'hop', speed: 0.45 }, 1.03], ['common-frog', 'Żaba trawna', 'land', { act: 'hop', speed: 0.45 }, 1.3],
  ['tree-frog', 'Rzekotka', 'sit', { act: 'sit' }, 1], ['tree-frog', 'Rzekotka', 'fly', { act: 'hop', speed: 0.35 }, 1.0],
  ['chameleon', 'Kameleon', 'stand', { act: 'stand' }, 4], ['chameleon', 'Kameleon', 'walk', { act: 'walk', speed: 0.05 }, 2]]) models.push({
  id: `life/${kind}-${id}`, label: `${name} (${id})`, family: 'life',
  build: () => { const c = LifeKit.build(kind, kind === 'squirrel' ? { seed: 1, shells: 8 } : { seed: 1 }); for (let t = 0; t < sec; t += 1 / 120) c.animate(t, 1 / 120, st); (c.shells || []).forEach((m) => c.group.remove(m)); return frozen(c); },
});

// zwierzęta z DNA (js/models/life/genekit.js): czyste DNA trzech zestawów i mieszanki — każde pokrycie, dwunożne, beznogie, w locie
import '../../js/models/life/genekit.js';
for (const [dna, name, st, sec] of [['CCCCCCCCC', 'chomik z DNA', { act: 'stand' }, 1], ['KKKKKKKKK', 'kura z DNA', { act: 'stand' }, 1], ['ZZZZZZZZZ', 'zwinka z DNA', { act: 'go', speed: 0.4 }, 1.3], ['TTTTTTTTT', 'żaba z DNA', { act: 'stand' }, 1],
  ['WGWWWWRWW', 'skrzydlata wiewiórka', { act: 'fly', speed: 0.4 }, 3], ['KZZLZLZZK', 'kura-jaszczurka', { act: 'go', speed: 0.4 }, 1.4], ['LGKKDKKKL', 'kameleon w piórach', { act: 'stand' }, 1], ['DTTDDDDTD', 'kaczka na żabich nogach', { act: 'stand' }, 1],
  ['RKKWDCTGR', 'rzekotka na kurzych nogach', { act: 'go', speed: 0.5 }, 1.4], ['PCWWWWWCP', 'długa wiewiórka', { act: 'stand' }, 1], ['P--CWZLPC', 'pełzający chomik', { act: 'go', speed: 0.5 }, 1.4], ['GWWGWGWCG', 'gołąb na nogach wiewiórki', { act: 'stand' }, 1]]) models.push({
  id: `genes/${dna.replace(/-/g, '0')}`, label: `DNA ${dna} (${name})`, family: 'life',
  build: () => { const c = LifeKit.build('gene-animal', { dna, seed: 1, shells: 8 }); for (let t = 0; t < sec; t += 1 / 120) c.animate(t, 1 / 120, st); c.group.traverse((o) => { if (o.name === 'fur') o.visible = false; }); c.group.children.filter((o) => o.name === 'fur').forEach((o) => c.group.remove(o)); return frozen(c); },
});

// rakieta modelarska (js/models/rocket/): różne projekty w całości i po rozpadzie, wyrzutnia, podpórki, hangar
import { geometry as rocketGeometry } from '../../js/behaviors/rocket/parts.js';
import { rocketMaterials, buildBody as buildRocket } from '../../js/models/rocket/rocket-mesh.js';
import { makePad, makeCradle, makeHangar, foldedChute } from '../../js/models/rocket/site.js';
const rkMats = () => { const m = new THREE.MeshStandardMaterial({ color: 0x888888 }); return new Proxy({ boxes: [m] }, { get: (o, k) => (k in o ? o[k] : m) }); };
const rk = (id, label, d, body = null) => models.push({ id: `rocket/${id}`, label: `Rakieta: ${label}`, family: 'rocket', build: () => { const G = rocketGeometry(d), M = rocketMaterials(G); return done(G_(buildRocket(G, M, body ? body(G) : { ids: new Set([...G.list.map((q) => q.id), 'motor']), y0: 0, y1: G.L })), { planeEps: 0.00005 }); } });
const G_ = (o) => { const g = new THREE.Group(); g.add(o); return g; };
rk('default', 'domyślna (C6)', {}); rk('big', 'E12, kanciaste stateczniki ×4', { motor: 'E12', tubeD: 42, tubeL: 600, noseShape: 'cone', finN: 4, finEdge: 'square', finRoot: 90, finSpan: 70, noseMat: 'styrene' }); rk('d12', 'D12 w najciaśniejszym korpusie', { motor: 'D12', tubeD: 20 }); rk('foil', 'opływowe stateczniki, elipsa', { noseShape: 'ellipse', finEdge: 'airfoil', finT: 4, finTip: 0 });
rk('nose', 'sama głowica', {}, () => ({ ids: new Set(['nose']), y0: 0, y1: 0 })); rk('rear', 'tył po złamaniu', {}, (G) => ({ ids: new Set(['mount', 'motor', 'fin0', 'fin2']), y0: 0, y1: G.L * 0.4 }));
models.push({ id: 'rocket/pad', label: 'Wyrzutnia', family: 'rocket', build: () => done(G_(makePad(rocketGeometry({}), rkMats(), 0.9, 0.035)), { planeEps: 0.0002, ground: 0 }) }, { id: 'rocket/cradle', label: 'Podpórki', family: 'rocket', build: () => done(G_(makeCradle(rocketGeometry({}), rkMats())), { planeEps: 0.0002, ground: 0 }) }, { id: 'rocket/hangar', label: 'Hangar', family: 'rocket', build: () => done(G_(makeHangar(rkMats()).group), { planeEps: 0.002, ground: 0 }) });
models.push({ id: 'rocket/chute', label: 'Spadochron złożony', family: 'rocket', build: () => done(G_(foldedChute(rocketGeometry({})))) });

// laboratorium losowości (js/models/random/): kostka cała i ścięta, wykałaczka
import { buildDie, pickGeometry } from '../../js/models/random/die-mesh.js';
import { dieShape, NOCUT } from '../../js/behaviors/random/die.js';
for (const [id, label, cuts] of [['die', 'Kostka', NOCUT], ['die-flat', 'Kostka ścięta 4 mm', '0,0,0;0,0,0;0,0,0;0,0,0;0,0,0;4,0,0'], ['die-tilt', 'Kostka ścięta skośnie', '0,0,0;0,0,0;0,0,0;0,0,0;0,0,0;5,30,45'], ['die-many', 'Kostka ścięta z sześciu stron', '1,10,0;2,20,60;1,30,120;2,15,200;1.5,25,300;3,35,20']]) models.push({ id: `random/${id}`, label, family: 'random', build: () => done(G_(buildDie(dieShape(cuts)).group), { planeEps: 0.00001 }) });
models.push({ id: 'random/pick', label: 'Wykałaczka', family: 'random', build: () => done(G_(new THREE.Mesh(pickGeometry(0.065), new THREE.MeshStandardMaterial({ color: 0xe0c79a }))), { planeEps: 0.00001 }) });

// blackjack (js/models/cards/)
import { cardMesh, buildShoe, buildTray, buildTable, chips } from '../../js/models/cards/card-mesh.js';
for (const [id, label, f] of [['card', 'Karta', () => cardMesh(12)], ['shoe', 'But', () => { const g = buildShoe(312); g.userData.set(200); return g; }], ['tray', 'Taca na zgrane', () => { const g = buildTray(6); g.userData.set(110); return g; }], ['chips', 'Żetony', () => chips(137)], ['table', 'Stół', () => buildTable(new THREE.MeshStandardMaterial({ color: 0x1d6b3f }), ['A', 'B', 'C'])]]) models.push({ id: `cards/${id}`, label, family: 'cards', build: () => done(G_(f()), { planeEps: 0.00002 }) });

// silnik spalinowy (js/models/engine/): każda część osobno i cały silnik w czterech położeniach wału
import { buildEngine } from '../../js/models/engine/engine-mesh.js';
import { createEngine } from '../../js/behaviors/engine/engine.js';
const EN_PARTS = ['block', 'crank', 'piston', 'rings', 'cap', 'tappets', 'cam', 'cover', 'gasket', 'head', 'valves', 'headBolts', 'pushrods', 'rockers', 'rcover', 'plug', 'flywheel', 'coil', 'shroud', 'carb', 'filter', 'muffler'];
// solidy zebrane z brył, które mają się przenikać (żebra w cylindrze, śruby w gniazdach) — jak spawane i odlane w całości
for (const id of EN_PARTS) models.push({ id: `engine/${id}`, label: `Silnik: ${id}`, family: 'engine', build: () => { const k = buildEngine(), n = k.byId[id].node; n.removeFromParent(); return done(G_(n), { planeEps: 0.0001 }); } });
for (const deg of [8, 100, 250, 470]) models.push({ id: `engine/all-${deg}`, label: `Silnik złożony, ${deg}° cyklu`, family: 'engine', build: () => { const k = buildEngine(), e = createEngine(); Object.assign(e.S, { th: deg * Math.PI / 180, cyc: deg * Math.PI / 180, cycAbs: deg * Math.PI / 180 }); e.place(); e.advance(0.02, 1e9); k.pose(e); return done(G_(k.root), { planeEps: 0.0001 }); } });

// duże rakiety (js/models/launch/): każdy człon osobno, spadochron, stanowiska startowe
import { vehicle as launchVehicle } from '../../js/behaviors/launch/vehicles.js';
import { buildUnit as launchUnit, buildChute as launchChute } from '../../js/models/launch/rockets.js';
import { makePad as launchPad } from '../../js/models/launch/site.js';
{ const LM = () => { const m = {}; return new Proxy({}, { get: (o, k) => (m[k] ??= new THREE.MeshStandardMaterial({ color: 0x888888, name: String(k) })) }); };
  const lu = (kind, id, label, d = {}, sfx = '') => models.push({ id: `launch/${id}${sfx}`, label: `Duże rakiety: ${label}`, family: 'rocket', build: () => { const V = launchVehicle(kind, d), g = G_(launchUnit(V.units.find((u) => u.id === id), V, LM())); return done(g, { planeEps: 0.00005 }); } });
  lu('sounding', 'core', 'człon główny'); lu('sounding', 'core', 'człon główny, wysokie stateczniki', { span: 380, chord: 480, finT: 14, coreProp: 110 }, '-big'); lu('sounding', 'boost0', 'silnik pomocniczy'); lu('sounding', 'payload', 'zasobnik'); lu('sounding', 'nose', 'głowica'); lu('sounding', 'nose', 'głowica z tępym czubkiem', { noseR: 40 }, '-blunt');
  lu('orbital', 's1', 'pierwszy człon'); lu('orbital', 's2', 'drugi człon'); lu('orbital', 'kick', 'człon szczytowy'); lu('orbital', 'payload', 'satelita', {}, '-sat'); lu('orbital', 'fair', 'osłona ładunku');
  models.push({ id: 'launch/chute', label: 'Duże rakiety: spadochron', family: 'rocket', build: () => done(G_(launchChute(3.4).group)) }); for (const [k, e] of [['sounding', 83], ['orbital', 90]]) models.push({ id: `launch/pad-${k}`, label: `Duże rakiety: stanowisko ${k}`, family: 'rocket', build: () => { const a = e * Math.PI / 180, dir = [0, 0, 1], rail = [0, Math.sin(a), Math.cos(a)]; return done(G_(launchPad(launchVehicle(k, {}), rail, dir, LM()).group), { planeEps: 0.002, ground: 0 }); } }); }

// fajerwerki (js/models/fireworks/): barka z wyrzutniami i plaża
import { buildBarge as fwBarge } from '../../js/models/fireworks/barge.js';
import { buildBeach as fwBeach } from '../../js/models/fireworks/beach.js';
{ const LM = () => { const m = {}; return new Proxy({}, { get: (o, k) => (m[k] ??= new THREE.MeshStandardMaterial({ color: 0x888888, name: String(k), side: k === 'grass' ? THREE.DoubleSide : THREE.FrontSide })) }); }; models.push({ id: 'fireworks/barge', label: 'Fajerwerki: barka z wyrzutniami', family: 'rocket', build: () => done(G_(fwBarge(LM()).group), { planeEps: 0.002 }) }, { id: 'fireworks/beach', label: 'Fajerwerki: plaża', family: 'rocket', build: () => done(G_(fwBeach(LM())), { planeEps: 0.002 }) }); }

// gra strategiczna (js/models/war/pieces.js): pojazdy, wagony, budynki, drzewa, żołnierz — jedna siatka z barwą w wierzchołkach
import * as warPieces from '../../js/models/war/pieces.js';
{ const m = new THREE.MeshStandardMaterial({ vertexColors: true, name: 'wojna' }), add = (id, label, geo) => models.push({ id: `war/${id}`, label: `Gra strategiczna: ${label}`, family: 'war', build: () => { const g = new THREE.Group(); g.add(new THREE.Mesh(geo(), m)); return done(g, { planeEps: 0.002 }); } });
  for (const [id, label, f, a] of [['truck', 'ciężarówka dla żołnierzy', 'buildTruck'], ['supply', 'ciężarówka z zaopatrzeniem', 'buildSupply'], ['truck-far', 'ciężarówka z daleka', 'buildTruckFar', false], ['supply-far', 'zaopatrzenie z daleka', 'buildTruckFar', true], ['loco', 'lokomotywa', 'buildLoco'], ['coach', 'wagon osobowy', 'buildCoach'], ['flat', 'platforma z ciężarówkami', 'buildFlat'], ['barrack', 'koszary', 'buildBarrack'], ['hall', 'hala składu', 'buildHall'], ['house', 'dom', 'buildHouse'], ['block', 'blok', 'buildBlock'], ['conifer', 'drzewo iglaste', 'buildTree', 0], ['broadleaf', 'drzewo liściaste', 'buildTree', 1], ['conifer-far', 'iglaste z daleka', 'buildTreeFar', 0], ['broadleaf-far', 'liściaste z daleka', 'buildTreeFar', 1], ['soldier', 'żołnierz', 'buildSoldier']]) add(id, label, () => warPieces[f](a)); }
