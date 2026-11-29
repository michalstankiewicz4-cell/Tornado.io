# Laboratorium chemiczne

`labs/chemistry.html`, skrypt `js/labs/chemistry/chemistry.js`. Stół laboratoryjny ze szkłem, odczynniki na półkach,
palnik Bunsena. Naczynia przelewają, mieszają, grzeją; to, co się dzieje w roztworze, wynika z modelu chemii,
a obraz — z jego stanu.

## Części

| Część | Plik | Co robi |
| --- | --- | --- |
| Szkło (ChemKit) | `js/models/chem/glassware.js` | zlewki 100/250/600 ml z dzióbkiem, kolby stożkowe 250/500 ml, cylinder miarowy 100 ml na stopce, probówka, butelki, wkraplacz, słoik; podziałka z emalii na wysokości z objętości wnętrza, etykiety z piktogramami |
| Palnik | `js/models/chem/burner.js` | palnik Bunsena (podstawa, rura, pierścień powietrza), płomień z shadera (niebieski ze stożkiem wewnętrznym albo świecący żółty, barwienie w próbie płomieniowej), trójnóg, siatka z ceramicznym środkiem, który się żarzy |
| Stół | `js/models/chem/bench.js` | blat, szafki, nadstawka z półkami, zawór gazowy, podłoga, ściana |
| Chemia | `js/behaviors/chem/chem.js` | jony w molach, pH z bilansu ładunków, osady z iloczynów rozpuszczalności, reakcje, ciepło, wrzenie, mieszanie stref, barwa z prawa Lamberta–Beera |
| Ciecz | `js/render/chem/liquid.js` | bryła cieczy przecięta poziomą płaszczyzną (przy przechyleniu), menisk, materiał z załamaniem i pochłanianiem, smugi świeżego roztworu, bąble, zawiesina, osad, piana w naczyniu, wstążka Mg, proszek |
| Efekty | `js/render/chem/effects.js` | piana wypływająca z szyjki (łańcuch kulek z dynamiką), para, krople i proszek |

## Sprzęt

| Część | Plik | Co robi |
| --- | --- | --- |
| Statyw i uchwyty | `js/models/chem/stand.js` | podstawa, pręt, łącznik krzyżowy, łapa uniwersalna, łapa do biuret, pierścień z siatką |
| Przyrządy | `js/models/chem/instruments.js` | termometr (słupek z odczytu), kurek i wylot biurety, korki gumowe, rurka odprowadzająca, szpatułka, mieszadło magnetyczne z grzaniem i mieszadełko |
| Destylacja i drobny sprzęt | `js/models/chem/distill.js` | podstawka korkowa, nasadka i chłodnica Liebiga (destylacja, chłodnica zwrotna), sączek, łuczywko |
| Układy | `js/labs/chemistry/rigs.js` | trzymanie naczyń w uchwytach, termometry w naczyniach, ciśnienie pod korkiem i wystrzał, gaz przez rurkę do drugiego naczynia, wypływ z biurety (krople/struga), odczyty |

Własny układ: Sprzęt → statyw (sam pręt, z łapą, z pierścieniem, z biuretą); w oknie Statyw dodaje się uchwyty,
ustawia ich wysokość na pręcie i obrót, wybiera, co trzymają. Naczynie przeciągnięte nad wolny uchwyt zostaje
chwycone, przeciągnięte z uchwytu — odstawione na stół. Grzanie wynika z położenia dna nad płomieniem (trójnóg,
pierścień albo naczynie w łapie).

Kolba okrągłodenna stoi na podstawce korkowej albo w łapie statywu (np. na siatce nad palnikiem). W oknie Naczynie
wybiera się chłodnicę: destylacja do wybranego odbieralnika („Podstaw odbieralnik pod chłodnicę”) albo zwrotna;
woda chłodząca odkręcana osobno. Lejek z sączkiem wstawia się w pierścień statywu albo przeciąga nad naczynie
(wolny leży na boku). Łuczywko — okno Palnik: zapal, zdmuchnij, włóż do naczynia; wynik zależy od gazu nad cieczą.

Mieszadło magnetyczne z grzaniem: naczynie przeciągnięte na płytę stoi na niej; obroty mieszają roztwór (lej na
powierzchni), płyta grzeje do zadanej temperatury (ciepło przez dno z różnicy temperatur). Szpatułka nabiera proszki
ze słoika i miesza ręcznie.

Stół (naczynia z zawartością, statywy, termometry, korki, palnik) zapisuje się w przeglądarce co kilka sekund
i odtwarza przy następnym otwarciu; „Przygotuj” i „Wyczyść stół” zastępują zapis.

## Chemia

- **pH**: bilans ładunków mocnych jonów (Na⁺, K⁺, Cl⁻, NO₃⁻, SO₄²⁻, …) oraz słabych układów: kwasu octowego
  (Ka = 1,75·10⁻⁵) i węglanowego (K₁, K₂); iloczyn jonowy wody zależy od temperatury. H⁺ i OH⁻ nie są liczone osobno.
- **Osady**: AgCl, AgI, PbI₂ (rozpuszczalność rośnie z temperaturą — „złoty deszcz”), PbCl₂, Cu(OH)₂, Mg(OH)₂,
  Fe(OH)₃, Pb(OH)₂, Ag₂O. Przesycenie strąca, niedosycenie rozpuszcza; zawiesina opada, mieszanie i bąble ją podnoszą.
- **Katalizatory H₂O₂**: MnO₂ (na powierzchni ziaren), katalaza z drożdży (Michaelis–Menten, optimum 37 °C,
  denaturacja powyżej ok. 55 °C).
- **Woda wapienna**: CaCO₃ z iloczynu rozpuszczalności (CO₃²⁻ z układu węglanowego); nadmiar CO₂ zakwasza i rozpuszcza osad.
- **Reakcje**: rozkład H₂O₂ z jodkiem (k(T) z Arrheniusa, −98,2 kJ/mol — sama się przyspiesza), Mg + 2 H⁺
  (powierzchnia wstążki), soda z kwasem (CO₂ z przesycenia), Cu(OH)₂ → CuO na gorąco, CuO w kwasie,
  Fe³⁺ + SCN⁻ ⇄ [Fe(SCN)]²⁺ (K = 138), zobojętnianie (55,8 kJ/mol z ubytku wolnych protonów i OH⁻).
- **Ciepło**: palnik (do 1,5 kW, do naczynia trafia 18–45 % zależnie od powietrza), straty do otoczenia, parowanie,
  wrzenie w 100 °C.
- **Mieszanie**: świeżo wlana porcja to osobna strefa, wymieniająca się z resztą (szybciej przy mieszaniu i bąblach);
  reakcje biegną w każdej strefie — osad rodzi się tam, gdzie spotkały się roztwory.
- **Barwa**: ε w trzech pasmach (R, G, B), droga światła = średnica naczynia; wskaźniki: fenoloftaleina (pKa 9,4),
  wskaźnik uniwersalny (barwa z pH).

## Przelewanie

Źródło unosi się nad cel i obraca wokół dzióbka. Wydatek z przelewu przez krawędź Q = Cd·⅔·b·√(2g)·h^1,5
(h — wysokość lustra nad dzióbkiem); przechylenie rośnie, póki wydatek jest mniejszy niż ok. 25 ml/s. Struga
(LiquidKit) leci po torze balistycznym do otworu celu.

## Pokazy

Pasta do zębów dla słonia (scena startowa), wulkan z sody i octu, złoty deszcz, wodorotlenek i tlenek miedzi,
krew z żelaza i tiocyjanianu, miareczkowanie z fenoloftaleiną, magnez w kwasie solnym, chlorek srebra,
tęcza wskaźnika uniwersalnego, drożdże i woda utleniona, korek wystrzeli (MnO₂), CO₂ w wodzie wapiennej,
miareczkowanie z biuretą, destylacja barwnego roztworu, sączenie osadu, łuczywko (tlen, wodór, CO₂).

## API

`ChemApi`: `demo(id)`, `step(i)`, `add(glassId, x, z)`, `list()`, `select(id)`, `reagent(id, klucz, ilość)`,
`fill(id, klucz, ml)` (bez animacji), `pour(z, do, ml)`, `heat(id, on)`, `burner({ on, gas, air })`,
`flameTest(sól)`, `stir(id)`, `speed(x)`, `busy()`, `wait(sekundy)`, `state(id)`, `view(target, dist, yaw, pitch)`,
`stand(x, z, [{ kind, h, yaw }])`, `burette(x, z)`, `hold(stand, i, id)`, `att(stand, i, { h, yaw })`, `thermo(id)`,
`reading(id)` (termometr, biureta, ciśnienie), `stopper(id, 'plug' | 'tube' | null, do)`, `tap(id, otwarcie)`, `save()`, `clear()`, `stirrer(x, z, obroty, grzanie)`, `setStirrer(id, { speed, heat })`, `stirTop(id)`, `place(id, x, y, z)`, `condenser(id, 'distill' | 'reflux' | null, do)`, `receiver(id)`,
`funnelIn(lejek, naczynie)`, `splint('light' | 'blow' | 'test', id)`, `head(id)`, `info(id)`.

## Do zrobienia (propozycje)

- Wskaźnik z czerwonej kapusty, reakcja zegarowa z jodem.
- Rozdzielacz (ekstrakcja dwóch cieczy), etanol i destylacja frakcyjna.
