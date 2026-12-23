# Doktor modeli (`tools/doctor.html`, `tools/doctor.py`)

Kopia doktora z GameLaboratory (`tools/doctor/modeldoctor.js`, wspólne `common.js`). Od 2026-12-22 (właściciel: „z GL,
bo tam jest lepszy”) plik `modeldoctor.js` to kopia GameLaboratory a135ecec — zawiera już ulepszenia z Tornado.io opisane
niżej (przeniesione do GL) i nowe sprawdzenia `dangling`, `uvstretch`, `uvsmear`. Ulepszenia z Tornado.io (historia):

- `opts.ground` — wysokość gruntu, na którym model stoi (ulice, wyposażenie, budynki): nikt nie ogląda go spod ziemi —
  `seethrough` pomija promienie, które najpierw trafiają w grunt, a `facing` liczy grunt jako trafienie promienia w dół;
- `floating` uwzględnia siatki powielane (`InstancedMesh` — słupki, pręty, stopnie): same nie są badane, ale łączą to,
  czego dotykają (wcześniej rury barierek „wisiały w powietrzu”, bo słupki były niewidoczne dla testu);
- `facing` zaczyna promienie najwyżej 1 cm od ściany (było 0,2 % modelu — na 40-metrowej ulicy 8 cm, więcej niż
  krawężnik).

Modele: `tools/doctor/sources.js` — StreetKit (wszystkie przekroje, skrzyżowania, sygnalizatory, latarnie, znaki, słupki,
barierki, ekrany, pikietaż, parkingi, wiadukty, tunele, rampa, kładki, przejście podziemne) i HouseKit (każda część
budynku jako osobna siatka, jak w DestructKit przed zniszczeniem).

Użycie: `python3 tools/doctor.py` (wszystkie), `python3 tools/doctor.py streets/` (wybrane); kod wyjścia 1 przy błędzie.
Modeli nie poprawiamy ręcznie pod doktora — poprawka idzie do budującego kodu (StreetKit, HouseKit), ogólnie.

## Modele Tornado.io w doktorze

`tools/doctor/sources.js`: ulice (`streets/…`), budynki HouseKit (`houses/…`), przedmioty laboratorium mechaniki
(`mech/…` — z katalogu `js/labs/mechanics/items.js`, ustawienia domyślne i warianty skrajne z `MECH_VARIANTS`) i beczka
z laboratorium deformacji (`deform/…`) oraz cały sprzęt laboratorium chemicznego (`chem/…` — z katalogu
`js/labs/chem-models/catalog.js`, ustawienia domyślne i każdy wariant pól wyboru do 12 wartości; ten sam katalog
pokazuje laboratorium modeli `labs/chem-models.html`, które ma przycisk badania doktorem). Przedmioty w skali milimetrów mają `planeEps: 0.0002` (domyślne 0,01 m jest dla
ulic i budynków). Uruchomienie dla jednej rodziny: `python3 tools/doctor.py mech/`.
Przecięty agat (`rocks/…` — każda odmiana z `js/models/rocks/agate.js`, dwa kamienie, szczegóły 1 i 0,6); laboratorium
skał i minerałów ma przycisk badania doktorem.
Dąb GrowKit z laboratorium biologicznego (`plants/…`): dwa osobniki (ziarna 1 i 7) na etapach 1, 5, 12, 20 i 40 lat,
lato (z liśćmi) i zima (bez), oraz dąb 7 po cięciach w 12. roku oglądany w 14. (odrosty, kikut). Pozostałe gatunki:
- lagerstremia (`plants/crape-…`, 11 modeli, w tym ogłowiona);
- brzoza (`plants/birch-…`, 4);
- wierzba płacząca (`plants/willow-…`, 4);
- dzika róża (`plants/rose-…`, 4: kwitnie, owoce, zima);
- rośliny zielne (`plants/sunflower-…`, `wheat-…`, `tulip-…`, `thistle-…`, `grass-…`, 14 etapów sezonu).

Razem 50 modeli. Kora to siatka widoku przycięta do tego, co jest rysowane. Liście, kwiaty z części (`kwiaty`)
i kwiatostany są kopiami (InstancedMesh); kotki i kolce doktor pomija. `python3 tools/doctor.py plants/`.
Piła do kamienia na mokro (`workshop/stone-saw`), imadło (`workshop/saw-vise-…`) i dłoń z przegubami w ułożeniach z `POSES`
(`human/fps-hand-…`) — skóra na kościach (SkinnedMesh) „upieczona” w ułożeniu (`bakeHand`), bo SkinnedMesh doktor pomija.

## Zwierzęta (`life/…`)

`python3 tools/doctor.py life/` — 30 póz dziesięciu gatunków (chomik, wiewiórka, gołąb, kura, kaczka, zwinka, padalec, żaba
trawna, rzekotka, kameleon). Zginana skóra jest zamrażana w pozie (`frozen` w `tools/doctor/sources.js`), a ruch liczony przez
podany czas, więc badane są prawdziwe pozy: chód, lot, odbicie, lądowanie. Pomijane: warstwy sierści i pióra pokrywowe.
Nowy gatunek — dopisać co najmniej spoczynek i ruch. Oczy mają zamierzone otwarte brzegi (tęczówka bez tyłu, źrenica na
osobnej czaszy), zwolnione przez `userData.doctorOk`.

## Zwierzęta z DNA (`genes/…`)

`python3 tools/doctor.py genes/` — 12 zwierząt z genów (brak zapisany jako `0`): czyste DNA i mieszanki, po jednej na każde pokrycie, dwunożne,
beznogie, w locie. Stan 2026-12-22: 2 błędy `facing` na wąsach i pazurach — fałszywe (objętość tych siatek jest dodatnia, próbek było 7 i 25).
Zwolnione na skórze: `uvstretch` (UV to mapa barw dawcy, nie materiał) i `seethrough` (skóra zachodzi na siebie w mocno zgiętych
kolanach, poniżej 1 % widoków).

## Rakieta modelarska (`rocket/…`)

`python3 tools/doctor.py rocket/` — 10 modeli: rakiety z różnych projektów, sama głowica i tył po złamaniu, wyrzutnia, podpórki, hangar,
złożony spadochron. Nowy rodzaj części — dopisać projekt, który go używa. Stan 2026-12-22: 0 błędów, 0 ostrzeżeń. Czasza w locie i dym
nie są badane: ich kształt powstaje dopiero podczas lotu.

## Duże rakiety (`launch/…`)

`python3 tools/doctor.py launch/` — 14 modeli: każdy człon obu rakiet osobno, skrajne stateczniki i czubek, satelita, czasza, dwa stanowiska.
Budynki stanowisk mają zwolnienie `floating` (stoją na wspólnym gruncie, który rysuje shader). Stan 2026-12-23: 0 błędów, 0 ostrzeżeń.

## Fajerwerki (`fireworks/…`)

`python3 tools/doctor.py fireworks/` — barka i plaża. Piasek ma zwolnienie (powierzchnia bez spodu). Stan 2026-12-23: 0 błędów, 0 ostrzeżeń.

## Gra strategiczna (`war/…`)

`python3 tools/doctor.py war/` — 16 modeli oglądanych z daleka. Stan 2026-12-23: 0 błędów.

## Silnik spalinowy (`engine/…`)

`python3 tools/doctor.py engine/` — 26 modeli: każda z 22 części osobno i cały silnik w czterech położeniach wału. Doktor znalazł tu
prawdziwe błędy: zaślepione otwory w odlewach (zły kierunek obiegu zarysu), sprężyny z siatką na lewą stronę, niezamknięte gwinty i profile
toczone. Zamkniętych brył wymaga też przekrój w laboratorium (zaślepki z bufora szablonu), więc nowa część musi przejść bez `seethrough`.
Pary części (popychacze, drążki, dźwigienki) dają ostrzeżenie `floating`, bo druga sztuka leży osobno — tak ma być.

## Losowość (`random/…`)

`python3 tools/doctor.py random/` — cała kostka, trzy ścięte i wykałaczka. Nowy rodzaj ścięcia dopisać do listy.

## Karty (`cards/…`)

`python3 tools/doctor.py cards/` — karta, but, taca, żetony i stół do blackjacka.

## Włosy i inne kształty z shadera (do przeniesienia do GameLaboratory)

- `userData.doctorSkip = true` na siatce: doktor jej nie bada i nie bierze jej kopii (InstancedMesh) jako łączników
  w „floating” — dla siatek, których kształt powstaje w shaderze (włosy SkinKit: jedna wstęga, nasady w atrybutach,
  macierze kopii jednakowe).
- `floating`: `find` w zbiorach rozłącznych pętlą ze skracaniem ścieżki zamiast rekurencji — tysiące kopii o tym samym
  pudełku przepełniały stos (agat w futrze, `rocks/agate-tigereye-…`).

## Złożenie — „clash” (do przeniesienia do GameLaboratory)

- `python3 tools/doctor.py --scene <strona>` otwiera stronę z `window.LabScene = { prepare?(), root(), components(),
  clashOk?(a, b) }` i bada sprawdzenie `clash` między modelami sceny (każdy element `components()` to osobny model).
- Kolizja: wierzchołek części jednego modelu leży w zamkniętej bryle innego modelu i zostaje w niej po przesunięciu
  o `clashDepth` (domyślnie 0,3 mm) w ±x, ±y, ±z — styk powierzchni i pasowanie (wał w otworze) nie są kolizją. Wynik
  podaje głębokość (≥ …) i miejsce. Pasowanie zamierzone: `userData.doctorOk = 'clash'` na części (trzpień śruby).
- `userData.clashWith = ['.j', 'crank']` na części (albo przodku): część może wchodzić tylko w modele sceny, których
  nazwa kończy się jednym z podanych (sworzeń w tulejkach swojego stawu, czop korby w korbowodach) — kolizja z każdym
  innym modelem jest zgłaszana. `doctorOk = 'clash'` zwalnia część ze sprawdzenia całkiem, więc chował też prawdziwe
  przecięcia (Strandbeest: ciągły wał korbowy przechodził przez pręty j i k).
- Ogólne poprawki MechKit przy okazji: faza wyciągnięć do środka (`bevelOffset = −bevelSize`, obrys i otwory nominalne),
  faza ograniczona do 0,3 średniego odcinka obrysu (drobne zęby).
