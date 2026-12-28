# Tornado.io

Gra w przeglądarce: jesteś małą trąbą powietrzną. Zjadasz drobne rzeczy i rośniesz, cięższe podnosisz i ciskasz
nimi w budynki, które rozpadają się tak, jak są zbudowane — szyby pękają promieniście, mur sypie się cegłami,
dachówki odlatują, a dach spada, gdy zabraknie ścian.

- Glob z wszystkimi scenami (strona startowa): `index.html` — https://michalstankiewicz4-cell.github.io/Tornado.io/ (opis `docs/globe.md`)
- Kraina wulkanu (krajobraz 1:1, three.js + WebGPU): `kraina-wulkanu/`, osobny projekt w osobnym folderze, opis w `kraina-wulkanu/README.md`
- Pokazy (pszczoła, film „Miód i Śruby”, człowiek, twarz, pelikan, gołąb, dąb, mikroskop, Ziemia, skraj lasu, pikselowy spacer, świat z funkcji, siedem sposobów na kształt, Kreska): `pokazy/`, osobne projekty w osobnym folderze, opis w `pokazy/README.md`
- Gra: `game.html` — https://michalstankiewicz4-cell.github.io/Tornado.io/game.html
- Laboratoria (poligon GameLaboratory — tu powstają, potem są przenoszone; opisy w `docs/labs/`):
  - Dąb z symulacji (wygląd pokazu „Dąb”, drzewo z danych Biologii, od żołędzia do 70 lat): `labs/oak.html`
  - Nasz dąb z upiększeniami (dąb z Biologii, z przycinaniem, i upiększenia graficzne włączane osobno): `labs/oak-beauty.html`
  - Kuźnia (stal z pierwiastków, kucie, damast, hartowanie, róg kowadła, szlifierka, ocena wyrobu): `labs/forge.html`
  - Terrarium w słoiku (obieg wody, tlen i CO₂, rośliny, dżdżownice i ślimaki): `labs/terrarium.html`
  - Rakieta modelarska (składanie z części w hangarze, start, wytrzymałość, zniszczenia, spadochron): `labs/rocket.html`
  - Rakieta sondażowa (silniki pomocnicze, silnik hybrydowy, ponad 100 km, powrót na spadochronie): `labs/sounding-rocket.html`
  - Rakieta orbitalna (dwa człony, sterowanie dyszami, satelita na orbicie, Ziemia z kosmosu): `labs/orbital-rocket.html`
  - Fajerwerki (nocny pokaz z barki, 15 gotowych wzorów, kreator własnych, światło, cienie i odbicia w wodzie): `labs/fireworks.html`
  - Gra strategiczna (sześć armii po 100 tysięcy żołnierzy na prawdziwej mapie Europy, toczy się sama): `labs/war.html`
  - Silnik spalinowy (składanie z 22 części, rozruch linką, przekrój i prześwietlenie w trakcie pracy, regulowany tłok): `labs/engine.html`
  - Losowość (rzut kostką jako bryłą sztywną, ścinanie boków, środek ciężkości, powtarzalność, mapa wyników; π z wykałaczek):
    `labs/randomness.html`
  - Blackjack do nauki liczenia kart (lekcje z analogiami i wzorami, przygotowane tasowania, szanse na żywo, symulacja):
    `labs/blackjack.html`
  - Zwierzęta (wymiary, barwy i ruch z badań; tylko dorosłe):
    - ssaki: chomik `labs/hamster.html`, wiewiórka `labs/squirrel.html`
    - ptaki: gołąb `labs/pigeon.html`, kura `labs/hen.html`, kaczka `labs/mallard.html`
    - gołąb miejski z danych (wygląd pokazu „Gołąb miejski”, wymiary, pióra i ruch z danych; stadko na rynku): `labs/city-pigeon.html`
    - nasz gołąb z upiększeniami (gołąb z laboratorium i upiększenia graficzne włączane osobno): `labs/pigeon-beauty.html`
    - gady: jaszczurka zwinka `labs/sand-lizard.html`, padalec `labs/slow-worm.html`, kameleon (zmienia barwę pod
      otoczenie) `labs/chameleon.html`
    - płazy: żaba trawna `labs/common-frog.html`, rzekotka `labs/tree-frog.html`
    - genetyka zwierząt (jedno DNA dziesięciu gatunków, zachowania wynikające z ciała): `labs/animal-genetics.html`

Dokumentacja: `docs/README.md`. Silnik rozpadu (DestructKit) — `docs/behaviors/destruct.md`, budynki z części (HouseKit) — `docs/models/houses.md`.
UI, niebo, materiały, rośliny, skały i przedmioty skopiowane z GameLaboratory.
Zwierzęta: gatunek to plik danych (`js/models/life/creatures/`), a składa go BirdKit, MammalKit albo HerpKit
(`js/models/life/`); szczegóły w `docs/labs/` i `CLAUDE.md`.
Laboratoria mechaniki, chemii, filmu, mowy, biologii, genetyki roślin, zniszczeń, ulic, skał i inne skopiowane do silnika są już tylko tam:
https://michalstankiewicz4-cell.github.io/GameLaboratory/
Wersje: `ui/data/versions.js`, zmiany: `CHANGELOG.md`.

## Licencja

MIT, © 2026 Michał Stankiewicz: [`LICENSE`](LICENSE). Tam też licencje cudzych części (three.js, czcionki, mapy, dane, ruch i głosy) i uwaga o „Kresce”.
