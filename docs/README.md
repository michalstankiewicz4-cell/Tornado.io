# Tornado.io — dokumentacja

Zasady pracy: [`../CLAUDE.md`](../CLAUDE.md). Zmiany: [`../CHANGELOG.md`](../CHANGELOG.md). Pomysły na później: [`../TODO.md`](../TODO.md). UI: [`../ui/README.md`](../ui/README.md).
Układ folderów jest taki jak w kodzie.

| Dokument | O czym |
|---|---|
| [globe.md](globe.md) | strona startowa: planeta z modelami, widok „UI”, miejsca scen |
| [../kraina-wulkanu/README.md](../kraina-wulkanu/README.md) | Kraina wulkanu: osobny projekt (krajobraz 1:1, WebGPU), poza poligonem |
| [../pokazy/README.md](../pokazy/README.md) | Pokazy: czternaście osobnych scen (pszczoła, film, człowiek, twarz, pelikan, gołąb, dąb, mikroskop, Ziemia, skraj lasu, pikselowy spacer, świat z funkcji, siedem sposobów na kształt, Kreska), poza poligonem |
| [game.md](game.md) | gra: trąba powietrzna |
| [behaviors/destruct.md](behaviors/destruct.md) | DestructKit: pękanie, statyka, pożary |
| [render/README.md](render/README.md) | scena bazowa, niebo, materiały, obraz, wydajność |
| [audio/README.md](audio/README.md) | mikser i efekty |
| [do-przeniesienia.md](do-przeniesienia.md), [gamelaboratory-fixes.md](gamelaboratory-fixes.md) | kopiowanie do GameLaboratory i poprawki stamtąd |

## Modele

| Dokument | Kod |
|---|---|
| [models/houses.md](models/houses.md) | `js/models/houses/` — budynki z części |
| [models/city.md](models/city.md) | `js/models/city/` — budynki miasta, Warszawa z mapy |
| [models/junkyard.md](models/junkyard.md) | `js/models/junkyard/`, `js/world/items.js` — przedmioty |
| [models/life.md](models/life.md) | `js/models/life/` — zwierzęta |
| [models/human.md](models/human.md) | `js/models/human/` — dłonie z widoku pierwszej osoby |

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
| [labs/terrarium.md](labs/terrarium.md) | Terrarium w słoiku |
| [labs/biology.md](labs/biology.md) | GrowKit: wzrost roślin, źródła i przycinanie (laboratorium biologiczne jest w GameLaboratory) |
| [labs/oak.md](labs/oak.md) | Dąb z symulacji (wygląd pokazu, drzewo z danych Biologii) |
| [labs/oak-beauty.md](labs/oak-beauty.md) | Nasz dąb z upiększeniami (dąb z Biologii i dziewięć upiększeń do włączania) |
| [labs/animal-genetics.md](labs/animal-genetics.md) | Genetyka zwierząt |
| [hamster](labs/hamster.md), [squirrel](labs/squirrel.md), [pigeon](labs/pigeon.md), [hen](labs/hen.md), [mallard](labs/mallard.md), [sand-lizard](labs/sand-lizard.md), [slow-worm](labs/slow-worm.md), [common-frog](labs/common-frog.md), [tree-frog](labs/tree-frog.md), [chameleon](labs/chameleon.md) | Zwierzęta |
| [labs/city-pigeon.md](labs/city-pigeon.md) | Gołąb miejski z danych (wygląd pokazu, wymiary i ruch z danych gołębia) |
| [labs/pigeon-beauty.md](labs/pigeon-beauty.md) | Nasz gołąb z upiększeniami (gołąb z laboratorium i jedenaście upiększeń do włączania) |

## Narzędzia

| Dokument | O czym |
|---|---|
| [tools/doctor.md](tools/doctor.md) | doktor modeli |
| [tools/data.md](tools/data.md) | skrypty budujące dane: Ziemia, mapa Europy |

Laboratoria skopiowane do GameLaboratory są skasowane stąd (2026-12-26), ich opisy są tam w `docs/labs/` i `docs/scene/`.
Nowe laboratorium dostaje własny dokument i wiersz w tej mapie.
