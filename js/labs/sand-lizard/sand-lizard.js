// Jaszczurka zwinka (właściciel, 2026-12-22: „jaszczurki x2 i żaba x2”): dorosły samiec stoi i biegnie.
// Dane gatunku: js/models/life/creatures/sand-lizard.js, zestaw: js/models/life/herpkit.js, ruch: js/models/life/move/herp.js,
// strona: js/labs/shared/animal-lab.js, liczby i źródła: docs/labs/sand-lizard.md. Dla AI: SandLizardApi.
import '../../models/life/creatures/sand-lizard.js';
import { animalLab } from '../shared/animal-lab.js';
import { T } from '../building/lang.js';

animalLab({ id: 'sand-lizard', api: 'SandLizardApi', size: 0.42, up: 0.03, curv: { ground: 1 / 0.9, air: 0 }, defaults: { act: 'stand', run: 0.4 },
  acts: { stand: {}, run: { range: [0.06, 1.7, 0.02], key: 'run' } },
  gaits: { stand: ['stoi', 'standing'], walk: ['idzie', 'walking'], run: ['biegnie', 'running'] },
  info: (i, mm, num) => [[T('Długość tułowia z głową', 'Snout to vent'), mm(i.svl)], [T('Ogon', 'Tail'), mm(i.tail)], [T('Masa', 'Mass'), `${num(i.mass * 1000, 1)} g`]],
  live: (q, num) => { const mv = q.v > 0.01; return [[T('Kroki na sekundę', 'Strides per second'), mv ? num(q.G.f, 1) : '—'], [T('Długość kroku', 'Stride length'), mv ? `${num(q.G.len * 1000, 0)} mm` : '—'], [T('Stopa na ziemi', 'Foot on the ground'), mv ? `${num(q.G.duty * 100, 0)}%` : '—']]; },
});
