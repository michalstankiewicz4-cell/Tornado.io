# Nasz dąb z upiększeniami (`labs/oak-beauty.html`)

Odwrotność [Dębu z symulacji](oak.md) (prośba właściciela, 2026-12-25): tam jest ładna scena, do której trafiły nasze dane; tu jest **nasz dąb
z laboratorium biologicznego taki, jaki jest** — z symulacji, rozbity na korę, liście i tło, z przycinaniem i wykresem — a upiększenia graficzne
dokładają się do niego z zewnątrz.

Strona to laboratorium biologiczne (`js/labs/biology/biology.js`) w trybie `data-mode="oak"`: tylko dąb, okno **Upiększenia**, własny zapis
(`tornado.oakbeauty.tree.v1`, przełączniki `tornado.oakbeauty.v1`). Dane, źródła i przycinanie: [`biology.md`](biology.md).

## Upiększenia

Każde ma przełącznik. „Wszystkie” wyłączone — widok jak w laboratorium biologicznym.

| Przełącznik | Plik | Co robi |
|---|---|---|
| Gładkie gałęzie | `js/models/plants/growkit/mesh.js` (`createTreeView(tree, { fine: true })`) | oś i pierścienie wygładzone (poza miejscami cięć), więcej boków, gałąź idzie dalej najgrubszym odgałęzieniem |
| Kora z bruzdami | `js/render/nature/bark-relief.js` | bruzdy, mech i porosty liczone dla każdego piksela, bez kafla; głębokość z promienia gałęzi. Wymaga gładkich gałęzi |
| Liście w świetle | `js/render/nature/leaf-light.js` | wiatr, jaśniejsza zieleń, ciemniejszy środek korony, liście z daleka bez czarnych obwódek |
| Łąka | `js/world/meadow.js` | trawa 3D, kwiaty, pagórki i las w oddali, z porami roku; wzory ze sceny `labs/oak.html` |
| Smugi słońca | `js/render/nature/sun-shafts.js` | światło w mgiełce, z mapy cieni słońca |
| Pył i śnieg | `js/render/nature/air.js` | pył w słońcu, zimą padający śnieg i śnieg na gałęziach |
| Cienie w zakamarkach | `js/render/screen-ao.js` | mniej światła tam, gdzie powierzchnie się stykają |
| Głębia ostrości | `js/render/film/fast-dof.js` | ostre drzewo, miękkie tło i pierwszy plan |
| Ciepłe barwy | `js/render/sea/look.js` | słońce, kontrast, poświata, winieta, lekkie ziarno |

Spis, okno i sterowanie: `js/labs/biology/beauty.js` (`PARTS`). Wspólne pomocniki (wiatr, szum, dopisywanie do shadera): `js/render/nature/parts.js`.

## Co się nie zmienia

- **Drzewo.** Układ gałęzi, grubości, liczba i miejsca liści, wysokość i pierśnica są te same co w laboratorium biologicznym (ziarno 1, 40,6 roku:
  11,26 m, 45,9 cm, 61 592 liście). Wygładzenie rusza tylko punkty rysowania między pomierzonymi końcami odcinków.
- **Pory roku.** Pękanie pąków, jesień i opadanie są z fenologii GrowKit; łąka i śnieg dostają tę samą datę.
- Bez trybu `fine` siatka jest taka jak wcześniej, więc biologia i genetyka wyglądają tak samo.

Umowne, tylko dla oka: barwa i jasność liści, wygląd bruzd, mech, łąka i las w tle, śnieg (pada co zimę), siła wiatru na obrazie (z pogody).

## Sterowanie i API

Jak w laboratorium biologicznym. Dochodzi `BiologyApi.beauty()` — stan; `BiologyApi.beauty(true | false)` — wszystkie; `BiologyApi.beauty({ bark: false })` —
wybrane: `branches`, `bark`, `leaves`, `meadow`, `shafts`, `air`, `shade`, `focus`, `grade`.

Rozdzielczość obrazu i gęstość trawy zmniejszają się same, gdy klatka trwa zbyt długo.
