# Silnik spalinowy

`labs/engine.html` — jednocylindrowy silnik czterosuwowy z zaworami w głowicy, składany z 22 części na stole i uruchamiany linką.
Prośby właściciela (2026-12-22): „budowa prawdziwego silnika spalinowego z fizyką bryłową i częściami w nowym labo”, „pbr i uv mapping czy
lepsze nawet i inne technologie”, „jakieś prześwietlenie w pionie i poziomie regulowane, żeby było widoczne wnętrze w trakcie pracy
silnika”, „lekkie regulowanie szerokości tłoka”, „przycisk, który
włącza ślady tarcia na tłoku oraz deformuje/ściera z czasem odpowiednie miejsca” i „oraz ścianę obudowy tłoka”.

Wzór: Honda GX160 (163 cm³). Wymiary, które działają — średnica, skok, krzywki, zawory, luzy — są z jej danych. Kształty odlewów i osłon
są własne, bez znaków firmowych.

| Co | Gdzie |
|---|---|
| Dane i zarys krzywek | `js/behaviors/engine/data.js` |
| Fizyka (bez Three.js, działa w node) | `js/behaviors/engine/engine.js` |
| Części, pozy | `js/models/engine/engine-mesh.js`, bryły: `solids.js` |
| Powierzchnie po obróbce, przekrój, prześwietlenie | `js/render/engine/metal.js` |
| Gaz i płomień w cylindrze | `js/render/engine/gas.js` |
| Strona, warsztat | `js/labs/engine/engine.js`, `shop.js`, `ui/pages/engine.css` |

## Obsługa

- **Składanie:** kliknięcie części zakłada ją albo zdejmuje. Kolejność pilnuje się sama: część zasłonięta inną albo bez podpory nie
  ruszy, a napis mówi, co zrobić najpierw. Okno Części: lista, **Następna część**, **Złóż wszystko**, **Rozłóż na części**.
- **Rozruch:** **Pociągnij linkę** albo Spacja; drugi raz — wyłączenie zapłonu.
- **Tempo:** 1×, 1/10, 1/100, 1/500. Przy 3000 obr/min jeden obrót trwa 0,02 s, więc suwy widać dopiero w zwolnionym.
- **Wnętrze:** **Przekrój** usuwa odciętą część osłon, **Prześwietlenie** zostawia ją półprzezroczystą. Dwa suwaki działają naraz i podczas
  pracy: **Pion** przesuwa płaszczyznę wzdłuż wału, **Poziom** ustawia wysokość nad stołem. Prawy skraj suwaka — płaszczyzna nic nie odcina;
  Pion na lewym skraju w prześwietleniu — wszystkie osłony przezroczyste. Części ruchome zostają całe, jak na rysunkach technicznych.
- **Ustawienia:** obroty, obciążenie, wyprzedzenie zapłonu, luzy zaworów, temperatura, **średnica tłoka** 66,000–67,995 mm (cylinder 68 mm).
- **Ślady tarcia** (okno Silnik): pokazuje zużycie płaszcza tłoka i ściany cylindra i zaczyna je liczyć. **Tempo zużycia** od prawdziwego do
  1 s = 1000 godzin; **Nowy tłok i cylinder** zeruje, tak samo jak zmiana średnicy tłoka. Po rozebraniu silnika zużyty tłok można obejrzeć na
  stole. **Miękkość tłoka** i **Miękkość cylindra** (× 1 do × 316) przyspieszają deformacje. Wyłączony przycisk: części jak nowe, zużycie nie rośnie.
- Dla AI: `EngineApi` — `set`, `part`, `next`, `all`, `pull`, `stop`, `wear`, `renew`, `advance`, `frame`, `pause`, `view`, `state`, `sim`, `kit`.

## Co liczy

- **Mechanizm korbowy:** wał z kołem, korbowód i tłok to osobne bryły w płaszczyźnie cylindra. Czop i sworzeń to więzy (mnożniki
  Lagrange'a), więc siły w łożyskach wychodzą same. Moment bezwładności wału i koła jest policzony z brył modelu: 0,0142 kg·m².
- **Tłok** ma w cylindrze prawdziwy luz: dotyka ścianki górą albo dołem płaszcza, przechyla się i przeskakuje między ściankami.
- **Zawory** mają masę i sprężynę. Krzywka tylko pcha, więc przy zbyt dużych obrotach zawór się od niej odrywa.
- **Gaz:** jedna strefa, bilans masy i energii; przepływ przez zawory, gaźnik i tłumik w obie strony; spalanie według Wiebego (a = 5, m = 2) [5];
  ciepło do ścianek według Woschniego [6]; nieszczelności.
- **Regulator** otwiera przepustnicę, gdy obroty spadają. **Odprężnik** uchyla zawór wydechowy przy rozruchu. Obciążenie dołącza sprzęgło
  odśrodkowe (1000–1300 obr/min).
- **Ciepło:** głowica, cylinder, płaszcz tłoka, olej, kolektor. Rura wydechowa dostaje barwy nalotowe od swojej temperatury.
- **Brak części:** bez świecy, uszczelki, pierścieni albo gaźnika silnik nie zapali. Bez tłumika i filtra pracuje, a bez obudowy wentylatora
  się przegrzewa. Bez części niezbędnych nie da się pociągnąć linki.

### Średnica tłoka

| Luz na zimno | Skutek w modelu |
|---|---|
| 0,005 mm | zatarcie po ok. 9 s przy 3600 obr/min i 9 N·m |
| 0,010 mm | zatarcie po ok. 24 s |
| 0,015 mm (najmniejszy według instrukcji) | pracuje, na gorąco zostaje 0,005 mm |
| 0,03 mm (domyślny) | uderzenia o ściankę 0,17 m/s, przechył 0,04° |
| 0,12 mm (granica zużycia według instrukcji) | 0,56 m/s, 0,18° |
| 0,3 mm | 1,1 m/s, 0,4° |
| 1 mm | 2,7 m/s, 1,0° |
| 2 mm | 4,2 m/s, 2,6°: przechył hamuje bok głowicy |

Pomiar: 3000 obr/min, 7 N·m; luzy do 0,015 mm po 150 s, od 0,03 mm po 8 s. Pierścienie sprężynują do ścianki i uszczelniają także w dużym luzie, więc
silnik nadal pracuje; przechył odchyla je i rosną przedmuchy. Większego spalania oleju i pękania pierścieni model nie liczy.

### Ślady tarcia

Starcie = współczynnik × nacisk × droga × udział styku bez filmu olejowego (prawo Archarda; film znika przy zwrotach tłoka). Nacisk pochodzi
z fizyki: cztery miejsca styku płaszcza (dwie strony, góra i dół), boki głowicy tłoka i pierścienie dociskane sprężystością oraz ciśnieniem gazu. Rozkład nie jest
więc narysowany: strona nacisku ściera się mocniej, a pierścienie robią największe zagłębienie przy górnym zwrocie. Wyżej, gdzie nie
sięgają, zostaje niestarty próg. Starcie wraca do fizyki: powiększa luz, więc zużyty tłok mocniej uderza.

| Praca (3000 obr/min, 7 N·m) | Płaszcz, najgłębiej | Ściana cylindra, najgłębiej | Uderzenie | Przechył |
|---|---|---|---|---|
| nowy | 0 | 0 | 0,16 m/s | 0,03° |
| 1000 h | 18 µm | 3 µm | 0,27 m/s | 0,13° |
| 3000 h | 54 µm | 8 µm | 0,82 m/s (zaczyna uderzać bok głowicy) | 0,17° |
| 10 000 h | 115 µm, boki głowicy 37 µm | 28 µm | 1,13 m/s | 0,29° |

Bryły odkształcają się w prawdziwej skali, dlatego sam kształt widać dopiero przy dziesiątych częściach milimetra; wcześniej widać rysy, utratę
śladów toczenia i zatarcia. Zacieranie zostawia ciemne smugi i nie podlega przyspieszeniu.

**Głowica tłoka** (prośba właściciela: „jeszcze tę przednią i boczną część”). Boki nad pierścieniami są o 0,1 mm na promieniu węższe niż płaszcz,
więc dotykają ściany dopiero przy przechyle albo zużyciu; wtedy ścierają się i wgniatają tak jak płaszcz. **Denko** to płyta utwierdzona na
obwodzie: gdy ciśnienie przekroczy jej nośność `2,81 σ (t/R)²`, ugina się trwale i zarazem usztywnia. Ugięcie powiększa komorę spalania, więc
stopień sprężania spada i regulator mocniej otwiera przepustnicę. Zwykłe denko wytrzymuje; przy miękkości ok. × 6 zaczyna się uginać, przy × 10
zapada się o 2 mm, od ok. × 20 o 5 mm (granica modelu).

**Miękkość** dzieli twardość materiału. Miękki szybciej się ściera, a gdy siła uderzenia przekroczy twardość styku, wgniata się trwale — zawsze
część, która ustępuje pierwsza. Zwykły silnik do tego nie dochodzi; przy 7 N·m tłok zaczyna się wgniatać dopiero gdzieś między × 100 a × 316,
a wtedy rosnący luz wzmacnia uderzenia i zniszczenie samo przyspiesza. Starcie jest ograniczone: płaszcz do 1,1 mm, ściana do 1,5 mm.

## Powierzchnie

Ślady obróbki liczy shader z położenia punktu na części, w metrach, zamiast z tekstury i rozwiniętych UV. Nie ma szwów, rozciągnięć ani
granicy ostrości przy zbliżeniu. Ziarno odlewu wypełnia bryłę, rowki noża idą wokół osi toczenia, łuki freza po płaszczyźnie, a cylinder ma
siatkę honowania. Rowki drobniejsze niż piksel przechodzą w chropowatość, więc nie migoczą. Połysk jest kierunkowy (anizotropia), olej
i lakier to osobna warstwa.

Miejsce cięcia zakrywają zaślepki z bufora szablonu, dlatego każda część składa się z zamkniętych brył. Potok kamery (`js/render/sea/look.js`)
dostał `setStencil(on)`; inne strony go nie używają.

## Sprawdzenie

| | Model | Dane GX160 T2 [1] |
|---|---|---|
| Moment przy 2500 obr/min | 11,0 N·m | 10,3 N·m |
| Moc przy 3600 obr/min | 3,5 kW | 3,6 kW |

- Rozstaw brył w łożyskach nie rozjeżdża się bardziej niż o ok. 5 µm.
- Krzywka odtworzona z kątów w instrukcji jest wypukła: najmniejszy promień 3,5 mm przy promieniu podstawowym 11 mm.
- Zawory odrywają się od krzywek ok. 5200 obr/min (bez regulatora).
- Zapłon 40° przed GMP przy rozruchu odbija linkę — silnik nie rusza.
- Doktor: `python3 tools/doctor.py engine/`, opis w `docs/tools/doctor.md`.
- **Nie zgadza się:** ciśnienie sprężania na lince wychodzi ok. 15 bar, a instrukcja podaje 4,9–6,9 bar. Prawdziwy odprężnik upuszcza
  więcej, a linka w modelu szybko przekracza obroty, przy których odprężnik przestaje działać. Przy najniższym ustawieniu regulatora silnik
  trzyma ok. 1700 obr/min zamiast 1400 i lekko faluje.

## Liczby ze źródeł

| Co | Źródło |
|---|---|
| Średnica i skok 68 × 45 mm, stopień sprężania 9,0, cylinder pochylony o 25°, moc, moment | [1] |
| Zapłon 20° przed GMP, luzy zaworów 0,15 / 0,20 mm, luz tłoka 0,015–0,050 mm (granica 0,12), sworzeń 18, czop 30 mm, trzonki zaworów, pierścienie, wysokość krzywki 27,7 mm | [2] |
| Zawory ⌀25 i ⌀24 mm, śruby głowicy M8 × 60, chlapak na korbowodzie | [3] |
| Wzniosy krzywek i kąty przy 1,27 i 2,54 mm, masa tłoka ze sworzniem 195 g i korbowodu 140 g, sprężyna zaworu, koło co najmniej 2300 g, komora ok. 17 cm³ | [4] |

## Założenia (bez źródła)

- Korbowód 84 mm między osiami. Instrukcja [4] podaje 62 mm, ale nie między osiami.
- 25° to kąt od poziomu.
- Podziałka i liczby zębów rozrządu (moduł 2, 22 i 44 zęby), odległość wałka rozrządu 66 mm.
- Masa zredukowana zaworu 74 g. Sztywność sprężyny 5 N/mm policzona z drutu i liczby zwojów.
- Współczynniki przepływu zaworów i gaźnika, tarcie łożysk, pierścieni i wentylatora: dobrane tak, żeby moc i moment były bliskie danym.
  Zgodność w tabeli wyżej nie jest więc niezależnym potwierdzeniem.
- Czas spalania 44° + wpływ obrotów i resztek spalin, rozrzut między cyklami ±6%.
- Chłodzenie, pojemności cieplne i przewodzenie. Oddawanie ciepła przez płaszcz tłoka dobrane tak, żeby najmniejszy luz z instrukcji jeszcze
  nie zacierał. Rozszerzalność tłoka i cylindra jednakowa (17,5 µm/(m·K)), o zatarciu decyduje różnica temperatur.
- Zużycie: współczynniki dobrane tak, żeby luz doszedł do granicy z instrukcji (0,12 mm) po kilku tysiącach godzin. Podział na miejsca
  wynika z fizyki, tempo jest założone. Zużycia pierścieni, krzywek i łożysk nie ma.
- Twardość styku: tłok 100 HB, tuleja 200 HB, pole styku 3 cm². Miękkość zmienia tylko twardość, nie sprężystość ani wytrzymałość.
- Denko: grubość 7 mm, promień 31 mm, granica plastyczności na gorąco 130 MPa, tempo płynięcia i usztywnienie przyjęte. Luz boków głowicy 0,1 mm.
- Siła zatarcia: nacisk 240 N na mikrometr wcisku, tarcie 0,13.
- Zbiornika paliwa, cięgien regulatora i pracy oleju nie ma w modelu; mieszanka jest zawsze właściwa.

## Źródła

1. GX160 T2, karta danych: lsengineers.co.uk, `GX160_T2_SPEC.pdf`.
2. Honda GX120/160/200 UT2, Shop Manual: honda-engines-eu.com, `shop-manual-gx120-160-200-ut2-en.pdf`.
3. Honda, Engine Assembly GX120–200 i GP160–200: honda-engines-eu.com, `engine-assembly-gx120-200-en.pdf`, `engine-assembly-gp160-200-en.pdf`.
4. Quarter Midgets of America, Honda 160 UT2 Manual 2020: quartermidgets.org, `Honda_160_UT2_ONLY_Manual-2020.pdf`.
5. Wiebe, a = 5, n = 3: web.uettaxila.edu.pk/techjournal/2014/Chapter-1.pdf.
6. Woschni, postać wzoru: researchgate.net, publikacja 272424563.
