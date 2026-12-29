/* Planeta — miejsca scen (js/globe/places.js). Kula nie jest prawdziwą Ziemią: szerokość i długość (stopnie) to tylko miejsce na niej.
   Grupy leżą obok siebie, a delikatna linia łączy sceny grupy w kolejności z listy. Odstępy i kolejność liczy tools/globe/layout.py.
   Nowa scena = wpis tutaj i w ui/data/catalog.js. Pola: [plik, szerokość, długość, model]; model — plik z js/globe/models/ (bez modelu stoi sam znacznik),
   size — promień podstawy modelu (km, zwykle 500); bin, soil… — dane dla modelu (baked.js: plik z assets/globe/ i grunt pod nim). */
const G = [
  [['game.html', 34.9, -19.4], ['labs/war.html', 38.4, 26.6], ['kraina-wulkanu/index.html', 12, 6, { model: 'volcano', size: 575 }], ['pokazy/pikselowy-spacer/index.html', -5.3, -21.6], ['pokazy/skraj-lasu/index.html', 14.5, -47.5]],   // krajobrazy
  [['pokazy/dab/index.html', 33.7, -110.7], ['labs/oak.html', 1.8, -115.2], ['labs/oak-beauty.html', -23.5, -94.8], ['pokazy/mikroskop/index.html', 9.8, -81.9]],   // rośliny i komórki
  [['pokazy/golab/index.html', -13.8, 124.3], ['labs/pigeon.html', -29.5, 93.5, { model: 'baked', bin: 'pigeon', soil: 'stone' }], ['labs/city-pigeon.html', -60.2, 79.6, { model: 'baked', bin: 'pigeon-peck', soil: 'stone' }], ['labs/pigeon-beauty.html', -28.9, 51.3, { model: 'baked', bin: 'pigeon-fly', soil: 'stone', y: 0.35 }], ['labs/hen.html', 4.9, 39.7, { model: 'baked', bin: 'hen', soil: 'grass' }], ['labs/mallard.html', 28, 68.1, { model: 'baked', bin: 'mallard', soil: 'water', y: -0.1 }], ['pokazy/pelikan/index.html', -3.8, 72.6], ['pokazy/pszczola/index.html', 10, 102]],   // skrzydlate
  [['labs/terrarium.html', -16.1, -57.3], ['labs/tree-frog.html', -47.3, -67.4, { model: 'baked', bin: 'tree-frog', soil: 'grass' }], ['labs/common-frog.html', -37.4, -23.5, { model: 'baked', bin: 'common-frog', soil: 'meadow' }], ['labs/slow-worm.html', -19.4, 13.2], ['labs/sand-lizard.html', -51.2, 20.1], ['labs/chameleon.html', -74.9, -31.8]],   // gady, płazy, terrarium
  [['labs/hamster.html', 66.9, -14.7], ['labs/squirrel.html', 42.5, -65.9], ['labs/animal-genetics.html', 65.8, -106.5], ['pokazy/czlowiek/index.html', 74.9, 148.2], ['pokazy/twarz/index.html', 60.2, 64.7]],   // ssaki i człowiek
  [['pokazy/kreska/index.html', -24.4, -135], ['pokazy/miod-i-sruby/index.html', -10.6, -166], ['pokazy/siedem-sposobow/index.html', 14.6, -145.4], ['pokazy/swiat-z-funkcji/index.html', 45.3, -156.4]],   // film i kształty
  [['labs/forge.html', -44.3, 136.1], ['labs/engine.html', -73.1, 168], ['labs/randomness.html', -42, -174], ['labs/blackjack.html', -54.6, -120.7]],   // warsztat i gry losowe
  [['labs/rocket.html', 41.2, 110.2], ['labs/sounding-rocket.html', 43.6, 156], ['labs/orbital-rocket.html', 16.5, 176.6], ['pokazy/ziemia/index.html', -14.8, 159.4], ['labs/fireworks.html', 14.7, 139.3]],   // niebo
];
export const PLACES = G.flatMap((g, group) => g.map(([file, lat, lon, o]) => ({ file, lat, lon, group, size: 500, ...o, o })));
