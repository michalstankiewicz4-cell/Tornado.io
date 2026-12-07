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
  ze stopą; sworznie w B, C, D, E, F, G. Części leżą w warstwach co 36 mm (rura Ø 32 + podkładka).
- 12 nóg: wał korbowy z 6 wykorbieniami (fazy co 60°), przy każdym para lustrzana (B po stronie −x i +x).
- Rama: dwie stalowe osie B (Ø 25 × 2) i ramy czołowe z PCV Ø 50 z oprawami łożysk wału; nad wałem nic — tam chodzą nogi.
- Wirniki Savoniusa na obu końcach wału: Ø 1,24 m, szerokość 0,9 m, łopaty z blachy Al 0,8 mm, tarcze ze sklejki 6 mm.
- 74 bryły, 110 sworzni, masa ok. 77 kg; ślad stopy: krok 1,02 m, podnoszenie 0,37 m, ok. 40 % obrotu na ziemi —
  rama idzie ok. 2,5 m na obrót wału (fazy nóg się zachodzą).

## Fizyka

- Sworzeń = dwa punkty na osi tulei (±4,5 cm), w których punkt jednej bryły musi pokrywać się z punktem drugiej —
  zostaje tylko obrót wokół osi sworznia. Więzy rozwiązywane przed i po styku z gruntem (lekka stopa pchnięta przez
  grunt nie rozrywa nogi).
- Grunt: hitbox (kula) wchodzący w piasek jest wypychany wzdłuż normalnej; tarcie statyczne cofa przesunięcie punktu
  styku w podkroku, gdy siła styczna < μ·N; przy poślizgu tarcie kinetyczne 0,85·μ (impuls ≤ μk·N·h). Stopy: guma
  Ø 120 mm, μ = 0,7; pozostałe hitboksy μ = 0,4–0,6.
- Wiatr: każdy z 10 pasków łopaty dostaje parcie ½·ρ·Cd·A·|vn|·vn (vn — prędkość powietrza względem paska wzdłuż
  normalnej), Cd = 2,3 od strony wklęsłej i 1,2 od wypukłej; rury — opór walca w poprzek przepływu, Cd = 1,1.
  Zasłanianie łopat i rur przez siebie pominięte.
- 40 podkroków na klatkę (1/60 s): rozjazd sworzni po kroku średnio ok. 0,3 mm, w chwilach uderzenia stopy do kilku mm.
- Moment żyroskopowy pominięty (przy kilku rad/s nieistotny, a liczony jawnie rozpędzał cienkie pręty); bezpiecznik
  prędkości (100 m/s, 200 rad/s) — `stats.clamped` liczy przycięcia (w poprawnym ruchu zero).

## Co wychodzi (płaski piasek i fale 6 cm)

| Wiatr | Wynik |
|---|---|
| 3 m/s | wał prawie stoi (opór w sworzniach i tarcie) |
| 5 m/s | ok. 15 obr/min, 0,5 m/s |
| 8 m/s | ok. 31 obr/min, 1,2 m/s |
| 12 m/s | ok. 41 obr/min, 2,5 m/s; na falach po kilkunastu sekundach może się przewrócić |
| 16 m/s | przewraca się |
| 8 m/s od czoła | cofa się z wiatrem ok. 0,9 m/s |

Wirnik sam daje średnio ok. 6 N·m na wale w tę samą stronę przy każdym kierunku wiatru, ale na stopach to tylko
ok. 15 N siły pchającej, a parcie wiatru na maszynę przy 8 m/s — ok. 120 N; parcie przez stopy obraca wał. Dlatego
z wiatrem maszyna idzie, a pod wiatr się cofa.

## Dla AI i narzędzi

- `StrandbeestApi.wind(m/s, kierunek°)`, `rough(m)`, `reset()`, `pause(bool)`, `state()`, `run(sekundy)`,
  `view(target, dist, yaw, pitch)`.
- Doktor modeli: `python3 tools/doctor.py linkage/` (cała maszyna i noga), `python3 tools/doctor.py --scene labs/strandbeest.html`
  (złożenie: czy bryły nie wchodzą jedna w drugą). Sworznie, osie B, czopy, oprawy i tarcze — `doctorOk = 'clash'`.

## Do przeniesienia do GameLaboratory

Silnik `rigid.js` jest ogólny (bryły, sworznie, styk z gruntem) — w GameLaboratory jako zachowanie lądowe
(`js/behaviors/land/…`); model do `js/models/mech/linkage/`, laboratorium na wspólną scenę bazową.
