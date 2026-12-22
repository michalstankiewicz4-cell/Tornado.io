// Padalec zwyczajny (właściciel, 2026-12-22: „jaszczurki x2 i żaba x2”): dorosły leży i pełznie.
// Dane gatunku: js/models/life/creatures/slow-worm.js, zestaw: js/models/life/herpkit.js, ruch: js/models/life/move/herp.js,
// strona: js/labs/shared/animal-lab.js, liczby i źródła: docs/labs/slow-worm.md. Dla AI: SlowWormApi.
import '../../models/life/creatures/slow-worm.js';
import { animalLab } from '../shared/animal-lab.js';
import { T } from '../building/lang.js';

animalLab({ id: 'slow-worm', api: 'SlowWormApi', size: 0.75, up: 0.02, curv: { ground: 1 / 1.2, air: 0 }, defaults: { act: 'walk', walk: 0.08 },
  acts: { stand: {}, walk: { range: [0.02, 0.3, 0.01], key: 'walk' } },
  gaits: { stand: ['leży', 'resting'], crawl: ['pełznie', 'crawling'] },
  info: (i, mm, num) => [[T('Długość tułowia z głową', 'Snout to vent'), mm(i.svl)], [T('Ogon', 'Tail'), mm(i.tail)], [T('Masa', 'Mass'), `${num(i.mass * 1000, 1)} g`]],
  live: (q, num) => [[T('Fale na sekundę', 'Waves per second'), q.v > 0.003 ? num(q.G.f, 2) : '—'], [T('Długość fali (do przodu)', 'Wavelength (forward)'), `${num(q.G.len * 1000, 0)} mm`]],
});
