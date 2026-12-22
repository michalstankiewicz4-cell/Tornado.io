// Wątki laboratorium losowości (pula: js/core/pool.js).
import { makePool as pool } from '../../core/pool.js';
import { work } from '../../behaviors/random/random-worker.js';
export const makePool = () => pool({ url: new URL('../../behaviors/random/random-worker.js', import.meta.url), work });
