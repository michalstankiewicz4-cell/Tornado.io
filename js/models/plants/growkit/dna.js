// GrowKit — wspólne DNA roślin (laboratorium genetyczne): roślina to zestaw genów, każdy gen to allel jednego
// z gatunków z species.js („dawca”). Z DNA składa się zwykły obiekt gatunku (fromDNA) — liczy go ten sam model
// (grow.js albo herb.js) i rysuje ten sam mesh.js. Nic spoza repertuaru: każda liczba, barwa i kształt pochodzą
// od któregoś gatunku, żaden gen nie ma wartości pośrednich ani własnych (nie ma niebieskich łodyg).
// Geny, które nie pasują do pokroju (np. zwisanie pędów u rośliny zielnej, wiecha lagerstremii na łodydze zielnej),
// są wyłączone — allowed() mówi, które allele wolno wybrać przy danym pokroju.
import { SPECIES } from './species.js';

// litera gatunku w zapisie DNA; '-' — brak (gen wyłączony)
export const CODE = { oak: 'D', crape: 'L', birch: 'B', willow: 'W', rose: 'R', sunflower: 'S', wheat: 'P', tulip: 'T', thistle: 'O', grass: 'G' };
const BY_CODE = Object.fromEntries(Object.entries(CODE).map(([k, c]) => [c, k]));
const isHerb = (k) => !!(SPECIES[k] && SPECIES[k].herb);
const TREES = Object.keys(SPECIES).filter((k) => !isHerb(k)), HERBS = Object.keys(SPECIES).filter(isHerb), ALL = Object.keys(SPECIES);

// geny: klucz, nazwa, opis, allele przy pokroju drzewa/krzewu (tree) i rośliny zielnej (herb); '-' — brak
export const GENES = [
  { key: 'form', name: 'Pokrój i wzrost', what: 'Jak roślina rośnie: drzewo, krzew albo roślina zielna — tempo, rozgałęzianie, wysokość, długość życia, kalendarz roślin zielnych', tree: ALL, herb: ALL },
  { key: 'habit', name: 'Pędy od nasady', what: 'Krzew: nowe pędy od ziemi (lagerstremia, róża — także odnawianie pędów)', tree: ['-', 'crape', 'rose'], herb: ['-'] },
  { key: 'weep', name: 'Pędy zwisające', what: 'Wierzba — gałązki zwisają; róża — pędy łukowate', tree: ['-', 'willow', 'rose'], herb: ['-'] },
  { key: 'phyllo', name: 'Ulistnienie', what: 'Skrętoległe (pąk po pąku) albo naprzeciwległe (pary — lagerstremia)', tree: ['-', 'crape'], herb: ['-'] },
  { key: 'leaf', name: 'Liść', what: 'Kształt, wielkość i barwy liścia przez rok (młody, dojrzały, jesienny)', tree: ALL, herb: ALL },
  { key: 'bark', name: 'Kora i łodyga', what: 'Kora starych pni, młodych pędów i barwa tegorocznego pędu', tree: ALL, herb: ALL },
  { key: 'flower', name: 'Kwiat i owoc', what: 'Kwiaty, kotki albo kłosy i to, co zostaje po kwitnieniu', tree: ['-', 'crape', 'birch', 'willow', 'rose', 'sunflower', 'tulip', 'thistle', 'wheat', 'grass'], herb: ['-', 'rose', 'sunflower', 'tulip', 'thistle', 'wheat', 'grass'] },
  { key: 'prickles', name: 'Kolce', what: 'Hakowate kolce na pędach (róża)', tree: ['-', 'rose'], herb: ['-', 'rose'] },
  { key: 'season', name: 'Pory roku', what: 'Kiedy pękają pąki, kiedy liście żółkną i opadają', tree: TREES, herb: ['-'] },
];
// gen „bez” w gatunku naturalnym: dąb nie ma żadnego z dodatków
const NONE_FOR = { habit: (k) => (SPECIES[k].basal ? k : '-'), weep: (k) => (SPECIES[k].weep ? k : '-'), phyllo: (k) => (SPECIES[k].opposite ? k : '-'),
  flower: (k) => (SPECIES[k].flower || SPECIES[k].bloom || SPECIES[k].catkin ? k : '-'), prickles: (k) => (SPECIES[k].look && SPECIES[k].look.prickles ? k : '-'), season: (k) => (isHerb(k) ? '-' : k) };

/** DNA gatunku naturalnego: każdy gen od niego samego (albo „brak”, jeśli go nie ma). */
export function speciesDNA(k) { return Object.fromEntries(GENES.map((g) => [g.key, NONE_FOR[g.key] ? NONE_FOR[g.key](k) : k])); }
/** allele genu g, które wolno wybrać przy pokroju form */
export function allowed(g, form) { const G = GENES.find((x) => x.key === g); return isHerb(form) ? G.herb : G.tree; }
/** poprawne DNA: każdy gen ma dozwolony allel (zły zastąpiony „brakiem” albo pokrojem) */
export function fixDNA(d) {
  const out = {}, form = d && Object.hasOwn(SPECIES, d.form) ? d.form : 'oak';
  for (const g of GENES) { const a = allowed(g.key, form), v = d && d[g.key]; out[g.key] = a.includes(v) ? v : a.includes('-') ? '-' : a.includes(form) ? form : a[0]; }
  return out;
}
export const okDNA = (d) => !!d && typeof d === 'object' && GENES.every((g) => typeof d[g.key] === 'string' && allowed(g.key, Object.hasOwn(SPECIES, d.form) ? d.form : 'oak').includes(d[g.key]));
/** zapis DNA literami (kolejność GENES), np. „DLRWBDR-D” */
export const dnaCode = (d) => GENES.map((g) => (d[g.key] === '-' ? '-' : CODE[d[g.key]])).join('');
/** DNA z zapisu literami (null, gdy zapis zły) */
export function parseCode(s) {
  const t = String(s || '').trim().toUpperCase();
  if (t.length !== GENES.length) return null;
  const d = {};
  for (let i = 0; i < GENES.length; i++) { const c = t[i]; if (c !== '-' && !BY_CODE[c]) return null; d[GENES[i].key] = c === '-' ? '-' : BY_CODE[c]; }
  return okDNA(d) ? d : null;
}
/** losowe DNA (rnd: () => [0, 1)); najpierw pokrój, potem reszta z alleli dozwolonych przy nim */
export function randomDNA(rnd = Math.random) {
  const pick = (a) => a[Math.floor(rnd() * a.length) % a.length];
  const form = pick(ALL), d = { form };
  for (const g of GENES) if (g.key !== 'form') d[g.key] = pick(allowed(g.key, form));
  return d;
}

const LEAF_KEYS = ['leafShape', 'leafAspect', 'alphaTest', 'leafBend', 'young', 'lammas', 'mature', 'autumn', 'fallen'];
const BARK_KEYS = ['bark', 'rough', 'oldR', 'shoot', 'youngTint', 'dryTint'];
const pickKeys = (o, keys) => Object.fromEntries(keys.filter((k) => o && o[k] !== undefined).map((k) => [k, o[k]]));
const maxOf = (v) => (Array.isArray(v) ? Math.max(...v) : typeof v === 'number' ? v : 0);
// liść dawcy jako [długość, szerokość] (m): drzewo — leaf; roślina zielna — najdłuższy liść łodygi
function leafSize(k) {
  const s = SPECIES[k];
  if (!s.herb) return s.leaf;
  const H = s.herb, L = Math.max(maxOf(H.stem && H.stem.leafLen), maxOf(H.tiller && H.tiller.leafLen), maxOf(H.rosette && H.rosette.leafLen)) * 0.8;
  return [L, L * ((s.look && s.look.leafAspect) || 0.5)];
}
// kwiat dawcy w postaci części HERB_FLOWER (typ, wielkość, barwy, terminy w roku) — dla bloom drzewa
function bloomOf(k) {
  const s = SPECIES[k];
  if (s.bloom) return { ...s.bloom };
  const F = s.flower;   // roślina zielna: terminy w ułamku roku (rok kwitnienia)
  const fr = (x) => x - Math.floor(x);
  const open = fr(F.open), close = Math.max(open + 0.01, fr(F.close)), end = Math.max(close + 0.05, (F.end ?? 1) - Math.floor(F.open));
  return { type: F.type, prob: 0.3, len: 5, cluster: [1, 1], open, close, end, size: F.size, jitter: F.jitter ?? 0.01, color: F.color, capsule: F.capsule };
}

/** gatunek złożony z DNA — obiekt jak w species.js (id 'gmo'); deterministyczny (ten sam w wątku i na stronie) */
export function fromDNA(dna) {
  const d = fixDNA(dna), F = SPECIES[d.form], herb = !!F.herb;
  const { weep, basal, opposite, flower, bloom, catkin, look, prune, leafSpread, ...base } = F;
  const sp = { ...base, id: 'gmo', dna: d, noPrune: true };
  const ld = SPECIES[d.leaf], bd = SPECIES[d.bark];
  sp.look = { ...pickKeys(ld.look, LEAF_KEYS), ...pickKeys(bd.look, BARK_KEYS) };
  if (!sp.look.bark) sp.look.bark = 'oak';
  if (d.prickles !== '-') sp.look.prickles = SPECIES[d.prickles].look.prickles;
  if (!herb) {
    sp.leaf = leafSize(d.leaf);
    if (d.habit !== '-') sp.basal = SPECIES[d.habit].basal;
    if (d.weep !== '-') sp.weep = SPECIES[d.weep].weep;
    if (d.phyllo !== '-') { const O = SPECIES[d.phyllo]; sp.opposite = O.opposite; sp.divergence = O.divergence; if (O.leafSpread) sp.leafSpread = O.leafSpread; }
    sp.phen = SPECIES[d.season].phen;
    const fl = d.flower;
    if (fl === 'crape') { sp.flower = SPECIES.crape.flower; if (!sp.phen.flowerAt) sp.phen = { ...sp.phen, flowerAt: SPECIES.crape.phen.flowerAt }; }
    else if (fl === 'birch' || fl === 'willow') sp.catkin = SPECIES[fl].catkin;
    else if (fl !== '-') sp.bloom = bloomOf(fl);
  } else if (d.flower !== '-') {
    // roślina zielna: terminy z kalendarza pokroju, wygląd (typ, wielkość, barwy) od dawcy kwiatu
    const own = F.flower, don = d.flower === 'rose' ? SPECIES.rose.bloom : SPECIES[d.flower].flower;
    sp.flower = { ...own, type: don.type, size: don.size, color: don.color, capsule: don.capsule };
  }
  const nm = (k) => SPECIES[k].name.split(' ')[0].toLowerCase();
  sp.name = `GMO: pokrój — ${nm(d.form)}, liście — ${nm(d.leaf)}, kwiaty — ${d.flower === '-' ? 'brak' : nm(d.flower)}`;
  sp.latin = dnaCode(d);
  return sp;
}
