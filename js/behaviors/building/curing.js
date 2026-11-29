// Wiązanie i schnięcie warstw wykończenia ściany (środowisko ląd, 20 °C, wilgotność 50 %): same liczby, bez rysowania.
//   tynk gipsowy (ręczny): czas obróbki ok. 40 min (potem wygładzanie pacą nic nie daje — gips wiąże), wiązanie do ok. 90 min,
//   schnięcie zależne od grubości: ok. 19 h na każdy milimetr (10 mm ≈ 8 dni) — wilgoć spada od 1 (świeży) do 0 (suchy);
//   malować można przy wilgotności poniżej 0,1 (gips „suchy powietrznie”, ok. 1 %).
//   farba emulsyjna (akrylowa): sucha w dotyku po ok. 1 h, druga warstwa po 2 h; krycie jednej warstwy ok. 55 %.
//   zużycie: tynk gipsowy ok. 0,85 kg suchej mieszanki na m² i mm, farba ok. 0,1 l na m² na warstwę.
export const ENV = ['land'];
export const GYPSUM = { open: 40 * 60, set: 90 * 60, dryPerMm: 19 * 3600, paintable: 0.1, kgPerM2mm: 0.85, name: 'Tynk gipsowy maszynowo-ręczny', nameEn: 'Gypsum plaster (hand / machine)' };
export const PAINT = { touchDry: 3600, recoat: 7200, cover: 0.55, lPerM2: 0.1, name: 'Farba emulsyjna akrylowa (mat)', nameEn: 'Acrylic emulsion paint (matt)' };
// krok schnięcia jednego miejsca: t — grubość (m), w — wilgoć 0…1, age — czas od nałożenia (s); dt — czas symulacji (s)
export function dryStep(t, w, dt) { if (w <= 0 || t <= 0) return 0; const T = Math.max(2 * 3600, t * 1000 * GYPSUM.dryPerMm); return Math.max(0, w - dt / T); }
export const workable = (age) => age < GYPSUM.open;   // czy da się jeszcze wygładzić
export const paintDry = (pw, dt) => Math.max(0, pw - dt / PAINT.touchDry);
