/* Panel Części: karta w oknie konsoli na dole (przełącznik Konsola | Skrypty | Części, ui/shell/console.js) — z czego
   zbudowany jest obiekt: części ze wspólnych przepisów (koło ciężarowe, siłownik teleskopowy…) i materiały MatKit, każda
   z laboratorium, z którego pochodzi (link), plikiem przepisu i liczbą sztuk w modelu.
   Strona podaje obiekt: window.LabParts.show({ title, titlePl, get: () => wpisy (partsOf(root), js/models/shared/recipes.js) })
   albo show(null). Wpis: { type: 'recipe' | 'material', id, name, namePl, lab, labName, labNamePl, file, count, info }.
   Wygląd: ui/shell/scripts.css (te same kafelki). */
(function () {
"use strict";
if (window.LabParts) return;
const PL = window.LabMenu && window.LabMenu.LANG === "pl";
const t = (en, pl) => (PL ? pl : en);
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const REPO = "https://github.com/michalstankiewicz4-cell/GameLaboratory/blob/main/";
const SECS = [["recipe", "Parts", "Części", "⚙"], ["material", "Materials (MatKit)", "Materiały (MatKit)", "◼"]];
let src = null, pick = null, added = false, visible = false;
const root = el("div", "lsPanel"), head = el("div", "lsHead"), grid = el("div", "lsGrid"), side = el("div", "lsSide");
const main = el("div", "lsMain"); main.append(head, grid); root.append(main, side);
// strona laboratorium: od katalogu głównego serwisu (strony laboratoriów i edytor są o jeden poziom niżej)
const labHref = (lab) => { try { return new URL("../" + lab, document.baseURI).href; } catch (e) { return lab; } };

function tile(e, icon) {
  const b = el("button", "lsTile" + (pick === e.id ? " on" : ""));
  b.type = "button"; b.title = PL ? e.labNamePl : e.labName;
  b.append(el("span", "lsIco lk-" + (e.type === "recipe" ? "animation" : "lights"), icon), el("span", "lsName", PL ? e.namePl || e.name : e.name),
    el("span", "lsSub", `× ${e.count} · ${PL ? e.labNamePl : e.labName}`));
  b.onclick = () => { pick = e.id; render(); };
  return b;
}
function details(e) {
  side.replaceChildren();
  if (!e) { side.append(el("p", "lsNote", t("Click a part to see which lab it comes from and its file.", "Kliknij część, żeby zobaczyć, z którego laboratorium pochodzi, i jej plik."))); return; }
  side.append(el("div", "lsTitle", PL ? e.namePl || e.name : e.name));
  const rows = [], lab = el("a", null, PL ? e.labNamePl : e.labName); lab.href = labHref(e.lab); lab.target = "_blank"; lab.rel = "noopener";
  rows.push([t("Lab", "Laboratorium"), lab]);
  if (e.file) { const a = el("a", null, e.file); a.href = REPO + e.file; a.target = "_blank"; a.rel = "noopener"; rows.push([t("Recipe", "Przepis"), a]); }
  rows.push([t("In the model", "W modelu"), `× ${e.count}`]);
  for (const r of e.info || []) rows.push([PL ? r[1] : r[0], String(PL && r[3] != null ? r[3] : r[2])]);
  const tb = el("table", "lsData"), body = el("tbody");
  for (const [k, v] of rows) { const tr = el("tr"); tr.append(el("th", null, k)); const td = el("td"); td.append(v instanceof Node ? v : document.createTextNode(v)); tr.append(td); body.append(tr); }
  tb.append(body); side.append(tb);
}
function render() {
  let list = [];
  try { list = src && src.get ? src.get() || [] : []; } catch (err) { list = []; }
  head.replaceChildren(el("b", null, src ? (PL ? src.titlePl || src.title : src.title) : t("Nothing chosen", "Nic nie wybrane")),
    el("span", "lsCount", src ? t(`${list.length} parts and materials`, `części i materiały: ${list.length}`) : ""));
  grid.replaceChildren();
  if (src && !list.length) grid.append(el("p", "lsNote", src.empty || t("Nothing from shared recipes or MatKit yet — models move to them family by family.", "Nic ze wspólnych przepisów ani z MatKit — modele przechodzą na nie rodzina po rodzinie.")));
  for (const [type, en, pl, icon] of SECS) {
    const of = list.filter((e) => e.type === type); if (!of.length) continue;
    const sec = el("section", "lsSec"); sec.append(el("h4", null, t(en, pl)));
    const row = el("div", "lsTiles"); of.forEach((e) => row.append(tile(e, icon))); sec.append(row); grid.append(sec);
  }
  details(list.find((e) => e.id === pick) || null);
}
function ensureTab() {
  if (added || !window.LabConsole) return;
  added = true;
  window.LabConsole.addTab({ id: "parts", title: "Parts", titlePl: "Części", el: root, onShow: () => { visible = true; render(); } });
  addEventListener("labconsole:show", (e) => { if (!e.detail) visible = false; });
}
window.LabParts = {
  show(s) { src = s || null; pick = null; ensureTab(); if (visible) render(); },
  refresh() { if (visible) render(); },
};
})();
