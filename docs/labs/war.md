# Gra strategiczna

`labs/war.html` — wojna, która toczy się sama na naszej planecie. Właściciel, 2026-12-23: „z naszej ziemi zróbmy grę RTS, w której mamy
kilka krajów, na początek prawdziwych w Europie, każdy ma 100k żołnierzy […] czas 1:1 z możliwością przyspieszenia […] przeciwnika nie widać,
widać dopiero wtedy, jak naprawdę będzie można go zobaczyć […] żadnej udawanej skali […] wszystko dzieje się samo, ale można pauzować”.
Kraje, regiony, drogi, tory i odległości są prawdziwe. **Armie są umowne**: równe, wymyślone, bez odniesienia do prawdziwych wojsk i planów.

| Plik | Co robi |
|---|---|
| `js/behaviors/war/rules.js` | liczby: ludzie, plecak, pojazdy, broń, wzrok, koszary, położenie Słońca, nazwiska |
| `js/behaviors/war/map.js` | mapa: rzut, wysokości, lasy, miasta, regiony, osłony, linia wzroku, trasy |
| `js/behaviors/war/sim.js` | przebieg wojny (`createWar`); bez Three.js |
| `js/behaviors/war/worker.js` | ten sam przebieg w wątku, w wybranym tempie |
| `js/render/war/ground.js` | teren, pola, lasy, miasta, barwy krajów, drogi, tory, granice |
| `js/render/war/units.js` | wiele takich samych modeli naraz, punkty z daleka, cień |
| `js/models/war/pieces.js` | ciężarówki, pociąg, koszary, hala, domy, drzewa, żołnierz |
| `js/labs/war/war.js` | strona: kamera, znaki oddziałów, okna, `WarApi` |
| `tools/war/build-europe.py`, `build-height.py` | robią `assets/war/` z danych źródłowych |

## Obsługa

- **Graj / Pauza** (Spacja). Tempo: 1× (prawdziwy czas), 10×, 1 min/s, 10 min/s, 1 h/s, maks. Klawisze `,` i `.` zmieniają tempo. Przy
  wielu walkach naraz największe tempo zależy od komputera; pasek pokazuje prawdziwe.
- **Widok:** wszyscy albo oczami jednego kraju — wtedy przeciwnik jest na mapie tylko, dopóki ktoś go widzi.
- **Kamera:** przeciąganie — przesuwanie, prawy przycisk albo Shift — obrót i nachylenie, kółko — zbliżenie, WASD, Q / E, R / F. Od całej
  planety do 150 m nad ziemią. **Leć do…**: koszary, najbliższa walka, kolumna w drodze.
- **Kliknięcie:** znak batalionu (nad 2,6 km) albo pojedynczy żołnierz z bliska. Okna: Wojna, Oddział, Wydarzenia, Ustawienia.
- Dla AI: `WarApi` — `play`, `pause`, `speed`, `side`, `go`, `look`, `select`, `find`, `at`, `skip(sekundy)`, `state`, `new`.

## Mapa

- Rzut równopowierzchniowy Lamberta ze środkiem 49,5° N, 10,5° E, w metrach; `world()` przenosi go dokładnie na kulę ziemską z `earth-sky.js`.
- Granice, 74 regiony, drogi (25,8 tys. km) i tory (31,5 tys. km): Natural Earth (domena publiczna), uproszczone. Małe jednostki są połączone
  w większe regiony. Dróg lokalnych nie ma („nie wypełniamy całej mapy”).
- Wysokości: NOAA ETOPO1, siatka co ok. 9 km. Wzgórza mniejsze niż siatka to **szum** o wysokości zależnej od rzeźby okolicy — nie są
  prawdziwymi wzgórzami. Lasy mają prawdziwy ogólny udział, a ich granice są z szumu. Miasta: obszary zabudowane Natural Earth; domy stoją
  w miejscach z funkcji skrótu, więc nie są prawdziwymi budynkami.
- Symulacja i karta graficzna liczą te same wzory. Drzewo, za którym chowa się żołnierz, stoi na ekranie w tym samym miejscu (z wyjątkiem
  drzew usuniętych z obrazu, bo wypadły na drodze albo w domu).

## Wojsko

- 100 000 żołnierzy = 4 dywizje × 5 brygad × 10 batalionów × 5 kompanii × 100 ludzi. Każdy ma osobny zapis: zdrowie, energia, racje, woda, naboje,
  głód, pragnienie, wyszkolenie, rola, osłona. Rola: strzelec, karabin maszynowy, snajper, ratownik, dowódca.
- **Koszary:** 226 budynków po 443 ludzi (90 × 16 m, 4 kondygnacje). Miejsce na jednego żołnierza: 13 m² powierzchni całkowitej — górna granica
  dla sal wieloosobowych w UFC 4-721-10. Obok plac na 4600 samochodów i hale. Położenie wybiera program: równo, poza lasem i zabudową.
- **Dowodzenie:** co godzinę armia wybiera cele z tego, co widziano przez ostatnie 8 godzin; zadania dostają brygady, wykonują bataliony.
  Najpierw obrona miejsc, gdzie widać przeciwnika, potem natarcie; cel, pod którym się nie udało, dostaje następnym razem więcej ludzi.
  Dowódca batalionu co 10 minut decyduje: nacierać, trzymać się, wycofać. Gdy ginie dowódca kompanii, następny przejmuje po 4 minutach.
- **Zdobycie regionu:** 500 żywych żołnierzy jednego kraju przy środku regionu, bez walczącego lub stojącego tam przeciwnika.

## Ruch i zapasy

- Samochody: 20 na batalion, 25 miejsc, 40 km/h w kolumnie (w nocy 24), odstęp 50 m, 35 l/100 km, 10 h jazdy i 6 h postoju. Bez paliwa — pieszo.
- Marsz 4 km/h, 8 h i odpoczynek; norma z podręczników marszowych (FM 21-18, FM 7-10).
- Pociągi: 16 na kraj, jeden batalion z samochodami, 60 km/h, 2 h załadunku. Jeżdżą tylko przez własne regiony.
- Kolumny zaopatrzenia: 60 × 10 ciężarówek po 5 t; wożą ze stolicy do składów w regionach. Zapas kraju na całą wojnę: 18 mln racji (60 dni), 400 mln
  nabojów (ok. 4,8 tys. ton), 9 mln l paliwa. Kolumna wiezie to, czego brakuje: racje z nabojami albo same naboje. Zdobyty skład przejmuje zwycięzca; po utracie stolicy zostaje 30% jej zapasu — dla zdobywcy.

## Ciało

- Woda: 3 l na dobę w spoczynku, 8 l w marszu i walce. Śmierć z pragnienia średnio po ok. 3 dobach bez wody, z głodu po ok. 45 dobach — z różnicami
  między ludźmi. Racja co 8 h; w plecaku 9 racji i 3 l wody.
- Wodę można uzupełnić na postoju i poza ogniem (studnie, strumienie). Rzek w danych nie ma, więc to szansa, nie miejsce na mapie.
- Energia spada w marszu, w walce i bez snu; wraca podczas snu na zmianę. Ciężko ranny poza swoim regionem słabnie, we własnym dochodzi do siebie.

## Wzrok i walka

- Oko wykrywa cel o wielkości ok. 2 minut kątowych: stojącego człowieka z ok. 1,6 km, przez lornetkę 7× — kilka razy dalej, do granicy
  12 km (zamglenie). W nocy zasięg spada do 10%. Zobaczenie jest szansą rosnącą z czasem i bliskością, nie pewnością.
- Zasłaniają: teren z krzywizną Ziemi, las (po ok. 90 m) i zabudowa. Strzelanie zdradza miejsce.
- Każdy strzał ma swoją szansę trafienia: rozrzut × odległość wobec wielkości celu, zmęczenie, wyszkolenie, noc, ogień przeciwnika, osłona. Zasięg:
  karabin 500 m, karabin maszynowy i snajper 800 m.
- Żołnierz sam szuka osłony do 14 m (drzewo) albo ok. 30 m (róg domu), a jak nie ma — zagłębienia terenu.

## Założenia (bez źródła, jawne)

Rozrzut i liczba strzałów w walce, próg wycofania (35% ludzi w obronie, 55% w natarciu), wielkość zapasów, sposób wybierania celów, wszyscy walczą
ze wszystkimi, dobra pogoda. Nie ma lotnictwa, artylerii, czołgów, rzek i mostów, cywilów ani prawdziwych wojsk.

## Sprawdzenie (2026-12-23)

- Warszawa → Berlin 582 km drogą, 560 km koleją; Wiedeń → Budapeszt 233 km; stolice leżą we właściwych regionach.
- 1 min/s: 4 s na stronie = 238 s wojny; 1 h/s utrzymane do pierwszych walk; później ok. 2000× (procesor bez karty graficznej).
- Lekarz modeli `python3 tools/doctor.py war/`: 16 modeli, 0 błędów.
- Siedem dni wojny w node: regiony zmieniają właściciela, padają stolice, kraj bez stolicy traci zaopatrzenie i słabnie, setki batalionów
  są stale w ruchu. Z głodu i pragnienia nikt nie zginął, bo zapasy starczają na dłużej niż tydzień.
- Płynność na prawdziwej karcie graficznej nie była mierzona.

## Źródła

- Natural Earth, 1:10 mln (domena publiczna): https://www.naturalearthdata.com/
- NOAA ETOPO1: https://www.ncei.noaa.gov/products/etopo-global-relief-model
- UFC 4-721-10 (koszary, rozdz. 9 — 13 m² na osobę): https://ufgscriteria.tpub.com/4_721_10/4_721_100055.htm
- Marsz 4 km/h: FM 7-10, załącznik H: https://www.globalsecurity.org/military/library/policy/army/fm/7-10/apph.htm
- Przeżycie bez wody, ok. 3 dni: https://www.healthline.com/health/food-nutrition/how-long-can-you-live-without-water
- Zasięg broni: FM 3-21.8, tabela broni (marines.mil); karabin 500 m: FBI Basic Rifle Training
