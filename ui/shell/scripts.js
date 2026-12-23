/* Panel Skrypty: karta w oknie konsoli na dole (przełącznik Konsola | Skrypty, ui/shell/console.js) — skrypty obiektu
   jako kafelki w grupach: animacje, światła, fizyka, inne (pliki z js/scripts/ i zachowania z js/behaviors/), pod nimi
   biblioteka wszystkich skryptów; kliknięty kafelek — opis, plik, części, do których jest przypięty, i wartości na żywo.
   Strona podaje obiekt: window.LabScripts.show({ title, titlePl, get: () => wpisy (kit.scripts.describe()), library })
   albo show(null) — nic nie wybrane. Wpis: { id, kind, icon, file, name, namePl, desc, descPl, targets, on, info: [[en, pl, v, vPl?]] }.
   Wygląd: ui/shell/scripts.css. Opis: docs/scripts/README.md. */
(function () {
"use strict";
if (window.LabScripts) return;
const PL = window.LabMenu && window.LabMenu.LANG === "pl";
const t = (en, pl) => (PL ? pl : en);
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const KINDS = [["animation", "Animations", "Animacje"], ["lights", "Lights", "Światła"], ["physics", "Physics", "Fizyka"], ["other", "Other", "Inne"]];
const REPO = "https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/main/";
let src = null, pick = null, added = false, timer = 0, visible = false;
// biblioteka zwinięta albo rozwinięta — zapamiętane w tej przeglądarce (domyślnie zwinięta)
const LIB_KEY = "gamelab.scripts.library";
let libOpen = false; try { libOpen = localStorage.getItem(LIB_KEY) === "1"; } catch (e) { /* bez zapisu */ }
const root = el("div", "lsPanel"), head = el("div", "lsHead"), grid = el("div", "lsGrid"), side = el("div", "lsSide");
const main = el("div", "lsMain"); main.append(head, grid); root.append(main, side);

function tile(e, lib) {
  const b = el("button", "lsTile" + (e.on === false ? " off" : "") + (lib ? " lib" : "") + (pick && pick.id === e.id && !lib === !pick.lib ? " on" : ""));
  b.type = "button"; b.title = (PL ? e.descPl : e.desc) || "";
  const ic = el("span", "lsIco lk-" + e.kind, e.icon || "•"), nm = el("span", "lsName", PL ? e.namePl || e.name : e.name);
  b.append(ic, nm);
  if (!lib && e.targets && e.targets.length) b.append(el("span", "lsSub", e.targets.join(", ")));
  if (!lib && e.on === false) b.append(el("span", "lsSub", t("off — physics does it", "wyłączony — robi to fizyka")));
  b.onclick = () => { pick = { id: e.id, lib }; render(); };
  return b;
}
function details(e, lib) {
  side.replaceChildren();
  if (!e) { side.append(el("p", "lsNote", t("Click a script to see what it does, its file and its values.", "Kliknij skrypt, żeby zobaczyć, co robi, jego plik i wartości."))); return; }
  side.append(el("div", "lsTitle", `${e.icon || ""} ${PL ? e.namePl || e.name : e.name}`), el("p", "lsDesc", (PL ? e.descPl : e.desc) || ""));
  const rows = [];
  if (e.file) { const a = el("a", null, e.file); a.href = REPO + e.file; a.target = "_blank"; a.rel = "noopener"; rows.push([t("File", "Plik"), a]); }
  if (!lib && e.targets && e.targets.length) rows.push([t("Parts", "Części"), e.targets.join(", ")]);
  if (!lib && e.on === false) rows.push([t("State", "Stan"), t("off — physics does it", "wyłączony — robi to fizyka")]);
  for (const r of (lib ? [] : e.info || [])) rows.push([PL ? r[1] : r[0], String(PL && r[3] != null ? r[3] : r[2])]);
  const tb = el("table", "lsData"), body = el("tbody");
  for (const [k, v] of rows) { const tr = el("tr"); tr.append(el("th", null, k)); const td = el("td"); td.append(v instanceof Node ? v : document.createTextNode(v)); tr.append(td); body.append(tr); }
  tb.append(body); side.append(tb);
}
function render() {
  const list = src && src.get ? src.get() : [];
  head.replaceChildren(el("b", null, src ? (PL ? src.titlePl || src.title : src.title) : t("Nothing chosen", "Nic nie wybrane")),
    el("span", "lsCount", src ? t(`${list.length} scripts`, `skrypty: ${list.length}`) : ""));
  grid.replaceChildren();
  if (src && !list.length) grid.append(el("p", "lsNote", src.empty || t("This model has no scripts yet — models move to scripts family by family.", "Ten model nie ma jeszcze skryptów — modele przechodzą na skrypty rodzina po rodzinie.")));
  for (const [k, en, pl] of KINDS) {
    const of = list.filter((e) => e.kind === k); if (!of.length) continue;
    const sec = el("section", "lsSec"); sec.append(el("h4", null, t(en, pl)));
    const row = el("div", "lsTiles"); of.forEach((e) => row.append(tile(e, false))); sec.append(row); grid.append(sec);
  }
  // biblioteka: wszystkie skrypty silnika (nie tego obiektu) — oddzielona, przygaszona, zwijana
  const lib = (src && src.library) || [];
  if (lib.length) {
    const sec = el("section", "lsSec lsLib"), hd = el("button", "lsLibHead");
    hd.type = "button"; hd.setAttribute("aria-expanded", libOpen ? "true" : "false");
    hd.append(el("span", "lsCaret", libOpen ? "▾" : "▸"), el("b", null, t("Library", "Biblioteka")), el("span", "lsSub", t(`all engine scripts, not this object's · ${lib.length}`, `wszystkie skrypty silnika, nie tego obiektu · ${lib.length}`)));
    hd.onclick = () => { libOpen = !libOpen; try { localStorage.setItem(LIB_KEY, libOpen ? "1" : "0"); } catch (e) { /* bez zapisu */ } if (!libOpen && pick && pick.lib) pick = null; render(); };
    sec.append(hd);
    if (libOpen) { const row = el("div", "lsTiles"); lib.forEach((e) => row.append(tile(e, true))); sec.append(row); }
    grid.append(sec);
  }
  const cur = pick && (pick.lib ? lib : list).find((e) => e.id === pick.id);
  details(cur || null, pick && pick.lib);
}
// wartości na żywo, gdy karta jest widoczna (4 razy na sekundę: tylko panel szczegółów)
function tick() {
  if (!visible || !src || !pick || pick.lib) return;
  const cur = (src.get ? src.get() : []).find((e) => e.id === pick.id); if (cur) details(cur, false);
}
function ensureTab() {
  if (added || !window.LabConsole) return;
  added = true;
  window.LabConsole.addTab({ id: "scripts", title: "Scripts", titlePl: "Skrypty", el: root, onShow: () => { visible = true; render(); } });
  addEventListener("labconsole:show", (e) => { if (!e.detail) visible = false; });
  if (!timer) timer = setInterval(() => { visible = !root.closest("[hidden]") && root.isConnected; tick(); }, 250);
}
window.LabScripts = {
  show(s) { src = s || null; pick = null; ensureTab(); if (visible) render(); },
  refresh() { if (visible) render(); },
};
})();
