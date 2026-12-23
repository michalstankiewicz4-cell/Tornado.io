// Strona startowa: przełącznik „Glob” / „UI” w bocznej kolumnie (właściciel, 2026-12-23). Glob — ./globe.js, UI — kafelki z GameLaboratory,
// ./ui-view.js. Każdy widok wczytuje się dopiero przy pierwszym włączeniu, a ukryty glob nie rysuje.
// Nowa wizyta zaczyna się od globu (właściciel); w tej samej karcie po powrocie z laboratorium zostaje wybrany widok.
import { drawer } from './drawer.js';
const KEY = 'tornado.start.view', $ = (id) => document.getElementById(id), PL = window.LabMenu.LANG === 'pl', t = (pl, en) => (PL ? pl : en), VIEWS = ['globe', 'ui'], loaded = {};
if (!PL) document.querySelectorAll('[data-en]').forEach((e) => { e.textContent = e.dataset.en; });
const saved = () => { try { return sessionStorage.getItem(KEY); } catch { return null; } };
export async function setView(v, keep = true) {
  document.body.dataset.view = v; for (const b of $('viewSeg').children) { b.classList.toggle('on', b.dataset.v === v); b.setAttribute('aria-pressed', String(b.dataset.v === v)); }
  const s = $('fSearch'); s.placeholder = v === 'ui' ? t('Szukaj laboratoriów i narzędzi…', 'Search labs and tools…') : t('Szukaj scen i miejsc…', 'Search scenes and places…'); s.setAttribute('aria-label', t('Szukaj', 'Search'));
  document.title = v === 'ui' ? t('Tornado.io — laboratoria', 'Tornado.io — laboratories') : t('Tornado.io — laboratoria na prawdziwym globie', 'Tornado.io — laboratories on a real globe');
  if (keep) { try { sessionStorage.setItem(KEY, v); } catch { /* prywatny tryb */ } if (v === 'ui' && location.hash) history.replaceState(null, '', location.pathname + location.search); }
  const first = !loaded[v]; loaded[v] ||= import(v === 'ui' ? './ui-view.js' : './globe.js'); const m = await loaded[v]; if (document.body.dataset.view !== v) return; if (!first || v === 'ui') m.show(); if (window.GlobeApi) window.GlobeApi.freeze(v !== 'globe');
}
for (const b of $('viewSeg').children) b.onclick = () => { scrollTo(0, 0); setView(b.dataset.v); drawer(false); };
for (const a of document.querySelectorAll('[data-view-to]')) a.onclick = (e) => { e.preventDefault(); scrollTo(0, 0); setView(a.dataset.viewTo); };
// adres miejsca na globie (#labs/forge.html) otwiera glob niezależnie od zapamiętanego widoku
setView(/^#(labs\/|game\.html)/.test(location.hash) ? 'globe' : VIEWS.includes(saved()) ? saved() : 'globe', false);
