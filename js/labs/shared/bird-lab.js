// Laboratorium ptaka: wspólne wiersze okien i nazwy stanów dla js/labs/shared/animal-lab.js.
import { animalLab } from './animal-lab.js';
import { T } from '../building/lang.js';

const GAITS = { stand: ['stoi', 'standing'], peck: ['dziobie', 'pecking'], walk: ['idzie', 'walking'], swim: ['pływa', 'swimming'], start: ['startuje', 'taking off'], fly: ['leci', 'flying'], glide: ['szybuje', 'gliding'], land: ['ląduje', 'landing'] };
export function birdLab(cfg) {
  animalLab({ gaits: GAITS, curv: { ground: 1 / 2.5, air: 1 / 22 },
    info: (i, mm, num) => [[T('Długość dziób–ogon', 'Bill to tail'), mm(i.length)], [T('Rozpiętość skrzydeł', 'Wingspan'), mm(i.span)], [T('Masa', 'Mass'), `${num(i.mass * 1000, 0)} g`], [T('Złożone skrzydło', 'Folded wing'), mm(i.wing)], [T('Ogon', 'Tail'), mm(i.tail)], [T('Skok', 'Tarsus'), mm(i.tarsus)], [T('Dziób', 'Bill'), mm(i.bill)]],
    live: (q, num) => {
      const wk = q.gait === 'walk', mv = q.v > 0.01;
      if (q.air > 0.5) return [[T('Uderzenia skrzydeł na sekundę', 'Wingbeats per second'), num(q.wf, 1)], [T('Wysokość', 'Height'), `${num(q.h, 1)} m`], [T('Przechył w zakręcie', 'Bank angle'), `${num(q.bank * 180 / Math.PI, 0)}°`]];
      if (q.swim > 0.5) return [[T('Pchnięcia łapą na sekundę', 'Strokes per foot per second'), mv ? num(q.padf, 1) : '—']];
      const rows = [[T('Kroki na sekundę', 'Steps per second'), wk ? num(q.G.f, 1) : '—'], [T('Długość kroku', 'Step length'), wk ? `${num(q.G.step * 1000, 0)} mm` : '—']];
      if (cfg.bob !== false) rows.push([T('Głowa', 'Head'), wk ? (q.hold ? T('stoi w miejscu', 'held still') : T('wyrzut', 'thrust')) : '—']);
      return rows;
    }, ...cfg });
}
