// Piła do kamienia na mokro (stołowa, jak do płytek i do cięcia agatów): wanna z wodą, przesuwny stół na dwóch
// prowadnicach, tarcza diamentowa Ø 250 mm z ciągłym wieńcem (dolna część zanurzona w wodzie), silnik 0,9 kW z boku
// wanny na wałku, osłona nad tarczą z dwiema dyszami — pompka w wannie tłoczy wodę wężykiem, strugi lecą na wieniec
// tuż przed miejscem cięcia (chłodzenie i wypłukiwanie pyłu). Włącznik I / O na przedniej ściance.
// Układ modelu: początek na spodzie wanny (na blacie stołu), Y w górę, płaszczyzna tarczy x = 0, posuw stołu wzdłuż
// osi z (od operatora: −z). Wymiary w metrach, jak w prawdziwych piłach tego typu.
//
// makeStoneSaw({ mats }) → { group, table, tableTop, blade, bladeC, bladeR, kerf, waterY, nozzles, buttons,
//   setTable(z), setSpin(rps), tick(dt), press(name, f) }
//   mats — materiały z MatKit (painted, steel, alu, rubber); brak — proste materiały fizyczne
import * as THREE from '../../../vendor/three/three.module.js';

export const SAW = {
  tub: [0.64, 0.13, 0.46],   // wanna: szerokość (x), wysokość, głębokość (z)
  bladeD: 0.25, bladeT: 0.0016, rimT: 0.0022, rimW: 0.008,   // tarcza: średnica, grubość rdzenia, wieńca (rzaz), szerokość wieńca
  tableTop: 0.17, tableL: 0.34, tableW: 0.38, slot: 0.012,   // stół: wysokość blatu nad spodem wanny, długość (z), szerokość (x), szczelina na tarczę
  bladeY: 0.14,              // oś tarczy nad spodem wanny (tarcza wystaje 9,5 cm ponad stół)
  waterY: 0.085,             // poziom wody w wannie
  rpm: 2900,                 // obroty silnika (2 bieguny, 50 Hz, z poślizgiem)
  travel: [-0.2, 0.2],       // zakres przesuwu stołu (z)
};

// UV w metrach / kafel (rzut na płaszczyznę prostopadłą do dominującej osi normalnej) — tekstury MatKit w prawdziwej skali
export function worldUV(geo, tile = 1) {
  const p = geo.attributes.position, n = geo.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)), x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const [u, v] = ax >= ay && ax >= az ? [z, y] : ay >= az ? [x, z] : [x, y];
    uv[i * 2] = u / tile; uv[i * 2 + 1] = v / tile;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return geo;
}

// tarcza: rdzeń stalowy szlifowany koncentrycznie, nacięcia dylatacyjne, otwór Ø 25,4 mm, wieniec z nasypem diamentowym;
// wersja rozmyta (obraz uśredniony po kącie) — pokazywana, gdy tarcza kręci się szybciej, niż oko nadąża
function bladeTextures() {
  const S = 1024, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), R = S / 2;
  const g = x.createRadialGradient(R, R, 0, R, R, R); g.addColorStop(0, '#9aa0a5'); g.addColorStop(0.5, '#c3c8cc'); g.addColorStop(0.9, '#aab0b5'); g.addColorStop(1, '#8f959a');
  x.fillStyle = g; x.beginPath(); x.arc(R, R, R, 0, Math.PI * 2); x.fill();
  // ślady szlifowania (okręgi)
  for (let r = 30; r < R * 0.93; r += 2.5) { x.strokeStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '40,45,50'},${0.03 + Math.random() * 0.05})`; x.lineWidth = 1; x.beginPath(); x.arc(R, R, r, 0, Math.PI * 2); x.stroke(); }
  // wieniec diamentowy: 6,4 % promienia (8 mm z 125 mm), ziarno
  const rimIn = R * (1 - 0.008 / 0.125);
  x.fillStyle = '#4a4c4f'; x.beginPath(); x.arc(R, R, R, 0, Math.PI * 2); x.arc(R, R, rimIn, 0, Math.PI * 2, true); x.fill();
  for (let i = 0; i < 9000; i++) { const a = Math.random() * Math.PI * 2, r = rimIn + Math.random() * (R - rimIn); x.fillStyle = Math.random() < 0.2 ? 'rgba(240,240,230,0.9)' : 'rgba(20,20,22,0.6)'; x.fillRect(R + Math.cos(a) * r, R + Math.sin(a) * r, 1.5, 1.5); }
  // nacięcia dylatacyjne (laserem): 8 krótkich szczelin od wieńca z otworkiem na końcu
  x.strokeStyle = '#1a1c1e'; x.lineWidth = 3; x.fillStyle = '#1a1c1e';
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, r0 = rimIn, r1 = rimIn - R * 0.12; x.beginPath(); x.moveTo(R + Math.cos(a) * R, R + Math.sin(a) * R); x.lineTo(R + Math.cos(a + 0.04) * r1, R + Math.sin(a + 0.04) * r1); x.stroke(); x.beginPath(); x.arc(R + Math.cos(a + 0.04) * r1, R + Math.sin(a + 0.04) * r1, 5, 0, Math.PI * 2); x.fill(); void r0; }
  // napis producenta (wymyślony) i strzałka kierunku obrotu
  x.save(); x.translate(R, R); x.fillStyle = 'rgba(20,30,60,0.85)'; x.font = 'bold 34px sans-serif'; x.textAlign = 'center';
  x.fillText('DIAMANT · 250 × 1,6 × 25,4', 0, -R * 0.45); x.fillText('max 6100 min⁻¹ · KAMIEŃ / AGAT', 0, R * 0.5);
  x.beginPath(); x.arc(0, 0, R * 0.32, -0.6, 0.6); x.lineWidth = 6; x.strokeStyle = 'rgba(20,30,60,0.8)'; x.stroke(); x.restore();
  // kołnierz i otwór
  x.fillStyle = '#6b7075'; x.beginPath(); x.arc(R, R, R * 0.24, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#2a2c2e'; x.beginPath(); x.arc(R, R, R * 0.1, 0, Math.PI * 2); x.fill();
  const sharp = new THREE.CanvasTexture(c); sharp.colorSpace = THREE.SRGBColorSpace; sharp.anisotropy = 8;
  // rozmycie po kącie
  const b = document.createElement('canvas'); b.width = b.height = S; const y = b.getContext('2d'); const N = 72;
  for (let i = 0; i < N; i++) { y.save(); y.globalAlpha = 1 / (i + 1); y.translate(R, R); y.rotate((i / N) * Math.PI * 2); y.drawImage(c, -R, -R); y.restore(); }
  const blur = new THREE.CanvasTexture(b); blur.colorSpace = THREE.SRGBColorSpace; blur.anisotropy = 8;
  return { sharp, blur };
}

export function makeStoneSaw({ mats = {} } = {}) {
  const group = new THREE.Group(); group.name = 'stoneSaw';
  const M = {
    painted: mats.painted || new THREE.MeshStandardMaterial({ color: 0x2f5fa8, roughness: 0.45, metalness: 0.3 }),
    steel: mats.steel || new THREE.MeshStandardMaterial({ color: 0xb9bec2, roughness: 0.3, metalness: 1 }),
    alu: mats.alu || new THREE.MeshStandardMaterial({ color: 0xc9cdd1, roughness: 0.35, metalness: 1 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x2b2d30, roughness: 0.55, metalness: 0.4 }),
    rubber: new THREE.MeshStandardMaterial({ color: 0x18191a, roughness: 0.9 }),
    copper: new THREE.MeshStandardMaterial({ color: 0xc27a4a, roughness: 0.3, metalness: 1 }),
    hose: new THREE.MeshPhysicalMaterial({ color: 0xe8f2f0, roughness: 0.15, transmission: 0.8, thickness: 0.002, ior: 1.5, transparent: true }),
    green: new THREE.MeshStandardMaterial({ color: 0x1d9a3a, roughness: 0.4 }), red: new THREE.MeshStandardMaterial({ color: 0xc0261c, roughness: 0.4 }),
    white: new THREE.MeshStandardMaterial({ color: 0xe9e9e4, roughness: 0.5 }),
  };
  const add = (geo, mat, x, y, z, parent = group, name = '') => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; if (name) m.name = name; parent.add(m); return m; };
  const box = (w, h, d, mat, x, y, z, parent, name, tile = 0.5) => add(worldUV(new THREE.BoxGeometry(w, h, d), tile), mat, x, y, z, parent, name);
  const [TW, TH, TD] = SAW.tub, wt = 0.0015;

  /* wanna: dno, cztery ścianki, wywinięty rant */
  box(TW, wt * 2, TD, M.painted, 0, wt, 0, group, 'tubFloor');
  box(TW, TH, wt * 2, M.painted, 0, TH / 2, TD / 2, group, 'tubFront'); box(TW, TH, wt * 2, M.painted, 0, TH / 2, -TD / 2, group, 'tubBack');
  box(wt * 2, TH, TD - wt * 4, M.painted, TW / 2, TH / 2, 0, group, 'tubRight'); box(wt * 2, TH, TD - wt * 4, M.painted, -TW / 2, TH / 2, 0, group, 'tubLeft');
  for (const [w, d, x, z] of [[TW + 0.02, 0.012, 0, TD / 2 + 0.006], [TW + 0.02, 0.012, 0, -TD / 2 - 0.006], [0.012, TD, TW / 2 + 0.006, 0], [0.012, TD, -TW / 2 - 0.006, 0]]) box(w, 0.003, d, M.painted, x, TH, z, group, 'tubRim');
  // gumowe stopki
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(new THREE.CylinderGeometry(0.018, 0.02, 0.0115, 16), M.rubber, sx * (TW / 2 - 0.04), -0.00605, sz * (TD / 2 - 0.04), group, 'foot');

  /* prowadnice stołu: dwa pręty Ø 20 mm na wspornikach */
  const railY = SAW.tableTop - 0.03;
  for (const sx of [-1, 1]) {
    const r = add(new THREE.CylinderGeometry(0.01, 0.01, TD + 0.02, 24).rotateX(Math.PI / 2), M.steel, sx * 0.2, railY, 0, group, 'rail');
    void r;
    for (const sz of [-1, 1]) { box(0.03, railY - TH + 0.012, 0.02, M.dark, sx * 0.2, (railY + TH) / 2, sz * (TD / 2 + 0.0145), group, 'railPost'); }
  }

  /* stół przesuwny: dwie płyty aluminiowe ze szczeliną na tarczę, połączone poprzeczkami z przodu i z tyłu (pod blatem,
     poza zasięgiem tarczy), wózki z rolkami na prowadnicach, gumowa mata */
  const table = new THREE.Group(); table.name = 'table'; group.add(table);
  const tT = 0.012, halfW = (SAW.tableW - SAW.slot) / 2;
  for (const sx of [-1, 1]) {
    box(halfW, tT, SAW.tableL, M.alu, sx * (SAW.slot / 2 + halfW / 2), SAW.tableTop - tT / 2, 0, table, 'tablePlate', 0.3);
    box(halfW - 0.01, 0.003, SAW.tableL - 0.02, M.rubber, sx * (SAW.slot / 2 + halfW / 2), SAW.tableTop + 0.001, 0, table, 'tableMat', 0.3);   // mata wklejona w blat
    for (const sz of [-1, 1]) add(new THREE.CylinderGeometry(0.014, 0.014, 0.03, 20).rotateZ(Math.PI / 2), M.dark, sx * 0.2, railY + 0.022, sz * (SAW.tableL / 2 - 0.04), table, 'roller');
  }
  for (const sz of [-1, 1]) box(SAW.tableW, 0.016, 0.02, M.alu, 0, SAW.tableTop - tT - 0.008, sz * (SAW.tableL / 2 - 0.01), table, 'tableBar', 0.3);
  // ogranicznik z tyłu blatu (kątownik), żeby kamień nie zsuwał się w stronę operatora
  for (const sx of [-1, 1]) box(halfW - 0.03, 0.025, 0.004, M.alu, sx * (SAW.slot / 2 + halfW / 2 + 0.01), SAW.tableTop + 0.0125, SAW.tableL / 2 - 0.006, table, 'tableStop', 0.3);

  /* tarcza: rdzeń (tekstura ostra i rozmyta), wieniec diamentowy (grubszy od rdzenia — szerokość rzazu), kołnierze, nakrętka */
  const R = SAW.bladeD / 2, tex = bladeTextures(), blade = new THREE.Group(); blade.name = 'blade'; blade.position.set(0, SAW.bladeY, 0); group.add(blade);
  const spinner = new THREE.Group(); blade.add(spinner);
  const discGeo = new THREE.CylinderGeometry(R - SAW.rimW + 0.001, R - SAW.rimW + 0.001, SAW.bladeT, 128, 1).rotateZ(Math.PI / 2);   // rdzeń wchodzi 1 mm w wieniec
  const coreM = new THREE.MeshStandardMaterial({ map: tex.sharp, roughness: 0.28, metalness: 0.9 });
  const core = add(discGeo, coreM, 0, 0, 0, spinner, 'bladeCore');
  const blurM = new THREE.MeshStandardMaterial({ map: tex.blur, color: 0xb0b4b8, roughness: 0.45, metalness: 0.7, transparent: true, opacity: 0, depthWrite: false });
  const blur = add(new THREE.CylinderGeometry(R, R, SAW.rimT + 0.0004, 128, 1).rotateZ(Math.PI / 2), blurM, 0, 0, 0, blade, 'bladeBlur'); blur.castShadow = false; blur.renderOrder = 3;
  const rimM = new THREE.MeshStandardMaterial({ color: 0x45474a, roughness: 0.85, metalness: 0.3 });
  // wieniec: pierścień o przekroju prostokąta (szerokość 8 mm, grubość = rzaz), bryła zamknięta
  const rh = SAW.rimT / 2, rimProf = [new THREE.Vector2(R - SAW.rimW, -rh), new THREE.Vector2(R, -rh), new THREE.Vector2(R, rh), new THREE.Vector2(R - SAW.rimW, rh), new THREE.Vector2(R - SAW.rimW, -rh)];
  const rim = add(new THREE.LatheGeometry(rimProf, 128).rotateZ(-Math.PI / 2), rimM, 0, 0, 0, spinner, 'bladeRim');
  void core; void rim;
  for (const sx of [-1, 1]) add(new THREE.CylinderGeometry(0.03, 0.03, 0.005, 40).rotateZ(Math.PI / 2), M.steel, sx * 0.003, 0, 0, spinner, 'flange');   // kołnierze dociskają rdzeń (wchodzą 0,3 mm)
  add(new THREE.CylinderGeometry(0.014, 0.014, 0.01, 6).rotateZ(Math.PI / 2), M.steel, -0.0098, 0, 0, spinner, 'nut');
  // wałek do silnika (przez prawą ściankę wanny)
  add(new THREE.CylinderGeometry(0.009, 0.009, TW / 2 + 0.042, 24).rotateZ(Math.PI / 2), M.steel, (TW / 2 + 0.042) / 2 - 0.012, SAW.bladeY, 0, group, 'arbor');   // od nakrętki do silnika
  // łożysko w ściance
  add(new THREE.CylinderGeometry(0.022, 0.022, 0.034, 24).rotateZ(Math.PI / 2), M.dark, TW / 2, SAW.bladeY, 0, group, 'bearing');

  /* silnik: korpus z żebrami, pokrywa wentylatora, tabliczka, wspornik */
  const motor = new THREE.Group(); motor.name = 'motor'; motor.position.set(TW / 2 + 0.1, SAW.bladeY, 0); group.add(motor);
  add(new THREE.CylinderGeometry(0.055, 0.055, 0.15, 40).rotateZ(Math.PI / 2), M.painted, 0, 0, 0, motor, 'motorBody');
  for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; const f = box(0.13, 0.006, 0.012, M.painted, 0, Math.cos(a) * 0.058, Math.sin(a) * 0.058, motor, 'fin'); f.rotation.x = -a; }
  add(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 40).rotateZ(Math.PI / 2), M.dark, 0.095, 0, 0, motor, 'fanCover');
  add(new THREE.CylinderGeometry(0.057, 0.06, 0.012, 40).rotateZ(Math.PI / 2), M.dark, -0.08, 0, 0, motor, 'endShield');
  box(0.05, 0.03, 0.002, M.white, 0, 0.02, 0.0565, motor, 'plate', 0.1);
  box(0.11, SAW.bladeY - 0.052, 0.08, M.dark, TW / 2 + 0.1, (SAW.bladeY - 0.052) / 2, 0, group, 'motorFoot');   // łapa wchodzi 3 mm w korpus (żebro na dole w łapie)
  // skrzynka zaciskowa
  box(0.05, 0.03, 0.05, M.dark, TW / 2 + 0.1, SAW.bladeY + 0.07, 0, group, 'terminalBox');

  /* osłona nad tarczą: łuk z blachy nad górą tarczy (od 25° przed szczytem do 80° za nim), boki, ramię z tyłu */
  const guard = new THREE.Group(); guard.name = 'guard'; guard.position.set(0, SAW.bladeY, 0); group.add(guard);
  const gR = R + 0.012, gW = 0.034, a0 = -25 * Math.PI / 180, a1 = 80 * Math.PI / 180;   // kąt od szczytu, dodatni w stronę −z (do tyłu)
  { const sh = new THREE.CylinderGeometry(gR, gR, gW, 48, 1, true, Math.PI / 2 + a0, a1 - a0).rotateZ(Math.PI / 2); add(sh, M.painted, 0, 0, 0, guard, 'guardTop').material = new THREE.MeshStandardMaterial({ color: 0x2f5fa8, roughness: 0.45, metalness: 0.3, side: THREE.DoubleSide }); }   // blacha — widać ją z obu stron
  for (const sx of [-1, 1]) { const ring = new THREE.RingGeometry(R - 0.012, gR, 48, 1, Math.PI / 2 + a0, a1 - a0); ring.rotateY(Math.PI / 2); add(ring, M.painted, sx * gW / 2, 0, 0, guard, 'guardSide').material = new THREE.MeshStandardMaterial({ color: 0x2f5fa8, roughness: 0.45, metalness: 0.3, side: THREE.DoubleSide }); }
  // ramię osłony: słupek przy tylnej ściance i poziomy wysięgnik
  const postZ = -TD / 2 + 0.03, armY = SAW.bladeY + gR * Math.cos(a1) + 0.02;
  box(0.02, armY - 0.01, 0.02, M.dark, 0, (armY + 0.01) / 2, postZ, group, 'guardPost');
  const zEnd = -gR * Math.sin(a1); box(0.016, 0.016, Math.abs(postZ - zEnd), M.dark, 0, armY, (postZ + zEnd) / 2, group, 'guardArm');

  /* dysze: rurki miedziane Ø 6 mm po obu stronach osłony z przodu, wylot skierowany na wieniec tuż przed szczytem */
  const nozzles = [];
  const nzA = a0 + 0.06, nzP = new THREE.Vector3(0, SAW.bladeY + (gR + 0.008) * Math.cos(nzA), -(gR + 0.008) * Math.sin(nzA));
  for (const sx of [-1, 1]) {
    const o = nzP.clone().add(new THREE.Vector3(sx * 0.009, 0, 0.004)), hit = new THREE.Vector3(0, SAW.bladeY + R * Math.cos(-0.32), -R * Math.sin(-0.32));
    const dir = hit.clone().sub(o).normalize();
    const tube = add(new THREE.CylinderGeometry(0.003, 0.003, 0.03, 12).translate(0, -0.015, 0), M.copper, o.x, o.y, o.z, group, 'nozzle');
    tube.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir); tube.position.copy(o).addScaledVector(dir, -0.03);
    nozzles.push({ origin: o.clone(), dir, hitY: hit.y });
  }
  // pompka w wannie (lewy tylny róg) i wężyk do dysz po słupku osłony
  box(0.06, 0.05, 0.05, M.dark, -TW / 2 + 0.06, 0.0285, -TD / 2 + 0.06, group, 'pump');
  { const pts = [new THREE.Vector3(-TW / 2 + 0.06, 0.055, -TD / 2 + 0.06), new THREE.Vector3(-0.1, 0.11, postZ + 0.01), new THREE.Vector3(-0.02, armY - 0.06, postZ + 0.012), new THREE.Vector3(-0.015, armY + 0.02, postZ + 0.03),
      new THREE.Vector3(-0.02, armY + 0.025, zEnd), new THREE.Vector3(-0.02, nzP.y + 0.02, nzP.z - 0.01), new THREE.Vector3(-0.009, nzP.y + 0.006, nzP.z + 0.004)];
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.004, 10), M.hose, 0, 0, 0, group, 'hose'); }

  /* włącznik: skrzynka na przedniej ściance po prawej, przyciski I (zielony) i O (czerwony) */
  const sw = new THREE.Group(); sw.name = 'switch'; sw.position.set(0.21, TH - 0.045, TD / 2 + 0.0225); group.add(sw);
  box(0.075, 0.06, 0.04, M.dark, 0, 0, 0, sw, 'switchBox', 0.1);
  const buttons = {};
  for (const [nm, x, mat] of [['on', -0.018, M.green], ['off', 0.018, M.red]]) {
    const b = add(new THREE.CylinderGeometry(0.011, 0.011, 0.01, 24).rotateX(Math.PI / 2), mat, x, 0.004, 0.024, sw, 'button-' + nm);
    buttons[nm] = { mesh: b, rest: 0.024, at: new THREE.Vector3(x, 0.004, 0.029) };
  }

  /* woda w wannie (mętna od pyłu kamiennego) — powierzchnia; materiał podaje scena (LiquidKit) */
  const waterGeo = new THREE.PlaneGeometry(TW - 0.006, TD - 0.006).rotateX(-Math.PI / 2);

  let angle = 0, rps = 0;
  const api = {
    group, table, blade, spinner, tableTop: SAW.tableTop, bladeC: new THREE.Vector3(0, SAW.bladeY, 0), bladeR: R, kerf: SAW.rimT, waterY: SAW.waterY, waterGeo, nozzles, buttons,
    setTable(z) { table.position.z = Math.max(SAW.travel[0], Math.min(SAW.travel[1], z)); },
    // obroty (obr./s); obraz: do ~6 obr./s widać tarczę, szybciej — rozmyty dysk (oko nie nadąża)
    setSpin(v) { rps = v; },
    get rps() { return rps; },
    tick(dt) {
      angle = (angle + rps * dt * Math.PI * 2) % (Math.PI * 2);
      const b = Math.max(0, Math.min(1, (rps - 4) / 6));
      blurM.opacity = b; spinner.visible = b < 0.98;
      spinner.rotation.x = angle;   // góra tarczy idzie do operatora (+z), przód w dół — jak w piłach stołowych
      blur.rotation.x = angle * 0.02;
    },
    // przycisk wciśnięty o f ∈ [0, 1] (5 mm skoku)
    press(name, f) { const b = buttons[name]; b.mesh.position.z = b.rest - 0.005 * Math.max(0, Math.min(1, f)); },
  };
  return api;
}
