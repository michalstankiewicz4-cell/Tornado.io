// Kaczka krzyżówka, kaczor (właściciel, 2026-12-22: „i jeszcze jakiś ptak”): stoi, dziobie, idzie, pływa, leci, szybuje.
// Dane gatunku: js/models/life/creatures/mallard.js, ptak: js/models/life/birdkit.js, ruch: js/models/life/move/bird.js,
// strona: js/labs/shared/animal-lab.js, liczby i źródła: docs/labs/mallard.md. Dla AI: MallardApi.
import '../../models/life/creatures/mallard.js';
import { birdLab } from '../shared/bird-lab.js';

const FLY = [10, 23, 0.5];   // m/s
birdLab({ id: 'mallard', api: 'MallardApi', size: 1.45, bob: false, defaults: { act: 'walk', walk: 0.35, swim: 0.3, fly: 14 },
  acts: { stand: {}, peck: {}, walk: { range: [0.1, 0.8, 0.01], key: 'walk' }, swim: { range: [0.05, 0.7, 0.01], key: 'swim', water: true }, fly: { range: FLY, key: 'fly', air: true }, glide: { range: FLY, key: 'fly', air: true } } });
