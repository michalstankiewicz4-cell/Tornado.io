// Laboratorium genetyczne zwierząt (właściciel, 2026-12-22: „genetyka zwierząt? dodatkowe labo trochę na wzór roślinnego”):
// zwierzę złożone z genów dziesięciu gatunków. DNA: js/models/life/genes/dna.js, zestaw: js/models/life/genekit.js,
// ruch: js/models/life/move/gene.js, strona: js/labs/shared/animal-lab.js, opis i założenia: docs/labs/animal-genetics.md.
// Dla AI: AnimalGeneticsApi (wspólne metody zwierząt oraz dna(zapis | geny), random(), genes(), species(), repertoire(),
// play(zachowanie)).
import '../../models/life/genekit.js';
import { GENES, CODE, NAMES, ALL, BIRDS, allowed, speciesDNA, fixDNA, dnaCode, parseCode, randomDNA } from '../../models/life/genes/dna.js';
import { GeneActs } from '../../models/life/move/gene-acts.js';
import { LifeKit } from '../../models/life/lifekit.js';
import { animalLab } from '../shared/animal-lab.js';
import { T } from '../building/lang.js';

const $ = (id) => document.getElementById(id), START = 'WGWWWWRWW';
const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); Object.assign(e, props); e.append(...kids); return e; };
const nameOf = (k) => (k === '-' ? T('brak', 'none') : T(...NAMES[k])), move = LifeKit.MOVES.gene;
let S = null, animal = () => null;
const hops = (c) => { const P = c.donors.G.D.pose; return !c.legless && !!P && P.mode === 'hop'; };

const goText = (v, num) => { const c = animal(); if (!c) return ''; const q = move.speedOf(c, v); return hops(c) ? `${num(q * 100, 0)} cm` : `${num(q * 3.6, q < 0.1 ? 2 : 1)} km/h`; };

animalLab({ id: 'gene-animal', api: 'AnimalGeneticsApi', window: 'genes', fresh: true, defaults: { act: 'auto', dna: START, go: 0.35, fly: 0.3 }, checks: { dna: (v) => typeof v === 'string' && !!parseCode(v) },
  acts: { auto: { range: [0, 1, 0.01], key: 'go', fmt: (v, num) => goText(v, num) }, stand: {}, go: { range: [0, 1, 0.01], key: 'go', fmt: (v, num) => goText(v, num) },
    fly: { range: [0, 1, 0.01], key: 'fly', air: true, fmt: (v, num) => { const c = animal(); return c && c.info.stall ? `${num(move.flySpeed(c, v) * 3.6, 0)} km/h` : ''; } } },
  // promień skrętu rośnie z wielkością zwierzęcia
  curv: { get ground() { const c = animal(); return c ? 1 / (8 * c.trunkLen * c.scale + 0.5) : 0.4; }, air: 1 / 22 },
  sizeOf: (c) => { const h = c.rig.root.position.y * c.scale + c.trunkLen * c.scale * Math.sin(Math.max(0, c.st[0].f)), body = c.trunkLen * c.scale, z = Math.max(0.62 * c.info.length, 1.7 * h, 1.9 * body) / 0.30; return [z, Math.max(0.02, 0.62 * h / z)]; },
  params: (s) => ({ dna: s.dna, shells: 24 }), setup: (ctx) => { S = ctx.S; animal = () => ctx.animal; return null; },
  gaits: { stand: ['stoi', 'standing'], walk: ['idzie', 'walking'], trot: ['kłusuje', 'trotting'], bound: ['skacze', 'bounding'], push: ['odbija się', 'taking off'], leap: ['w skoku', 'in the air'], land: ['ląduje', 'landing'], crawl: ['pełza', 'crawling'], fly: ['leci', 'flying'], ...Object.fromEntries(GeneActs.ACTS.map((a) => [a.id, a.name])) },
  info: (i, mm, num) => { const c = animal(), r = [[T('Masa', 'Mass'), i.mass < 0.1 ? `${num(i.mass * 1000, 1)} g` : `${num(i.mass * 1000, 0)} g`], [T('Długość z ogonem', 'Length with tail'), mm(i.length)]];
    if (i.legH) r.push([T('Tylna noga', 'Hind leg'), mm(i.legH)]); if (i.legF) r.push([T('Przednia noga', 'Front leg'), mm(i.legF)]); if (c) r.push([T('Pochylenie tułowia', 'Trunk angle'), `${num(c.st[0].f * 180 / Math.PI, 0)}°`]);
    if (i.span) r.push([T('Rozpiętość skrzydeł', 'Wingspan'), mm(i.span)], [T('Powierzchnia skrzydeł', 'Wing area'), `${num(i.area * 1e4, 0)} cm²`], [T('Najmniejsza prędkość lotu', 'Slowest flight'), `${num(i.stall * 3.6, 0)} km/h`]); return r; },
  live: (q, num) => {
    const c = animal(), mv = q.v > 0.005, G = q.G || {}; if (q.gait === 'fly') return [[T('Uderzenia skrzydeł na sekundę', 'Wingbeats per second'), num(q.wf, 1)], [T('Wysokość', 'Height'), `${num(q.h, 1)} m`]];
    if (c && hops(c)) return [[T('Długość skoku', 'Jump length'), S.act !== 'stand' ? `${num(G.len * 100, 0)} cm` : '—'], [T('Najwyżej w skoku', 'Highest point'), G.top ? `${num(G.top * 100, 0)} cm` : '—']];
    const r = [[c && c.legless ? T('Fale na sekundę', 'Waves per second') : T('Kroki na sekundę', 'Strides per second'), mv ? num(G.f, 1) : '—'], [T('Długość kroku', 'Stride length'), mv ? `${num(G.len * 1000, 0)} mm` : '—']]; if (c && !c.legless) r.push([T('Stopa na ziemi', 'Foot on the ground'), mv ? `${num(G.duty * 100, 0)}%` : '—']); return r;
  } });

/* ---------------- okno Geny ---------------- */
const Api = window.AnimalGeneticsApi, say = (t) => { $('dnaWhy').textContent = t; }, code = () => dnaCode(parseCode(S.dna) || speciesDNA('hamster'));
function setDNA(d, why) { const q = fixDNA(d), wing = BIRDS.includes(q.fore); if (S.act === 'fly' && !wing) Api.act('stand'); Api.set({ dna: dnaCode(q) }); ui(); say(why || ''); return Api.state(); }
function ui() {
  const d = parseCode(S.dna), wing = !!(animal() && animal().rig.wing);
  $('genes').replaceChildren(...GENES.map((g) => { const a = allowed(g.key, d), s = el('select', { ariaLabel: T(...g.name), disabled: a.length < 2 }, ...a.map((k) => el('option', { value: k, textContent: k === '-' ? `– · ${T('brak', 'none')}` : `${CODE[k]} · ${nameOf(k)}` }))); s.value = d[g.key];
    s.onchange = () => { const n = { ...d, [g.key]: s.value }, f = fixDNA(n), also = GENES.filter((q) => q.key !== g.key && f[q.key] !== d[q.key]); setDNA(n, `${T(...g.name)}: ${nameOf(s.value)}.${also.length ? ` ${T('Zmienił się też', 'Also changed')}: ${also.map((q) => `${T(...q.name).toLowerCase()} — ${nameOf(f[q.key])}`).join(', ')}.` : ''}`); };
    return el('label', { className: 'row', title: T(...g.what) }, el('span', { textContent: T(...g.name) }), s); }));
  $('dnaStrand').replaceChildren(...GENES.map((g) => { const k = d[g.key]; return el('span', { className: `base b-${k === '-' ? 'none' : k}`, textContent: k === '-' ? '-' : CODE[k], title: `${T(...g.name)}: ${nameOf(k)}` }); }));
  $('behave').replaceChildren(...GeneActs.repertoire(animal()).map((a) => { const b = el('button', { type: 'button', textContent: T(...a.name) }); b.dataset.b = a.id; b.onclick = () => Api.play(a.id); return b; }));
  $('dnaCode').value = code(); const fb = document.querySelector('#acts [data-a="fly"]'); fb.disabled = !wing; fb.title = wing ? '' : T('Bez skrzydeł nie poleci: gen przednich kończyn od gołębia, kury albo kaczki', 'No wings, no flight: front limbs from the pigeon, hen or mallard');
}
$('dnaFrom').append(...ALL.map((k) => el('option', { value: k, textContent: `${CODE[k]} · ${nameOf(k)}` })));
$('dnaRandom').onclick = () => setDNA(randomDNA(), T('Wylosowany zestaw genów.', 'Random set of genes.'));
$('dnaLike').onclick = () => { const k = $('dnaFrom').value; if (ALL.includes(k)) setDNA(speciesDNA(k), `${T('DNA gatunku', 'Species DNA')}: ${nameOf(k)}.`); };
$('dnaCode').onchange = () => { const d = parseCode($('dnaCode').value); if (d) setDNA(d, T('DNA z zapisu.', 'DNA from the code.')); else { say(T(`Zły zapis: ${GENES.length} znaków, litery gatunków (${Object.values(CODE).join(' ')}) albo „-”, geny pasujące do siebie.`, `Wrong code: ${GENES.length} characters, species letters (${Object.values(CODE).join(' ')}) or “-”, genes that fit together.`)); $('dnaCode').value = code(); } };
const act0 = Api.act; Api.act = (a, v) => { if (a === 'fly' && !animal().rig.wing) return; act0(a, v); };
Object.assign(Api, { dna(v) { const d = typeof v === 'string' ? parseCode(v) : v && fixDNA(v); if (!d) throw new Error('AnimalGeneticsApi.dna: złe DNA'); return setDNA(d); }, random() { return setDNA(randomDNA()); }, repertoire: () => GeneActs.repertoire(animal()).map((a) => a.id), play(id) { if (S.act !== 'auto') Api.act('stand'); return GeneActs.play(animal(), id); }, genes: () => { const d = parseCode(S.dna); return GENES.map((g) => ({ key: g.key, name: T(...g.name), value: d[g.key], allowed: allowed(g.key, d) })); }, species: () => ({ ...CODE }) });
if (S.act === 'fly' && !animal().rig.wing) Api.act('stand'); ui();
