# Nasz gołąb z upiększeniami (`labs/pigeon-beauty.html`)

Odwrotność [Gołębia miejskiego z danych](city-pigeon.md) (prośba właściciela, 2026-12-25): tu jest **nasz gołąb z laboratorium taki, jaki jest** — dane,
budowa z BirdKit, chód i lot bez zmian — a upiększenia graficzne dokładają się do niego z zewnątrz. Tak samo jak [Nasz dąb z upiększeniami](oak-beauty.md).

Strona to wspólne laboratorium zwierzęcia (`js/labs/shared/animal-lab.js`) z własną sceną z `js/labs/pigeon-beauty/pigeon-beauty.js`. Dane i źródła:
[`pigeon.md`](pigeon.md). Własny zapis: `tornado.pigeonbeauty.v1` (przełączniki) i `tornado.pigeonbeauty.lab.v1`.

## Upiększenia

Każde ma przełącznik. „Wszystkie” wyłączone — widok jak w laboratorium gołębia.

| Przełącznik | Plik | Co robi |
|---|---|---|
| Pióra z promieniami | `js/render/nature/bird-look.js` | promienie i stosina na każdym piórze, cień u nasady, słońce prześwieca przez lotki |
| Puch i wiatr | jak wyżej | miękki brzeg sylwetki, pióra na ciele ruszają się do 1 mm |
| Gładki połysk szyi | jak wyżej | ta sama warstwa keratyny co w danych; kąt patrzenia liczy się od powierzchni szyi, więc barwa płynie, a nie skacze z pióra na pióro |
| Żywe oko | jak wyżej | promienista tęczówka, błysk na rogówce, powieki i mruganie |
| Łuski na nogach | jak wyżej | tarczki na skoku i palcach, pudrowa woskówka |
| Rynek | `js/world/square.js` | bruk, kamienice, fontanna, drzewa, niebo; wzory z pokazu „Gołąb miejski” |
| Smugi słońca | `js/render/nature/sun-shafts.js` | światło w mgiełce, z mapy cienia rynku (działa z rynkiem) |
| Pył w słońcu | `js/render/nature/air.js` | drobinki pod światło (działa z rynkiem) |
| Cienie w zakamarkach | `js/render/screen-ao.js` | mniej światła tam, gdzie pióra się stykają (promień 14 mm) |
| Głębia ostrości | `js/render/film/fast-dof.js` | ostry gołąb, miękkie tło; nie działa w rzucie izometrycznym |
| Ciepłe barwy | `js/render/sea/look.js` | cieplejsze słońce, kontrast, poświata, winieta |

`birdLook(ptak, przełączniki)` pasuje do każdego ptaka z BirdKit.

## Co się nie zmienia

- **Ptak.** Wymiary, liczba i miejsca piór, chód, kiwanie głową, uderzenia skrzydeł i przechył są te same co w laboratorium.
- **Lot** ma ten sam promień 22 m. Nad rynkiem środek koła jest przypięty do fontanny (skręt najwyżej 1 / 10 m przy dolocie do koła), żeby gołąb nie wpadł w kamienice.
- Z rynkiem słońce stoi niżej i z drugiej strony niż w laboratorium.

Umowne, tylko dla oka: wygląd promieni, tęczówki i łusek, rynek, wiatr w piórach, rytm mrugania, nasycenie połysku.

## API

`PigeonApi` jak w laboratorium i `PigeonApi.beauty()` — stan; `beauty(true | false)` — wszystkie; `beauty({ square: false })` — wybrane: `feathers`, `soft`, `gloss`,
`eye`, `legs`, `square`, `shafts`, `air`, `shade`, `focus`, `grade`.
