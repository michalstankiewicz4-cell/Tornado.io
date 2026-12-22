// Stół blackjacka: jeden gracz, krupier i but. Bez Three.js; każde polecenie zwraca listę zdarzeń do pokazania
// { t: 'card', to: 'd' | nr ręki, id, up }, { t: 'flip' } (zakryta karta krupiera), { t: 'split', h }, { t: 'over' }, { t: 'shuffle' }.
// Zasady: krupier sprawdza blackjacka, podwojenie dowolnych dwóch kart i po rozdzieleniu, do czterech rąk, rozdzielone asy po jednej karcie.
import { SHUFFLES, val, hilo } from './cards.js';
import { total } from './odds.js';
import { mulberry32 } from '../../core/rng.js';
export function createGame(o) {
  const G = { ...o, shoe: [], pos: 0, seen: 0, rc: 0, hist: [], phase: 'bet', hands: [], dealer: [], cur: 0, ins: 0, net: 0, bank: o.bank ?? 100, rounds: 0 }; let r = mulberry32(o.seed >>> 0);
  const count = (id) => { G.rc += hilo(id); G.seen++; G.hist.push(G.rc); }, draw = (to, up, E) => { const id = G.shoe[G.pos++]; (to === 'd' ? G.dealer : G.hands[to].cards).push(id); if (up) count(id); E.push({ t: 'card', to, id, up }); return id; };
  G.sum = (cards) => total(cards.map(val)); G.left = () => (G.shoe.length - G.seen) / 52; G.tc = () => G.rc / Math.max(0.25, G.left()); G.cut = () => Math.round(G.shoe.length * G.pen); G.needShuffle = () => G.pos >= G.cut() || G.shoe.length - G.pos < 20;
  G.newShoe = (seed) => { if (seed !== undefined) r = mulberry32(seed >>> 0); G.shoe = SHUFFLES[G.shuffle].make(G.decks, r); G.pos = G.seen = G.rc = 0; G.hist = []; G.phase = 'bet'; G.hands = []; G.dealer = []; return [{ t: 'shuffle' }]; };
  /** ile jest niewidocznych kart każdej wartości (but i zakryta karta krupiera) */
  G.unseen = () => { const c = new Float64Array(11), put = (id) => { c[val(id)]++; c[0]++; }; for (let i = G.pos; i < G.shoe.length; i++) put(G.shoe[i]); if (G.phase !== 'bet' && G.phase !== 'over' && G.dealer.length > 1) put(G.dealer[1]); return c; };
  const bj = (h) => h.length === 2 && G.sum(h)[0] === 21;
  function end(E) { G.phase = 'over'; let net = 0; const D = G.sum(G.dealer)[0], dbj = bj(G.dealer); for (const h of G.hands) { const t = G.sum(h.cards)[0], nat = bj(h.cards) && !h.split; h.win = nat && dbj ? 0 : nat ? G.pay * h.bet : dbj ? -h.bet : t > 21 ? -h.bet : D > 21 || t > D ? h.bet : t < D ? -h.bet : 0; h.bj = nat; net += h.win; } if (G.ins) net += dbj ? 2 * G.ins : -G.ins; G.net = net; G.bank += net; G.rounds++; E.push({ t: 'over' }); return E; }
  function flip(E) { count(G.dealer[1]); E.push({ t: 'flip' }); }
  function next(E) {   // następna ręka albo krupier
    for (;;) { const h = G.hands[G.cur]; if (!h) break; if (h.cards.length === 1) { draw(G.cur, true, E); if (val(h.cards[0]) === 1) h.done = true; } if (G.sum(h.cards)[0] >= 21) h.done = true; if (!h.done) return E; G.cur++; }
    flip(E); if (G.hands.some((h) => G.sum(h.cards)[0] <= 21)) for (;;) { const [t, s] = G.sum(G.dealer); if (t > 17 || (t === 17 && (!s || G.s17))) break; draw('d', true, E); } return end(E);
  }
  function peek(E) { if (bj(G.dealer)) { flip(E); return end(E); } if (bj(G.hands[0].cards)) { flip(E); return end(E); } G.phase = 'play'; return next(E); }
  G.deal = (bet) => { if (G.phase !== 'bet' && G.phase !== 'over') return []; const E = G.needShuffle() || !G.shoe.length ? G.newShoe() : []; G.hands = [{ cards: [], bet, done: false }]; G.dealer = []; G.cur = 0; G.ins = 0; G.net = 0; G.tcBet = G.tc(); draw(0, true, E); draw('d', true, E); draw(0, true, E); draw('d', false, E); G.phase = 'play'; if (val(G.dealer[0]) === 1) { G.phase = 'insurance'; return E; } return val(G.dealer[0]) === 10 || bj(G.hands[0].cards) ? peek(E) : next(E); };
  G.can = () => { if (G.phase === 'insurance') return ['insure', 'skip']; if (G.phase !== 'play') return []; const h = G.hands[G.cur], o = ['hit', 'stand']; if (h.cards.length === 2) { o.push('double'); if (val(h.cards[0]) === val(h.cards[1]) && G.hands.length < 4) o.push('split'); } return o; };
  G.act = (a) => { const E = []; if (!G.can().includes(a)) return E; if (a === 'insure' || a === 'skip') { if (a === 'insure') G.ins = G.hands[0].bet / 2; return peek(E); } const h = G.hands[G.cur]; if (a === 'hit') draw(G.cur, true, E); if (a === 'stand') h.done = true; if (a === 'double') { h.bet *= 2; h.dbl = true; draw(G.cur, true, E); h.done = true; } if (a === 'split') { const b = { cards: [h.cards.pop()], bet: h.bet, done: false, split: true }; h.split = true; G.hands.splice(G.cur + 1, 0, b); E.push({ t: 'split', h: G.cur }); } return next(E); };
  /** odkrycie n kart bez gry (nauka liczenia) */
  G.reveal = (n) => { const E = []; if (G.phase === 'over' || G.phase === 'reveal' || G.phase === 'bet') { G.phase = 'bet'; G.hands = []; G.dealer = []; for (let i = 0; i < n && G.pos < G.shoe.length; i++) { const id = G.shoe[G.pos++]; count(id); E.push({ t: 'show', id, i, n }); } } return E; };
  G.newShoe(o.seed); return G;
}
