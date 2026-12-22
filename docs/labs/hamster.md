# Chomik

`labs/hamster.html` — dorosły chomik syryjski (*Mesocricetus auratus*). Właściciel, 2026-12-22: „zrób proszę chomika
z researchu, ale bez dorastania”. Dorastania nie ma: jest tylko dorosły osobnik.

## Obsługa

- **Śpi / Stoi / Węszy / Idzie / Biegnie**, suwak prędkości 0,1–3 km/h (działa w Idzie i Biegnie).
- **Normalna / Izo** — kamera z perspektywą, która skręca z chomikiem, albo rzut izometryczny (pochylenie 35,26°, bez
  perspektywy, stały kąt). Przeciąganie obraca, kółko przybliża.
- **Szkielet** — kreski kości i kropki stawów na wierzchu sierści: tułów żółty, lewe nogi niebieskie, prawe różowe. To kości
  animacji (szkielet modelu), a nie anatomia: kręgosłup ma kilka odcinków, a łopatki i palców w nim nie ma.
- Okno Chomik: umaszczenie, długość włosa, liczba warstw sierści (mniej = szybciej), numer osobnika, światło.
- Dla AI: `HamsterApi` — `act`, `set`, `state`, `cam`, `bones`, `view`, `advance`, `pause`, `frame`, `object`.

## Liczby ze źródeł

| Co | Źródło | W modelu |
|---|---|---|
| Długość od nosa do końca ogona 163–170 mm | [1] | ok. 161 mm przy skali 1, wzdłuż grzbietu; osobnik ±3 % |
| Ucho 21–22 mm, stopa tylna 18,5–19,3 mm | [1] | 20,5 i 18,7 mm (ucho częściowo w sierści) |
| Masa 110–140 g; inne zakresy 82–175 g | [2], [3] | z objętości bryły × 1050 kg/m³ — ok. 135 g |
| Ciało ciężkie, ogon krótki w sierści, oczy duże, uszy długie i zaokrąglone, przednie stopy krótkie i grube, tylne wydłużone, podeszwy nagie | [3] | kształt |
| Grzbiet rudawy, boki żółtawe, głowa bardziej ruda, u części osobników ciemna plamka między uszami, nasady włosów łupkowe, brzuch szarawy lub prawie biały, rudy pas w poprzek piersi | [3], [4] | strefy barw |
| Czarne pręgi na policzkach i białe półksiężyce (umaszczenie złote) | [5] | strefy barw |
| Oddech 74 / min (33–127) | [6] | stoi 74, biegnie do 127, śpi 33 |
| Prędkość w krótkim biegu ok. 3 km/h, 10–12 km na dobę w kole | [7], [8] | górna granica suwaka 0,83 m/s |

## Chód

Pomiarów kroku chomika nie znaleziono. Użyte są pomiary myszy na bieżni [9]: krok 4,7 → 9,7 cm między 0,2 a 0,85 m/s,
wymach 124 → 71 ms między 3 a 8,4 krokami na sekundę. Na chomika przelicza je podobieństwo dynamiczne: λ = (masa /
30 g)^⅓ ≈ 1,65, długości × λ, prędkości i czasy × √λ. Częstość = prędkość / krok, udział podparcia = 1 − wymach × częstość.
Wolno: cztery takty (lewa tylna, lewa przednia, prawa tylna, prawa przednia); szybciej: kłus. Galopu nie ma — z równania
Heglunda i Taylora [10] chomik o masie 135 g przechodzi w galop przy ok. 1,0 m/s, czyli powyżej zakresu suwaka.

Stopa w podparciu ma stałe miejsce na ziemi, także na łuku; nogi dochodzą do stóp kinematyką odwrotną. Pomiar w scenie:
średni poślizg poduszek 3–6 % prędkości, największy w chwili stawiania i odrywania stopy.

## Sierść

Dane gatunku: `js/models/life/creatures/hamster.js`, zwierzę składa z nich MammalKit (`js/models/life/mammalkit.js`).

Warstwy (domyślnie 24) to kopie bryły na tym samym szkielecie, odsunięte wzdłuż skóry i z włosem. Włos ma stałe miejsce
na skórze w spoczynku, więc rusza się razem z ciałem. Nasada jest łupkowa, wyżej barwa strefy, na grzbiecie część włosów
ma ciemny koniec. Z daleka włosy są rysowane grubsze (co najmniej ok. 3 piksele na komórkę), żeby obraz nie migotał.

## Założenia (bez źródła)

- długość włosa 10 mm na tułowiu, krótsza na głowie i łapach; połowa włosa odstaje, reszta się kładzie;
- długości kości, wielkość oka (7,6 mm kula, częściowo schowana), wąsy 5 × 5 na stronę, 7–32 mm, ruch ok. 8 razy na sekundę;
- gęstość ciała 1050 kg/m³; oddech we śnie na dolnej granicy zakresu; 4 palce z przodu i 5 z tyłu;
- dokładne odcienie barw (źródła podają je słowami);
- chomik chodzi po okręgu o promieniu 45 cm.

## Źródła

1. Pomiary ciała chomików laboratoryjnych i pochodzących z dziczy, *Laboratory Animals* 2002, doi 10.1258/002367702320389125
2. MSD Veterinary Manual — Hamsters
3. *Mesocricetus auratus*, opis gatunku, doi 10.5281/zenodo.6706450
4. Genetic studies of the Syrian hamster I, *Journal of Genetics* 56 (opis sierści; dostępny był tylko fragment)
5. Hepper — Types of Syrian hamster (źródło popularne)
6. Rozdział o biologii i chorobach chomików, *Laboratory Animal Medicine*, PMC7158296
7. The Vet Desk — How fast can a hamster run (omówienie badania; źródło popularne)
8. Wheel-running activity in hamsters post myocardial infarction, PMC1769401 (grupa kontrolna 11,5 ± 1,5 km na dobę)
9. Herbin i in. 2006, *C. R. Palevol* 5 (mysz SWISS-OF1)
10. Heglund, Taylor 1988, *J. Exp. Biol.* 138: 301–318 (przejście kłus → galop: 1,54 · M^0,216 m/s)
