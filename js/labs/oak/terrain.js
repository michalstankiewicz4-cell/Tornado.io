// Wysokość terenu łąki (3 jednostki = 1 metr) — osobno, bo liczy ją też wątek drzewa (korzenie na wierzchu).
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sst = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const _h = (x, z) => 1.9 * Math.sin(x * .021 + 1.1) * Math.cos(z * .019 + .3) + .7 * Math.sin(x * .061 + z * .047) + .22 * Math.sin(x * .17 - z * .13);
export function height(x, z) { const r = Math.hypot(x, z), a = Math.atan2(z, x); return (_h(x, z) - _h(0, 0)) * sst(3, 40, r) + sst(105, 250, r) * (20 + 7 * Math.sin(a * 3 + 1) + 4 * Math.sin(a * 7)) - sst(18, 80, r) * 2.2; }
