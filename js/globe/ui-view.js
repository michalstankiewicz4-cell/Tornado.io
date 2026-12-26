// Strona startowa — widok „UI” (właściciel, 2026-12-23: „przełącznik między kulą ziemską a UI z GL dla naszego poligonu”): kafelki laboratoriów,
// kategorie, filtr i szybki dostęp. Kod ze strony startowej GameLaboratory (index.html, eb4e5253), bez edytora i gotowych scen.
// Wczytuje go js/globe/start.js przy pierwszym włączeniu tego widoku.
let markNav = () => {};
const on = () => document.body.dataset.view === "ui";
// language: chosen by the menu bar (the language button; ui/shell/menubar.js) — English or Polish
const PL = window.LabMenu.LANG === "pl", tr = window.LabMenu.t;
// gradient + line art per tile (viewBox 0 0 200 100)
// the tiles' data (picture, description, kit, phrases): ui/data/catalog.js
const CAT = window.LabMenu.CATALOG, BY = {};
for (const c of CAT.labs.concat(CAT.tools)) BY[c.file] = c;
const ART = {}, INFO = {}, INFO_PL = {}, PHRASES = {}, PHRASE_EN = CAT.phraseEn || {};
for (const f in BY) { const c = BY[f]; if (c.art) ART[f] = c.art; if (c.desc) { INFO[f] = [c.desc, c.kind, c.kit]; INFO_PL[f] = c.descPl; } if (c.phrases) PHRASES[f] = c.phrases; }
const phrase = (w) => (PL ? w : PHRASE_EN[w] || w);
const STATUS = { tool: tr("Tool", "Narzędzie") };
const catName = (id) => { const c = (CAT.cats || {})[id]; return c ? (PL ? c.namePl : c.name) : ""; };
const LABS = window.LabMenu.ITEMS.LABS.filter((l) => !l.page || l.art), TOOLS = window.LabMenu.ITEMS.TOOLS.filter((t) => t.kind !== "blog" && t.kind !== "wiki");   // another page of a lab gets a tile when it has its own picture; the wiki and the blog: no tile (Help menu, the blog's round icon)
if (!TOOLS.length) { document.getElementById("nTools").closest(".stat").remove(); document.querySelector('#uiNav a[href="#toolsSec"]').remove(); }   // bez narzędzi w katalogu nie ma do czego prowadzić
// ---------- the tiles' tip: a card beside the tile under the pointer (or in focus) with what the square tile leaves out ----------
const TIPS = new WeakMap();
const tipEl = document.createElement("div"); tipEl.className = "tileTip"; tipEl.setAttribute("role", "tooltip"); document.body.appendChild(tipEl);
let tipFor = null, tipTimer = 0;
function tipShow(t) {
  const d = TIPS.get(t); if (!d) return;
  tipFor = t; tipEl.textContent = "";
  const add = (cls, text, parent = tipEl) => { const e = document.createElement("div"); e.className = cls; if (text != null) e.textContent = text; parent.appendChild(e); return e; };
  add("tt-name", d.name);
  if (d.file) add("tt-file", d.file);
  if (d.desc) add("tt-desc", d.desc);
  if (d.cat || d.kit || d.kind) {
    const m = add("tt-meta");
    if (d.cat) { const c = add("tt-cat", null, m); c.dataset.cat = d.cat; const i = document.createElement("i"); c.append(i, document.createTextNode(catName(d.cat))); }
    if (d.kind) add("tt-tag", d.kind, m);
    if (d.kit) add("tt-tag", d.kit, m);
  }
  if (d.phrases && d.phrases.length) { const p = add("tt-phrases"); for (const w of d.phrases) add("tt-phrase", w, p); }
  if (d.go) add("tt-go", d.go);
  // beside the tile: on the right, or on the left when there is no room; level with its top, kept on the screen
  tipEl.classList.add("on");
  const r = t.getBoundingClientRect(), w = tipEl.offsetWidth, h = tipEl.offsetHeight, gap = 10;
  let x = r.right + gap; if (x + w > innerWidth - 8) x = r.left - gap - w; if (x < 8) x = Math.max(8, Math.min(innerWidth - w - 8, r.left));
  let y = Math.max(8, Math.min(innerHeight - h - 8, r.top));
  if (x === r.left || (x > r.left - w && x < r.right)) y = r.bottom + gap + h < innerHeight ? r.bottom + gap : Math.max(8, r.top - gap - h);   // over or under, when not beside
  tipEl.style.left = Math.round(x) + "px"; tipEl.style.top = Math.round(y) + "px";
}
function tipHide() { clearTimeout(tipTimer); tipFor = null; tipEl.classList.remove("on"); }
document.addEventListener("pointerover", (e) => {
  const t = e.target.closest && e.target.closest(".tile");
  if (t === tipFor) return;
  clearTimeout(tipTimer);
  if (!t || !TIPS.has(t) || document.body.classList.contains("reordering")) { tipHide(); return; }
  tipTimer = setTimeout(() => tipShow(t), tipFor ? 0 : 280);   // a short wait; moving from tile to tile shows the next at once
});
document.addEventListener("pointerleave", tipHide);
document.addEventListener("focusin", (e) => { const t = e.target.closest && e.target.closest(".tile"); if (t && TIPS.has(t)) tipShow(t); else tipHide(); });
addEventListener("scroll", tipHide, { passive: true });
document.addEventListener("pointerdown", tipHide);
function tile(item) {
  const a = document.createElement("a"), art = ART[item.file], info = INFO[item.file] || ["", "lab", ""];
  a.className = "tile"; a.href = window.LabMenu.ROOT + item.file; if (BY[item.file] && BY[item.file].blank) a.target = "_blank";   // osobne projekty w nowej karcie
  if (item.group) a.dataset.group = item.group;   // labs that belong together light up together (below)
  if (item.cat) a.dataset.cat = item.cat;          // the category (catalog "cat"): a coloured edge and a dot (below)
  const id = "g" + item.file.replace(/\W/g, "");
  const pic = art.img ? `<div class="art"><img src="${window.LabMenu.ROOT + art.img}" alt="" loading="lazy"></div>`
    : `<div class="art">
      <svg viewBox="0 0 200 100" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#9fb4ff"/></linearGradient></defs>${art.svg.replace(/url\(#g\)/g, "url(#" + id + ")")}</svg></div>`;
  a.innerHTML = `${pic}
    <div class="body"><div class="name"><span></span><span class="file"></span></div><div class="desc"></div>
      <div class="tags">${STATUS[info[1]] ? `<span class="tag ${info[1]}">${STATUS[info[1]]}</span>` : ""}<span class="tag"></span></div>
      <div class="phrases"></div></div>`;
  if (!art.img) a.querySelector(".art").style.background = `linear-gradient(135deg, ${art.bg[0]}, ${art.bg[1]})`;   // CSSOM — no style= in markup
  a.querySelector(".name span").textContent = item.name;
  a.querySelector(".file").textContent = item.file.replace(/^(tools|labs)\//, "");
  const v = window.LabMenu.VERSIONS.labs[item.file]; if (v) a.querySelector(".file").textContent += " · v" + v;
  a.querySelector(".desc").textContent = (PL && INFO_PL[item.file]) || info[0];
  a.querySelector(".tags .tag:last-child").textContent = info[2];
  if (item.cat && CAT.cats && CAT.cats[item.cat]) {   // the category's chip: a dot and its name; its tooltip lists the category
    const c = document.createElement("span"), d = document.createElement("i"), nm = catName(item.cat);
    c.className = "tag cat"; d.className = "dot"; c.append(d, document.createTextNode(nm));
    const same = ALL.filter((x) => x.cat === item.cat).map((x) => x.name);
    c.title = tr("Category: ", "Kategoria: ") + nm + " — " + same.join(", ");
    a.querySelector(".tags").prepend(c);
  }
  const ph = a.querySelector(".phrases");
  for (const w of PHRASES[item.file] || []) { const e = document.createElement("span"); e.className = "phrase"; e.textContent = phrase(w); ph.appendChild(e); }
  // a square tile shows its picture and name; the rest is its tip (below, tileTip): the file and version, the
  // description, the category and kit, the phrases
  TIPS.set(a, { name: item.name, file: a.querySelector(".file").textContent, desc: a.querySelector(".desc").textContent,
    cat: item.cat, kit: info[2], kind: STATUS[info[1]] || "", phrases: (PHRASES[item.file] || []).map(phrase) });
  return a;
}
// a category's chip under the pointer lights up every tile of that category
function catLight(e, on) {
  const c = e.target.closest && e.target.closest(".tag.cat"), t = c && c.closest(".tile[data-cat]");
  if (!t || (e.relatedTarget && c.contains(e.relatedTarget))) return;
  document.querySelectorAll('.tile[data-cat="' + t.dataset.cat + '"]').forEach((x) => x.classList.toggle("catOn", on));
}
document.addEventListener("mouseover", (e) => catLight(e, true));
document.addEventListener("mouseout", (e) => catLight(e, false));
// a tile of a group under the pointer lights up the group's other tiles (catalog "group": the vehicles, the space labs)
function groupLight(e, on) {
  const t = e.target.closest && e.target.closest(".tile[data-group]");
  if (!t || (e.relatedTarget && t.contains(e.relatedTarget))) return;
  document.querySelectorAll('.tile[data-group="' + t.dataset.group + '"]').forEach((x) => x.classList.toggle("grpOn", on));
}
document.addEventListener("mouseover", (e) => groupLight(e, true));
document.addEventListener("mouseout", (e) => groupLight(e, false));
// ---------- the order: yours, dragged by the six-dot grip, kept in this browser ----------
const ORDER_KEY = "tornado.hub.order";
function loadOrder() { try { return JSON.parse(localStorage.getItem(ORDER_KEY) || "{}") || {}; } catch (e) { return {}; } }
function saveOrder(o) { try { localStorage.setItem(ORDER_KEY, JSON.stringify(o)); } catch (e) { /* storage blocked: the order lasts this visit */ } }
// a saved order first, anything new (a lab added later) at the end
function ordered(items, ids) {
  if (!ids) return items;
  return items.slice().sort((a, b) => { const i = ids.indexOf(a.file), j = ids.indexOf(b.file); return (i < 0 ? 1e9 : i) - (j < 0 ? 1e9 : j); });
}
// ---------- QUICK ACCESS: the pinned one, the last opened, the three most opened (five: one row) ----------
// The visits are counted by the menu bar on every lab and tool page
// (ui/shell/menubar.js); the pin is chosen here. Nothing shows twice.
const PIN_KEY = "tornado.hub.pin";
const ALL = LABS.concat(TOOLS);
const store = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
const PIN = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10.2 1.6 14.4 5.8 12.9 6.4 10.6 8.7 10.9 12 9.4 13.5 6.9 11 3.4 14.5 2.6 13.7 2.5 13.5 6 10 3.5 7.5 5 6 8.3 6.3 10.6 4 Z" fill="currentColor"/></svg>';
function pinButton(file) {
  const p = document.createElement("span");
  p.className = "pin" + (store(PIN_KEY, null) === file ? " on" : ""); p.innerHTML = PIN; p.setAttribute("role", "button"); p.tabIndex = 0;
  p.title = store(PIN_KEY, null) === file ? tr("Unpin", "Odepnij") : tr("Pin to QUICK ACCESS", "Przypnij do SZYBKIEGO DOSTĘPU");
  const toggle = (e) => {
    e.preventDefault(); e.stopPropagation();
    const now = store(PIN_KEY, null) === file ? null : file;
    try { if (now) localStorage.setItem(PIN_KEY, JSON.stringify(now)); else localStorage.removeItem(PIN_KEY); } catch (err) { /* blocked */ }
    render();
  };
  p.addEventListener("click", toggle);
  p.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") toggle(e); });
  return p;
}
function quick() {
  const box = document.getElementById("quick"); box.textContent = "";
  // zapis innego kształtu (5, obiekt zamiast listy…) — jak pusty: strona startowa rysuje się dalej
  const pinned = store(PIN_KEY, null), recent0 = store("tornado.hub.recent", []), visits0 = store("tornado.hub.visits", {});
  const recent = Array.isArray(recent0) ? recent0 : [], visits = visits0 && typeof visits0 === "object" && !Array.isArray(visits0) ? visits0 : {};
  const known = (f) => ALL.some((x) => x.file === f), used = new Set();
  const slots = [];
  slots.push(["pin", tr("Pinned", "Przypięte"), known(pinned) ? pinned : null, tr("Pin a lab", "Przypnij laboratorium"), tr("The pin on any tile puts it here.", "Pinezka na dowolnym kafelku przypina je tutaj.")]);
  if (slots[0][2]) used.add(slots[0][2]);
  const last = recent.find((f) => known(f) && !used.has(f)) || null;
  slots.push(["last", tr("Last opened", "Ostatnio otwarte"), last, tr("Last opened", "Ostatnio otwarte"), tr("The lab you were in last will wait here.", "Tu poczeka laboratorium, w którym byłeś ostatnio.")]);
  if (last) used.add(last);
  const most = Object.keys(visits).filter((f) => known(f) && !used.has(f)).sort((a, b) => visits[b] - visits[a]);
  [0, 1, 2].forEach((k) => slots.push(["most", tr("Most opened", "Najczęściej") + (most[k] ? " · " + visits[most[k]] + "×" : ""), most[k] || null, tr("Most opened", "Najczęściej otwierane"), tr("The labs you open most will show up here.", "Tu pojawią się laboratoria, które otwierasz najczęściej.")]));
  slots.forEach(([kind, badge, file, emptyTitle, emptyText]) => {
    if (!file) {
      const e = document.createElement("div"); e.className = "empty";
      e.innerHTML = "<b></b><span></span>"; e.querySelector("b").textContent = emptyTitle; e.querySelector("span").textContent = emptyText;
      box.appendChild(e); return;
    }
    const t = tile(ALL.find((x) => x.file === file));
    const b = document.createElement("span"); b.className = "badge b-" + kind; b.textContent = badge;
    t.appendChild(b);
    if (kind === "pin") t.appendChild(pinButton(file));
    box.appendChild(t);
  });
}

const GRIP = '<svg viewBox="0 0 14 14" aria-hidden="true">' + [3, 7, 11].map((y) => `<circle cx="4.5" cy="${y}" r="1.4" fill="currentColor"/><circle cx="9.5" cy="${y}" r="1.4" fill="currentColor"/>`).join("") + "</svg>";
function fill(gridId, items, key) {
  const grid = document.getElementById(gridId), saved = loadOrder();
  grid.textContent = "";
  ordered(items, saved[key]).forEach((it) => {
    const t = tile(it);
    t.dataset.file = it.file;
    const g = document.createElement("span");
    g.className = "grip"; g.innerHTML = GRIP; g.title = tr("Drag to reorder", "Przeciągnij, by zmienić kolejność"); g.setAttribute("role", "button"); g.tabIndex = 0;
    g.setAttribute("aria-label", tr("Drag to reorder ", "Przeciągnij, by przestawić: ") + it.name + tr(" (or Alt+arrow keys)", " (albo Alt+strzałki)"));
    t.appendChild(g);
    t.appendChild(pinButton(it.file));
    grid.appendChild(t);
  });
  grid.dataset.key = key;
  resetButton(grid);
}
// "Reset order" by the section's heading, while the order is your own
function resetButton(grid) {
  const h = grid.previousElementSibling;
  let b = h.querySelector(".reset");
  const custom = !!loadOrder()[grid.dataset.key];
  if (!custom) { if (b) b.remove(); return; }
  if (b) return;
  b = document.createElement("button"); b.className = "reset"; b.type = "button"; b.textContent = tr("Reset order", "Przywróć kolejność");
  b.addEventListener("click", () => { const o = loadOrder(); delete o[grid.dataset.key]; saveOrder(o); render(); });
  h.appendChild(b);
}
function remember(grid) {
  const o = loadOrder();
  o[grid.dataset.key] = [...grid.querySelectorAll(".tile")].map((t) => t.dataset.file);
  saveOrder(o);
  resetButton(grid);
}
function render() { quick(); fill("labs", LABS, "labs"); fill("tools", TOOLS, "tools"); applyFilter(); }

// ---------- the side column: the categories as badges filter the labs and tools (one at a time; again — all); how many: the tooltip ----------
let catOn = null;
const inCat = (x, id) => (id === "new" ? !!x.new : x.cat === id);   // „Nowe” to dodatkowa kategoria: pole new w katalogu
function sideCats() {
  const box = document.getElementById("sideCats"); box.textContent = "";
  for (const id of Object.keys(CAT.cats || {})) {
    const n = ALL.filter((x) => inCat(x, id)).length; if (!n) continue;
    const b = document.createElement("button"); b.type = "button"; b.dataset.cat = id; if (catOn === id) b.className = "on";
    const d = document.createElement("span"); d.className = "dot";
    b.append(d, document.createTextNode(catName(id)));
    b.title = catName(id) + tr(" — labs and tools: ", " — laboratoria i narzędzia: ") + n + tr(" (click again to show all)", " (kliknij jeszcze raz, by pokazać wszystkie)");
    b.addEventListener("click", () => {
      catOn = catOn === id ? null : id; sideCats(); chips(); applyFilter();
      if (catOn) document.getElementById("labsSec").scrollIntoView({ behavior: "smooth" });
    });
    box.appendChild(b);
  }
}
sideCats();
// the two logos (the menu bar's, the side column's) and HOME in the side menu: back to the top, the category chosen
// on the left let go
function homeTop(e) {
  if (!on()) return;
  e.preventDefault();
  if (catOn) { catOn = null; sideCats(); chips(); applyFilter(); }
  scrollTo({ top: 0, behavior: "smooth" });
}
document.querySelector(".side .brand").addEventListener("click", homeTop);
{ const h = document.querySelector("#labMenu .lmHome"); if (h) h.addEventListener("click", homeTop); }
// the side menu marks the section in view
{ const nav = [...document.querySelectorAll("#uiNav a[href^='#']")], secs = nav.map((a) => document.querySelector(a.getAttribute("href")));
  const mark = () => {
    const y = (parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0) + 8;
    // the section whose heading is the last one above the line (by its place on the page, not its place in the menu:
    // Scenes stand above Laboratories on the page)
    let k = -1, best = -Infinity;
    secs.forEach((s, i) => { const top = s ? s.getBoundingClientRect().top : Infinity; if (top <= y && top > best) { best = top; k = i; } });
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) k = secs.indexOf(document.getElementById("toolsSec"));
    nav.forEach((a, i) => a.classList.toggle("on", i === k));
  };
  addEventListener("scroll", mark, { passive: true }); markNav = mark; }

// ---------- the filter: phrases (all the chosen ones) and words typed (name, description, phrases) ----------
const chosen = new Set();
let showAll = false;
const fSearch = document.getElementById("fSearch"), fChips = document.getElementById("fChips"), noMatch = document.getElementById("noMatch");
// the search at the top: names, descriptions (both languages), phrases and files of the labs and tools, and the scenes
const fold = (x) => x.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ł/g, "l");
function counts() {
  const c = new Map();
  for (const it of LABS.concat(TOOLS)) for (const w of PHRASES[it.file] || []) c.set(w, (c.get(w) || 0) + 1);
  return [...c.entries()].sort((a, b) => b[1] - a[1] || phrase(a[0]).localeCompare(phrase(b[0])));
}
function chips() {
  fChips.textContent = "";
  const all = counts(), list = showAll ? all : all.filter(([w], i) => i < 16 || chosen.has(w));
  for (const [w, n] of list) {
    const b = document.createElement("button"); b.type = "button"; b.className = "chip" + (chosen.has(w) ? " on" : "");
    b.append(phrase(w)); const k = document.createElement("b"); k.textContent = n; b.appendChild(k);
    b.addEventListener("click", () => { if (chosen.has(w)) chosen.delete(w); else chosen.add(w); chips(); applyFilter(); });
    fChips.appendChild(b);
  }
  if (all.length > 16) {
    const m = document.createElement("button"); m.type = "button"; m.className = "chip more";
    m.textContent = showAll ? tr("fewer", "mniej") : tr("all phrases", "wszystkie frazy") + " (" + all.length + ")";
    m.addEventListener("click", () => { showAll = !showAll; chips(); }); fChips.appendChild(m);
  }
  if (chosen.size || fSearch.value || catOn) {
    const c = document.createElement("button"); c.type = "button"; c.className = "chip clear"; c.textContent = tr("clear ✕", "wyczyść ✕");
    c.addEventListener("click", () => { chosen.clear(); fSearch.value = ""; catOn = null; sideCats(); chips(); applyFilter(); }); fChips.appendChild(c);
  }
}
function applyFilter() {
  const q = fold(fSearch.value.trim()), words = q ? q.split(/\s+/) : [];
  let shown = 0;
  for (const id of ["labs", "tools"]) document.getElementById(id).querySelectorAll(".tile").forEach((t) => {
    const f = t.dataset.file, ph = PHRASES[f] || [], it = ALL.find((x) => x.file === f);
    const text = fold([it ? it.name : "", it && it.nameEn || "", f, (INFO[f] || [""])[0], INFO_PL[f] || "", ...ph, ...ph.map((w) => PHRASE_EN[w] || "")].join(" "));
    const ok = (!catOn || (it && inCat(it, catOn))) && [...chosen].every((w) => ph.includes(w)) && words.every((w) => text.includes(w));
    t.classList.toggle("out", !ok); if (ok) shown++;
  });
  const active = chosen.size || words.length || catOn;
  noMatch.hidden = !active || shown > 0;
  noMatch.textContent = tr("No lab matches — clear the filter.", "Żadne laboratorium nie pasuje — wyczyść filtr.");
  // with a filter on, the tools' heading goes when none of them is left
  const tools = document.getElementById("tools"), anyTool = !!tools.querySelector(".tile:not(.out)");
  tools.style.display = anyTool ? "" : "none"; tools.previousElementSibling.style.display = anyTool ? "" : "none";
}
fSearch.addEventListener("input", () => {
  if (!on()) return;
  chips(); applyFilter();
  // typing at the top: the first thing found comes into view (its section's heading at the top), unless it already is
  if (!fSearch.value.trim()) return;
  const first = document.querySelector("#labs .tile:not(.out), #tools .tile:not(.out)");
  if (!first) { document.getElementById("labsSec").scrollIntoView({ behavior: "smooth" }); return; }
  const r = first.getBoundingClientRect();
  if (r.top < 84 || r.bottom > innerHeight) first.parentElement.previousElementSibling.scrollIntoView({ behavior: "smooth" });
});
chips();
render();

// FLIP: the other tiles glide to their new places
function glide(grid, change) {
  const tiles = [...grid.querySelectorAll(".tile:not(.dragging)")], before = new Map(tiles.map((t) => [t, t.getBoundingClientRect()]));
  change();
  tiles.forEach((t) => {
    const a = before.get(t), b = t.getBoundingClientRect(), dx = a.left - b.left, dy = a.top - b.top;
    if (!dx && !dy) return;
    t.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }], { duration: 180, easing: "cubic-bezier(.2,.7,.3,1)" });
  });
}
let drag = null;
document.addEventListener("pointerdown", (e) => {
  const g = e.target.closest(".grip");
  if (!g || e.button !== 0) return;
  e.preventDefault();
  const t = g.closest(".tile"), grid = t.parentElement, r = t.getBoundingClientRect();
  const gap = document.createElement("div"); gap.className = "gap"; gap.style.height = r.height + "px";
  grid.insertBefore(gap, t);
  t.classList.add("dragging");
  Object.assign(t.style, { width: r.width + "px", height: r.height + "px", left: r.left + "px", top: r.top + "px" });
  drag = { t, grid, gap, dx: e.clientX - r.left, dy: e.clientY - r.top, id: e.pointerId };
  document.body.classList.add("reordering");
});
document.addEventListener("pointermove", (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  drag.t.style.left = e.clientX - drag.dx + "px"; drag.t.style.top = e.clientY - drag.dy + "px";
  // the tile under the pointer, in the same section: the gap goes before or after it
  const over = document.elementFromPoint(e.clientX, e.clientY), target = over && over.closest(".tile");
  if (!target || target === drag.t || target.parentElement !== drag.grid) return;
  const r = target.getBoundingClientRect(), after = e.clientX > r.left + r.width / 2;
  const ref = after ? target.nextSibling : target;
  if (ref === drag.gap || (after ? target.nextSibling === drag.gap : target.previousSibling === drag.gap && !after)) return;
  glide(drag.grid, () => drag.grid.insertBefore(drag.gap, ref));
});
function drop() {
  if (!drag) return;
  const { t, grid, gap } = drag;
  const to = gap.getBoundingClientRect();
  t.style.transition = "left .16s, top .16s"; t.style.left = to.left + "px"; t.style.top = to.top + "px";
  setTimeout(() => {
    grid.insertBefore(t, gap); gap.remove();
    t.classList.remove("dragging"); t.removeAttribute("style");
    remember(grid);
  }, 170);
  drag = null;
  document.body.classList.remove("reordering");
}
document.addEventListener("pointerup", drop);
document.addEventListener("pointercancel", drop);
// the grip and the pin are inside the tile's link: a click on them never opens the lab
document.addEventListener("click", (e) => { if (e.target.closest(".grip")) e.preventDefault(); }, true);
// back from a lab (the browser's back button): the counts have changed
window.addEventListener("pageshow", (e) => { if (e.persisted) quick(); });
// keyboard: on a focused grip, Alt+arrows move the tile
document.addEventListener("keydown", (e) => {
  const g = document.activeElement && document.activeElement.closest && document.activeElement.closest(".grip");
  if (!g || !e.altKey || !/^Arrow(Left|Right|Up|Down)$/.test(e.key)) return;
  e.preventDefault();
  const t = g.closest(".tile"), grid = t.parentElement, back = e.key === "ArrowLeft" || e.key === "ArrowUp";
  const sib = back ? t.previousElementSibling : t.nextElementSibling;
  if (!sib) return;
  glide(grid, () => grid.insertBefore(t, back ? sib : sib.nextSibling));
  remember(grid);
  g.focus();
});
document.getElementById("nLabs").textContent = LABS.length;
if (TOOLS.length) document.getElementById("nTools").textContent = TOOLS.length;
document.getElementById("labsVer").textContent = "v" + window.LabMenu.APP_VERSION;

/** po powrocie do tego widoku: to samo słowo w wyszukiwarce, świeże liczniki */
export function show() { quick(); chips(); applyFilter(); tipHide(); markNav(); }
