/* =======================================================================
   LABKIT · WINDOWS — a lab's options in floating windows, opened and
   closed from the menu bar (OPTIONS → Windows; ui/shell/menubar.js)
   =======================================================================
   A classic script, after the lab's panels in the page:
     a <script> of ../ui/shell/windows.js   + ui/ui.css
   Every element with data-window="id" becomes a window: a title bar
   (data-title, Polish data-title-pl; without them the panel's first section
   heading, read as the lab fills it; dragged to move it), ✕ to close,
   the element itself as the body. A click brings a window to the front.
   Which windows are open and where they stand is kept in this browser
   (tornado.windows:<page>); the first visit opens them where the panels
   stood (data-side="left" | "right"). Styles: ui/shell/windows.css and
   ui/style/controls.css (sliders fill in the accent colour up to their value: --fill, set here). No inline style attributes — only the CSSOM,
   so pages with a strict CSP work.
   Window or panel: the pin on a title bar docks that window in the panel on its side, and back (the toolbar switch
   Windows | Panels was removed, owner 2026-11-30). Docked or not is kept with the window's place; by default every
   window is docked (Panels) until it is undocked.
   Panels (owner, 2026-11-30): two cards, left and right, from the toolbar to the info bar with a gap (--gap) and
   rounded corners (--rp); what does not fit scrolls inside the card. A docked window is a section of its panel that
   folds to its title (▴ / ▾, a click on the title too; kept in this browser). When a side has TAB_MIN windows or more,
   tabs at the top of its panel show one group at a time: windows with the same data-tab (Polish data-tab-pl) make one
   group, Camera, Light and Performance one group "View", every other window a group of its own. The console
   (ui/shell/console.js) docks at the bottom between the panels, body.lmPanels; the free middle is published as
   --viewL, --viewR, --viewB on <html> (the panels' outer edges with their gap; the console with its gap) and through
   window.LabView. A page with body.viewFits puts its #view there as a card of the same style — between the panels,
   or across the whole width when there are none (floating windows) — and sizes its renderer from it; other pages keep
   the view full size, under the panels. LabView.size() gives the view's box ({ w, h, x, y }); when #view changes size
   the page gets a "resize" event, so a lab sizes its renderer from LabView.size() in its usual resize handler and turns
   pointer coordinates into the view's (x, y).
   A narrow screen (a phone upright, up to 640 px wide; body.lmNarrow): the view stays on top across the whole width,
   every window goes into one drawer at the bottom — a row of tabs (one window at a time) and a button that slides the
   drawer up (about half the screen) and down (only the tabs); the windows' own docking and places are kept for wider
   screens. The drawer's height is part of the view's free middle (--viewB) and --drawerH (the console sits on it).
   ======================================================================= */
(function () {
"use strict";
const MENU_H = 32, TOP = MENU_H + 52, KEY = "tornado.windows:" + location.pathname.replace(/^.*\/(labs|tools)\//, "$1/");
const lang = () => (window.LabMenu && window.LabMenu.LANG) || "en";
const load = () => { try { const o = JSON.parse(localStorage.getItem(KEY) || "{}"); return o && typeof o === "object" && !Array.isArray(o) ? o : {}; } catch (e) { return {}; } };   // tylko obiekt (5, "tekst", true — od nowa)
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage blocked: lasts this visit */ } };
const state = load(), wins = [];
// the switch Windows | Panels is gone (2026-11-30): windows it left floating go back into the panels once
if (state.__v !== 2) { for (const k in state) if (state[k] && typeof state[k] === "object") delete state[k].docked; state.__v = 2; save(); }
let zTop = 20;
const PL = () => lang() === "pl";
// the two panels windows dock into (created on the first docking)
const docks = {}, grips = {}, tabBars = {}, tabKeys = {};
const GAP = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--gap")) || 0;
function dock(side) {
  if (!docks[side]) {
    const d = document.createElement("div"); d.className = "labDock " + side;
    const t = document.createElement("div"); t.className = "labDockTabs"; t.setAttribute("role", "tablist"); t.hidden = true;
    d.appendChild(t); document.body.appendChild(d); docks[side] = d; tabBars[side] = t; grip(side);
  }
  return docks[side];
}

function clamp(w) {
  const r = w.el.getBoundingClientRect(), W = innerWidth, H = innerHeight;
  const x = Math.min(Math.max(r.left, 8 - r.width + 80), W - 80), y = Math.min(Math.max(r.top, MENU_H + 4), H - 36);
  place(w, x, y);
}
function place(w, x, y) { w.el.style.left = x + "px"; w.el.style.top = y + "px"; w.el.style.right = "auto"; }
function front(w) { w.el.style.zIndex = ++zTop; }
function show(w, open) {
  w.open = open; w.el.hidden = !open;
  if (open) reveal(w);
  if (narrow() && open) { drSel = w.id; drawerOpen(true); }
  if (open && !w.docked) { front(w); requestAnimationFrame(() => clamp(w)); }
  (state[w.id] = state[w.id] || {}).open = open; save();
}

// icons before a window's title (owner, 2026-11-30): the standard windows have theirs; a lab's window may name one with
// data-icon (one of these); line drawings in the title's colour
const ICONS = {
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.6v.4"/>',
  camera: '<path d="M4 8.5h3.2L9 6h6l1.8 2.5H20V18H4z"/><circle cx="12" cy="13" r="3.2"/>',
  light: '<circle cx="12" cy="12" r="3.8"/><path d="M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.6 5.6l1.6 1.6M16.8 16.8l1.6 1.6M5.6 18.4l1.6-1.6M16.8 7.2l1.6-1.6"/>',
  perf: '<path d="M4 19.5h16"/><path d="M7 16.5v-4M11 16.5V8M15 16.5v-6M19 16.5V5"/>',
};
function icon(name) {
  const d = ICONS[name]; if (!d) return null;
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24"); svg.setAttribute("aria-hidden", "true"); svg.setAttribute("class", "labWinIcon");
  svg.innerHTML = d; return svg;
}
function make(body) {
  const id = body.dataset.window, side = body.dataset.side || (body.classList.contains("right") ? "right" : "left");
  const el = document.createElement("section"); el.className = "labWin " + side;
  const head = document.createElement("header"); head.className = "labWinHead";
  const title = document.createElement("span"); title.className = "labWinTitle";
  const close = document.createElement("button"); close.type = "button"; close.className = "labWinClose"; close.textContent = "✕";
  const pin = document.createElement("button"); pin.type = "button"; pin.className = "labWinPin"; pin.textContent = side === "right" ? "⇥" : "⇤";
  const fold = document.createElement("button"); fold.type = "button"; fold.className = "labWinFold";
  const ic = icon(body.dataset.icon || body.dataset.std);
  head.append(...(ic ? [ic] : []), title, fold, pin, close);
  body.classList.add("labWinBody");
  body.parentNode.insertBefore(el, body);
  el.append(head, body);
  const heading = () => { const h = body.querySelector("h3, .secHd"); return h && h.textContent.trim(); };
  const w = { id, el, body, side, pin, fold, open: true, docked: false, title: () => (lang() === "pl" && body.dataset.titlePl) || body.dataset.title || heading() || id };
  title.textContent = w.title();
  close.title = lang() === "pl" ? "Zamknij (OPCJE → Okna otwiera je znowu)" : "Close (OPTIONS → Windows opens it again)";
  close.addEventListener("click", () => show(w, false));
  pin.addEventListener("click", () => { setDocked(w, !w.docked); syncSwitch(); });
  fold.addEventListener("click", () => setFolded(w, !w.folded));
  // a section of a panel: a click on its title folds it too
  head.addEventListener("click", (e) => { if (w.docked && e.target !== close && e.target !== pin && e.target !== fold) setFolded(w, !w.folded); });
  el.addEventListener("pointerdown", () => { if (!w.docked) front(w); });   // a section of a panel stays in its place
  // drag by the title bar
  head.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || e.target === close || e.target === pin || w.docked) return;
    const r = el.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
    head.setPointerCapture(e.pointerId); el.classList.add("dragging");
    const move = (ev) => place(w, ev.clientX - dx, Math.max(MENU_H + 4, ev.clientY - dy));
    const up = () => {
      head.removeEventListener("pointermove", move); head.removeEventListener("pointerup", up); head.removeEventListener("pointercancel", up);
      el.classList.remove("dragging"); clamp(w);
      w.fresh = null; const b = el.getBoundingClientRect(); Object.assign(state[id] = state[id] || {}, { x: Math.round(b.left), y: Math.round(b.top) }); save();
    };
    head.addEventListener("pointermove", move); head.addEventListener("pointerup", up); head.addEventListener("pointercancel", up);
    e.preventDefault();
  });
  // where it stands: remembered, or where the panel stood
  const s = state[id] || {};
  if (s.x != null) place(w, s.x, s.y);
  else { w.fresh = side; el.style.top = TOP + "px"; if (side === "right") { el.style.right = "12px"; el.style.left = "auto"; } else el.style.left = "12px"; }
  w.open = s.open !== false; el.hidden = !w.open;
  setFolded(w, !!s.folded, true);
  w.home = { parent: el.parentNode, next: el.nextSibling };      // where it goes back when it floats again
  wins.push(w);
  if (s.docked !== false) setDocked(w, true, true);   // domyślnie panele: okno pływa, tylko gdy je odpięto (docked: false)
  pinTitle(w);
  return w;
}
// a section folded to its title (only in a panel; a floating window always shows its body)
function setFolded(w, on, quiet) {
  w.folded = on; w.el.classList.toggle("folded", on);
  w.fold.textContent = on ? "▾" : "▴";
  w.fold.title = on ? (PL() ? "Rozwiń" : "Unfold") : (PL() ? "Zwiń" : "Fold");
  w.fold.setAttribute("aria-expanded", on ? "false" : "true");
  if (!quiet) { (state[w.id] = state[w.id] || {}).folded = on; save(); }
}
function pinTitle(w) {
  w.pin.title = w.docked ? (PL() ? "Odepnij: okno pływające" : "Undock: a floating window")
    : (PL() ? (w.side === "right" ? "Przypnij do panelu po prawej" : "Przypnij do panelu po lewej") : (w.side === "right" ? "Dock in the right panel" : "Dock in the left panel"));
}
// into the side panel (in the page's order) or back to a floating window where it stood
function setDocked(w, on, quiet) {
  w.docked = on; w.el.classList.toggle("docked", on);
  if (narrow() && drawer) { w.el.classList.add("docked"); pinTitle(w); if (!quiet) { (state[w.id] = state[w.id] || {}).docked = on; save(); } return; }   // in the drawer until the screen is wide again
  if (on) {
    const d = dock(w.side), after = wins.slice(wins.indexOf(w) + 1).find((x) => x.docked && x.side === w.side && x.el.parentNode === d);
    d.insertBefore(w.el, after ? after.el : null);
    ["left", "right", "top", "maxHeight", "zIndex"].forEach((k) => { w.el.style[k] = ""; });
  } else {
    // z powrotem w kolejności strony: przed pierwszym dalszym oknem, które też tam stoi (zapamiętany sąsiad bywa już w panelu)
    const nextWin = wins.slice(wins.indexOf(w) + 1).find((x) => x.el.parentNode === w.home.parent);
    w.home.parent.insertBefore(w.el, nextWin ? nextWin.el : w.home.next && w.home.next.parentNode === w.home.parent ? w.home.next : null);
    const s = state[w.id] || {};
    if (s.x != null) place(w, s.x, s.y); else { w.fresh = w.side; requestAnimationFrame(stack); }
    if (w.open) { front(w); requestAnimationFrame(() => clamp(w)); }
  }
  pinTitle(w);
  if (!quiet) { (state[w.id] = state[w.id] || {}).docked = on; save(); }
}
// the panels' widths: dragged by the grip on a panel's inner edge (--dockL, --dockR on <html>; the same on every page,
// kept in this browser: tornado.dockw { left, right }); 240 px up to 45 % of the window
const DW_KEY = "tornado.dockw", DW_MIN = 240;
const dockW = (() => { try { return JSON.parse(localStorage.getItem(DW_KEY) || "{}") || {}; } catch (e) { return {}; } })();
const dwMax = () => Math.max(DW_MIN, Math.round(innerWidth * 0.45));
function setDockW(side, w) {
  dockW[side] = Math.round(Math.min(dwMax(), Math.max(DW_MIN, w)));
  document.documentElement.style.setProperty(side === "left" ? "--dockL" : "--dockR", dockW[side] + "px");
}
for (const side of ["left", "right"]) if (dockW[side] > 0) setDockW(side, dockW[side]);
function grip(side) {
  const g = document.createElement("div"); g.className = "labDockGrip " + side; g.hidden = true;
  g.title = PL() ? "Przeciągnij, by zmienić szerokość panelu (dwuklik: domyślna)" : "Drag to resize the panel (double-click: default)";
  g.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    e.preventDefault(); g.setPointerCapture(e.pointerId); g.classList.add("on"); document.body.classList.add("lmResizing");
    const move = (ev) => { setDockW(side, (side === "left" ? ev.clientX : innerWidth - ev.clientX) - GAP()); layoutView(); };
    const end = () => {
      g.classList.remove("on"); document.body.classList.remove("lmResizing");
      g.removeEventListener("pointermove", move); g.removeEventListener("pointerup", end); g.removeEventListener("pointercancel", end);
      try { localStorage.setItem(DW_KEY, JSON.stringify(dockW)); } catch (err) { /* storage blocked */ }
    };
    g.addEventListener("pointermove", move); g.addEventListener("pointerup", end); g.addEventListener("pointercancel", end);
  });
  g.addEventListener("dblclick", () => {
    delete dockW[side]; document.documentElement.style.removeProperty(side === "left" ? "--dockL" : "--dockR");
    try { localStorage.setItem(DW_KEY, JSON.stringify(dockW)); } catch (err) { /* storage blocked */ }
    layoutView();
  });
  document.body.appendChild(g); grips[side] = g;
}
// a narrow screen: one drawer at the bottom with every window, one at a time (tabs), slid up and down by its button
const NARROW = window.matchMedia ? matchMedia("(max-width: 640px)") : { matches: false, addEventListener() {} };
const narrow = () => NARROW.matches;
let drawer = null, drBody = null, drTabs = null, drTog = null, drSel = null, drKey = "";
function drawerEl() {
  if (drawer) return drawer;
  drawer = document.createElement("div"); drawer.className = "labDrawer";
  const head = document.createElement("div"); head.className = "labDrawerHead";
  drTog = document.createElement("button"); drTog.type = "button"; drTog.className = "labDrawerTog";
  drTog.addEventListener("click", () => drawerOpen(!drawer.classList.contains("open")));
  drTabs = document.createElement("div"); drTabs.className = "labDrawerTabs"; drTabs.setAttribute("role", "tablist");
  drBody = document.createElement("div"); drBody.className = "labDrawerBody";
  head.append(drTog, drTabs); drawer.append(head, drBody); document.body.appendChild(drawer);
  drawer.addEventListener("transitionend", (e) => { if (e.target === drawer) { viewKey = ""; layoutView(); } });   // the view follows the slide's end
  drawerOpen(false);
  return drawer;
}
function drawerOpen(on) {
  if (!drawer) return;
  drawer.classList.toggle("open", on);
  drTog.textContent = on ? "▾" : "▴";
  drTog.title = on ? (PL() ? "Zsuń okna" : "Slide the windows down") : (PL() ? "Wysuń okna" : "Slide the windows up");
  drTog.setAttribute("aria-label", drTog.title);
  drKey = ""; layoutView();
}
// the windows that can show now: open, and not hidden by the page (H, or a window only for another mode)
const shown = (w) => w.open && !w.el.hidden && !w.el.querySelector(":scope > .hidden-panel, :scope > .panel[hidden]");
function drawerTabs() {
  const vis = wins.filter(shown);
  if (!vis.some((w) => w.id === drSel)) drSel = vis.length ? vis[0].id : null;
  const key = vis.map((w) => w.id + ":" + w.title()).join("|") + "#" + drSel;
  if (key === drKey) return; drKey = key;   // rebuilt only on a change: the classes below would wake the observer again
  drawer.classList.toggle("empty", !vis.length);
  drTabs.replaceChildren(...vis.map((w) => {
    const b = document.createElement("button"); b.type = "button"; b.setAttribute("role", "tab"); b.textContent = w.title();
    b.className = w.id === drSel ? "on" : ""; b.setAttribute("aria-selected", w.id === drSel ? "true" : "false");
    b.addEventListener("click", () => { drSel = w.id; drKey = ""; drawerOpen(true); });
    return b;
  }));
  for (const w of wins) w.el.classList.toggle("drSel", w.id === drSel);
}
function applyNarrow() {
  const on = narrow();
  document.body.classList.toggle("lmNarrow", on);
  if (on) {
    drawerEl();
    for (const w of wins) { drBody.appendChild(w.el); w.el.classList.add("docked"); ["left", "right", "top", "maxHeight", "zIndex"].forEach((k) => { w.el.style[k] = ""; }); }
  } else if (drawer) {
    for (const w of wins) { w.el.classList.remove("drSel"); if (w.el.parentNode === drBody) setDocked(w, w.docked, true); }
  }
  drKey = ""; syncSwitch();
}

// tabs at the top of a panel: when a side has TAB_MIN windows or more, one group at a time (the chosen one kept in this
// browser); rebuilt only on a change — the classes set here would wake the MutationObserver (init) again
const TAB_MIN = 4, VIEW_STD = ["camera", "light", "perf"];
function groupOf(w) {
  const b = w.body.dataset;
  if (b.tab) return { key: "t:" + b.tab, label: (PL() && b.tabPl) || b.tab };
  if (VIEW_STD.includes(b.std)) return { key: "view", label: PL() ? "Widok" : "View" };
  return { key: "w:" + w.id, label: w.title() };
}
// a docked window opened from OPTIONS → Windows (or the API) comes into sight: its panel switches to its tab, unfolded
function reveal(w) {
  if (!w.docked || !w.el.parentNode || !w.el.parentNode.classList.contains("labDock")) return;
  const side = w.side; state["__tab:" + side] = { key: groupOf(w).key }; save(); tabKeys[side] = "";
  if (w.folded) setFolded(w, false);
  dockTabs(side); requestAnimationFrame(() => w.el.scrollIntoView({ block: "nearest" }));
}
function dockTabs(side) {
  const d = docks[side], bar = tabBars[side]; if (!d) return;
  const vis = wins.filter((w) => w.docked && w.el.parentNode === d && shown(w));
  const groups = [];
  for (const w of vis) { const g = groupOf(w); let x = groups.find((q) => q.key === g.key); if (!x) groups.push(x = { ...g, wins: [] }); x.wins.push(w); }
  const on = vis.length >= TAB_MIN && groups.length > 1, sk = "__tab:" + side;
  let sel = (state[sk] || {}).key;
  if (!groups.some((g) => g.key === sel)) sel = groups.length ? groups[0].key : null;
  const key = on + "#" + groups.map((g) => g.key + "=" + g.label + ":" + g.wins.map((w) => w.id).join(",")).join("|") + "#" + sel;
  if (key === tabKeys[side]) return; tabKeys[side] = key;
  if (bar.hidden === on) bar.hidden = !on;
  d.classList.toggle("tabbed", on);
  for (const w of wins) if (w.el.parentNode === d) w.el.classList.toggle("tabOff", on && !groups.find((g) => g.key === sel).wins.includes(w));
  bar.replaceChildren(...(on ? groups.map((g) => {
    const b = document.createElement("button"); b.type = "button"; b.setAttribute("role", "tab"); b.textContent = g.label;
    b.className = g.key === sel ? "on" : ""; b.setAttribute("aria-selected", g.key === sel ? "true" : "false");
    b.addEventListener("click", () => { state[sk] = { key: g.key }; save(); tabKeys[side] = ""; dockTabs(side); d.scrollTop = 0; });
    return b;
  }) : []));
}

// the free middle between the panels (and the console under it): CSS variables and LabView for the pages that fit their view
const viewSubs = new Set(), watched = new WeakSet();
let viewKey = "";
function layoutView() {
  // a dock whose windows are all hidden (H — .hidden-panel on the panel inside, or a panel the page hid itself; CSS :has
  // cannot nest) goes away, so the
  // view takes its place
  for (const d of Object.values(docks)) d.classList.toggle("noWins", ![...d.children].some((w) => w.classList.contains("labWin") && !w.hidden && !w.querySelector(":scope > .hidden-panel, :scope > .panel[hidden]")));
  for (const side in docks) dockTabs(side);
  // a panel takes its width and the gap before it (the panels float with a gap from the window's edge)
  const G = GAP(), vis = (side) => { const d = docks[side]; return d && getComputedStyle(d).display !== "none" ? d.getBoundingClientRect().width + G : 0; };
  const con = document.querySelector(".labConsole.lcDocked:not([hidden])");
  if (con && window.ResizeObserver && !watched.has(con)) { watched.add(con); new ResizeObserver(() => layoutView()).observe(con); }   // the console settles its height after docking
  const nar = narrow() && drawer;
  if (nar) drawerTabs();
  const DH = nar ? Math.round(drawer.getBoundingClientRect().height) : 0;
  const L = nar ? 0 : Math.round(vis("left")), R = nar ? 0 : Math.round(vis("right")), B = (con ? con.offsetHeight + (nar ? 0 : G) : 0) + DH;   // offsetHeight: without the opening animation's scale
  document.documentElement.style.setProperty("--drawerH", DH + "px");
  // only on a change: setting hidden again is still a mutation, and the MutationObserver (init) would call this again
  for (const side in grips) { const h = !(side === "left" ? L : R); if (grips[side].hidden !== h) grips[side].hidden = h; }
  const root = document.documentElement.style;
  root.setProperty("--viewL", L + "px"); root.setProperty("--viewR", R + "px"); root.setProperty("--viewB", B + "px");
  const k = [L, R, B, DH].join(","); if (k === viewKey) return; viewKey = k;
  viewSubs.forEach((f) => { try { f(); } catch (e) { /* a page's listener */ } });
}
window.LabView = {
  // the free middle in pixels: { left, right, bottom } taken by the panels and the console
  insets: () => ({ left: parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--viewL")) || 0, right: parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--viewR")) || 0, bottom: parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--viewB")) || 0 }),
  onChange: (f) => { viewSubs.add(f); return () => viewSubs.delete(f); },
  update: () => { viewKey = ""; layoutView(); },
  // the 3D view's own box: #view on a body.viewFits page, else the whole window — { w, h, x, y } in CSS pixels
  size() {
    const v = document.getElementById("view");
    if (v && document.body.classList.contains("viewFits")) { const r = v.getBoundingClientRect(); if (r.width > 0 && r.height > 0) return { w: Math.round(r.width), h: Math.round(r.height), x: r.left, y: r.top }; }
    return { w: innerWidth, h: innerHeight, x: 0, y: 0 };
  },
};
// a viewFits page: when its #view changes size (panels docked, console, bars) the page hears "resize",
// the same event as a window resize, so every lab's own resize code follows the view
let viewSeen = "";
function watchView() {
  const v = document.getElementById("view");
  if (!v || !document.body.classList.contains("viewFits") || !window.ResizeObserver) return;
  new ResizeObserver(() => {
    const r = v.getBoundingClientRect(), k = Math.round(r.width) + "x" + Math.round(r.height);
    if (k === viewSeen) return; viewSeen = k;
    dispatchEvent(new Event("resize"));
  }).observe(v);
  // once everything has loaded (the labs' modules too), every page sizes itself to the view
  addEventListener("load", () => requestAnimationFrame(() => dispatchEvent(new Event("resize"))));
}
// body.lmPanels: every window docked (the console docks too, unless its own pin says otherwise)
function syncSwitch() {
  const n = wins.filter((w) => w.docked).length;
  document.body.classList.toggle("lmPanels", wins.length > 0 && n === wins.length);
  layoutView();
}
// windows with no remembered place: one under another on their side (the page's order); when a column is full, the
// next ones start a new column beside it (towards the middle), so they do not cover each other
function stack() {
  const bottom = innerHeight - 46;
  for (const side of ["left", "right"]) {
    let y = TOP, x = 12, colW = 0;
    for (const w of wins) {
      if (w.fresh !== side || !w.open || w.docked) continue;
      const r = w.el.getBoundingClientRect();
      if (y > TOP && y + Math.min(r.height, 200) > bottom) { x += colW + 10; y = TOP; colW = 0; }
      w.el.style.top = y + "px";
      w.el.style[side] = x + "px"; w.el.style[side === "left" ? "right" : "left"] = "auto";
      w.el.style.maxHeight = (bottom - y) + "px";
      colW = Math.max(colW, r.width);
      y += Math.min(r.height, bottom - y) + 10;
    }
  }
}
// a slider's fill in the accent colour up to its value (ui/style/controls.css reads --fill)
const fill = (s) => { const lo = +s.min || 0, hi = s.max === "" ? 100 : +s.max; if (hi > lo) s.style.setProperty("--fill", ((s.value - lo) / (hi - lo) * 100) + "%"); };
const fillAll = () => document.querySelectorAll(".labWin input[type=range], .labUi input[type=range]").forEach(fill);
function init() {
  document.querySelectorAll("[data-window]").forEach(make);
  syncSwitch();
  if (narrow()) applyNarrow();
  document.body.classList.add("lmWinReady");   // the panels stand: the view follows them (no more room kept ahead, windows.css)
  NARROW.addEventListener("change", applyNarrow);
  addEventListener("resize", layoutView);
  watchView();
  new MutationObserver(() => layoutView()).observe(document.body, { attributes: true, attributeFilter: ["class", "hidden"], subtree: true });
  document.addEventListener("input", (e) => { if (e.target.matches && e.target.matches("input[type=range]")) fill(e.target); }, true);
  requestAnimationFrame(stack); setTimeout(stack, 1200);   // again once the labs have filled their panels
  // titles from a heading: the labs fill their panels after loading
  // the heading that became the title is not repeated right under it
  const sync = () => wins.forEach((w) => {
    const t = w.title(), e = w.el.querySelector(".labWinTitle"); if (e.textContent !== t) e.textContent = t;
    if (w.body.dataset.title) return;
    const h = w.body.querySelector("h3, .secHd");
    w.body.querySelectorAll(".labWinDup").forEach((x) => { if (x !== h) x.classList.remove("labWinDup"); });
    if (h) h.classList.add("labWinDup");
  });
  sync(); fillAll(); setInterval(() => { sync(); fillAll(); }, 1500);
  addEventListener("resize", () => wins.forEach((w) => { if (w.open && !w.docked) clamp(w); }));
}
window.LabWindows = {
  list: () => wins.map((w) => ({ id: w.id, title: w.title, open: w.open })),
  // open but behind another tab: brought into sight, not closed
  toggle: (id) => { const w = wins.find((x) => x.id === id); if (!w) return; if (w.open && w.el.classList.contains("tabOff")) reveal(w); else show(w, !w.open); },
  show: (id, open = true) => { const w = wins.find((x) => x.id === id); if (w) show(w, open); },
  dock: (id, on = true) => { const w = wins.find((x) => x.id === id); if (w) { setDocked(w, on); syncSwitch(); } },
};
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
