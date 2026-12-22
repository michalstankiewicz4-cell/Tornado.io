// Kura zielononóżka kuropatwiana (właściciel, 2026-12-22: „jakiś gryzoń, kura, i jeszcze jakiś ptak”): stoi, dziobie, idzie.
// Dane gatunku: js/models/life/creatures/hen.js, ptak: js/models/life/birdkit.js, ruch: js/models/life/move/bird.js,
// strona: js/labs/shared/animal-lab.js, liczby i źródła: docs/labs/hen.md. Dla AI: HenApi.
import '../../models/life/creatures/hen.js';
import { birdLab } from '../shared/bird-lab.js';

birdLab({ id: 'hen', api: 'HenApi', size: 1.75, up: 0.115, defaults: { act: 'walk', walk: 0.4 },
  acts: { stand: {}, peck: {}, walk: { range: [0.1, 0.9, 0.01], key: 'walk' } } });
