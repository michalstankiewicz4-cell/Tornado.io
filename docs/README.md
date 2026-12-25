# Tornado.io — dokumentacja

Zasady pracy: [`../CLAUDE.md`](../CLAUDE.md). Zmiany: [`../CHANGELOG.md`](../CHANGELOG.md). Pomysły na później: [`../TODO.md`](../TODO.md). UI: [`../ui/README.md`](../ui/README.md).
Układ folderów jest taki jak w kodzie.

| Dokument | O czym |
|---|---|
| [globe.md](globe.md) | strona startowa: glob, widok „UI”, miejsca scen |
| [../kraina-wulkanu/README.md](../kraina-wulkanu/README.md) | Kraina wulkanu: osobny projekt (krajobraz 1:1, WebGPU), poza poligonem |
| [../pokazy/README.md](../pokazy/README.md) | Pokazy: jedenaście osobnych scen (pszczoła, film, człowiek, twarz, pelikan, gołąb, dąb, mikroskop, Ziemia, skraj lasu, pikselowy spacer), poza poligonem |
| [game.md](game.md) | gra: trąba powietrzna |
| [behaviors/destruct.md](behaviors/destruct.md) | DestructKit: pękanie, statyka, pożary |
| [render/README.md](render/README.md) | scena bazowa, niebo, materiały, obraz, wydajność |
| [audio/README.md](audio/README.md) | mikser, efekty, głosy, polska mowa |
| [do-przeniesienia.md](do-przeniesienia.md), [gamelaboratory-fixes.md](gamelaboratory-fixes.md) | kopiowanie do GameLaboratory i poprawki stamtąd |

## Modele

| Dokument | Kod |
|---|---|
| [models/houses.md](models/houses.md) | `js/models/houses/` — budynki z części |
| [models/city.md](models/city.md) | `js/models/city/` — budynki miasta, Warszawa z mapy |
| [models/junkyard.md](models/junkyard.md) | `js/models/junkyard/`, `js/world/items.js` — przedmioty |
| [models/mech.md](models/mech.md) | `js/models/mech/` — elementy maszyn |
| [models/life.md](models/life.md) | `js/models/life/` — zwierzęta |
| [models/human.md](models/human.md) | `js/models/human/` — ludzie i dłonie |
| [models/road/polonez.md](models/road/polonez.md) | `js/models/road/` — Polonez |

## Laboratoria (`labs/<nazwa>.html`)

| Dokument | Laboratorium |
|---|---|
| [labs/war.md](labs/war.md) | Gra strategiczna |
| [labs/fireworks.md](labs/fireworks.md) | Fajerwerki i kreator |
| [labs/launch.md](labs/launch.md) | Rakieta sondażowa i orbitalna (`labs/sounding-rocket.html`, `labs/orbital-rocket.html`) |
| [labs/rocket.md](labs/rocket.md) | Rakieta modelarska |
| [labs/engine.md](labs/engine.md) | Silnik spalinowy |
| [labs/randomness.md](labs/randomness.md) | Losowość |
| [labs/blackjack.md](labs/blackjack.md) | Blackjack: nauka liczenia kart |
| [labs/forge.md](labs/forge.md) | Kuźnia |
| [labs/stone-cut.md](labs/stone-cut.md) | Cięcie kamienia |
| [labs/mechanics.md](labs/mechanics.md) | Mechanika |
| [labs/strandbeest.md](labs/strandbeest.md) | Strandbeest |
| [labs/pascaline.md](labs/pascaline.md) | Pascaline |
| [labs/destruction.md](labs/destruction.md) | Zniszczenia |
| [labs/deformation.md](labs/deformation.md) | Deformacja blachy |
| [labs/building.md](labs/building.md) | Materiały budowlane |
| [labs/streets.md](labs/streets.md) | Ulice |
| [labs/rocks.md](labs/rocks.md) | Skały i minerały |
| [labs/terrarium.md](labs/terrarium.md) | Terrarium w słoiku |
| [labs/biology.md](labs/biology.md) | Biologia |
| [labs/oak.md](labs/oak.md) | Dąb z symulacji (wygląd pokazu, drzewo z danych Biologii) |
| [labs/oak-beauty.md](labs/oak-beauty.md) | Nasz dąb z upiększeniami (dąb z Biologii i dziewięć upiększeń do włączania) |
| [labs/genetics.md](labs/genetics.md) | Genetyka roślin |
| [labs/animal-genetics.md](labs/animal-genetics.md) | Genetyka zwierząt |
| [labs/chemistry.md](labs/chemistry.md) | Chemia |
| [labs/chem-play.md](labs/chem-play.md) | Chemia, tryb gry |
| [labs/chem-models.md](labs/chem-models.md) | Sprzęt chemiczny |
| [labs/film-camera.md](labs/film-camera.md) | Kamera filmowa |
| [labs/film-studio.md](labs/film-studio.md) | Studio filmowe |
| [labs/speech.md](labs/speech.md) | Mowa |
| [hamster](labs/hamster.md), [squirrel](labs/squirrel.md), [pigeon](labs/pigeon.md), [hen](labs/hen.md), [mallard](labs/mallard.md), [sand-lizard](labs/sand-lizard.md), [slow-worm](labs/slow-worm.md), [common-frog](labs/common-frog.md), [tree-frog](labs/tree-frog.md), [chameleon](labs/chameleon.md) | Zwierzęta |
| [labs/city-pigeon.md](labs/city-pigeon.md) | Gołąb miejski z danych (wygląd pokazu, wymiary i ruch z danych gołębia) |
| [labs/pigeon-beauty.md](labs/pigeon-beauty.md) | Nasz gołąb z upiększeniami (gołąb z laboratorium i jedenaście upiększeń do włączania) |

## Narzędzia

| Dokument | O czym |
|---|---|
| [tools/doctor.md](tools/doctor.md) | doktor modeli |
| [tools/player.md](tools/player.md) | player filmów |
| [tools/data.md](tools/data.md) | skrypty budujące dane: pierwiastki, Ziemia, mapa Europy |

Nowe laboratorium dostaje własny dokument i wiersz w tej mapie.
