// SpeechKit — wymowa polska z reguł (tekst → głoski, sylaby, akcent). Własna implementacja z opisów fonetyki
// polskiej: dwuznaki i zmiękczenia („si”, „dzi”, „pie”), samogłoski nosowe zależnie od następnej głoski
// („ręka” → ręŋka, „kąt” → kont, „gęś” → gęjś, „idę” → ide), „n” przed k/g → ŋ, upodobnienia pod względem
// dźwięczności (wsteczne w zbitkach, „w” i „rz” po bezdźwięcznej ubezdźwięczniają się — „kwiat”, „przy”),
// ubezdźwięcznienie wygłosu („chleb” → chlep), przyimki w/z złączone z następnym wyrazem, akcent na przedostatniej
// sylabie z wyjątkami (-yka/-ika, -liśmy/-liście, tryb przypuszczający, klityki, „nie” przed jednosylabowym).
// Liczby (do miliardów) i kilka skrótów rozwija na słowa; skrótowce wielkimi literami — literowane.
import { PH, IPA, isVowel, isObstruent, voiced } from './phones.js';

const VOW = 'aąeęioóuy';
const LET = 'a-ząćęłńóśźż';
const vow = (c) => !!c && VOW.includes(c);

/* ---------------- liczby i skróty ---------------- */
const U = ['zero', 'jeden', 'dwa', 'trzy', 'cztery', 'pięć', 'sześć', 'siedem', 'osiem', 'dziewięć'];
const TEEN = ['dziesięć', 'jedenaście', 'dwanaście', 'trzynaście', 'czternaście', 'piętnaście', 'szesnaście', 'siedemnaście', 'osiemnaście', 'dziewiętnaście'];
const TENS = ['', '', 'dwadzieścia', 'trzydzieści', 'czterdzieści', 'pięćdziesiąt', 'sześćdziesiąt', 'siedemdziesiąt', 'osiemdziesiąt', 'dziewięćdziesiąt'];
const HUND = ['', 'sto', 'dwieście', 'trzysta', 'czterysta', 'pięćset', 'sześćset', 'siedemset', 'osiemset', 'dziewięćset'];
const BIG = [['tysiąc', 'tysiące', 'tysięcy'], ['milion', 'miliony', 'milionów'], ['miliard', 'miliardy', 'miliardów']];
function below1000(n) {
  const w = [], h = Math.floor(n / 100), r = n % 100;
  if (h) w.push(HUND[h]);
  if (r >= 10 && r < 20) w.push(TEEN[r - 10]);
  else { if (r >= 20) w.push(TENS[Math.floor(r / 10)]); if (r % 10 || (!h && r < 10 && n === 0)) w.push(U[r % 10]); }
  return w;
}
const plural = (n, f) => (n === 1 ? f[0] : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? f[1] : f[2]);
/** Liczba całkowita → słowa (mianownik). */
export function numberWords(n) {
  n = Math.floor(Math.abs(n));
  if (n === 0) return 'zero';
  if (n >= 1e12) return String(n).split('').map((d) => U[+d]).join(' ');
  const w = [];
  const groups = [Math.floor(n / 1e9) % 1000, Math.floor(n / 1e6) % 1000, Math.floor(n / 1e3) % 1000];
  groups.forEach((g, k) => { if (!g) return; const big = BIG[2 - k]; if (g === 1) w.push(big[0]); else w.push(...below1000(g), plural(g, big)); });
  const r = n % 1000; if (r) w.push(...below1000(r));
  return w.join(' ');
}
const ABBR = [
  [/\bnp\./gi, 'na przykład'], [/\bitd\./gi, 'i tak dalej'], [/\bitp\./gi, 'i tym podobne'], [/\btzn\./gi, 'to znaczy'], [/\btj\./gi, 'to jest'],
  [/\bdr\b\.?/g, 'doktor'], [/\bprof\./g, 'profesor'], [/\bul\./g, 'ulica'], [/\bpl\./g, 'plac'], [/\bok\./g, 'około'], [/\bm\.in\./gi, 'między innymi'],
  [/\bkm\/h\b/gi, 'kilometrów na godzinę'], [/\bkg\b/g, 'kilogramów'], [/\bkm\b/g, 'kilometrów'], [/\bcm\b/g, 'centymetrów'], [/(?<!\p{L})zł(?!\p{L})/gu, 'złotych'], [/\bgodz\./g, 'godzina'], [/\bm\/s\b/g, 'metrów na sekundę'], [/%/g, ' procent'], [/\+/g, ' plus '], [/&/g, ' i '],
];
const LETTER = { a: 'a', ą: 'ą', b: 'be', c: 'ce', ć: 'cie', d: 'de', e: 'e', ę: 'ę', f: 'ef', g: 'gie', h: 'ha', i: 'i', j: 'jot', k: 'ka', l: 'el', ł: 'eł', m: 'em', n: 'en', ń: 'eń', o: 'o', ó: 'u', p: 'pe', q: 'ku', r: 'er', s: 'es', ś: 'eś', t: 'te', u: 'u', v: 'fau', w: 'wu', x: 'iks', y: 'igrek', z: 'zet', ź: 'ziet', ż: 'żet' };

/** Tekst → żetony: { w: wyraz (małe litery), orig, spell } albo { p: znak przestankowy }. */
export function tokenize(text) {
  let s = String(text).slice(0, 4000);
  for (const [re, rep] of ABBR) s = s.replace(re, rep);
  s = s.replace(/(\d+)[.,](\d+)/g, (m, a, b) => `${numberWords(+a)} przecinek ${b.length > 3 ? b.split('').map((d) => U[+d]).join(' ') : numberWords(+b)}`);
  s = s.replace(/(\d+):(\d{2})/g, (m, a, b) => `${numberWords(+a)} ${+b ? numberWords(+b) : 'zero zero'}`);
  s = s.replace(/\d+/g, (m) => ' ' + numberWords(+m) + ' ');
  s = s.replace(/\s[–—-]\s/g, ' , ').replace(/…/g, '.').replace(/(\p{L})-(\p{L})/gu, '$1 $2');
  const out = [], re = new RegExp(`([${LET}]+)|([.,!?;:])`, 'giu');
  let m;
  while ((m = re.exec(s))) {
    if (m[2]) { out.push({ p: m[2] }); continue; }
    const orig = m[1], up = [...orig].filter((c) => c !== c.toLowerCase()).length;
    if (orig.length >= 2 && orig.length <= 5 && up >= orig.length - 1 && up >= 2) out.push({ w: [...orig.toLowerCase()].map((c) => LETTER[c] || c).join(''), orig, spell: true });
    else out.push({ w: orig.toLowerCase(), orig });
  }
  return out;
}

/* ---------------- litery → głoski ---------------- */
const SOFT = { c: "ts'", s: "s'", z: "z'", n: "n'" };
const ONE = { a: 'a', ą: 'o~', b: 'b', c: 'ts', ć: "ts'", d: 'd', e: 'e', ę: 'e~', f: 'f', g: 'g', h: 'x', i: 'i', j: 'j', k: 'k', l: 'l', ł: 'w', m: 'm', n: 'n', ń: "n'", o: 'o', ó: 'u', p: 'p', q: 'k', r: 'r', s: 's', ś: "s'", t: 't', u: 'u', v: 'v', w: 'v', y: 'I', z: 'z', ź: "z'", ż: 'Z' };
const PAL = { p: "p'", b: "b'", m: "m'", f: "f'", v: "v'", k: "k'", g: "g'", x: "x'" };
const PREFIX_U = /^(na|za|po|do|prze|przy|pod|nad|od)u/;
function letters(w) {
  const out = [], L = w;
  const push = (s, o) => out.push({ s, ...o });
  for (let i = 0; i < L.length;) {
    const c = L[i], n = L[i + 1];
    if ((c === 'a' || c === 'e') && n === 'u' && !(i > 0 && PREFIX_U.test(L)) && !(c === 'e' && /^usz/.test(L.slice(i + 1))) && !vow(L[i + 2])) { push(c); push('w'); i += 2; continue; }
    let soft = null, j = i;
    if (L.startsWith('dzi', i)) { soft = "dz'"; j = i + 3; }
    else if (SOFT[c] && n === 'i') { soft = SOFT[c]; j = i + 2; }
    if (soft) { push(soft); if (!vow(L[j]) || L[j] === 'i') push('i'); i = j; continue; }
    const two = L.slice(i, i + 2);
    if (two === 'dż') { push('dZ'); i += 2; continue; }
    if (two === 'dź') { push("dz'"); i += 2; continue; }
    if (two === 'dz') { push('dz'); i += 2; continue; }
    if (two === 'ch') { push('x'); i += 2; continue; }
    if (two === 'cz') { push('tS'); i += 2; continue; }
    if (two === 'sz') { push('S'); i += 2; continue; }
    if (two === 'rz') { push('Z', { rz: 1 }); i += 2; continue; }
    if (c === 'x') { push('k'); push('s'); i++; continue; }
    if (c === 'i') {
      const prev = out[out.length - 1], cons = prev && !isVowel(prev.s) && prev.s !== 'j';
      if (cons && vow(n) && n !== 'i') {   // „pie”, „kie”, „lia” — i zmiękcza, nie jest sylabą
        if (PAL[prev.s]) prev.s = PAL[prev.s];
        if (!["k'", "g'", "x'"].includes(prev.s)) push('j');
        i++; continue;
      }
      if (cons && PAL[prev.s]) prev.s = PAL[prev.s];
      push('i'); i++; continue;
    }
    if (ONE[c]) push(ONE[c]);
    i++;
  }
  return out;
}

// samogłoski nosowe — realizacja zależnie od następnej głoski (w wyrazie); w wygłosie ę → e, ą → ow̃
function nasals(ph) {
  const out = [];
  for (let k = 0; k < ph.length; k++) {
    const x = ph[k];
    if (x.s !== 'e~' && x.s !== 'o~') { out.push(x); continue; }
    const V = x.s[0], nx = ph[k + 1] && ph[k + 1].s, d = nx && PH[nx];
    out.push({ s: V, nasal: 1 });
    if (!nx) { if (V === 'o') out.push({ s: 'w~' }); continue; }
    if (d.manner === 'stop' || d.manner === 'affr') {
      const pl = d.place;
      out.push({ s: pl === 'lab' ? 'm' : pl === 'vel' || pl === 'pal' ? 'N' : pl === 'alvpal' ? "n'" : 'n' });
    } else if (nx === 'l' || nx === 'w') { /* „wziął”, „wzięli” — bez nosowości */ }
    else if (d.manner === 'fric' && (d.place === 'alvpal' || d.place === 'pal')) out.push({ s: 'j~' });
    else out.push({ s: 'w~' });
  }
  // n przed k, g → ŋ
  for (let k = 0; k + 1 < out.length; k++) if (out[k].s === 'n' && /^[kg]/.test(out[k + 1].s)) out[k].s = 'N';
  return out;
}

// upodobnienia wewnątrz wyrazu: zbitka spółgłosek właściwych dźwięczna albo bezdźwięczna wg ostatniej;
// „w” i „rz” po bezdźwięcznej nie udźwięczniają, same tracą dźwięczność
function assimilateWord(ph) {
  for (let a = 0; a < ph.length;) {
    if (!isObstruent(ph[a].s)) { a++; continue; }
    let b = a; while (b + 1 < ph.length && isObstruent(ph[b + 1].s)) b++;
    let k = b; while (k > a && (ph[k].s === 'v' || ph[k].s === "v'" || ph[k].rz)) k--;
    const on = PH[ph[k].s].voiced;
    for (let i = a; i <= b; i++) ph[i].s = voiced(ph[i].s, on);
    a = b + 1;
  }
}

/* ---------------- sylaby i akcent ---------------- */
const CLITIC = new Set(['w', 'z', 'we', 'ze', 'na', 'do', 'od', 'ode', 'po', 'za', 'przy', 'przez', 'o', 'u', 'nad', 'pod', 'przed', 'bez', 'dla', 'ku', 'znad', 'spod', 'zza', 'i', 'a', 'że', 'czy', 'lub', 'bo', 'gdy', 'by', 'aż', 'się', 'mi', 'ci', 'go', 'mu', 'je', 'ją', 'nie', 'to', 'jak', 'już', 'li']);
const PRON = new Set(['mnie', 'nas', 'was', 'nich', 'niej', 'to', 'co', 'nim', 'niej', 'cię', 'mną', 'tym']);
const PREP = new Set(['do', 'od', 'po', 'za', 'przy', 'przez', 'na', 'o', 'u', 'nad', 'pod', 'przed', 'bez', 'dla', 'we', 'ze']);
const NATIVE_YKA = /(papryk|motyk|zatyk|bryk|kotwic)/;
function stressOf(word, n) {
  if (n === 0) return -1;
  if (word.spell) return n - 1;
  const w = word.w;
  if (n >= 3 && /(yk|ik)(a|i|ą|ę|ę|o|om|ach|ami)$/.test(w) && !NATIVE_YKA.test(w)) return n - 3;
  const cond = w.match(/(ł|ła|ło|li|ły)(by|bym|byś|byśmy|byście)$/);
  if (cond) { const suf = /śmy|ście$/.test(cond[2]) ? 2 : 1, base = n - suf; return base >= 2 ? base - 2 : 0; }
  if (n >= 3 && /(liśmy|łyśmy|liście|łyście)$/.test(w)) return n - 3;
  return n >= 2 ? n - 2 : 0;
}
// granice sylab: spółgłoski między samogłoskami idą do następnej sylaby; półsamogłoska albo sonorant przed
// spółgłoską właściwą zostaje w poprzedniej („puszka” pusz.ka, „Polska” pol.ska, „dajmy” daj.my)
function syllables(ph, nuc) {
  const start = [0];
  for (let k = 1; k < nuc.length; k++) {
    const a = nuc[k - 1] + 1, b = nuc[k];
    let s = a;
    if (b - a >= 2) {
      const f = ph[a].s, g = PH[ph[a + 1].s];
      if (['j', 'w', 'w~', 'j~'].includes(f)) s = a + 1;
      else if (['nasal', 'lat', 'trill'].includes(PH[f].manner) && g.manner !== 'glide') s = a + 1;
      else if (isObstruent(f) && isObstruent(ph[a + 1].s) && b - a >= 3 && !/^[sSz]/.test(f)) s = a + 1;
    } else if (b - a === 1) s = a;
    start.push(s);
  }
  return start;
}

/** Tekst → { phrases: [{ end, words: [{ orig, w, ph: [{ s }], nuc, syl, stress }] }], ipa, sampa }. */
export function transcribe(text) {
  const tok = tokenize(text), phrases = [];
  let cur = { words: [], end: '' };
  const flush = (end) => { if (cur.words.length) { cur.end = end; phrases.push(cur); } cur = { words: [], end: '' }; };
  for (let i = 0; i < tok.length; i++) {
    const t = tok[i];
    if (t.p) { flush(t.p); continue; }
    cur.words.push({ ...t });
  }
  flush('.');
  for (const P of phrases) {
    // w, z — złączone z następnym wyrazem (jeden wyraz fonetyczny)
    for (let i = P.words.length - 2; i >= 0; i--) {
      const a = P.words[i];
      if ((a.w === 'w' || a.w === 'z') && !a.spell) { const b = P.words[i + 1]; b.pre = a.w; b.orig = a.orig + ' ' + b.orig; P.words.splice(i, 1); }
    }
    for (const W of P.words) {
      let ph = letters((W.pre ? W.pre : '') + W.w);
      ph = nasals(ph);
      assimilateWord(ph);
      W.ph = ph;
    }
    // wygłos: zbitka na końcu wyrazu bezdźwięczna, chyba że następny wyraz zaczyna się dźwięczną spółgłoską
    // właściwą (nie „w”, „rz”) — wtedy dźwięczna („jak dobrze” → jag dobrze, „chleb i” → chlep i)
    P.words.forEach((W, wi) => {
      const ph = W.ph; let b = ph.length - 1;
      if (b < 0 || !isObstruent(ph[b].s)) return;
      let a = b; while (a > 0 && isObstruent(ph[a - 1].s)) a--;
      const nx = P.words[wi + 1] && P.words[wi + 1].ph[0];
      const on = !!(nx && isObstruent(nx.s) && PH[nx.s].voiced && nx.s !== 'v' && nx.s !== "v'" && !nx.rz);
      for (let i = a; i <= b; i++) ph[i].s = voiced(ph[i].s, on);
    });
    // sylaby i akcent
    P.words.forEach((W) => {
      W.nuc = []; W.ph.forEach((x, k) => { if (isVowel(x.s)) W.nuc.push(k); });
      W.syl = syllables(W.ph, W.nuc);
      W.clitic = W.nuc.length === 1 && CLITIC.has(W.w) && !W.spell;
      W.stress = W.clitic ? -1 : stressOf(W, W.nuc.length);
    });
    P.words.forEach((W, i) => {   // „nie ma”, „do mnie” — akcent na pierwszym z pary
      const N = P.words[i + 1];
      if (!N || N.nuc.length !== 1) return;
      if ((W.w === 'nie' && !N.clitic) || (PREP.has(W.w) && PRON.has(N.w))) { W.stress = 0; N.stress = -1; }
    });
  }
  const show = (map, dot, mark) => phrases.map((P) => P.words.map((W) => W.ph.map((x, k) => {
    const si = W.syl.indexOf(k), pre = si < 0 ? '' : si === W.stress ? mark : si > 0 ? dot : '';
    return pre + (map ? map[x.s] || x.s : x.s);
  }).join(map ? '' : ' ')).join(map ? ' ' : ' | ') + (P.end && P.end !== '.' ? ' ' + P.end : '')).join(map ? ' ‖ ' : ' || ');
  return { phrases, ipa: show(IPA, '.', 'ˈ'), sampa: show(null, '', '"') };
}
