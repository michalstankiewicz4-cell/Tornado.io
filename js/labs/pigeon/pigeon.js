// Gołąb skalny (właściciel, 2026-12-22: „może teraz ptaka, chyba gołąb”): stoi, dziobie, idzie (kiwa głową), leci, szybuje.
// Dane gatunku: js/models/life/creatures/pigeon.js, ptak: js/models/life/birdkit.js, ruch: js/models/life/move/bird.js,
// strona: js/labs/shared/animal-lab.js, liczby i źródła: docs/labs/pigeon.md. Dla AI: PigeonApi.
import '../../models/life/creatures/pigeon.js';
import { birdLab } from '../shared/bird-lab.js';

const FLY = [6, 20, 0.5];   // m/s
birdLab({ id: 'pigeon', api: 'PigeonApi', size: 1, defaults: { act: 'walk', walk: 0.3, fly: 11 },
  acts: { stand: {}, peck: {}, walk: { range: [0.1, 0.7, 0.01], key: 'walk' }, fly: { range: FLY, key: 'fly', air: true }, glide: { range: FLY, key: 'fly', air: true } } });
