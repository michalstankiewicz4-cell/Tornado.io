// SpeechKit — głoski polskie: symbole SAMPA (polska wersja), zapis IPA, cechy (sposób, dźwięczność, miejsce)
// i cele akustyczne: formanty samogłosek (męski głos, średnie z pomiarów polskich samogłosek w mowie ciągłej —
// rząd wielkości jak w pracach Jassema; zaokrąglone), loci przejść formantów dla miejsc artykulacji, widma szumu
// szczelinowych i plozji. Liczby to cele, nie nagrania — każdą wypowiedź liczy syntezator (synth.js).

const V = (F1, F2, F3, len) => ({ manner: 'vowel', voiced: true, F: [F1, F2, F3], len });
const C = (manner, voiced, place, len, extra = {}) => ({ manner, voiced: !!voiced, place, len, ...extra });

// len — długość podstawowa w s (nieakcentowana, tempo 1); spółgłoski zwarte: len = całość (zwarcie + plozja + przydech)
export const PH = {
  a: V(740, 1300, 2500, 0.092), e: V(580, 1720, 2520, 0.084), i: V(290, 2250, 3020, 0.074),
  o: V(560, 960, 2450, 0.088), u: V(330, 760, 2350, 0.076), I: V(390, 1620, 2480, 0.076),
  p: C('stop', 0, 'lab', 0.085), b: C('stop', 1, 'lab', 0.075), t: C('stop', 0, 'dent', 0.08), d: C('stop', 1, 'dent', 0.07),
  k: C('stop', 0, 'vel', 0.088), g: C('stop', 1, 'vel', 0.075), "k'": C('stop', 0, 'pal', 0.088), "g'": C('stop', 1, 'pal', 0.075),
  "p'": C('stop', 0, 'lab', 0.085, { pal: 1 }), "b'": C('stop', 1, 'lab', 0.075, { pal: 1 }),
  f: C('fric', 0, 'labdent', 0.088), v: C('fric', 1, 'labdent', 0.06), "f'": C('fric', 0, 'labdent', 0.088, { pal: 1 }), "v'": C('fric', 1, 'labdent', 0.06, { pal: 1 }),
  s: C('fric', 0, 'dent', 0.098), z: C('fric', 1, 'dent', 0.078), S: C('fric', 0, 'retr', 0.098), Z: C('fric', 1, 'retr', 0.075),
  "s'": C('fric', 0, 'alvpal', 0.098), "z'": C('fric', 1, 'alvpal', 0.078), x: C('fric', 0, 'vel', 0.082), G: C('fric', 1, 'vel', 0.065), "x'": C('fric', 0, 'pal', 0.082),
  ts: C('affr', 0, 'dent', 0.1), dz: C('affr', 1, 'dent', 0.085), tS: C('affr', 0, 'retr', 0.105), dZ: C('affr', 1, 'retr', 0.088),
  "ts'": C('affr', 0, 'alvpal', 0.105), "dz'": C('affr', 1, 'alvpal', 0.088),
  m: C('nasal', 1, 'lab', 0.066), "m'": C('nasal', 1, 'lab', 0.066, { pal: 1 }), n: C('nasal', 1, 'dent', 0.06), "n'": C('nasal', 1, 'alvpal', 0.066), N: C('nasal', 1, 'vel', 0.06),
  l: C('lat', 1, 'dent', 0.056), r: C('trill', 1, 'alv', 0.062), j: C('glide', 1, 'pal', 0.05), w: C('glide', 1, 'labvel', 0.056),
  'w~': C('glide', 1, 'labvel', 0.07, { nasal: 1 }), 'j~': C('glide', 1, 'pal', 0.065, { nasal: 1 }),
};

export const IPA = {
  a: 'a', e: 'ɛ', i: 'i', o: 'ɔ', u: 'u', I: 'ɨ', p: 'p', b: 'b', t: 't̪', d: 'd̪', k: 'k', g: 'ɡ', "k'": 'kʲ', "g'": 'ɡʲ', "p'": 'pʲ', "b'": 'bʲ',
  f: 'f', v: 'v', "f'": 'fʲ', "v'": 'vʲ', s: 's̪', z: 'z̪', S: 'ʂ', Z: 'ʐ', "s'": 'ɕ', "z'": 'ʑ', x: 'x', G: 'ɣ', "x'": 'xʲ',
  ts: 't̪s̪', dz: 'd̪z̪', tS: 'ʈʂ', dZ: 'ɖʐ', "ts'": 'tɕ', "dz'": 'dʑ', m: 'm', "m'": 'mʲ', n: 'n̪', "n'": 'ɲ', N: 'ŋ',
  l: 'l', r: 'r', j: 'j', w: 'w', 'w~': 'w̃', 'j~': 'j̃',
};

export const isVowel = (s) => PH[s] && PH[s].manner === 'vowel';
export const isObstruent = (s) => PH[s] && ['stop', 'fric', 'affr'].includes(PH[s].manner);
export const isSonorant = (s) => PH[s] && !isObstruent(s);

// pary dźwięczna ↔ bezdźwięczna (upodobnienia)
const PAIRS = [['p', 'b'], ['t', 'd'], ['k', 'g'], ["k'", "g'"], ["p'", "b'"], ['f', 'v'], ["f'", "v'"], ['s', 'z'], ['S', 'Z'], ["s'", "z'"], ['x', 'G'], ['ts', 'dz'], ['tS', 'dZ'], ["ts'", "dz'"]];
const TO_VOICED = {}, TO_VOICELESS = {};
for (const [a, b] of PAIRS) { TO_VOICED[a] = b; TO_VOICED[b] = b; TO_VOICELESS[b] = a; TO_VOICELESS[a] = a; }
TO_VOICELESS["x'"] = "x'"; TO_VOICED["x'"] = "x'";
export const voiced = (s, on) => (on ? TO_VOICED[s] : TO_VOICELESS[s]) || s;

// loci przejść formantów (F1, F2, F3) dla miejsc artykulacji; tylne (velar) liczone z sąsiedniej samogłoski
export const LOCUS = {
  lab: [230, 900, 2150], labdent: [240, 1100, 2250], dent: [270, 1650, 2650], alv: [420, 1450, 2450], retr: [290, 1550, 2050],
  alvpal: [270, 2050, 2900], pal: [260, 2200, 3000], labvel: [310, 680, 2250],
};
// cele własne sonorantów (stała część głoski)
export const SON_F = {
  m: [280, 1050, 2200], "m'": [280, 1700, 2500], n: [280, 1450, 2550], "n'": [280, 2050, 2850], N: [280, 1800, 2400],
  l: [360, 1250, 2650], r: [430, 1400, 2400], j: [260, 2200, 3000], w: [310, 680, 2250], 'w~': [330, 760, 2300], 'j~': [280, 2100, 2900],
};
// zero nosowe (antyrezonans) nosówek; biegun nosowy stały ~270 Hz
export const NASAL_ZERO = { m: 1150, "m'": 1500, n: 1650, "n'": 2200, N: 2700, 'w~': 620, 'j~': 900 };

// widma szumu: [częstotliwość Hz, szerokość Hz, waga] + bypass (szum płaski) + poziom (dB względem samogłoski)
export const FRIC = {
  labdent: { peaks: [[1600, 2500, 0.3], [6000, 4000, 0.4]], bypass: 0.5, db: -24 },
  dent: { peaks: [[7200, 2200, 1], [4600, 1200, 0.2]], bypass: 0.04, db: -7 },
  retr: { peaks: [[2800, 700, 1], [4100, 1400, 0.5], [6500, 2000, 0.12]], bypass: 0.02, db: -9 },
  alvpal: { peaks: [[4300, 1000, 1], [3000, 600, 0.3], [6300, 1600, 0.3]], bypass: 0.02, db: -8 },
  vel: { peaks: [[1500, 500, 1], [2700, 800, 0.3]], bypass: 0.05, db: -17, follow: true },
  pal: { peaks: [[2500, 600, 1], [3600, 900, 0.35]], bypass: 0.05, db: -15 },
};
// plozja (krótki trzask po zwarciu)
export const BURST = {
  lab: { peaks: [[1000, 2000, 0.4]], bypass: 0.8, db: -16 },
  dent: { peaks: [[4600, 2000, 1], [2800, 900, 0.3]], bypass: 0.1, db: -10 },
  vel: { peaks: [[1800, 600, 1], [3000, 1000, 0.3]], bypass: 0.05, db: -9, follow: true },
  pal: { peaks: [[2800, 800, 1], [3800, 1200, 0.4]], bypass: 0.05, db: -9 },
};
