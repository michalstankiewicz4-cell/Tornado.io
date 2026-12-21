# Kuźnia (`labs/forge.html`)

Z widoku pierwszej osoby w kuźni: piec gazowy, kowadło na pniu, młot i kleszcze, zbiorniki z olejem i wodą, stół ze
szlifierką, piekarnikiem i kuwetą do trawienia. Stal składa się z pierwiastków z tablicy okresowej; z jej składu
wynikają temperatury przemian, opór pod młotem, okno zgrzewania i twardość po hartowaniu. Damast powstaje jak
w prawdziwej kuźni: pakiet warstw, zgrzewanie z boraksem, cięcie i składanie, skręcanie, szlif i trawienie.

## Sterowanie (właściciel, 2026-12-21)

| Co | Jak |
|---|---|
| celowanie młotem | myszka — pierścień (obuch) albo pasek (klin) pokazuje miejsce uderzenia; czerwony — poza kowadłem |
| uderzenie | klik albo Spacja (z wysokości zamachu) |
| przesuw kęsa po kowadle | W / S (W — od siebie, kęs przesuwa się w stronę dalszego końca); też Shift + kółko |
| siła uderzenia | Q / E — słabiej / mocniej (wysokość zamachu → prędkość obucha) |
| góra / dół | W / S: w piecu — W wsuwa, S wysuwa, przy zbiorniku — W wynurza, S zanurza |
| stanowiska | A / D: obrót o ćwierć w lewo / w prawo, w kółko (kowadło, hartowanie, stół, piec) |
| obrót kęsa o 90° | R (kucie na krawędzi) |
| przybliżenie | kółko myszy |
| rozglądanie | prawy przycisk i przeciągnięcie, dwuklik — powrót |

Okna: **Stal i pakiet** (stal A i B: gatunki, tablica okresowa, zawartość pierwiastka; liczba i grubość warstw, wymiary
pakietu, „Nowy pakiet”) i **Kęs i stanowisko** (stan kęsa na żywo i czynności stanowiska: zawór gazu i boraks przy
piecu; miejsce na kowadle — gładź albo róg, młot, obuch lub klin, cięcie i składanie, skręcanie przy kowadle; olej
lub woda przy zbiornikach; szlifierka taśmowa, ostrze w przyrządzie kątowym, ocena wyrobu, trawienie i piekarnik przy
stole). Pasek: pauza, tempo czasu ×1 / ×5 / ×20 (nagrzewanie i stygnięcie), dźwięk.

## Pliki

- `js/behaviors/forge/steel.js` — stal: skład, przemiany, płynięcie na gorąco, ciepło, hartowanie, odpuszczanie,
  zgorzelina, barwy nalotowe (bez Three.js — testy w node).
- `js/behaviors/forge/billet.js` — kęs: siatka materiału NX × NY × NZ (96 × 9 × 7), ciepło i struktura w kolumnach przez
  grubość, uderzenie młotem (na gładzi i na rogu), gięcie na rogu, cięcie i składanie, skręcanie, szlif (płaszczyzny
  w układzie przekroju: strony, boki, końce, skos ostrza), ocena wyrobu, trawienie, topnik.
- `js/render/forge/optics.js` — barwa żaru (prawo Plancka × funkcje CIE 1931) i barwy cienkiej warstwy (wzory Airy'ego).
- `js/render/forge/billet-mesh.js` — obraz kęsa: powierzchnia siatki wygładzona Catmull–Romem, żar, zgorzelina, szlif,
  wzór damastu, linie niezgrzanych styków, barwy nalotowe.
- `js/models/workshop/forge-tools.js` — kowadło, młotki, kleszcze, piec, zbiorniki, stół (doktor: `workshop/`).
- `js/labs/forge/forge.js` — scena, ręce, sterowanie, okna; `ForgeApi`.
- `ui/pages/forge.css`.

## Stal z tablicy

Osnowa — żelazo, dodatki w modelu: C, Mn, Si, Ni, Cr, Mo, V (te, które występują we wzorach). Zakresy: C do 1,5 %,
Mn i Si do 2 %, Ni do 5 %, Cr do 3 %, Mo do 1 %, V do 0,5 %. Gatunki: 1084, 15N20 (2 % Ni — jasna warstwa damastu),
1095, 1075, 80CrV2, 52100, 1018 (miękka).

W pakiecie dwóch stali **węgiel się wyrównuje** (dyfunduje w sekundy w temperaturze zgrzewania — Verhoeven i Clark
1998), więc temperatury przemian, opór i twardość liczone są ze składu średniego (ważonego grubością warstw). Nikiel,
mangan i chrom zostają w swoich warstwach — od nich zależy kontrast po trawieniu.

## Model i źródła

| Wielkość | Wzór | Źródło |
|---|---|---|
| Ac1, Ac3 | Ac1 = 723 − 10,7 Mn − 16,9 Ni + 29,1 Si + 16,9 Cr; Ac3 = 910 − 203 √C − 15,2 Ni + 44,7 Si + 104 V + 31,5 Mo | Andrews 1965 |
| Acm (C > 0,77 %) | linia ES Fe–Fe₃C: 727 °C przy 0,77 % → 1147 °C przy 2,11 % (prosta) | układ Fe–Fe₃C |
| Ms | 565 − 600 (1 − e^(−0,96 C)) − 31 Mn − 13 Si − 18 Ni − 10 Cr − 12 Mo | van Bohemen 2012 |
| martenzyt poniżej Ms | f = 1 − exp(−0,011 (Ms − T)) | Koistinen, Marburger 1959 |
| szybkość krytyczna (90 % M) | log Vc90 = 3,69 − 0,75 (2,7 C + 0,4 Si + Mn + 0,45 Ni + 0,8 Cr + Mo) °C/s | Ueno, Itoh 1988 |
| opór pod młotem | Shida: σ = 9,81·σf(C, T)·f(ε)·(ε̇/10)^m (oba obszary temperatur) | Shida 1969 (za Pietrzykiem i Lenardem) |
| twardość martenzytu | 20 + 60 √C HRC, pułap 66 HRC | Canale i in. 2008; 1084 po hartowaniu ok. 66 HRC |
| twardość perlitu | Maynier: HV = 42 + 223 C + 53 Si + 30 Mn + 12,6 Ni + 7 Cr + 19 Mo + (10 − 19 Si + 4 Ni + 8 Cr + 130 V) log v | Maynier i in. 1978 |
| HV ↔ HRC | tablica | ASTM E140 |
| odpuszczanie | P = T (C + log t), C = 19,5 (0,15–0,45 % C) … 15 (0,9–1,2 % C); krzywa 1 h dla 1084 | Hollomon, Jaffe 1945; TWI; tablica K. Cashena |
| ciepło właściwe, przewodność | wzory dla stali węglowej, emisyjność 0,7 | EN 1993-1-2 |
| chłodzenie w zbiorniku | h = 2 k H: olej H ≈ 0,3 in⁻¹ → 590 W/(m²K), woda H ≈ 1 → 1970 W/(m²K) | Grossmann; olej mineralny ok. 590 W/(m²K) |
| zgorzelina | (Δm)² = kp t, kp = 6,1 exp(−169 kJ·mol⁻¹/RT) g²·cm⁻⁴·s⁻¹ (powyżej 570 °C) | Païdassi (wartość jak cytowana w literaturze) |
| barwa żaru | L = 683·ε·∫B(λ, T) ȳ(λ) dλ, barwa z X, Y, Z → sRGB; emisyjność kierunkowa ε(θ) = 1 − R(θ) (Fresnel–Schlick, zgorzelina n ≈ 2,4 — szacunek) | prawo Plancka, CIE 1931 (przybliżenie Wymana i in. 2013) |
| barwy nalotowe | odbicie od żelaza (n 2,9, k 3,0) pod tlenkiem (n 2,6, k 0,15), wzory Airy'ego | Johnson i Christy 1974 (żelazo); Peet i Bhadeshia (interferencja) |

Uderzenie: pole przemieszczeń liczone w przegródkach przestrzeni (x × l, rozstaw jak węzły), nie w kolumnach siatki —
tak samo dla kęsa prostego, na krawędzi i skręconego. Energia ½ m v² trafia w pracę odkształcenia z wydajnością η = M/(m + M)·(1 − e²) (kowadło 50 kg, odbicie
e = 0,3). Kolumny pod obuchem ściskane są do położenia obucha, które dobiera bisekcja tak, żeby suma prac
Q·σ·V·ln(H₀/H₁) była równa ηE; Q = 1,15 (płaski stan odkształcenia) × (1 + μ·b/2H) (tarcie, model warstwowy, μ = 0,3).
Objętość zostaje: ściśnięta kolumna poszerza się w poprzek, a przekroje wydłużają się wzdłuż kęsa (sprawdzane
objętością siatki: zmiana poniżej 0,1 % na dziesiątki uderzeń).

Wygięcie z nierównego wydłużenia (właściciel, 2026-12-21): przekrój zostaje płaski (teoria belek z odkształceniem
własnym), więc wydłużenie a1·e, różne w poprzek kęsa, dzieli się na średnie (wydłużenie) i krzywiznę
κ = Σ A·ε·(l − l̄) / Σ A·(l − l̄)² (A — wysokość materiału w przegródce, l̄ — środek pola rzędu). Oś ugina się: v'' = −κ,
przekrój obraca się: Δx = −(l − l̄)·v'. Strona wydłużona bardziej staje się wypukła — kucie skosu przy krawędzi wygina
głownię w stronę grzbietu (łuk maczety z samego kucia ostrza), uderzenia z boku pręta wyginają go w bok. Test: 45 uderzeń
1 kg przy krawędzi głowni 40 × 5 mm (1100 °C) — łuk ok. 20°, promień ok. 57 cm; uderzenia środkiem — bez wygięcia.

Objętość kolumn liczona wprost z komórek siatki (sześcian na 6 czworościanów, po ćwierci do czterech kolumn) — dokładna
dla kęsa prostego, skręconego, zgiętego i złożonego. Środek przekroju to środek ciężkości jego pola (nie średnia węzłów).

Ciepło: kolumny przez grubość (liczba Biota ok. 0,1), przewodzenie między kolumnami, schemat niejawny rozwiązywany
gradientami sprzężonymi; piec — gaz i ściany w temperaturze pieca, powietrze — konwekcja i promieniowanie, kowadło —
styk spodu.

## Róg kowadła (właściciel, 2026-12-21)

Przy kowadle okno ma przełącznik **Gładź | Róg**. Na rogu kęs leży w poprzek rogu (kleszcze przy kowalu, kowal stoi krok
w lewo), suwak wybiera miejsce na rogu jego średnicą pod kęsem (16–52 mm). Róg w modelu kowadła: stożek od 8 mm
(czubek) do 76 mm (nasada), oś opada ku czubkowi.

- **Uderzenie nad rogiem** (obuch nad osią rogu, żółty pierścień) — wyciąganie. Spód kęsa dociskany jest do walca
  o promieniu rogu w tym miejscu (oś poprzecznie do kęsa). Kolumna pod obuchem: wierzch idzie do obucha, spód tam, gdzie
  róg — B′ = max(róg, wierzch − wysokość). Gdzie róg jest pod spodem, kolumna jest ściskana między obuchem a rogiem (praca
  jak na gładzi), gdzie róg opada — tylko dociskana w dół (owija się wokół rogu). Styk wzdłuż kęsa jest krótki, więc ta
  sama reguła krótszego wymiaru styku kieruje materiał wzdłuż kęsa: 10 uderzeń 1 kg w 1100 °C wydłużają kęs
  100 × 38 × 5 mm o 1,7 mm na rogu Ø 30 mm i o 1,0 mm na gładzi (test w node). Wymiar styku w czynniku tarcia — nie
  więcej niż promień rogu (szacunek).
- **Uderzenie obok rogu** (niebieski pierścień) — gięcie wokół rogu, przegub plastyczny (nośność graniczna przekroju
  prostokątnego): Mp = σ·b·h²/4, praca zgięcia W = Mp·Δθ, więc Δθ = ηE/Mp (η jak przy uderzeniu). σ ze Shidy
  w temperaturze przekroju na rogu, ε̇ ≈ v/2h. h — wymiar przekroju w płaszczyźnie gięcia, b — wzdłuż osi rogu, liczone
  w układzie przekroju (styczna, oś rogu), także dla kęsa już zgiętego. Kęs na płask zgina się w grubości (hak), na
  krawędzi (R) — w płaszczyźnie głowni (łuk maczety): Mp rośnie z kwadratem wysokości, więc na krawędzi gnie się dużo
  wolniej (1084, 1100 °C, 40 × 5 mm, 1 kg przy 5 m/s: na płask ok. 19°, na krawędzi ok. 3,5° na uderzenie).
- Zgięcie idzie przez łańcuch przekrojów (kolejność w materiale): przekroje za przegubem obracają się wokół środka
  przekroju przegubu (oś obojętna — długość i objętość zostają). Δθ rozkłada się na długość przegubu lp ≈ h (założenie),
  a krzywizna nie przekracza 1/ρ, ρ = R + h/2 (materiał leży wtedy na rogu, reszta zgięcia przechodzi dalej). Kolejne
  uderzenia w to samo miejsce zaginają mocniej; przesuwając kęs (W / S) między uderzeniami, kowal rozkłada łuk.
  40 uderzeń na krawędzi z przesuwem 4 mm: łuk 63°, promień grzbietu ok. 12 cm, odchyłka od gładkiej krzywej 0,004 mm.
- Gięcie na zimno (te same progi co przy kuciu) — pęknięcia; ciepło z pracy Mp·Δθ w strefie zgięcia.

## Szlifierka taśmowa i ostrze (właściciel, 2026-12-21)

Każdy szlif to płaszczyzna w układzie przekroju (u — w poprzek głowni, v — wysokość, kęs leży na płask); materiał po jej
drugiej stronie znika, przekroje są przebudowane. Nowa siatka przekroju zachowuje cały brzeg przyciętego wielokąta: jego
cztery boki stają się bokami siatki, węzły rozłożone po długości boku, ostre załamania (krawędź skosu, czubek) dostają
własny węzeł, środek — płat Coonsa. Płaszczyzny szlifu są więc odwzorowane dokładnie, a nieszlifowane ściany (ślady
młota) zostają. Szlif zdejmuje zgorzelinę i barwy nalotowe tylko na szlifowanych ścianach (każda ściana kęsa ma swój
znacznik szlifu — wzór damastu po trawieniu widać też na skosie i bokach).

- **Obie strony płasko do grubości** — jak dotąd (pas wokół mediany środków kolumn).
- **Jedna strona**: wierzch, spód (płaszczyzna równoległa do głowni, d od mediany poziomu ściany — szacunek: kęs dociśnięty
  całą głownią do podpory; grube miejsca szlifują się bardziej, wgłębienia mniej albo wcale), bok bliższy, bok dalszy
  (na kółku kontaktowym — płaszczyzna w każdym przekroju od jego krawędzi, więc szlif idzie po łuku profilu), sztych,
  koniec przy kleszczach (prostopadle do osi, przekroje rozłożone na nowo po długości).
- **Ostrze w przyrządzie kątowym** — kąty na stronę z listy: 10; 12,5; 15; 17,5; 20; 22,5; 25; 30° (od płaszczyzny
  środkowej głowni; kąt zawarty 2α), krawędź bliższa albo dalsza, obie strony albo jedna, grubość krawędzi te.
  W przekroju: wierzch v − vc ≤ te/2 + (uE − u)·tg α, spód vc − v ≤ te/2 + (uE − u)·tg α (uE — krawędź przekroju,
  vc — środek grubości). Wysokość skosu wynika z grubości: (g − te)/(2·tg α); gdy jest większa od szerokości — szlif płaski
  na całą szerokość. Test: skos 15° i 20° mierzony z siatki — 15,000° i 20,000°, te 0,500 mm.

## Ocena wyrobu (właściciel, 2026-12-21)

Przycisk przy stole. Pomiary z geometrii siatki (głownia leży na płask), progi — jawne założenia (norm tolerancji
dla ręcznie kutej głowni nie ma; progi w `forge.js`, `LIMITS_Q`):

| Co | Pomiar | Próg (założenie) |
|---|---|---|
| obrys w rzucie (pomysł właściciela, 2026-12-21: obrys broni, potem odstępstwa od prostych i łuków) | grzbiet i krawędź osobno. Ząbki: wcięcia w materiał względem linii wygładzonej (średnia ważona trójkątnie ±15 mm) głębsze niż 0,3 mm, co najmniej 3; głębokość — ubytek szerokości głowni względem największej w oknie ±15 mm. Bez ząbków — podział na proste i łuki: linia wygładzona ±15 mm, kierunek z cięciwy ±5 mm co 5 mm, łuk to ciąg o tym samym znaku krzywizny (promień poniżej 2 m), ciągi poniżej 20 mm dołączone do sąsiada, łuki poniżej 5° — proste. Każdy odcinek dopasowany: prosta (główna oś punktów) albo okrąg (metoda Kåsy); łuk o zmiennej krzywiźnie dzielony na kawałki ≥ 30 mm, dopóki odchyłka > 0,1 mm. Wynik: prosty, łuk, dwa łuki (w tę samą stronę albo esowato), kilka łuków, ząbki — z kątami, promieniami (średni i najmniejszy) i miejscem; okna po długości linii środkowej głowni | nierówności (odchyłka od prostych i łuków) 0,3 mm |
| boki proste | płaszczyzna dopasowana do środków przekrojów — największa odchyłka (wygięcie); skręt — rozrzut pochylenia przekroju wzdłuż głowni | 0,5 mm; 1° |
| miejscowe zagłębienia | na wierzchu i spodzie: powierzchnia kwadratowa dopasowana do sąsiadów w promieniu 8 mm, najgłębszy węzeł poniżej niej | 0,15 mm |
| kąt skosu | brzeg przekroju od czubka w obie strony, dopóki kierunek nie odchyli się o 2° (koniec skosu) — kąt każdej strony; rozrzut wzdłuż ostrza (bez 5 mm przy końcach) i różnica stron | 1°; 1° |
| grubość krawędzi | odstęp prostych obu stron skosu w miejscu czubka | do 1 mm, rozrzut 0,2 mm |
| pęknięcia, twardość | stan kolumn przy krawędzi (pęknięcia z kucia za zimno); twardość — informacja | pęknięcie < 0,3 |

Krawędź to cieńszy bok głowni. Skos jest uznany, gdy obie strony są pochylone o więcej niż 2° i krawędź jest cieńsza
niż 0,6 grubości głowni. Miejsce odchyłek — w mm od sztychu.

## Założenia (do sprawdzenia, gdy znajdą się pomiary)

- Przejście od perlitu do martenzytu: 10 % M przy Vc90/3, 90 % przy Vc90 (szerokość z wykresu CTPc stali
  eutektoidalnej u Callistera — 35 i 140 °C/s).
- Okno zgrzewania: od 250 do 50 °C pod solidusem, przepalenie powyżej solidusu − 50 °C (zgodne z praktyką: stal miękka
  1250–1300 °C, wysokowęglowa ok. 1100–1150 °C).
- Zgrzanie styków: pełne przy ok. 20 % zgniotu w oknie zgrzewania; bez boraksu 4 razy wolniej.
- Kucie za zimno: stal wysokowęglowa poniżej Ac1 − 50 °C (każda poniżej 600 °C) pęka; skręcanie poniżej 850 °C — pęka.
- Austenityzacja ze stałą czasową 3 s.
- Skręcanie: kęs w kleszczach i w imadle, każdy uchwyt trzyma 20 % długości (najwyżej 3 cm). Skręt ograniczony
  ścinaniem na powierzchni γ = r·dθ/dx ≤ 10 (rząd odkształceń do zerwania przy skręcaniu na gorąco — bez źródła) i ok. 30°
  między sąsiednimi przekrojami siatki; ciaśniejszy skręt jest zmniejszony do granicy (komunikat).
- Składanie: części dłuższe niż połowa wysokości stosu (krótszych nie da się równo ułożyć i zgrzać — najpierw wyciąganie).
  Części skręconego kęsa układane środkiem szerokości na części najniższej; przekrój skręcony najpierw przebudowany
  w pionowe kolumny (skrajne kolumny odsunięte od ostrych wierzchołków do 20 % największej wysokości), objętość po
  złożeniu i po przebudowie zachowana skalowaniem wysokości.
- Gięcie na rogu: długość przegubu plastycznego ≈ wysokość przekroju; najwyżej ok. 30° na uderzenie (resztę energii
  przejmuje ręka z kleszczami); styk kęsa z rogiem w cieple pominięty (linia).
- Prędkość obucha przy pełnym zamachu (0,5 m): młotek 1 kg — 5 m/s, 1,5 kg — 4,6 m/s, dwuręczny 3,6 kg — 6 m/s;
  mniejszy zamach — v ∝ √h. Obuch wypukły (promień 12 cm), klin zaokrąglony (4 mm); płynięcie pod klinem 85 %
  w poprzek klina.
- Współczynniki wymiany ciepła: piec 30 W/(m²K), powietrze 10, styk z kowadłem 500 (szacunki); piec dochodzi do
  temperatury z zaworu ze stałą 2 min, pełny zawór — 1350 °C.
- Barwy nalotowe: grubość tlenku po 10 min dobrana tak, żeby optyka dała kolejność barw z tablic kowalskich (200 °C
  słomkowa … 290 °C ciemnoniebieska … 360 °C szara) — dopasowanie do tablicy, nie do pomiaru grubości.
- Kontrast trawienia (FeCl₃): nikiel i chrom spowalniają trawienie (warstwa jasna), mangan i węgiel ciemnieją —
  współczynniki jakościowe; kontrast rośnie z czasem (ok. 10 min).

## Ograniczenia

- Brak bainitu: austenit przetrzymany między Ms a 500 °C (np. przerwane hartowanie) czeka i przechodzi w martenzyt
  dopiero poniżej Ms.
- Grubość kęsa nie ma własnego rozkładu temperatury (kolumna = jedna temperatura); hartowanie grubych przekrojów jest
  przez to łagodniejsze niż w rdzeniu i ostrzejsze niż na powierzchni.
- Skręcona siatka zostaje skręcona (dokładnie); szlif i składanie po skręceniu przebudowują przekroje — przy przebudowie
  całego przekroju skręconego objętość spada o kilka procent.
- Kęs nie pęka geometrycznie — pęknięcia i przepalenie są stanem (ostrzeżenia, iskry).
- Gięcie nie zmienia przekroju: włókna wewnętrzne skracają się, zewnętrzne wydłużają, ale przekrój nie pogrubia się od
  wewnątrz (przy ciasnym zgięciu na krawędzi w rzeczywistości krawędź wewnętrzna się spęcza).
- Uderzenie na kęsie już wygiętym przesuwa materiał wzdłuż osi x kęsa (wydłużenie), nie wzdłuż łuku — przy łagodnym łuku
  maczety różnica jest mała, przy haku wyraźna.
- Szlif i ocena zakładają głownię leżącą na płask: przy kęsie zgiętym w grubości (hak) przekroje są pochylone i kąt
  skosu wychodzi nierówny (ocena pokazuje wtedy też wygięcie).
- Na rogu kęs opiera się o najwyższy punkt stożka (obraz), a w obliczeniu uderzenia róg jest walcem o promieniu ze środka
  styku (pochylenie stożka pominięte).

## ForgeApi

`state()`, `go(stanowisko)`, `advance(s)`, `blowAt(x, l, zamach)`, `rotate()`, `place('face' | 'horn')`, `hornD(mm)`,
`slide(m)`, `stack(k)`, `twist(obroty)`, `grind(grubość)`, `grindFace('top' | 'bottom', m)`, `grindSide(±1, m)`,
`grindEnd(±1, m)`, `grindBevel({ side, angle, te, faces })`, `inspect()`, `etch(min)`, `flux()`, `temper(min)`, `dip(m)`, `depth(m)`, `set({...})`, `newBillet()`,
`pause(true)`, `frame(dt)`, `objects()`.
