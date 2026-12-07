# Laboratorium Strandbeest (`labs/strandbeest.html`)

Maszyna krocząca Theo Jansena w skali plażowej na lekko nierównym piasku, napędzana wiatrem. Ruch wynika z dynamiki
brył sztywnych — nic nie jest ustawiane kątem ani liczone z geometrii kroku.

## Pliki

- `js/models/mech/linkage/strandbeest.js` — dane modelu bez Three.js: noga Jansena (`JANSEN`, `legPose(θ)` — tylko do
  złożenia maszyny przed startem fizyki), `buildStrandbeest({ scale, ground })` → bryły (masa, tensor bezwładności,
  środek, rury, hitboksy), sworznie, łopaty wirników.
- `js/models/mech/linkage/strandbeest-mesh.js` — wygląd: rury PCV z tulejkami, stalowe sworznie i osie, gumowe stopy,
  łopaty z blachy aluminiowej, tarcze ze sklejki (MatKit); podgląd hitboksów.
- `js/behaviors/mech/rigid.js` — ogólny silnik brył sztywnych XPBD (Müller i in. 2020) bez Three.js: bryły, sworznie
  (dwa punkty styku na osi otworu), styk hitboksów (kule) z gruntem z tarciem statycznym i kinetycznym, opór w sworzniach.
- `js/behaviors/mech/strandbeest.js` — maszyna w świecie brył: wiatr na paskach łopat Savoniusa i na rurach.
- `js/labs/strandbeest/strandbeest.js` — strona: plaża, suwaki, kamera, odczyty, `StrandbeestApi`, `LabScene` (doktor).

## Maszyna

- Noga: 11 prętów o liczbach Jansena (cm, × 1,5): a = 38, b = 41,5, c = 39,3, d = 40,1, e = 55,8, f = 39,4, g = 36,7,
  h = 65,7, i = 49, j = 50, k = 61,9, l = 7,8, m = 15. Bryły nogi: j, k, trójkąt górny B–D–E, c, f, trójkąt dolny F–G–H
  ze stopą; sworznie w B, C, D, E, F, G. Warstwy od płaszczyzny czopu (`LAYER_Z`): j 0, k 36 mm, trójkąty 100 mm,
  c i f 136 mm — między k a trójkątami jest miejsce na ramię korby.
- 12 nóg: wał korbowy z 6 wykorbieniami (fazy co 60°), przy każdym para lustrzana (B po stronie −x i +x).
- Wał jak w silniku: czopy główne tylko między wykorbieniami, ramiona korby ±102,5 mm od środka wykorbienia, czop
  korbowy między nimi. W płaszczyznach prętów j i k nie ma wału — te pręty w swoim ruchu przechodzą przez oś A
  (przy ok. 65° i 303° obrotu), więc ciągły wał by je przecinał.
- Rama: dwie stalowe osie B (Ø 25 × 2) i ramy czołowe z PCV Ø 50 (rury kończą się na oprawach łożysk wału); między
  nogami i nad wałem nic — tam chodzą nogi. Osie B są czyste: najbliżej podchodzi pręt k (8,9 cm).
- Wirniki Savoniusa na obu końcach wału: Ø 1,24 m, szerokość 0,9 m, łopaty z blachy Al 0,8 mm, tarcze ze sklejki 6 mm.
- 74 bryły, 110 sworzni, masa ok. 77 kg; ślad stopy: krok 1,02 m, podnoszenie 0,37 m, ok. 40 % obrotu na ziemi —
  rama idzie ok. 2,5 m na obrót wału (fazy nóg się zachodzą).

## Fizyka

- Sworzeń = dwa punkty na osi, w których punkt jednej bryły musi pokrywać się z punktem drugiej — zostaje tylko obrót
  wokół osi sworznia. Punkty leżą w tulejkach łączonych brył (w ich warstwach; rama i wał — ±15 mm w tulejce nogi):
  punkty z dala od pręta dawały więzom długie ramię i rozkręcały lekkie pręty wokół własnej osi aż do rozsypania. Więzy rozwiązywane przed i po styku z gruntem (lekka stopa pchnięta przez
  grunt nie rozrywa nogi).
- Grunt: hitbox (kula) wchodzący w piasek jest wypychany wzdłuż normalnej; tarcie statyczne cofa przesunięcie punktu
  styku w podkroku, gdy siła styczna < μ·N; przy poślizgu tarcie kinetyczne 0,85·μ (impuls ≤ μk·N·h). Stopy: guma
  Ø 120 mm, μ = 0,7; pozostałe hitboksy μ = 0,4–0,6.
- Wiatr: każdy z 10 pasków łopaty dostaje parcie ½·ρ·Cd·A·|vn|·vn (vn — prędkość powietrza względem paska wzdłuż
  normalnej), Cd = 2,3 od strony wklęsłej i 1,2 od wypukłej; rury — opór walca w poprzek przepływu, Cd = 1,1.
  Zasłanianie łopat i rur przez siebie pominięte.
- 40 podkroków na klatkę (1/60 s): rozjazd sworzni średnio 0,2–0,5 mm, najwyżej kilka mm (przy przewracaniu ok. 2 cm).
- Moment żyroskopowy pominięty (przy kilku rad/s nieistotny, a liczony jawnie rozpędzał cienkie pręty); bezpiecznik
  prędkości (100 m/s, 200 rad/s) — `stats.clamped` liczy przycięcia (w poprawnym ruchu zero).

## Co wychodzi (płaski piasek i fale 6 cm)

| Wiatr | Wynik (60 s) |
|---|---|
| 3 m/s | wał prawie stoi (opór w sworzniach i tarcie) |
| 5 m/s | ok. 15 obr/min, 0,5 m/s |
| 8 m/s | ok. 31 obr/min, 1,1–1,2 m/s (65 m w minutę; na falach 15 cm — 55 m) |
| 12 m/s | ok. 48 obr/min, 2 m/s (131 m w minutę) |
| 16 m/s | przewraca się po kilku sekundach i sunie z wiatrem |
| 8 m/s od czoła | cofa się z wiatrem ok. 0,8 m/s |

Wirnik sam daje średnio ok. 6 N·m na wale w tę samą stronę przy każdym kierunku wiatru, ale na stopach to tylko
ok. 15 N siły pchającej, a parcie wiatru na maszynę przy 8 m/s — ok. 120 N; parcie przez stopy obraca wał. Dlatego
z wiatrem maszyna idzie, a pod wiatr się cofa.

## Dla AI i narzędzi

- `StrandbeestApi.wind(m/s, kierunek°)`, `rough(m)`, `reset()`, `pause(bool)`, `state()`, `run(sekundy)`,
  `view(target, dist, yaw, pitch)`.
- Doktor modeli: `python3 tools/doctor.py linkage/` (cała maszyna i noga), `python3 tools/doctor.py --scene labs/strandbeest.html`
  (złożenie: czy bryły nie wchodzą jedna w drugą). Sworzeń może wchodzić tylko w bryły swojego stawu, oś B — w trójkąty
  górne i pręty c, czop korbowy — w pręty j i k, oprawa łożyska — w wał (`userData.clashWith`); każde inne przecięcie
  doktor zgłasza. Sprawdzone też w ruchu (co 0,25 s przez 6 s marszu) — czysto.

## Do przeniesienia do GameLaboratory

Silnik `rigid.js` jest ogólny (bryły, sworznie, styk z gruntem) — w GameLaboratory jako zachowanie lądowe
(`js/behaviors/land/…`); model do `js/models/mech/linkage/`, laboratorium na wspólną scenę bazową.
