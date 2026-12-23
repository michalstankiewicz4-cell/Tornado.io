# Zwierzęta — LifeKit i zestawy (`js/models/life/`)

Gatunek to dane, a zwierzę składa zestaw. Nowe zwierzę to nowy plik danych, nie kopia zestawu.

| Plik | Co robi |
|---|---|
| `lifekit.js` | rdzeń: rejestr stworzeń, szkielety, ciała z przekrojów, materiały (kopia z GameLaboratory) |
| `birdkit.js` | ptaki; wymiary w jednostkach gołębia, `u` mówi, ile razy większy |
| `mammalkit.js` | małe ssaki, sierść w warstwach |
| `herpkit.js` | gady i płazy, łuski w shaderze |
| `creatures/<nazwa>.js` | dane gatunku |
| `move/bird.js`, `rodent.js`, `herp.js` | chód, lot, pływanie, skoki, pełzanie |
| `genekit.js`, `genes/`, `move/gene.js`, `move/gene-acts.js` | zwierzę z jednego DNA ([`../labs/animal-genetics.md`](../labs/animal-genetics.md)) |

| Zestaw | Gatunki |
|---|---|
| BirdKit | [gołąb](../labs/pigeon.md), [kura](../labs/hen.md), [kaczka](../labs/mallard.md) |
| MammalKit | [chomik](../labs/hamster.md), [wiewiórka](../labs/squirrel.md) |
| HerpKit | [zwinka](../labs/sand-lizard.md), [padalec](../labs/slow-worm.md), [żaba trawna](../labs/common-frog.md), [rzekotka](../labs/tree-frog.md), [kameleon](../labs/chameleon.md) |

Wspólna strona laboratorium to `js/labs/shared/animal-lab.js` (chomik ma jeszcze własną), a szkielet rysuje `bone-view.js`.
Barwę kameleona liczy `js/behaviors/life/chameleon-skin.js`. `move/quad.js` i `js/render/skin/skinkit.js` są skopiowane z GameLaboratory
i na razie nieużywane.

## Nowe zwierzę

1. Dane w `creatures/<nazwa>.js`, wymiary i masa ze źródeł, tylko dorosły osobnik.
2. Strona `labs/<nazwa>.html`, skrypt `js/labs/<nazwa>/<nazwa>.js` z opisem `cfg`, dokument `docs/labs/<nazwa>.md` ze źródłami.
3. Wpis w `ui/data/catalog.js`, `ui/data/versions.js` i `js/globe/places.js`.
4. Pozy w `tools/doctor/sources.js`: co najmniej spoczynek i ruch, potem `python3 tools/doctor.py life/`.

Zmiana zestawu nie może zmienić pozostałych gatunków: porównać zrzuty przed i po.
