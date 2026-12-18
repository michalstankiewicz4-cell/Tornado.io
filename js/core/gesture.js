// Koniec gestu i utrata fokusu — jedna ścieżka sprzątania wejścia dla laboratoriów, edytora i silnika.
// Gest (przeciąganie, obrót kamery, malowanie) kończy się nie tylko zwykłym puszczeniem przycisku: przeglądarka może go
// przerwać (pointercancel — dotyk przejęty przez przewijanie, okno systemowe) albo zabrać przechwycenie wskaźnika
// (lostpointercapture). Klawisz wciśnięty w chwili przejścia do innego okna nie dostaje keyup — zostaje „wciśnięty”.
//   onGestureEnd(el, fn, { up = true, capture = false }) → off()
//     fn(e, { cancelled }) — raz na gest danego wskaźnika: pointerup (cancelled = false), pointercancel albo
//     lostpointercapture (cancelled = true). lostpointercapture po zwykłym puszczeniu już nic nie wywołuje.
//     up: false — puszczenie obsługuje własny słuchacz strony (np. kliknięcie); fn dostaje wtedy tylko przerwanie
//   onFocusLoss(fn) → off()      okno traci fokus (blur) albo karta jest ukryta: fn() — np. puść wszystkie klawisze
// Opis: docs/guides/gotchas.md („Input: gestures and focus”).
const END = ['pointerup', 'pointercancel', 'lostpointercapture'];

export function onGestureEnd(el, fn, { up = true, capture = false } = {}) {
  const ended = new Set();   // wskaźniki, których gest już się skończył (do następnego pointerdown)
  const start = (e) => { ended.delete(e.pointerId); };
  const end = (e) => {
    if (ended.has(e.pointerId)) return;
    ended.add(e.pointerId);
    if (e.type === 'pointerup' && !up) return;
    fn(e, { cancelled: e.type !== 'pointerup' });
  };
  el.addEventListener('pointerdown', start, true);   // w fazie przechwytywania: przed słuchaczami strony
  for (const ev of END) el.addEventListener(ev, end, capture);
  return () => { el.removeEventListener('pointerdown', start, true); for (const ev of END) el.removeEventListener(ev, end, capture); };
}

export function onFocusLoss(fn) {
  const hidden = () => { if (document.hidden) fn(); };
  addEventListener('blur', fn); document.addEventListener('visibilitychange', hidden);
  return () => { removeEventListener('blur', fn); document.removeEventListener('visibilitychange', hidden); };
}
