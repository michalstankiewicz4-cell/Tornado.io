// GrowKit w osobnym wątku: growTree liczy się tu, a strona w tym czasie odpowiada (kamera, przyciski).
// Wiadomość: { id, species, opts } → co 5 lat { id, progress: [rok, lat, metamerów] }, na końcu { id, tree }
// (tree bez sp — gatunek ma funkcje; strona dokłada go z SPECIES) albo { id, error }.
// Anulowanie: strona kończy wątek (terminate) i tworzy nowy.
import { growTree } from './grow.js';
import { SPECIES } from './species.js';
import { fromDNA } from './dna.js';

self.onmessage = (e) => {
  const { id, species, dna, opts } = e.data;
  try {
    const tree = growTree(dna ? fromDNA(dna) : SPECIES[species], {   // dna — roślina z laboratorium genetycznego
      ...opts,
      onYear: (year, years, nodes) => { if (year % 5 === 0 || year === years - 1) self.postMessage({ id, progress: [year, years, nodes] }); },
    });
    delete tree.sp;
    self.postMessage({ id, tree });
  } catch (err) {
    self.postMessage({ id, error: String(err && err.message || err) });
  }
};
