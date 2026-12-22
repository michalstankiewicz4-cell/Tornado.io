# Rakieta modelarska

`labs/rocket.html` — rakieta z części w hangarze i lot w ziemskiej atmosferze. Właściciel, 2026-12-22: „budowanie rakiet z części
w ziemskiej atmosferze, prawdziwa fizyka, realistyczne efekty, rozszerzalność termiczna i inne, model zniszczeń, wytrzymałości
i deformacji”, a potem „zacznijmy od modelarskiej i dalej w/g propozycji”: gotowe części z suwakami, hangar, start z kamerą lecącą za
rakietą.

| Plik | Co robi |
|---|---|
| `js/behaviors/rocket/parts.js` | materiały, silniki, projekt (`normalize`), wymiary i masy (`geometry`, `massOf`) |
| `js/behaviors/rocket/aero.js` | powietrze, środek parcia, opór, prędkość trzepotania |
| `js/behaviors/rocket/flight.js` | lot brył w 3D, wytrzymałość, ciepło, wyrzut, spadochron, ziemia (`createFlight`, `forecast`); bez Three.js |
| `js/models/rocket/rocket-mesh.js`, `site.js` | części, czasza; hangar, wyrzutnia, pola |
| `js/render/rocket/plume.js` | płomień, dym, iskry |
| `js/labs/rocket/rocket.js` | strona, kamera, okna, dźwięk (`rocketmotor` w SfxKit) |

## Obsługa

- **Hangar:** okno Rakieta ma zakładki Głowica, Korpus, Stateczniki, Silnik, Spadochron, Warunki. **Rozłóż** pokazuje części osobno. CG — środek
  masy, CP — środek parcia. Prognoza to ten sam lot bez porywów, liczony do szczytu.
- **Na wyrzutnię**, potem **Odpal** albo Spacja. Po locie **Od nowa** stawia tę samą rakietę. Tempo ⅒× – 4×.
- **Kamera** (na pasku): za rakietą; z ziemi — widz 9,4 m od wyrzutni, obraca się i przybliża obiektywem; z boku — leci obok, widać smugę
  dymu; pokładowa — przy korpusie między statecznikami, patrzy w dół. Kamera pokładowa nie ma masy ani oporu.
- **Naprężenia:** niebieski 0, czerwony 100% wytrzymałości. **Temperatura:** 0–120 °C. **Ugięcie ×20** powiększa tylko obraz.
- Dla AI: `RocketApi` — `set`, `mode`, `launch`, `advance`, `frame`, `pause`, `view`, `cam`, `explode`, `state`, `forecast`, `sim`.

## Co liczy

- **Ciąg i masa.** Krzywa ciągu, paliwo ubywa razem z impulsem, środek masy się przesuwa.
- **Siły powietrza** działają osobno na głowicę, pięć pasków korpusu i każdy statecznik, w miejscu i z prędkością tego miejsca. Tłumienie,
  obrót pod wiatr i koziołkowanie po utracie statecznika wynikają z tego same. Małe kąty według Barrowmana, przy dużych statecznik działa jak
  płytka. Prowadnica trzyma rakietę, dopóki przelotka z niej nie zejdzie.
- **Opór** (dokumentacja OpenRocket [2]): tarcie `Cf = 1/(1,5 ln Re − 5,6)²` z ograniczeniem chropowatością, opór denny `0,12 + 0,13 M²`,
  krawędzie stateczników, przelotka.
- **Powietrze:** temperatura i ciśnienie maleją z wysokością (atmosfera wzorcowa od ustawionych wartości przy ziemi); wiatr rośnie z wysokością,
  porywy mają pamięć.
- **Korpus:** ściskanie i zginanie w 24 przekrojach z sił i bezwładności; granica to zgniecenie papieru albo miejscowe wyboczenie ścianki
  (`0,6 γ E t/R`, γ z NASA SP-8007). Po przekroczeniu korpus pęka w tym miejscu na dwie osobne bryły.
- **Stateczniki:** zginanie u nasady, wytrzymałość spoiny i **trzepotanie** — prędkość graniczna ze wzoru NACA TN 4197 [3]. Powyżej niej drgania
  skrętne rosną wykładniczo, aż statecznik się urwie.
- **Ciepło:** ścianka silnika w ośmiu warstwach, rura silnika, korpus, głowica i stateczniki; nagrzewanie słońcem zależy od jasności farby,
  chłodzenie od prędkości.
- **Rozszerzalność:** długość korpusu i **luz głowicy**. Polistyren rozszerza się ok. 8 razy mocniej niż papier, więc w upale ciasna głowica
  może się zaklinować, a na mrozie poluzować.
- **Głowica** zsuwa się, gdy po wypaleniu silnika korpus hamuje mocniej niż ona, a tarcie jest za małe. Zaklinowana wymaga większego
  ciśnienia, niż daje ładunek.
- **Spadochron:** osobna masa na linkach, otwiera się na drodze ok. sześciu średnic, może pęknąć; bez waty folia się topi.
- **Ziemia:** siła uderzenia ze sztywności murawy. Korpus gniecie się w fałdy (średnia siła zgniatania według Alexandra), stateczniki łamią
  się zależnie od tego, jak uderzą.

## Liczby ze źródeł

| Co | Źródło |
|---|---|
| A8: cała krzywa; B6, C6, D12, E12: impuls, szczyt, czas, masa paliwa i całkowita | [1] |
| Opór, chropowatość, środek parcia | [2] |
| Wzór na trzepotanie | [3] |
| Papier: E 2–4 GPa (przyjęte 3), zgniecenie ok. 1200 psi (8,3 MPa); gęstość z masy i wymiarów rury BT-50 | [4], [5] |
| Balsa: E 3,0 GPa, G 0,23 GPa, 14 / 7 MPa, 6,5 µm/(m·K), 1700 J/(kg·K) | [6] |
| Ścianka silnika najwyżej 200 °C (norma NFPA 1125); model: ok. 110–135 °C, kilkadziesiąt sekund po starcie | [7] |
| Czasza płaska: współczynnik oporu 0,75–0,92 (przyjęte 0,8) | [8] |

## Sprawdzenie

- Całki krzywych: A8 2,32, B6 4,33, C6 8,82, D12 16,84, E12 27,06 N·s — różnica od certyfikatu do 1%.
- Pomiar z pracy Niskanena [2]: rakieta 56 cm, ⌀29 mm. Masy nie podano, więc dobrałem ją do lotu na C6 (151,5 m; wyszło 118 g). Dla tej masy
  lot na silniku klasy B daje **53 m, a zmierzono 64 m** (OpenRocket 74 m, RockSim 79 m). To za mało danych, żeby uznać model za
  potwierdzony: nieznana masa, przyjęte stateczniki i trochę inny silnik.
- Doktor modeli (2026-12-22): 10 modeli `rocket/`, 0 błędów, 0 ostrzeżeń (`docs/tools/doctor.md`).

## Założenia (bez źródła)

- **Krzywe B6, C6, D12, E12:** plików nie dało się pobrać. Kształt odtworzony ze znanego przebiegu (szczyt i równy ciąg) i sprawdzony
  z liczbami z [1]. Masa całkowita B6 (19,5 g) przyjęta.
- Sklejka, polistyren, G10 i część danych papieru (rozszerzalność, ścinanie, mięknięcie): typowe wartości, bez sprawdzonego źródła.
- Szybkość narastania trzepotania, wytrzymałość spoiny i folii, siła zrywająca gumę, sztywność murawy.
- Ładunek wyrzucający jako stała praca gazu zależna od średnicy silnika; tarcie głowicy; temperatura gazów przy ściance.
- Profil i porywy wiatru, pochłanianie słońca z jasności farby, kształt i trwałość dymu.
- Nie ma: awarii silnika, zawilgocenia papieru, kierowania lotem. Drzewa i hangar są tylko tłem, rakieta o nie nie uderza.

## Źródła

1. thrustcurve.org — Estes A8, C6, D12, E12; tinycomputers.io (tabela B6)
2. Niskanen, *OpenRocket technical documentation* 13.05 (2013), rozdz. 3 i 6
3. NACA TN 4197 (przez kalkulator altimetercloud.com i Apogee Newsletter 291)
4. altimetercloud.com — sztywność rur; rocketryforum.com — zgniatanie tektury (źródła hobbystyczne)
5. apogeerockets.com, ninfinger.org — wymiary i masy rur Estes
6. makeitfrom.com — balsa
7. NFPA 1125 (materiały z 2019 r.)
8. instructables.com, rocketryforum.com — czasze płaskie (źródła hobbystyczne); NASA Glenn podaje dla spadochronu 1,75
