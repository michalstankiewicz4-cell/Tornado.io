// Klawiszologia Tornado.io — skróty klawiszowe każdej strony (Pomoc → Klawiszologia; ui/shell/menubar.js wczytuje
// ten moduł przy otwarciu okna). Klawisz — [klawisz, tekst EN, tekst PL]. Nowy skrót w kodzie strony = wpis tu.
const H = ['H', 'Hide / show the windows', 'Chowa i pokazuje okna'];

export const PAGES = {
  'index.html': [{ title: ['Globe', 'Glob'], keys: [[['Drag', 'Przeciągnij'], 'Turn the globe; close to a place — look around', 'Obrót globu; blisko miejsca — rozglądanie się'], [['Wheel', 'Kółko'], 'Closer, farther; at a place, closer still opens the scene', 'Bliżej, dalej; na miejscu jeszcze bliżej otwiera scenę'], ['Enter', 'Open the scene', 'Otwarcie sceny'], ['Esc', 'Back to orbit', 'Powrót na orbitę']] }],
  'game.html': [
    { title: ['Tornado', 'Trąba'], keys: [
      ['W / A / S / D', 'Move the tornado', 'Ruch trąby'],
      [['Arrows', 'Strzałki'], 'Move the camera', 'Przesuwanie kamery'],
      ['C', 'Camera back over the tornado', 'Kamera z powrotem nad trąbę'],
      [['Mouse', 'Mysz'], 'Aim (the ring on the ground)', 'Celowanie (pierścień na ziemi)'],
      [['Left click', 'Lewy przycisk'], 'Throw the heaviest carried object at the aim', 'Rzut najcięższym niesionym przedmiotem w cel'],
      [['Right click', 'Prawy przycisk'], 'Set fire at the aim (only what burns: wood, tar felt, grass, paper, tyres, trees)', 'Podpalenie w celu (tylko to, co palne: drewno, papa, trawa, papier, opony, drzewa)'],
      [['Right drag, Q / E', 'Prawy przycisk (przeciągnij), Q / E'], 'Turn the camera', 'Obrót kamery'],
      [['Wheel', 'Kółko'], 'Camera distance', 'Odległość kamery'],
      ['P', 'Pause', 'Pauza'],
      ['R', 'New game', 'Nowa gra'],
      H,
    ] },
  ],
  'labs/oak.html': [{ title: ['Oak from the simulation', 'Dąb z symulacji'], keys: [[['Drag', 'Przeciągnij'], 'Orbit the camera', 'Obrót kamery'], [['Wheel', 'Kółko'], 'Camera distance', 'Odległość kamery'], [['Space', 'Spacja'], 'Pause / resume', 'Pauza / wznów'], [['Left / Right', 'Strzałki ← →'], 'Time slower / faster', 'Czas wolniej / szybciej'], ['F', 'Full screen', 'Pełny ekran'], H] }],
  'labs/oak-beauty.html': [{ title: ['Our oak, beautified', 'Nasz dąb z upiększeniami'], keys: [[['Drag', 'Przeciągnij'], 'Orbit the camera', 'Obrót kamery'], [['Wheel', 'Kółko'], 'Camera distance (down to 12 cm)', 'Odległość kamery (do 12 cm)'], ['W A S D', 'Move the camera', 'Przesuwanie kamery'], ['Q / E', 'Camera up / down', 'Kamera w górę / w dół'], [['Space', 'Spacja'], 'Grow / pause', 'Rośnij / pauza'], [['Click (✂ Pick a branch on)', 'Kliknięcie (✂ Wskaż gałąź)'], 'Choose the place to cut', 'Wybór miejsca cięcia'], H] }],
  'labs/city-pigeon.html': [{ title: ['City pigeon from data', 'Gołąb miejski z danych'], keys: [[['Click the paving', 'Kliknij bruk'], 'Scatter crumbs there', 'Okruszki w tym miejscu'], [['Drag', 'Przeciągnij'], 'Orbit the camera', 'Obrót kamery'], [['Wheel', 'Kółko'], 'Camera distance', 'Odległość kamery'], ['1 – 9', 'Behaviours', 'Zachowania'], ['O', 'Scatter crumbs', 'Sypnij okruszki'], ['Z', 'Slow motion', 'Zwolnione tempo'], [['Space', 'Spacja'], 'Pause / resume', 'Pauza / wznów'], H] }],
};

export function keysFor(page, lang = 'en') {
  const L = lang === 'pl' ? 1 : 0, txt = (k) => (Array.isArray(k) ? k[L] : k);
  return (PAGES[page] || []).map((s) => ({ title: txt(s.title), rows: s.keys.map((k) => [txt(k[0]), k[1 + L]]) }));
}
