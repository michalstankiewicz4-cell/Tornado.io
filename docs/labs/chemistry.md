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

## Chemia

- **pH**: bilans ładunków mocnych jonów (Na⁺, K⁺, Cl⁻, NO₃⁻, SO₄²⁻, …) oraz słabych układów: kwasu octowego
  (Ka = 1,75·10⁻⁵) i węglanowego (K₁, K₂); iloczyn jonowy wody zależy od temperatury. H⁺ i OH⁻ nie są liczone osobno.
- **Osady**: AgCl, AgI, PbI₂ (rozpuszczalność rośnie z temperaturą — „złoty deszcz”), PbCl₂, Cu(OH)₂, Mg(OH)₂,
  Fe(OH)₃, Pb(OH)₂, Ag₂O. Przesycenie strąca, niedosycenie rozpuszcza; zawiesina opada, mieszanie i bąble ją podnoszą.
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
tęcza wskaźnika uniwersalnego.

## API

`ChemApi`: `demo(id)`, `step(i)`, `add(glassId, x, z)`, `list()`, `select(id)`, `reagent(id, klucz, ilość)`,
`fill(id, klucz, ml)` (bez animacji), `pour(z, do, ml)`, `heat(id, on)`, `burner({ on, gas, air })`,
`flameTest(sól)`, `stir(id)`, `speed(x)`, `busy()`, `wait(sekundy)`, `state(id)`, `view(target, dist, yaw, pitch)`.

## Do zrobienia (propozycje)

- Termometr i biureta jako przedmioty, statyw z łapą, kolba okrągłodenna.
- Inne katalizatory (MnO₂, drożdże), wskaźnik z czerwonej kapusty, reakcja zegarowa z jodem.
- Zapis zawartości naczyń.
