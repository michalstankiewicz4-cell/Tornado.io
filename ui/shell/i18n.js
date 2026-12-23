/* Polish for the labs' windows (owner, 2026-11-30): lab and tool pages are written in English; with Polish chosen
   (the language button on the menu bar) this script translates what the page shows — the window panels, the tool bar,
   the info bar, overlays — from dictionaries: ui/i18n/pl/common.js (words shared by the labs) and
   ui/i18n/pl/<page path>.js (the page's own, e.g. ui/i18n/pl/labs/look.js; listed in PAGES below).
   Loaded by the menu bar (ui/shell/menubar.js) only in Polish, on pages without their own Polish (<html data-own-pl>:
   mechanics, chemistry, building materials, interiors, the scene editor, the game page; the language and image labs are
   written in Polish).

   How a text is found (tr): the whole text (also with the first letter in the other case, without a trailing ":" or
   "…"); a list "a · b · c", "a → b" or "a — b" — part by part; a label with a value ("Speed 12 km/h", "Seed: 42") — the label; then
   fragments — only from entries added as fragments (add(dict, { frag: true })), longest first, at word boundaries.
   Leading and trailing spaces stay. Texts the lab writes later (status lines, rebuilt windows) are translated as they
   appear (MutationObserver). Left alone: the menu bar and its dialogs, the console, a game's own UI (.gui), text fields, code, canvas, SVG,
   anything inside [translate="no"] or [data-no-pl].

   window.LabPL: add(dict, { frag }), tr(text) — for scripts that draw text themselves (canvas labels…),
   missing() — the texts seen without a translation (to fill the dictionaries). */
(function () {
  "use strict";
  if (window.LabPL) return;
  const ROOT = (document.currentScript && document.currentScript.src || "").replace(/ui\/shell\/i18n\.js.*$/, "");
  // pages with their own dictionary (path from the site root, without .html)
  const PAGES = new Set(["labs/vehicles-space", "labs/vehicles-water", "labs/vehicles-land", "labs/bodies", "labs/systems", "labs/scale", "labs/buildings",
    "labs/water", "labs/land", "labs/caves", "labs/surface", "labs/look", "labs/filters", "labs/structures", "labs/city", "labs/streets", "labs/plants", "labs/rocks", "labs/items",
    "labs/life", "labs/creator", "labs/human", "labs/skin", "labs/gear", "labs/morgue", "labs/zombies", "labs/walkers",
    "labs/materials", "labs/art", "labs/pixel", "labs/blocks", "labs/effects", "labs/effects-land",
    "labs/gameui", "labs/graphics", "labs/trees", "labs/sound", "labs/sound-effects", "labs/sound-speech",
    "labs/transform", "tools/doctor", "tools/kitcheck", "tools/graphics-options"]);
  const exact = new Map(), frags = new Map(), cache = new Map(), missing = new Set(), polish = new Set();   // polish: the translations (not missing)
  let fragRx = null;
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const flip = (s) => (s[0] === s[0].toUpperCase() ? s[0].toLowerCase() : s[0].toUpperCase()) + s.slice(1);
  const caseAs = (src, out) => (/^\p{Lu}/u.test(src) ? out[0].toUpperCase() + out.slice(1) : /^\p{Ll}/u.test(src) ? out[0].toLowerCase() + out.slice(1) : out);
  function word(s) {
    let r = exact.get(s); if (r !== undefined) return r;
    r = exact.get(flip(s)); if (r !== undefined) return caseAs(s, r);
    const m = /^(.*?)(\s*(?::|…|\.\.\.))$/.exec(s);
    if (m && m[1]) { const h = word(m[1]); if (h !== undefined) return h + m[2]; }
    return undefined;
  }
  function tr(src, part = false) {   // part: a piece of a list — not counted as missing
    if (typeof src !== "string") return src;
    const s = src.trim(); if (!s || !/\p{L}{2}/u.test(s)) return src;
    let r = cache.get(s);
    if (r === undefined) {
      r = word(s);
      for (const sep of [" · ", " → ", " — "]) if (r === undefined && s.includes(sep)) r = s.split(sep).map((p) => tr(p, true)).join(sep);
      if (r === undefined) { const m = /^(\D*?[\p{L})])(\s*[:=]?\s*[-+−±~≈×(#]?\s*\d[\s\S]*)$/u.exec(s); if (m) { const h = word(m[1]); if (h !== undefined) r = h + m[2]; } }
      if (r === undefined && fragRx) { const f = s.replace(fragRx, (x) => caseAs(x, frags.get(x) ?? frags.get(flip(x)))); if (f !== s) r = f; }
      if (r === undefined) { r = s; if (!part && !polish.has(s) && !/[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/.test(s) && /\p{L}{3}/u.test(s.replace(/\b(fps|ms|px|km|kn|MB|GPU)\b/g, ""))) missing.add(s); }   // already Polish or only numbers and units — not missing
      if (cache.size > 5000) cache.clear();
      cache.set(s, r);
    }
    if (r === s) return src;
    const a = src.indexOf(s); return src.slice(0, a) + r + src.slice(a + s.length);
  }

  /* ---------------- the page ---------------- */
  // areas left alone; text nodes also skip what is not shown as text
  // .gui — a game's own UI (js/gameui/: its texts are the UI definition's, in its own languages)
  const AREA = "#labMenu, #lmDialog, #labConsole, .labConsole, .gui, code, pre, .mono, canvas, svg, [translate='no'], [data-no-pl]";
  const NOTEXT = AREA + ", script, style, textarea";
  const ATTRS = ["title", "placeholder", "aria-label"];
  // node → { src, out, gen }: the text the page wrote (src), what this script put there (out) and the dictionaries it
  // was translated with (gen). A text the page changes is translated anew; after a new dictionary the page's own text
  // (src) is translated again — never the translation (a half-translated text matches nothing).
  let gen = 0;
  const done = new WeakMap(), doneA = new WeakMap();
  function textNode(n) {
    const v = n.nodeValue, d = done.get(n);
    if (d && v === d.out && d.gen === gen) return;
    const p = n.parentElement; if (!p || p.closest(NOTEXT)) return;
    const src = d && v === d.out ? d.src : v, out = tr(src);
    done.set(n, { src, out, gen }); if (out !== v) n.nodeValue = out;
  }
  function attrs(e) {
    if (!e.hasAttribute || !ATTRS.some((a) => e.hasAttribute(a)) || e.closest(AREA)) return;
    let m = doneA.get(e); if (!m) doneA.set(e, (m = {}));
    for (const a of ATTRS) {
      const v = e.getAttribute(a), d = m[a]; if (!v || (d && v === d.out && d.gen === gen)) continue;
      const src = d && v === d.out ? d.src : v, out = tr(src);
      m[a] = { src, out, gen }; if (out !== v) e.setAttribute(a, out);
    }
  }
  function walk(root) {
    if (root.nodeType === 3) { textNode(root); return; }
    if (root.nodeType !== 1 || root.closest(AREA)) return;
    attrs(root);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, { acceptNode: (n) => (n.nodeType === 1 && n.matches(AREA) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
    for (let n; (n = w.nextNode());) { if (n.nodeType === 3) textNode(n); else attrs(n); }
  }
  let started = false;
  function start() {
    if (started) { walk(document.body); return; }
    started = true; walk(document.body);
    new MutationObserver((list) => {
      for (const m of list) {
        if (m.type === "characterData") textNode(m.target);
        else if (m.type === "attributes") attrs(m.target);
        else m.addedNodes.forEach(walk);
      }
    }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }

  window.LabPL = {
    add(dict, { frag = false } = {}) {
      for (const [k, v] of Object.entries(dict)) { exact.set(k, v); polish.add(v); if (frag) frags.set(k, v); }
      if (frag) fragRx = new RegExp([...frags.keys()].sort((a, b) => b.length - a.length).map((k) => `(?<![\\p{L}])${esc(k)}(?![\\p{L}])`).join("|"), "gu");
      cache.clear(); missing.clear(); gen++;   // texts seen before this dictionary: again, from the page's own text
      if (document.body) start();
    },
    tr,
    missing: () => [...missing].sort(),
  };
  // the dictionaries: common words, then the page's own (in this order)
  const page = location.pathname.replace(/^.*?\/((?:labs|tools)\/[\w-]+)\.html$/, "$1");
  const load = (path) => { const s = document.createElement("script"); s.src = ROOT + path; s.async = false; document.head.appendChild(s); };
  load("ui/i18n/pl/common.js");
  if (PAGES.has(page)) load("ui/i18n/pl/" + page + ".js");
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
