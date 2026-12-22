// Szanse w blackjacku liczone wprost z kart, których nie widać (docs/labs/blackjack.md): bez symulacji i bez tablic z książek.
// Założenie: w trakcie jednego rozdania skład kart się nie zmienia (dobieranie „ze zwracaniem”), a karty już leżące na stole są odjęte.
// c: Float64Array(11) — c[1]…c[10] ile kart danej wartości, c[0] suma. Zasady R: { s17, pay (1.5 / 1.2) }.
// Wartości oczekiwane w stawkach: +0,5 = średnio pół stawki zysku.
const add = (t, soft, v) => { t += v; if (v === 1 && t + 10 <= 21 && !soft) { t += 10; soft = 1; } if (t > 21 && soft) { t -= 10; soft = 0; } return [t, soft]; };
export { add as addCard };
/** suma ręki: [suma, czy as liczy się za 11] */
export const total = (vals) => vals.reduce((s, v) => add(s[0], s[1], v), [0, 0]);
/** rozkład wyniku krupiera: [17, 18, 19, 20, 21, fura]; peek — krupier sprawdził już, że nie ma blackjacka */
export function dealer(c, up, R, peek = true) {
  const n = c[0], memo = new Map(), go = (t, soft) => { if (t > 21) return [0, 0, 0, 0, 0, 1]; if (t >= 17 && !(t === 17 && soft && !R.s17)) { const o = [0, 0, 0, 0, 0, 0]; o[t - 17] = 1; return o; } const k = t * 2 + soft; let o = memo.get(k); if (o) return o; o = [0, 0, 0, 0, 0, 0]; for (let v = 1; v <= 10; v++) if (c[v] > 0) { const [a, b] = add(t, soft, v), q = go(a, b), p = c[v] / n; for (let i = 0; i < 6; i++) o[i] += p * q[i]; } memo.set(k, o); return o; };
  const [t, s] = add(0, 0, up), bad = !peek ? 0 : up === 1 ? 10 : up === 10 ? 1 : 0, m = n - (bad ? c[bad] : 0), o = [0, 0, 0, 0, 0, 0]; for (let v = 1; v <= 10; v++) if (c[v] > 0 && v !== bad) { const [a, b] = add(t, s, v), q = go(a, b); for (let i = 0; i < 6; i++) o[i] += c[v] / m * q[i]; } return o;
}
export const standEV = (t, D) => { if (t > 21) return -1; let e = D[5]; for (let i = 0; i < 5; i++) e += t > 17 + i ? D[i] : t < 17 + i ? -D[i] : 0; return e; };
/** kalkulator dla jednego składu i jednej odkrytej karty krupiera */
export function table(c, up, R) {
  const D = dealer(c, up, R), n = c[0], st = []; for (let t = 0; t <= 31; t++) st[t] = standEV(t, D); const H = new Map(), S = { D, stand: (t) => st[t] };
  S.hit = (t, soft) => { const k = t * 2 + soft; let e = H.get(k); if (e !== undefined) return e; e = 0; for (let v = 1; v <= 10; v++) if (c[v] > 0) { const [a, b] = add(t, soft, v); e += c[v] / n * (a > 21 ? -1 : a === 21 ? st[21] : Math.max(st[a], S.hit(a, b))); } H.set(k, e); return e; };
  S.double = (t, soft) => { let e = 0; for (let v = 1; v <= 10; v++) if (c[v] > 0) e += c[v] / n * st[add(t, soft, v)[0]]; return 2 * e; };
  // rozdzielenie: dwie ręce od jednej karty, podwojenie po rozdzieleniu dozwolone, ponowne do czterech rąk; asy dostają po jednej karcie
  S.split = (r) => { const V = []; for (let v = 1; v <= 10; v++) { const [a, b] = add(...add(0, 0, r), v); V[v] = r === 1 ? st[a] : Math.max(st[a], S.hit(a, b), S.double(a, b)); } let x = -9; for (let d = 0; d < (r === 1 ? 1 : 3); d++) { let e = 0; for (let v = 1; v <= 10; v++) if (c[v] > 0) e += c[v] / n * (v === r ? Math.max(V[v], x) : V[v]); x = 2 * e; } return x; };
  return S;
}
/** wartości wszystkich ruchów dla ręki (wartości kart vals): { stand, hit, double, split } — tylko dozwolone; best — najlepszy */
export function moves(c, vals, up, R, can = {}) {
  const T = table(c, up, R), [t, s] = total(vals), o = { stand: T.stand(t), hit: T.hit(t, s) }; if (can.double !== false && vals.length === 2) o.double = T.double(t, s); if (can.split !== false && vals.length === 2 && vals[0] === vals[1]) o.split = T.split(vals[0]); const best = Object.keys(o).reduce((a, b) => (o[b] > o[a] ? b : a)); return { ev: o, best, dealer: T.D };
}
/** średni wynik całego rozdania na jedną stawkę przed rozdaniem kart (gra najlepsza dla tego składu, bez ubezpieczenia) */
export function edge(c, R) {
  let E = 0; const q = Float64Array.from(c), take = (v, k) => { q[v] += k; q[0] += k; };
  for (let u = 1; u <= 10; u++) { if (q[u] < 1) continue; const pu = q[u] / q[0]; take(u, -1); for (let a = 1; a <= 10; a++) { if (q[a] < 1) continue; const pa = q[a] / q[0]; take(a, -1); for (let b = a; b <= 10; b++) { if (q[b] < 1) continue; const p = pu * pa * (q[b] / q[0]) * (a === b ? 1 : 2); take(b, -1); const pd = u === 1 ? q[10] / q[0] : u === 10 ? q[1] / q[0] : 0; let e; if (a === 1 && b === 10) e = (1 - pd) * R.pay; else { const m = moves(q, [a, b], u, R); e = -pd + (1 - pd) * m.ev[m.best]; } E += p * e; take(b, 1); } take(a, 1); } take(u, 1); }
  return E;
}
export const shoe = (decks) => { const c = new Float64Array(11); for (let v = 1; v <= 9; v++) c[v] = 4 * decks; c[10] = 16 * decks; c[0] = 52 * decks; return c; };
/** typowy skład przy prawdziwej liczbie t: o t/2 dużych kart więcej i t/2 małych mniej na każde 52 karty */
export const tilted = (t, decks = 6) => { const c = shoe(decks), h = 1 + t / 40, l = 1 - t / 40; for (let v = 1; v <= 10; v++) c[v] *= v >= 2 && v <= 6 ? l : v === 1 || v === 10 ? h : 1; return c; };
/** plan gry dla składu c: P.play(vals, up, can) → ruch; zależy tylko od sumy, jak w tabelkach */
export function plan(c, R) {
  const T = []; for (let u = 1; u <= 10; u++) { const q = Float64Array.from(c); q[u]--; q[0]--; const t = table(q, u, R), h = [], p = []; for (let s = 0; s < 2; s++) for (let n = 4; n <= 21; n++) { const S = t.stand(n), H = n === 21 ? -9 : t.hit(n, s), D = n === 21 ? -9 : t.double(n, s); h[n * 2 + s] = [S >= H ? 'stand' : 'hit', D > Math.max(S, H) ? 'double' : '']; } for (let r = 1; r <= 10; r++) { const [n, s] = total([r, r]); p[r] = t.split(r) > Math.max(t.stand(n), t.hit(n, s), t.double(n, s)); } T[u] = { h, p }; }
  return { T, play(t, soft, pair, up, can) { const q = T[up]; if (pair && can.split && q.p[pair]) return 'split'; const h = q.h[t * 2 + soft]; return h[1] && can.double ? h[1] : h[0]; } };
}
/** wpływ jednej karty: o ile zmienia się średni wynik gracza, gdy z jednej talii zniknie jedna karta tej wartości */
export function removal(R) { const c = shoe(1), e0 = edge(c, R), o = []; for (let v = 1; v <= 10; v++) { c[v]--; c[0]--; o[v] = edge(c, R) - e0; c[v]++; c[0]++; } return o; }
