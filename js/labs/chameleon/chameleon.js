// Kameleon lamparci (właściciel, 2026-12-22: „dodajmy też kameleona, bo ciekawi mnie algorytm na animację zmiany kolorów
// do otoczenia”): siedzi i idzie po gałęzi, a skóra dopasowuje barwę do otoczenia. Dane gatunku:
// js/models/life/creatures/chameleon.js, barwa: js/behaviors/life/chameleon-skin.js, otoczenie i oczy: ./surroundings.js,
// strona: js/labs/shared/animal-lab.js, liczby i źródła: docs/labs/chameleon.md. Dla AI: ChameleonApi.
import { CHAMELEON } from '../../models/life/creatures/chameleon.js';
import { match, skinColor } from '../../behaviors/life/chameleon-skin.js';
import { makeSurroundings, PLACES } from './surroundings.js';
import { animalLab } from '../shared/animal-lab.js';
import { T } from '../building/lang.js';

const css = (c) => `rgb(${c.map((v) => Math.round(255 * Math.min(1, Math.max(0, v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)))).join(',')})`;
const RATE = [[1, '1×'], [10, '10×'], [30, '30×']];
let seen = null, best = null;
animalLab({ id: 'chameleon', api: 'ChameleonApi', size: 0.95, up: 0.045, groundY: -0.55, curv: { ground: 0, air: 0 }, defaults: { act: 'stand', walk: 0.05, place: 'leaves', rate: 10 }, checks: { place: Object.keys(PLACES), rate: RATE.map((q) => q[0]) },
  acts: { stand: {}, walk: { range: [0.02, 0.15, 0.005], key: 'walk' } },
  gaits: { stand: ['siedzi', 'resting'], walk: ['idzie', 'walking'] },
  extra: (S, { el, save }) => {
    const seg = (list, key, set) => { const box = el('div', { className: 'seg wrap' }); for (const [v, name] of list) { const b = el('button', { type: 'button', textContent: name, className: v === S[key] ? 'tBtn on' : 'tBtn' }); b.dataset.v = v; b.onclick = () => { S[key] = v; save(); for (const q of box.children) q.classList.toggle('on', q === b); if (set) set(v); }; box.append(b); } return box; };
    return [el('h3', { textContent: T('Otoczenie', 'Surroundings') }), seg(Object.entries(PLACES).map(([k, p]) => [k, T(...p.name)]), 'place'), el('h3', { textContent: T('Tempo zmiany barwy', 'Colour change speed') }), seg(RATE, 'rate'), el('p', { className: 'note', textContent: T('1× to prawdziwe tempo: ok. 1–2 minuty.', '1× is the real pace: about 1–2 minutes.') })];
  },
  setup: ({ THREE, scene, renderer, S, ground, walker }) => {
    const env = makeSurroundings({ THREE, scene, renderer, ground, radius: CHAMELEON.branch }), at = new THREE.Vector3(); let shown = null, wait = 0, old = null;
    return {
      light() { const f = scene.fog; if (f) { f.color = scene.background; f.near = 1.2; f.far = 7; } },
      step(dt, c) { if (old !== c) { if (old && old.colour) c.colour.set(old.colour.K.A); old = c; wait = 0; } if (best) c.colour.goal(best); c.colour.step(dt * S.rate); wait -= dt; },
      draw(c) { env.follow(walker.position.z); if (S.place !== shown) { env.set(S.place); shown = S.place; wait = 0; }
        if (wait <= 0) { wait = 1; c.rig.head.getWorldPosition(at); seen = env.look(at, walker.rotation.y, [walker]); best = match(seen); } },
    };
  },
  info: (i, mm, num) => [[T('Długość tułowia z głową', 'Snout to vent'), mm(i.svl)], [T('Ogon', 'Tail'), mm(i.tail)], [T('Masa', 'Mass'), `${num(i.mass * 1000, 0)} g`]],
  live: (q, num) => {
    const K = window.ChameleonApi && window.ChameleonApi.object().colour.K, dot = (c) => { const e = document.createElement('i'); e.className = 'swatch'; if (c) e.style.background = css(c); return e; };
    return [[T('Oczy widzą', 'Eyes see'), dot(seen)], [T('Najbliższa barwa skóry', 'Closest skin colour'), dot(best && skinColor(best.a, best.m))], [T('Skóra teraz (średnio)', 'Skin now (mean)'), dot(K && skinColor(K.mean.a, K.mean.m))],
      [T('Odstęp nanokryształów', 'Nanocrystal spacing'), K ? `+${num((K.mean.a - 1) * 100, 0)}%` : '—'], [T('Melanina', 'Melanin'), K ? `${num(K.mean.m * 100, 0)}%` : '—'], [T('Różnica od otoczenia (ΔE)', 'Difference from surroundings (ΔE)'), best ? num(best.err, 0) : '—'], [T('Długość kroku', 'Stride length'), q.v > 0.01 ? `${num(q.G.len * 1000, 0)} mm` : '—']];
  },
});
