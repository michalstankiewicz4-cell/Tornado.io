// Wzory wiązania cegieł jako podpowiedź: układ cegieł ściany o zadanej długości i liczbie warstw, w polach siatki murarskiej
// (65 mm; cegła cała = 4 pola długości, 2 pola szerokości). Ściana w układzie własnym: a — wzdłuż ściany (od 0 do N pól),
// b — w poprzek (grubość: ½ cegły = 2 pola, 1 cegła = 4 pola), k — warstwa. Elementy: wozówka W (długością wzdłuż ściany),
// główka G (długością w poprzek, przez całą grubość muru 1 cegły), na końcach docinki (¾, ½, ¼) w każdym rzędzie wozówek.
//   wozówkowe — ½ cegły, same wozówki, co druga warstwa przesunięta o ½ cegły (połówki na końcach);
//   pospolite (główkowo-wozówkowe) — 1 cegła, warstwy na przemian główkowe i wozówkowe, wozówki przesunięte o ¼ cegły (¾ na początku);
//   kowadłowe (kowadełkowe) — 1 cegła, w każdej warstwie główka i dwie wozówki na przemian, następna warstwa przesunięta
//     tak, że główka wypada nad środkiem pary wozówek;
//   polskie (gotyckie) — 1 cegła, w każdej warstwie na przemian główka i wozówka, główka nad środkiem wozówki niżej.
// slots(bond, N, courses) → [{ a, b, k, len (pola wzdłuż ściany), wid (pola w poprzek), fmt, head }]
export const BONDS = {
  none: { name: 'bez podpowiedzi', nameEn: 'no hint' },
  stretcher: { name: 'wozówkowe (½ cegły)', nameEn: 'stretcher bond (½ brick)', thick: 2, period: 8 },
  english: { name: 'pospolite (główkowo-wozówkowe)', nameEn: 'English bond (header and stretcher courses)', thick: 4, period: 4 },
  anvil: { name: 'kowadłowe (główka i dwie wozówki)', nameEn: 'anvil bond (header and two stretchers)', thick: 4, period: 10 },
  polish: { name: 'polskie (gotyckie: główka i wozówka)', nameEn: 'Polish (Gothic) bond: header and stretcher', thick: 4, period: 6 },
};
const FMT = { 1: 0.25, 2: 0.5, 3: 0.75, 4: 1 };
// ciąg elementów (W — 4 pola, G — 2 pola) od przesunięcia off (≤ 0) przycięty do [0, N); przycięte → docinki w rzędach
function course(seq, off, N, k, rows, out) {
  let a = off, s = 0;
  while (a < N) {
    const u = seq[s++ % seq.length], len = u === 'G' ? 2 : 4, a0 = Math.max(0, a), a1 = Math.min(N, a + len), c = a1 - a0;
    if (c > 0) {
      if (u === 'G' && c === 2) out.push({ a: a0, b: 0, k, len: 2, wid: 4, fmt: 1, head: true });
      else for (const b of rows) { let p = a0; while (p < a1) { const l = Math.min(4, a1 - p); out.push({ a: p, b, k, len: l, wid: 2, fmt: FMT[l], head: false }); p += l; } }
    }
    a += len;
  }
}
export function slots(bond, N, courses) {
  const out = [];
  for (let k = 0; k < courses; k++) {
    const odd = k % 2;
    if (bond === 'stretcher') course(['W'], odd ? -2 : 0, N, k, [0], out);
    else if (bond === 'english') { if (odd) course(['W'], -1, N, k, [0, 2], out); else course(['G'], 0, N, k, [0, 2], out); }
    else if (bond === 'anvil') course(['G', 'W', 'W'], odd ? -5 : 0, N, k, [0, 2], out);
    else if (bond === 'polish') course(['G', 'W'], odd ? -3 : 0, N, k, [0, 2], out);
  }
  return out;
}
