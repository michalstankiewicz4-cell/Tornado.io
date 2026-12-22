// LifeKit — wspólne DNA zwierząt (laboratorium genetyczne zwierząt, labs/animal-genetics.html): zwierzę to zestaw genów,
// każdy gen to allel jednego z gatunków z js/models/life/creatures/ („dawca”). Właściciel, 2026-12-22: „genetyka
// zwierząt? dodatkowe labo trochę na wzór roślinnego”. Zasada ta sama co u roślin (growkit/dna.js): nic spoza repertuaru
// — każda część pochodzi w całości od któregoś gatunku, bez wartości pośrednich. Geny, które do siebie nie pasują (skok
// żaby bez tylnych nóg), są wyłączone: allowed(). Zwierzę z DNA składa ../genekit.js. Opis: docs/labs/animal-genetics.md.

// litera gatunku w zapisie DNA; '-' — brak
export const CODE = { hamster: 'C', squirrel: 'W', pigeon: 'G', hen: 'K', mallard: 'D', 'sand-lizard': 'Z', 'slow-worm': 'P', 'common-frog': 'T', 'tree-frog': 'R', chameleon: 'L' };
export const NAMES = { hamster: ['chomik', 'hamster'], squirrel: ['wiewiórka', 'squirrel'], pigeon: ['gołąb', 'pigeon'], hen: ['kura', 'hen'], mallard: ['kaczka', 'mallard'], 'sand-lizard': ['zwinka', 'sand lizard'],
  'slow-worm': ['padalec', 'slow worm'], 'common-frog': ['żaba trawna', 'common frog'], 'tree-frog': ['rzekotka', 'tree frog'], chameleon: ['kameleon', 'chameleon'] };
const BY_CODE = Object.fromEntries(Object.entries(CODE).map(([k, c]) => [c, k]));
export const ALL = Object.keys(CODE), BIRDS = ['pigeon', 'hen', 'mallard'], MAMMALS = ['hamster', 'squirrel'], FROGS = ['common-frog', 'tree-frog'], WORM = 'slow-worm';
const LEGGED = ALL.filter((k) => k !== WORM), has = (a, v) => a.includes(v);

// geny: klucz, nazwa i opis po polsku i angielsku
export const GENES = [
  { key: 'form', name: ['Pokrój', 'Body plan'], what: ['Kształt tułowia i szyi, liczba stawów w grzbiecie', 'Shape of the trunk and neck, number of joints in the back'] },
  { key: 'fore', name: ['Przednie kończyny', 'Front limbs'], what: ['Łapy, nogi albo skrzydła; „–” brak (padalec)', 'Paws, legs or wings; “–” none (slow worm)'] },
  { key: 'hind', name: ['Tylne nogi', 'Hind legs'], what: ['Długości kości, ustawienie, stopa i palce; „–” brak (padalec)', 'Bone lengths, stance, foot and toes; “–” none (slow worm)'] },
  { key: 'head', name: ['Głowa', 'Head'], what: ['Kształt głowy, oczy, uszy, dziób, nos, wąsy, grzebień', 'Head shape, eyes, ears, bill, nose, whiskers, comb'] },
  { key: 'tail', name: ['Ogon', 'Tail'], what: ['Kręgi albo sterówki; żaby nie mają ogona', 'Vertebrae or tail feathers; frogs have no tail'] },
  { key: 'cover', name: ['Pokrycie', 'Covering'], what: ['Sierść, pióra, łuski albo gładka skóra — z długością włosa i pióra w każdym miejscu', 'Fur, feathers, scales or smooth skin — with hair and feather length at every spot'] },
  { key: 'color', name: ['Barwy', 'Colours'], what: ['Barwy i wzór. Prążki i pasy pojedynczych piór oraz połysk widać tylko na piórach', 'Colours and pattern. Bars on single feathers and iridescence show on feathers only'] },
  { key: 'gait', name: ['Chód', 'Gait'], what: ['Kolejność nóg, długość kroku, ruch grzbietu: kłus, skoki, chód z kiwaniem głową, skok żaby, pełzanie', 'Order of the legs, stride length, motion of the back: trot, bounds, walk with head bobbing, frog jump, crawling'] },
  { key: 'size', name: ['Wielkość', 'Size'], what: ['Wielkość tułowia; reszta zachowuje proporcje dawców', 'Size of the trunk; the rest keeps the donors’ proportions'] },
];

/** allele genu g, które wolno wybrać przy pozostałych genach d */
export function allowed(g, d) {
  if (g === 'hind') return ['-', ...LEGGED];
  if (g === 'fore') return d.hind === '-' ? ['-', ...BIRDS] : ['-', ...LEGGED];   // same przednie łapy bez tylnych nóg nie występują
  if (g === 'gait') return d.hind === '-' ? [WORM] : d.fore === '-' || has(BIRDS, d.fore) ? LEGGED : LEGGED.filter((k) => !has(BIRDS, k));   // chód ptaka jest na dwie nogi
  return ALL;
}
/** DNA gatunku naturalnego */
export const speciesDNA = (k) => Object.fromEntries(GENES.map(({ key }) => [key, k === WORM && (key === 'fore' || key === 'hind') ? '-' : k]));
const ORDER = ['form', 'hind', 'fore', 'head', 'tail', 'cover', 'color', 'gait', 'size'];   // zależne po tych, od których zależą
/** poprawne DNA: zły albo niepasujący allel zastąpiony pasującym (chód — chodem dawcy tylnych nóg) */
export function fixDNA(d) {
  const out = {}; for (const g of ORDER) { const a = allowed(g, out), v = d && d[g]; out[g] = has(a, v) ? v : g === 'gait' && has(a, out.hind) ? out.hind : g === 'gait' && has(a, 'hamster') ? 'hamster' : a[0]; }
  return Object.fromEntries(GENES.map(({ key }) => [key, out[key]]));
}
export const okDNA = (d) => !!d && typeof d === 'object' && GENES.every(({ key }) => typeof d[key] === 'string' && has(allowed(key, d), d[key]));
/** zapis literami (kolejność GENES), np. „CGKZWGLKC” */
export const dnaCode = (d) => GENES.map(({ key }) => (d[key] === '-' ? '-' : CODE[d[key]])).join('');
export function parseCode(s) {
  const t = String(s || '').trim().toUpperCase().replace(/[–—]/g, '-'); if (t.length !== GENES.length) return null;
  const d = {}; for (let i = 0; i < t.length; i++) { if (t[i] !== '-' && !BY_CODE[t[i]]) return null; d[GENES[i].key] = t[i] === '-' ? '-' : BY_CODE[t[i]]; } return okDNA(d) ? d : null;
}
/** losowe DNA (rnd: () => [0, 1)) */
export function randomDNA(rnd = Math.random) { const d = {}; for (const g of ORDER) { const a = allowed(g, d); d[g] = a[Math.floor(rnd() * a.length) % a.length]; } return fixDNA(d); }
