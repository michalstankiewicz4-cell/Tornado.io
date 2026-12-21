# Kuźnia (`labs/forge.html`)

Z widoku pierwszej osoby w kuźni: piec gazowy, kowadło na pniu, młot i kleszcze, zbiorniki z olejem i wodą, stół ze
szlifierką, piekarnikiem i kuwetą do trawienia. Stal składa się z pierwiastków z tablicy okresowej; z jej składu
wynikają temperatury przemian, opór pod młotem, okno zgrzewania i twardość po hartowaniu. Damast powstaje jak
w prawdziwej kuźni: pakiet warstw, zgrzewanie z boraksem, cięcie i składanie, skręcanie, szlif i trawienie.

## Sterowanie (właściciel, 2026-12-21)

| Co | Jak |
|---|---|
| celowanie młotem | myszka — pierścień (obuch) albo pasek (klin) pokazuje miejsce uderzenia; czerwony — poza kowadłem |
| uderzenie | lewy albo prawy przycisk myszy, Spacja (z wysokości zamachu) |
| góra / dół | W / S: przy kowadle — wysokość zamachu (prędkość obucha), w piecu — W wsuwa, S wysuwa, przy zbiorniku — W wynurza, S zanurza |
| stanowiska | A / D: obrót o ćwierć w lewo / w prawo, w kółko (kowadło, hartowanie, stół, piec) |
| obrót kęsa o 90° | R (kucie na krawędzi) |
| przybliżenie | kółko myszy |
| przesuw kęsa | Shift + kółko |
| rozglądanie | środkowy przycisk (kółko) i przeciągnięcie, dwuklik — powrót |

Okna: **Stal i pakiet** (stal A i B: gatunki, tablica okresowa, zawartość pierwiastka; liczba i grubość warstw, wymiary
pakietu, „Nowy pakiet”) i **Kęs i stanowisko** (stan kęsa na żywo i czynności stanowiska: zawór gazu i boraks przy
piecu; młot, obuch lub klin, cięcie i składanie, skręcanie przy kowadle; olej lub woda przy zbiornikach; szlif,
trawienie i piekarnik przy stole). Pasek: pauza, tempo czasu ×1 / ×5 / ×20 (nagrzewanie i stygnięcie), dźwięk.

## Pliki

- `js/behaviors/forge/steel.js` — stal: skład, przemiany, płynięcie na gorąco, ciepło, hartowanie, odpuszczanie,
  zgorzelina, barwy nalotowe (bez Three.js — testy w node).
- `js/behaviors/forge/billet.js` — kęs: siatka materiału NX × NY × NZ (96 × 9 × 7), ciepło i struktura w kolumnach przez
  grubość, uderzenie młotem, cięcie i składanie, skręcanie, szlif, trawienie, topnik.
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

Ciepło: kolumny przez grubość (liczba Biota ok. 0,1), przewodzenie między kolumnami, schemat niejawny rozwiązywany
gradientami sprzężonymi; piec — gaz i ściany w temperaturze pieca, powietrze — konwekcja i promieniowanie, kowadło —
styk spodu.

## Założenia (do sprawdzenia, gdy znajdą się pomiary)

- Przejście od perlitu do martenzytu: 10 % M przy Vc90/3, 90 % przy Vc90 (szerokość z wykresu CTPc stali
  eutektoidalnej u Callistera — 35 i 140 °C/s).
- Okno zgrzewania: od 250 do 50 °C pod solidusem, przepalenie powyżej solidusu − 50 °C (zgodne z praktyką: stal miękka
  1250–1300 °C, wysokowęglowa ok. 1100–1150 °C).
- Zgrzanie styków: pełne przy ok. 20 % zgniotu w oknie zgrzewania; bez boraksu 4 razy wolniej.
- Kucie za zimno: stal wysokowęglowa poniżej Ac1 − 50 °C (każda poniżej 600 °C) pęka; skręcanie poniżej 850 °C — pęka.
- Austenityzacja ze stałą czasową 3 s.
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

## ForgeApi

`state()`, `go(stanowisko)`, `advance(s)`, `blowAt(x, l, zamach)`, `rotate()`, `stack(k)`, `twist(obroty)`,
`grind(grubość)`, `etch(min)`, `flux()`, `temper(min)`, `dip(m)`, `depth(m)`, `set({...})`, `newBillet()`,
`pause(true)`, `frame(dt)`, `objects()`.
