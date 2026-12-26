# Laboratorium genetyczne zwierząt (`labs/animal-genetics.html`)

Właściciel, 2026-12-22: „genetyka zwierząt? dodatkowe labo trochę na wzór roślinnego”, „na ten czas tylko zwierzęta”,
„spróbuj poza podstawowymi, automatyczne animacje pod wylosowany model”.

Dziesięć gatunków z laboratoriów zwierząt ma tu jedno wspólne DNA. Zasada jest ta sama co u roślin (GameLaboratory, `docs/labs/genetics.md`):
**nic spoza repertuaru**. Każda część pochodzi w całości od jednego gatunku, bez wartości pośrednich.

| Plik | Co robi |
|---|---|
| `js/models/life/genes/dna.js` | geny, zapis literami, które allele do siebie pasują, losowanie |
| `js/models/life/genes/donors.js` | dane trzech zestawów (ssaki, ptaki, gady i płazy) w jednym układzie |
| `js/models/life/genes/coat.js` | barwy gatunku rozwinięte na mapę „miejsce wzdłuż ciała × kąt dookoła” |
| `js/models/life/genekit.js` | składa zwierzę (LifeKit `gene-animal`, parametr `dna`) |
| `js/models/life/move/gene.js` | postawa, chód, lot, pełzanie |
| `js/models/life/move/gene-acts.js` | zachowania zależne od ciała |
| `js/labs/animal-genetics/animal-genetics.js` | strona (na `js/labs/shared/animal-lab.js`), okno Geny |

Części robią te same funkcje, które budują gatunki naturalne: MammalKit, BirdKit i HerpKit mają je teraz wydzielone (głowa,
stopy, skrzydła, ogon, materiały). Geometria i ruch dziesięciu gatunków nie zmieniły się przy tym ani o bajt (porównane sumy
kontrolne siatek i macierzy przed i po). Zapis ustawień: `tornado.gene-animal.v1`.

## DNA

Dziewięć genów, dziewięć liter: C chomik, W wiewiórka, G gołąb, K kura, D kaczka, Z zwinka, P padalec, T żaba trawna,
R rzekotka, L kameleon, `-` brak. Przykład: `WGWWWWRWW` — wiewiórka ze skrzydłami gołębia i barwami rzekotki.

| Gen | Co niesie |
|---|---|
| Pokrój | przekroje tułowia i szyi, stawy grzbietu, miejsce bioder i barków, gęstość ciała |
| Przednie kończyny | łapy, nogi albo skrzydła z lotkami |
| Tylne nogi | długości kości, grubość, ustawienie, stopa, palce, błona, pazury |
| Głowa | kształt, oczy, uszy, wąsy, nos, dziób, grzebień |
| Ogon | kręgi albo sterówki; żaba nie ma ogona, więc jej allel to brak ogona |
| Pokrycie | sierść, pióra, łuski albo gładka skóra, z długością włosa i pióra w każdym miejscu ciała |
| Barwy | barwy i wzór |
| Chód | kolejność nóg, długość i częstość kroku, udział podparcia, ruch grzbietu |
| Wielkość | wielkość tułowia |

Wyłączone (`allowed`): przednie łapy bez tylnych nóg; każdy chód poza pełzaniem, gdy nie ma tylnych nóg, i pełzanie, gdy są;
chód ptaka na czterech nogach (nie wiadomo, co miałyby robić przednie). Zmiana jednego genu może przestawić drugi — okno Geny
mówi który.

## Jak części się łączą

- **Proporcje.** Miarą wielkości jest pierwiastek sześcienny z objętości tułowia. Część zachowuje do niego proporcję, jaką
  miała u dawcy. Całość powstaje w wielkości dawcy pokrycia, żeby włos i pióro miały prawdziwy wymiar, i na końcu jest
  skalowana do dawcy wielkości.
- **Ciało** to jedna ciągła skóra z przekrojów ogona, tułowia, szyi i głowy. Zad cieńszy od nasady nowego ogona odpada.
  Przy szyi ptaka głowa jest osobną bryłą, bo szyja dochodzi do niej od dołu.
- **Pokrycie i barwy** leżą według miejsca: grzbiet na grzbiecie, brzuch na brzuchu, policzek na policzku. Wzory gadów
  i płazów liczy raz karta graficzna z tego samego GLSL, który maluje gatunek naturalny.
- **Wzór pojedynczego pióra** (pasy, prążki, lusterko) i połysk z interferencji widać tylko na piórach, bo to cechy pióra.
  Na sierści i łuskach zostaje barwa miejsca.
- **Skrzydła** niosą lotki także u zwierzęcia bez piór; ich barwa pochodzi wtedy z mapy barw.

## Postawa

Nikt jej nie wybiera.

- **Cztery nogi:** tułów pochyla się tak, żeby biodra i barki stanęły na wysokości swoich nóg. Gdy tylne są o wiele dłuższe,
  uginają się, żeby przednie sięgnęły ziemi.
- **Dwie nogi:** tułów podnosi się, aż środek masy (z objętości przekrojów) znajdzie się nad stopami. Dlatego jaszczurka na
  nogach gołębia stoi prawie pionowo, a z długim ogonem prawie poziomo.
- **Bez nóg:** tułów leży na ziemi.
- Ogon, który wszedłby w ziemię, kładzie się na niej.

## Ruch

Krok pochodzi z pomiarów dawcy chodu (źródła w opisach gatunków). Na nogi innej długości przelicza go podobieństwo dynamiczne:
długości × λ, prędkości × √λ, gdzie λ to długość tylnej nogi względem dawcy. Gdy noga nie sięga na taki krok, skraca się
najpierw podparcie, potem krok, a częstość rośnie. Suwak prędkości to ułamek zakresu dawcy, liczba obok — wynik dla tego ciała.

Lot jest pokazany tylko kinematycznie: zakres prędkości wynika z masy i powierzchni skrzydeł (najmniejsza prędkość
v = √(2mg / (ρ·S·C)), C = 1,5 — założenie), ale **model nie sprawdza, czy mięśnie by wystarczyły**.

Sprawdzone na 200 losowych DNA (3 s chodu): brak błędnych wartości, brzuch i ogon nie wchodzą w ziemię; u czterech, wszystkich
z bardzo długimi tylnymi i krótkimi przednimi nogami, stopa ślizga się albo zagłębia do 0,1 długości nogi.

## Zachowania

Przycisk **Samo**: zwierzę samo przeplata zachowania, chodzenie i postoje, a ze skrzydłami także lot. Lista „To ciało potrafi”
w oknie Geny odtwarza je pojedynczo. Zachowanie nie jest nagraną animacją, tylko zadaniem, które ciało rozwiązuje swoimi
wymiarami. Jeśli nie da rady, nie ma go na liście.

| Zachowanie | Warunek i co się liczy |
|---|---|
| sięga do ziemi | najmniejsze pochylenie tułowia i szyi, przy którym pysk dotyka ziemi |
| staje słupka | cztery nogi; pochylenie, przy którym środek masy jest nad tylnymi stopami |
| myje pysk | jak wyżej i przednie łapy sięgają pyska |
| drapie się | najdalszy z przodu punkt boku, do którego sięga tylna stopa: kura — głowa, chomik — tylko bok |
| trzepocze | ma skrzydła |
| rusza ogonem | ma sterówki albo ogon dłuższy niż ćwierć tułowia |
| otrząsa się | częstość ∝ masa^−0,22 |
| podskakuje | czas lotu z grawitacji |
| unosi przód | nie ma nóg |

Częstość otrząsania: Dickerson, Mills, Hu 2012, *Wet mammals shake at tuned frequencies to dry*, J. R. Soc. Interface 9:3208
(https://pmc.ncbi.nlm.nih.gov/articles/PMC3481573), wzór dla ssaków z sierścią, tu użyty dla każdego pokrycia; punkt
odniesienia 4,3 Hz u labradora (https://coe.gatech.edu/news/2010/10/mechanical-engineering-grad-student-discovers-universal-wet-dog-shake-rule).

## Założenia

- masa labradora 30 kg; wysokość podskoku równa długości tylnej nogi; czasy zachowań × √wielkość; tempo drapania i mycia dobrane na oko
- skrzydła ważą 0,9 kg na m²; w tułowiu mieści się prawie połowa objętości nogi
- padalec nie ma bioder ani barków: nogi dostaje tuż przed kloaką i tuż za szyją
- stopa kameleona, która w naturze obejmuje gałąź, na ziemi leży płasko, z pękami palców na boki; ogon zwija się na bok
- kameleon daje barwy spoczynkowe, bez zmiany barwy pod otoczenie; umaszczenia chomika i wiewiórki — domyślne

## Dla AI

`AnimalGeneticsApi`: wspólne metody zwierząt (`act`, `set`, `state`, `view`, `cam`, `bones`, `tempo`, `advance`, `pause`,
`frame`) oraz `dna('WGWWWWRWW')`, `random()`, `genes()`, `species()`, `repertoire()`, `play('scratch')`. Czynności: `auto`,
`stand`, `go`, `fly`. Nowy gatunek: dane w `creatures/`, wpis w `DATA` (`donors.js`), litera w `CODE` i `NAMES` (`dna.js`),
zakres prędkości w `RANGE` (`move/gene.js`), barwa litery w `ui/pages/animal-genetics.css`.
