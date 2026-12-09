// Laboratorium chemiczne — tryb gry (labs/chem-play.html): nakładka na scenę zamiast okien.
// Mysz:
//  - LPM klik — zaznacza obiekt (naczynie, butelkę, palnik, statyw, mieszadło, stojak, dygestorium); jego właściwości
//    w karcie w rogu ekranu, czynności w pierścieniu przy obiekcie;
//  - LPM przytrzymany (albo przeciągnięty) — przenosi: na stole widać ducha tam, gdzie obiekt stanie (zielony — wolne,
//    czerwony — nie zmieści się; podpis celu: trójnóg, mieszadło, stojak, uchwyt statywu). Prawdziwy obiekt zostaje na
//    miejscu do puszczenia przycisku;
//  - naczynie albo butelka przeciągnięte nad inne naczynie — przelewanie: po puszczeniu okienko z ilością (kółko myszy
//    zmienia ilość);
//  - LPM przeciągany po pustym miejscu albo PPM przeciągany — obrót kamery; PPM klik — menu (dodaj sprzęt, odczynnik,
//    czynności); kółko — przybliżenie; Esc — odznacza, zamyka okienka.
// Pasek ikon na dole otwiera szuflady (sprzęt, odczynniki, pierwiastki, tablica, elektrochemia, pokazy, widok) — w nich
// te same panele co w zwykłym laboratorium. Chemia i scena — chemistry.js (C — kontekst z wnętrza laboratorium).

export function mountPlay(C) {
  const { THREE, T, num, el, $ } = C;
  const cv = C.cv;

  /* ---------- karta właściwości (róg ekranu) ---------- */
  let sel = null;   // { kind: 'vessel' | 'burner' | 'stand' | 'stirrer' | 'rack' | 'hood', ref }
  const card = $('pCard'), body = $('pCardBody'), title = $('pCardTitle');
  $('pCardFold').onclick = () => card.classList.toggle('folded');
  function showCard() {
    const k = !sel ? 'none' : sel.kind === 'rack' ? 'none' : sel.kind;
    for (const d of body.children) d.hidden = d.dataset.for !== k;
    title.textContent = !sel ? T('Nic nie zaznaczono', 'Nothing selected') : sel.kind === 'vessel' ? sel.ref.name : sel.kind === 'burner' ? T('Palnik Bunsena', 'Bunsen burner') : sel.kind === 'stand' ? T('Statyw', 'Stand') : sel.kind === 'stirrer' ? T('Mieszadło magnetyczne', 'Magnetic stirrer') : sel.kind === 'hood' ? T('Dygestorium i powietrze', 'Fume hood and air') : T('Stojak na probówki', 'Test-tube rack');
    card.classList.toggle('empty', !sel);
  }
  function choose(o) {
    sel = o;
    if (!o || o.kind !== 'vessel') C.select(null); else C.select(o.ref);
    if (o && o.kind === 'stand') C.selectStand(o.ref);
    if (o && o.kind === 'burner') C.burnerUI();
    if (o && o.kind === 'stirrer') C.stirUI();
    if (o && o.kind === 'hood') C.hoodUI();
    showCard(); buildRing();
  }

  /* ---------- wybieranie obiektu pod kursorem ---------- */
  const shown = (o) => { for (let x = o; x; x = x.parent) if (!x.visible) return false; return true; };
  const vesselOf = (obj) => { for (let x = obj; x; x = x.parent) { const v = x.userData && x.userData.vid != null ? C.byId(x.userData.vid) : null; if (v) return v; } return null; };
  function pickVesselNot(skip) {
    const hits = C.ray.intersectObjects(C.vessels.map((v) => v.group), true);
    for (const h of hits) { if (!shown(h.object) || h.object.isInstancedMesh) continue; const v = vesselOf(h.object); if (v && v !== skip) return v; }
    return null;
  }
  function pickAny() {
    const v = C.pickVessel(); if (v) return { kind: 'vessel', ref: v };
    const o = C.pickStand();
    if (o && o.st) return { kind: 'stand', ref: o.st };
    if (o && o.m) return { kind: 'stirrer', ref: o.m };
    if (o && o.th && o.th.in) return { kind: 'vessel', ref: C.byId(o.th.in) };
    const r = C.pickRack(); if (r) return { kind: 'rack', ref: r.r || r };
    if (C.ray.intersectObject(C.burner.group, true).some((h) => shown(h.object))) return { kind: 'burner', ref: C.burner };
    if (C.ray.intersectObject(C.HOOD.group, true).some((h) => shown(h.object))) return { kind: 'hood', ref: C.HOOD };
    return null;
  }

  /* ---------- duch (półprzezroczysta kopia) ---------- */
  const ghostMat = new THREE.MeshBasicMaterial({ color: 0x5fd0a0, transparent: true, opacity: 0.38, depthWrite: false });
  const COL = { ok: 0x5fd0a0, bad: 0xe04b50, pour: 0x6fb6ff, idle: 0xc8d0da };
  let ghost = null;
  // kopie widocznych siatek (te same geometrie) w układzie korzenia obiektu — bez klonowania userData (ma odwołania cykliczne)
  function makeGhost(root) {
    root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), g = new THREE.Group();
    root.traverse((o) => { if (!o.isMesh || o.isInstancedMesh || o.geometry.isInstancedBufferGeometry || o.userData.gpuShape || !shown(o)) return;   /* kształt z shadera (bąble) — z płaskim materiałem byłby kulą 1 m */ const m = new THREE.Mesh(o.geometry, ghostMat); m.matrixAutoUpdate = false; m.matrix.multiplyMatrices(inv, o.matrixWorld); m.renderOrder = 30; g.add(m); });
    C.scene.add(g); return g;
  }
  function dropGhost() { if (ghost) { C.scene.remove(ghost); ghost = null; } }
  const tip = $('pTip');
  function showTip(text, x, y, cls = '') { tip.hidden = !text; if (!text) return; tip.textContent = text; tip.className = `pTip ${cls}`; tip.style.left = `${x + 16}px`; tip.style.top = `${y + 14}px`; }

  /* ---------- gdzie stanie naczynie (te same reguły co przeciąganie w zwykłym laboratorium) ---------- */
  const near2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  function placeVessel(v, p0) {
    const p = C.onSurface(p0, 0.08, 0.08, 0.06), bad = (why, q) => ({ ok: false, pos: (q || p).clone().setY(C.TOP), label: why });
    if (v.g.def.kind === 'funnel') { const o = C.glassOf().find((x) => x !== v && !x.burette && x.g.def.kind !== 'funnel' && near2(x.pos, p) < x.g.rim.r + 0.02); if (o) return { ok: true, kind: 'funnelOn', o, pos: new THREE.Vector3(o.pos.x, o.pos.y + o.g.rim.y, o.pos.z), label: T(`Lejek w: ${o.name}`, `Funnel into: ${o.name}`) }; }
    if (v.gid === 'tube') { const s = C.freeSlotNear(p, v); if (s) return { ok: true, kind: 'rack', s, pos: C.slotPos(s.r, s.i), label: T('Do stojaka', 'Into the rack') }; }
    if (C.racks.some((r) => Math.abs(p.x - r.pos.x) < 0.1 + C.radiusOf(v) && Math.abs(p.z - r.pos.z) < 0.05 + C.radiusOf(v))) return bad(T('Tu stoi stojak', 'A rack stands here'));
    const nearB = near2(p, C.TRIPOD) < 0.09, ms = C.stirrers.find((m) => near2(p, m.pos) < 0.07);
    const q = nearB ? C.TRIPOD.clone() : ms ? ms.pos.clone().setY(ms.pos.y + C.STIRRER.top) : p.clone().setY(C.TOP);
    if (!nearB && q.distanceTo(C.BURNER_POS) < 0.13) return bad(T('Za blisko palnika', 'Too close to the burner'));
    if (!ms && C.stirrers.some((m) => near2(q, m.pos) < 0.14 + C.radiusOf(v))) return bad(T('Tu stoi mieszadło', 'A stirrer stands here'));
    if (v.g.def.kind !== 'funnel' && C.vessels.some((o) => o !== v && !o.reagent && !o.heldBy && !o.burette && !o.onV && near2(o.pos, q) < C.radiusOf(o) + C.radiusOf(v) + 0.005)) return bad(T('Zajęte — stoi tu inne naczynie', 'Taken — another vessel stands here'), q);
    if (nearB && C.vessels.some((o) => o !== v && o.onBurner)) return bad(T('Na trójnogu stoi już naczynie', 'A vessel already stands on the tripod'), q);
    const n = C.rigs.nearAtt(q, v);
    if (n) return { ok: true, kind: 'clamp', n, pos: q, label: T(`Do uchwytu statywu (${T(C.ATTACH[n.a.kind].name, C.ATTACH[n.a.kind].nameEn).toLowerCase()})`, `Into the stand (${C.ATTACH[n.a.kind].nameEn.toLowerCase()})`) };
    return { ok: true, kind: nearB ? 'tripod' : ms ? 'stirrer' : 'bench', pos: q, label: nearB ? T('Na trójnóg — nad palnikiem', 'Onto the tripod — over the burner') : ms ? T('Na mieszadło', 'Onto the stirrer') : '' };
  }
  function applyVessel(v, pl) {
    if (v.heldBy) C.rigs.release(v);
    v.onV = null;
    if (v.inRack && pl.kind !== 'rack') { v.inRack.r.tubes.delete(v.inRack.i); v.inRack = null; }
    if (pl.kind === 'rack') { C.putInRack(v, pl.s.r, pl.s.i); return; }
    if (pl.kind === 'funnelOn') { v.onV = pl.o.id; return; }
    v.onBurner = pl.kind === 'tripod';
    if (pl.kind === 'clamp') { v.pos.copy(pl.pos); v.home.copy(pl.pos); C.rigs.hold(pl.n.st, pl.n.a, v); C.standUI(); return; }
    C.flight(v, pl.pos.clone(), null, 0.35, () => v.home.copy(v.pos));
  }

  /* ---------- przenoszenie ---------- */
  let press = null, carry = null, orbitDrag = null;
  const canCarry = (o) => o && ((o.kind === 'vessel' && !o.ref.anim && !o.ref.burette) || o.kind === 'stirrer' || o.kind === 'rack' || o.kind === 'stand');
  const pourable = (v) => v.reagent || v.metalJar || v.mix.Vtot > 1e-7 || Object.keys(v.mix.main.s || {}).length;
  function startCarry(o) {
    carry = { o, pl: null, tgt: null };
    const root = o.kind === 'vessel' ? o.ref.group : o.kind === 'stirrer' ? o.ref.obj.group : o.kind === 'rack' ? o.ref.obj.group : o.ref.group;
    ghost = makeGhost(root); root.getWorldPosition(ghost.position); root.getWorldQuaternion(ghost.quaternion);
    cv.style.cursor = 'grabbing'; ring.hidden = true;
  }
  function updateCarry(e) {
    const { o } = carry; C.pointer(e); const p = C.benchPoint();
    if (o.kind === 'vessel') {
      const v = o.ref, tgt = pourable(v) ? pickVesselNot(v) : null;
      if (tgt && !tgt.reagent && (v.reagent || v.metalJar || !tgt.burette)) {
        carry.tgt = tgt; carry.pl = null; ghostMat.color.setHex(COL.pour);
        const top = new THREE.Vector3(tgt.pos.x, tgt.pos.y + (tgt.g.rim ? tgt.g.rim.y : 0.1) + 0.05, tgt.pos.z), dir = new THREE.Vector3().subVectors(C.camera.position, top).setY(0).normalize();
        ghost.position.copy(top).addScaledVector(dir, -0.03); ghost.quaternion.setFromAxisAngle(new THREE.Vector3(-dir.z, 0, dir.x), 1.1);
        const what = v.reagent ? T(`${v.name} → ${tgt.name}`, `${v.name} → ${tgt.name}`) : T(`Przelej do: ${tgt.name}`, `Pour into: ${tgt.name}`);
        showTip(what, e.clientX, e.clientY, 'pour'); return;
      }
      carry.tgt = null; ghost.quaternion.copy(v.quat);
      if (!p) return;
      if (v.reagent || v.metalJar) { carry.pl = null; ghostMat.color.setHex(COL.idle); ghost.position.copy(C.onSurface(p, 0.08, 0.08, 0.06)).setY(C.TOP + 0.08); showTip(T('Upuść nad naczyniem, żeby wlać', 'Drop over a vessel to pour'), e.clientX, e.clientY); return; }
      const pl = carry.pl = placeVessel(v, p); ghost.position.copy(pl.pos); ghostMat.color.setHex(pl.ok ? COL.ok : COL.bad);
      showTip(pl.label, e.clientX, e.clientY, pl.ok ? '' : 'bad'); return;
    }
    if (!p) return;
    const q = o.kind === 'stirrer' ? C.onSurface(p, 0.1, 0.03, 0.15) : o.kind === 'rack' ? C.onSurface(p, 0.1, 0.08, 0.06) : C.onSurface(p, 0.1, 0.03, 0.1);
    carry.pl = { ok: true, pos: q.setY(C.TOP) }; ghost.position.copy(q); ghostMat.color.setHex(COL.ok); showTip('', 0, 0);
  }
  function endCarry() {
    const { o, pl, tgt } = carry; carry = null; dropGhost(); showTip(''); cv.style.cursor = '';
    if (o.kind === 'vessel') {
      if (tgt) { askAmount(o.ref, tgt); return; }
      if (pl && pl.ok) { applyVessel(o.ref, pl); choose({ kind: 'vessel', ref: o.ref }); }
      else if (pl) C.status(pl.label);
      return;
    }
    if (!pl) return;
    if (o.kind === 'stirrer') { const m = o.ref, dx = pl.pos.x - m.pos.x, dz = pl.pos.z - m.pos.z; for (const v of C.vessels) if (C.onStirrer(v) === m) { v.pos.x += dx; v.pos.z += dz; v.home.copy(v.pos); } m.pos.copy(pl.pos); m.obj.group.position.copy(m.pos); }
    else if (o.kind === 'rack') { o.ref.pos.copy(pl.pos); o.ref.obj.group.position.copy(pl.pos); }
    else if (o.kind === 'stand') o.ref.pos.copy(pl.pos);
    choose(o);
  }

  /* ---------- przelewanie: okienko z ilością ---------- */
  const pop = $('pPop');
  function askAmount(src, dst, at) {
    const R = src.reagent ? C.REAGENTS[src.reagent] : null, jar = src.metalJar;
    const unit = jar || (R && R.solid) ? 'g' : R && R.drops ? T('kropli', 'drops') : 'ml';
    const avail = src.reagent ? Infinity : jar ? Infinity : src.mix.Vtot * 1000;
    const steps = jar ? [0.05, 0.1, 0.3, 1] : R && R.solid ? [0.1, 0.5, 1, 2, 5] : R && R.drops ? [1, 2, 5, 10] : [1, 5, 10, 25, 50];
    let amt = Math.min(avail, jar ? 0.1 : R && R.solid ? 1 : R && R.drops ? 2 : 10);
    const inp = el('input', { type: 'number', min: 0, step: jar ? 0.01 : R && R.solid ? 0.1 : 1, value: String(amt) });
    const set = (x) => { amt = Math.max(0, Math.min(avail, +x || 0)); inp.value = String(+amt.toFixed(jar || (R && R.solid) ? 2 : 1)); };
    inp.oninput = () => { amt = +inp.value || 0; };
    pop.onwheel = (e) => { e.preventDefault(); const k = e.deltaY < 0 ? 1 : -1, st = jar ? 0.01 : R && R.solid ? 0.1 : R && R.drops ? 1 : amt < 10 ? 1 : 5; set(amt + k * st); };
    const quick = steps.filter((x) => x <= avail).map((x) => { const b = el('button', { type: 'button', textContent: `${num(x, x < 1 ? 2 : 0)}` }); b.onclick = () => set(x); return b; });
    if (Number.isFinite(avail)) { const b = el('button', { type: 'button', textContent: T('wszystko', 'all') }); b.onclick = () => set(avail); quick.push(b); }
    const go = el('button', { type: 'button', className: 'btn primary', textContent: jar || (R && R.solid) ? T('Wsyp', 'Add') : T('Wlej', 'Pour') });
    go.onclick = () => {
      close();
      if (amt <= 0) return;
      if (C.busy()) return C.status(T('Poczekaj, aż skończy się poprzednia czynność.', 'Wait until the previous action is over.'));
      if (jar) C.moveMetal(src, dst, jar, amt); else if (src.reagent) C.addReagent(dst, src.reagent, amt); else C.pour(src, dst, amt);
      choose({ kind: 'vessel', ref: dst });
    };
    const cancel = el('button', { type: 'button', className: 'btn', textContent: T('Anuluj', 'Cancel') }); cancel.onclick = close;
    pop.replaceChildren(el('b', { textContent: `${src.name} → ${dst.name}` }), el('div', { className: 'btns' }, ...quick), el('div', { className: 'chemRow' }, inp, el('span', { textContent: unit })), el('div', { className: 'btns' }, go, cancel), el('p', { className: 'note', textContent: T('Kółko myszy zmienia ilość.', 'The mouse wheel changes the amount.') }));
    const s = at || project(dst.pos.clone().setY(dst.pos.y + 0.1));
    pop.style.left = `${Math.min(innerWidth - 260, Math.max(8, s.x - 120))}px`; pop.style.top = `${Math.min(innerHeight - 220, Math.max(40, s.y - 180))}px`;
    pop.hidden = false; inp.focus(); inp.select();
    function close() { pop.hidden = true; pop.onwheel = null; }
    pop.close = close;
  }

  /* ---------- pierścień czynności przy zaznaczonym obiekcie ---------- */
  const ring = $('pRing');
  const project = (p) => { const q = p.clone().project(C.camera), r = cv.getBoundingClientRect(); return { x: r.left + (q.x + 1) / 2 * r.width, y: r.top + (1 - q.y) / 2 * r.height, z: q.z }; };
  function actionsOf(o) {
    if (!o) return [];
    const A = (icon, label, fn, on = false, dis = false) => ({ icon, label, fn, on, dis });
    if (o.kind === 'vessel') {
      const v = o.ref;
      if (v.reagent || v.metalJar) return [A('➜', T('Wlej do zaznaczonego naczynia — przeciągnij butelkę nad naczynie', 'Pour into a vessel — drag the bottle over it'), () => C.status(T('Przeciągnij butelkę nad naczynie i puść.', 'Drag the bottle over a vessel and let go.')))];
      const funnel = v.g.def.kind === 'funnel', th = C.rigs.thermoIn(v), noStop = v.cond || funnel;
      const out = [
        A('🔥', v.onBurner ? T('Zdejmij z palnika', 'Take off the burner') : T('Postaw na palniku', 'Put on the burner'), () => C.toBurner(v, !v.onBurner), v.onBurner, funnel || !!v.heldBy || !!v.burette),
        A('↻', T('Zamieszaj bagietką', 'Stir with a rod'), () => C.stir(v), false, funnel),
        A('◠', v.cover ? T('Zdejmij szkiełko zegarkowe', 'Take the watch glass off') : T('Przykryj szkiełkiem zegarkowym', 'Cover with a watch glass'), () => C.setCover(v, !v.cover), !!v.cover, !v.cover && (!!v.stopper || noStop)),
        A('▣', v.stopper ? T('Zdejmij korek', 'Take the stopper off') : T('Zatkaj korkiem', 'Put a stopper in'), () => { if (!v.stopper) C.setCover(v, false); C.rigs.setStopper(v, v.stopper ? null : 'plug'); }, !!v.stopper, noStop),
        A('🌡', th ? T('Wyjmij termometr', 'Take the thermometer out') : T('Włóż termometr', 'Put a thermometer in'), () => { if (th) C.rigs.lay(th); else { const f = C.rigs.thermos.find((x) => !x.in) || C.rigs.addThermo(C.onSurface(v.pos.clone().add(new THREE.Vector3(0.08, 0, 0)))); C.rigs.insert(f, v); } }, !!th),
        A('⇣', T('Wylej do zlewu', 'Empty into the sink'), () => { v.mix.empty(); v.foamV = 0; v.hist = []; }),
        A('✕', T('Odłóż do szafki (usuń ze stołu)', 'Put away (remove from the bench)'), () => { C.removeVessel(v); choose(null); }),
      ];
      if (v.g.def.kind === 'sep') out.splice(2, 0, A('≋', T('Wstrząśnij', 'Shake'), () => C.shakeSep(v), false, !v.stopper));
      return out;
    }
    if (o.kind === 'burner') return [A('🔥', C.burnerOn ? T('Zgaś palnik', 'Turn the burner off') : T('Zapal palnik', 'Light the burner'), () => { C.burnerOn = !C.burnerOn; }, C.burnerOn)];
    return [];
  }
  function buildRing() {
    const acts = actionsOf(sel);
    ring.replaceChildren(...acts.map((a, i) => { const b = el('button', { type: 'button', className: `pAct${a.on ? ' on' : ''}`, textContent: a.icon, title: a.label, disabled: a.dis }); b.setAttribute('aria-label', a.label); b.onclick = (e) => { e.stopPropagation(); a.fn(); C.vesselUI(); buildRing(); }; b.style.setProperty('--a', `${(i / acts.length) * 360 - 90}deg`); return b; }));
    ring.hidden = !acts.length;
  }
  function placeRing() {
    if (!sel || ring.hidden || carry) return;
    const o = sel, pos = o.kind === 'vessel' ? o.ref.pos.clone().setY(o.ref.pos.y + (o.ref.g.rim ? o.ref.g.rim.y * 0.6 : 0.05)) : o.kind === 'burner' ? C.BURNER_POS.clone().setY(C.TOP + 0.08) : null;
    if (!pos) return;
    const s = project(pos); ring.style.left = `${s.x}px`; ring.style.top = `${s.y}px`; ring.style.visibility = s.z < 1 ? 'visible' : 'hidden';
  }

  /* ---------- menu pod prawym przyciskiem ---------- */
  const menu = $('pMenu');
  function openMenu(x, y, o) {
    const items = [];
    const it = (label, fn, sub = false) => { const b = el('button', { type: 'button', textContent: label + (sub ? ' ▸' : '') }); b.onclick = () => { closeMenu(); fn(); }; items.push(b); };
    if (o && o.kind === 'vessel' && !o.ref.reagent && !o.ref.metalJar) {
      choose(o);
      it(T('Dodaj odczynnik…', 'Add a reagent…'), () => openDrawer('reag'), true);
      it(T('Dodaj pierwiastek…', 'Add an element…'), () => openDrawer('elem'), true);
      for (const a of actionsOf(o)) if (!a.dis) it(`${a.icon}  ${a.label}`, () => { a.fn(); C.vesselUI(); buildRing(); });
    } else if (o && o.kind === 'vessel') {
      choose(o);
      const tg = C.glassOf().filter((v) => !v.burette);
      for (const v of tg.slice(0, 10)) it(T(`Wlej do: ${v.name}`, `Pour into: ${v.name}`), () => askAmount(o.ref, v, { x, y }));
      if (!tg.length) it(T('Najpierw postaw naczynie na stole', 'Put a vessel on the bench first'), () => openDrawer('glass'));
    } else {
      it(T('Dodaj szkło i sprzęt…', 'Add glassware and equipment…'), () => openDrawer('glass'), true);
      it(T('Odczynniki…', 'Reagents…'), () => openDrawer('reag'), true);
      it(T('Pierwiastki…', 'Elements…'), () => openDrawer('elem'), true);
      it(T('Pokazy…', 'Demos…'), () => openDrawer('demo'), true);
      it(C.burnerOn ? T('Zgaś palnik', 'Turn the burner off') : T('Zapal palnik', 'Light the burner'), () => { C.burnerOn = !C.burnerOn; buildRing(); });
      if (o) it(T('Pokaż właściwości', 'Show properties'), () => choose(o));
    }
    menu.replaceChildren(...items);
    menu.style.left = `${Math.min(innerWidth - 240, x)}px`; menu.style.top = `${Math.min(innerHeight - 40 - items.length * 32, y)}px`; menu.hidden = false;
  }
  function closeMenu() { menu.hidden = true; }

  /* ---------- odczynniki: lista z kategoriami (do zaznaczonego naczynia) ---------- */
  function reagUI() {
    const groups = C.reagentGroups();   // <optgroup label> z <option value=klucz>
    const kids = [el('p', { className: 'note', textContent: T('Kliknij odczynnik — wleje się do zaznaczonego naczynia (ilość w okienku). Butelki stoją też na półkach i w szafie: przeciągnij butelkę nad naczynie.', 'Click a reagent — it goes into the selected vessel (amount in the box). The bottles also stand on the shelves and in the cabinet: drag a bottle over a vessel.') })];
    for (const g of groups) {
      kids.push(el('h3', { className: 'chemH', textContent: g.label }));
      kids.push(el('div', { className: 'chemGrid' }, ...[...g.children].map((op) => [op.value, op.textContent]).map(([k, name]) => { const b = el('button', { type: 'button', textContent: name }); b.onclick = () => { const dst = sel && sel.kind === 'vessel' && !sel.ref.reagent ? sel.ref : null; const src = C.shelfV.find((v) => v.reagent === k); if (!dst) return C.status(T('Najpierw zaznacz naczynie na stole.', 'Select a vessel on the bench first.')); if (src) { const r = b.getBoundingClientRect(); askAmount(src, dst, { x: r.left + 120, y: r.top }); } }; return b; })));
    }
    $('pReag').replaceChildren(...kids);
  }

  /* ---------- pasek ikon i szuflady ---------- */
  const drawer = $('pDrawer'), dBody = drawer.querySelector('.pDrawerBody');
  const DRAW = [
    ['glass', '⚗', T('Sprzęt', 'Equipment')], ['reag', '🧪', T('Odczynniki', 'Reagents')], ['elem', '◆', T('Pierwiastki', 'Elements')],
    ['pt', '▦', T('Tablica', 'Periodic table')], ['elec', '⚡', T('Elektrochemia', 'Electrochemistry')], ['demo', '★', T('Pokazy', 'Demos')], ['view', '◐', T('Czas i widok', 'Time and view')],
  ];
  let open = null;
  function openDrawer(k) {
    if (open === k) { closeDrawer(); return; }
    open = k; drawer.hidden = false; $('pDrawerTitle').textContent = DRAW.find((d) => d[0] === k)[2];
    for (const d of dBody.children) d.hidden = d.dataset.d !== k;
    if (k === 'reag') reagUI();
    for (const b of bar.querySelectorAll('button[data-d]')) b.classList.toggle('on', b.dataset.d === k);
  }
  function closeDrawer() { open = null; drawer.hidden = true; for (const b of bar.querySelectorAll('button[data-d]')) b.classList.remove('on'); }
  $('pDrawerClose').onclick = closeDrawer;
  const bar = $('pBar');
  const quick = [
    ['burner', '🔥', T('Palnik', 'Burner'), () => choose({ kind: 'burner', ref: C.burner })],
    ['hood', '⌂', T('Dygestorium', 'Fume hood'), () => choose({ kind: 'hood', ref: C.HOOD })],
  ];
  bar.replaceChildren(
    ...DRAW.map(([k, icon, label]) => { const b = el('button', { type: 'button', title: label }, el('i', { textContent: icon }), el('span', { textContent: label })); b.dataset.d = k; b.onclick = () => openDrawer(k); return b; }),
    el('span', { className: 'pSep' }),
    ...quick.map(([, icon, label, fn]) => { const b = el('button', { type: 'button', title: label }, el('i', { textContent: icon }), el('span', { textContent: label })); b.onclick = fn; return b; }),
  );

  // nowe naczynie z szuflady: duch idzie za kursorem, klik stawia (Esc — zostaje tam, gdzie się pojawiło)
  let placing = null;
  C.hooks.placed = (v) => { placing = v; closeDrawer(); startCarry({ kind: 'vessel', ref: v }); C.status(T('Kliknij na stole, gdzie postawić.', 'Click on the bench where to put it.')); };

  /* ---------- mysz ---------- */
  cv.addEventListener('contextmenu', (e) => e.preventDefault());
  cv.addEventListener('pointerdown', (e) => {
    closeMenu(); if (!pop.hidden && pop.close) pop.close();
    C.pointer(e);
    if (placing && carry && e.button === 0) { press = { placing: true }; return; }
    cv.setPointerCapture(e.pointerId);
    const o = pickAny();
    press = { btn: e.button, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), o, moved: false };
    if (e.button === 0 && canCarry(o)) press.timer = setTimeout(() => { if (press && !press.moved && !carry && press.o === o) startCarry(o); }, 260);
  });
  cv.addEventListener('pointermove', (e) => {
    if (carry) { updateCarry(e); return; }
    if (!press) { hover(e); return; }
    const dx = e.clientX - press.x, dy = e.clientY - press.y; press.x = e.clientX; press.y = e.clientY;
    if (Math.hypot(e.clientX - press.sx, e.clientY - press.sy) > 5) press.moved = true;
    if (!press.moved) return;
    if (press.btn === 0 && canCarry(press.o)) { clearTimeout(press.timer); startCarry(press.o); updateCarry(e); return; }
    C.orbit.yaw -= dx * 0.005; C.orbit.pitch = Math.max(0.02, Math.min(1.45, C.orbit.pitch + dy * 0.004));
  });
  cv.addEventListener('pointerup', (e) => {
    const p = press; press = null; if (p && p.timer) clearTimeout(p.timer);
    if (carry) { if (placing) { if (!p || !p.placing) return; placing = null; } endCarry(); return; }
    if (!p || p.moved) return;
    if (p.btn === 2) { openMenu(e.clientX, e.clientY, p.o); return; }
    if (p.btn === 0) choose(p.o);
  });
  function hover(e) {
    if (e.target !== cv) return;
    C.pointer(e); const o = pickAny();
    if (!o || o.kind !== 'vessel') { showTip(''); cv.style.cursor = o ? 'pointer' : ''; return; }
    const v = o.ref, ml = v.mix.Vtot * 1000;
    showTip(v.reagent || v.metalJar ? v.name : `${v.name} · ${num(ml, ml < 10 ? 1 : 0)} ml · ${num(v.mix.T, 0)} °C`, e.clientX, e.clientY, 'hover');
    cv.style.cursor = 'grab';
  }
  addEventListener('keydown', (e) => {
    if (e.code !== 'Escape') return;
    if (carry) { carry = null; dropGhost(); showTip(''); placing = null; cv.style.cursor = ''; return; }
    if (!pop.hidden && pop.close) { pop.close(); return; }
    if (!menu.hidden) { closeMenu(); return; }
    if (open) { closeDrawer(); return; }
    choose(null);
  });

  /* ---------- komunikaty: dymek na dole ekranu ---------- */
  const toast = $('pToast'); let toastT = 0;
  new MutationObserver(() => { toast.classList.toggle('show', !!$('status').textContent); toastT = 6; }).observe($('status'), { childList: true, characterData: true, subtree: true });

  /* ---------- co klatkę: pierścień przy obiekcie, karta ---------- */
  let last = performance.now();
  (function frame(now) {
    const dt = (now - last) / 1000; last = now;
    if (toastT > 0 && (toastT -= dt) <= 0) toast.classList.remove('show');
    if (sel && sel.kind === 'vessel' && !C.vessels.includes(sel.ref)) choose(null);
    placeRing();
    requestAnimationFrame(frame);
  })(last);
  choose(null);
}
