// Żaba trawna (właściciel, 2026-12-22: „jaszczurki x2 i żaba x2”): dorosła siedzi i skacze.
// Dane gatunku: js/models/life/creatures/common-frog.js, zestaw: js/models/life/herpkit.js, ruch: js/models/life/move/herp.js,
// strona: js/labs/shared/animal-lab.js, liczby i źródła: docs/labs/common-frog.md. Dla AI: CommonFrogApi.
import '../../models/life/creatures/common-frog.js';
import { animalLab } from '../shared/animal-lab.js';
import { T } from '../building/lang.js';

animalLab({ id: 'common-frog', api: 'CommonFrogApi', size: 0.22, up: 0.08, curv: { ground: 0.5, air: 0.5 }, defaults: { act: 'sit', hop: 0.45 },
  acts: { sit: {}, hop: { range: [0.15, 0.9, 0.01], key: 'hop', fmt: (v, num) => `${num(v * 100, 0)} cm` } },
  gaits: { sit: ['siedzi', 'sitting'], push: ['odbija się', 'taking off'], fly: ['leci', 'in flight'], land: ['ląduje', 'landing'] },
  info: (i, mm, num) => [[T('Długość ciała', 'Body length'), mm(i.length)], [T('Noga tylna (kości)', 'Hind leg (bones)'), mm(i.hind)], [T('Masa', 'Mass'), `${num(i.mass * 1000, 1)} g`]],
  live: (q, num) => [[T('Prędkość odbicia', 'Take-off speed'), q.v0 ? `${num(q.v0, 2)} m/s` : '—'], [T('Czas odbicia', 'Take-off time'), q.T ? `${num(q.T * 1000, 0)} ms` : '—'], [T('Czas lotu', 'Flight time'), q.air ? `${num(q.air * 1000, 0)} ms` : '—'], [T('Wysokość nad ziemią', 'Height above ground'), `${num((q.h || 0) * 100, 1)} cm`]],
});
