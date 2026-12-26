# Poprawki z GameLaboratory (dla Claude pracującego nad Tornado.io)

Kod laboratoriów Tornado.io jest kopiowany do GameLaboratory (repozytorium `michalstankiewicz4-cell/GameLaboratory`).
Tam przegląda go doktor modeli i czasem wychodzą błędy, które poprawiamy w obu miejscach. Ten plik mówi, co i dlaczego
zmieniła sesja z GameLaboratory w kodzie Tornado.io — żeby nie cofnąć tych poprawek przy własnych zmianach i żeby
wiedzieć, skąd się wzięły.

**Stan 2026-12-26:** laboratoria, których dotyczą wszystkie wpisy niżej (chemia, materiały budowlane, sprzęt chemiczny, film i player, VoiceKit),
są skasowane stąd i istnieją tylko w GameLaboratory. Wpisy zostają jako historia; nic z nich nie trzeba już tu przenosić. Nowe
poprawki dotyczące plików, które tu są, dopisywać na górze.

## 2026-11-30 — Tornado.io 0.47.2: ChemKit (laboratorium chemiczne 0.3.1)

Doktor modeli GameLaboratory (`tools/doctor/sources/chem.js` tam) sprawdził wszystkie modele ChemKit. Poprawione
w `js/models/chem/` (pliki są u nas i tam takie same — po zmianie w jednym miejscu warto skopiować do drugiego):

| Plik | Co było nie tak | Poprawka |
|---|---|---|
| `glassware.js` | Ścianki szkła odwrócone (przekrój `LatheGeometry` szedł wnętrzem w górę, a zewnętrzem w dół — normalne do środka szkła; objętość bryły ujemna). Przez to warstwa `BackSide` rysowała bliższe ścianki, a `FrontSide` dalsze: tylna ścianka szła na przednią, a słabsze odbicia (`k = 0,45`, przeznaczone dla dalszych ścianek) padały na bliższe. | `new THREE.LatheGeometry(prof.reverse(), 72)` — wszystkie naczynia z `GLASS` mają teraz dodatnią objętość. Szkło wygląda prawie tak samo, ale kolejność warstw jest właściwa. |
| `stand.js` — łapa do biuret | Belka stała tam, gdzie biureta (biureta przechodziła przez nią); wewnętrzna szczęka każdej pary była schowana w belce, a zewnętrzna wisiała w powietrzu 2 cm od niej. | Belka za wewnętrznymi szczękami: `bar.position.x = A.reach - grip / 2 - 0.014`; zewnętrzna szczęka trzyma się belki bokiem (`side`, z boku biurety, `z = ±0,045`). |
| `stand.js` — łapa uniwersalna | Koniec ramienia leżał dokładnie na ściance widełek (dwie ścianki w jednej płaszczyźnie migotały); okładziny z korka były rurkami z otwartymi końcami (dziurki). | Ramię krótsze o 7 mm — kończy się w środku widełek (`arm(reach - gr - 0.032)`); kulki korka na obu końcach każdej okładziny. |
| `instruments.js` — kranik biurety | Nakrętka kluczyka wyszła w środku obudowy kurka (położenie liczone względem kluczyka, nie kurka); uchwyt kluczyka 4 mm od trzpienia. | `nut.position.x = 0.039` (w kurku +20 mm, na drugim końcu trzpienia), `handle.position.x = 0` (na końcu trzpienia, −17 mm… −21 mm). |
| `instruments.js` — szpatułka | Łyżeczka to jednostronna półkula — z góry jej wnętrze było niewidoczne. | Materiał łyżeczki dwustronny (`side: DoubleSide`). |
| `burner.js` — palnik | Rura palnika otwarta u góry, jednostronna — z góry widać było przez nią na wylot. | Materiał rury dwustronny (kopia mosiądzu z `side: DoubleSide`). |
| `burner.js` — trójnóg | Doktor brał trójnóg za część, która wisi (nie dotyka palnika) — a to osobny przedmiot stojący obok. | Pierścień, nogi, siatka i krążek oznaczone `userData.doctorOk = 'floating'` (umowa doktora: drugie urządzenie stojące obok modelu). |
| `distill.js` — łuczywko | Zwęglony koniec i drewienko miały wspólną dolną ściankę (migotanie); kula rozbłysku miała w spoczynku 2 m średnicy (krycie 0, ale rysowana co klatkę i powiększała obrys modelu). | Koniec 0,2 mm niżej (`tip.position.y = 0.0058`); rozbłysk ukryty i mały, dopóki nie „pyknie” (`flash.visible = pop > 0`, skala 0,005). |
| `bench.js` — stół | Ściana pomieszczenia to jednostronna płaszczyzna (z tyłu niewidoczna). | Oznaczona `doctorOk = 'seethrough'` (tło pomieszczenia), jak szklane półki w tym pliku. |

Liczby chemii się nie zmieniły (to tylko geometria i wygląd). W GameLaboratory zostały też dwie nowe reguły doktora
(`tools/doctor/modeldoctor.js`, test `test/glass`) — doktor w Tornado.io jest starszy, więc ich tu nie ma; gdyby był
przenoszony z GameLaboratory, przyjdą z nim:
- **zfight**: para części, z których żadna nie zapisuje głębi (`depthWrite: false` — szkło rysowane w dwóch warstwach),
  nie migocze — o tym, co jest na wierzchu, decyduje kolejność rysowania;
- **hidden**: część wewnątrz przezroczystej bryły (szkło, przezroczysta osłona) nie jest schowana — widać ją przez nią.

## 2026-11-30 — Tornado.io 0.47.1: laboratorium materiałów budowlanych 0.2.1

`js/labs/building/building.js`: krok czasu pierwszej klatki bywał ujemny (znacznik `requestAnimationFrame` wcześniejszy
niż `performance.now()` z ładowania strony) — przy przyspieszeniu × 86 400 zegar pokazywał „-1 d -1 h”. Teraz
`Math.max(0, …)`. Ten sam zapis pierwszej klatki jest jeszcze w `chemistry.js`, `mechanics.js`, `deformation.js`
i `destruction.js` — nie zmieniany (właściciel nie prosił); przy przyspieszeniu czasu (chemia × 60) może cofnąć zegar.

W GameLaboratory to laboratorium nazywa się `labs/building-materials.html` (skrypty `js/labs/building-materials/`),
żeby nie myliło się z laboratorium budynków `labs/buildings.html` (moduły bazy) — przy przenoszeniu zmian to ta sama
strona.

## 2026-12-18 — VoiceKit: ten sam głos dla tego samego ziarna (GameLaboratory 0.176.0)

`js/audio/voice/voicekit.js` (kopia z GameLaboratory `1697fa1`): `planBabble` losował cały plan, a przesunięcia
w buforze szumu (spółgłoski i oddech) `babble` losował dopiero po nim — liczby z tego samego `rand` szły w innej kolejności
niż w dawnym `babble`, więc głosy postaci w GameLaboratory (okno dialogowe UI gry, MusicKit, zasób „voice”) brzmiały
inaczej przy tym samym ziarnie (render offline: każdy z 48 przypadków różny). Teraz plan losuje przesunięcia w miejscu,
w którym robiło to dawne `babble` (`off` przy spółgłoskach, `breath` w wyniku), a `babble` je bierze (gdy plan ich nie ma —
losuje jak dotąd). Wynik: głos jak przed planem (różnica ≤ 0,00003 — zaokrąglenia czasu).

Skutek tutaj: przy tym samym ziarnie plan wypowiedzi (a więc głos i usta w filmie „Łowcy burz”) wygląda trochę inaczej niż
przed tą kopią — inne drobne losowe różnice długości sylab i wysokości głosu; tekst, tempo i rodzaj głosu bez zmian.

## 2026-12-18 — laboratorium chemiczne: powietrze, mikroskop (GameLaboratory 0.179.0)

Kopia z GameLaboratory `11f3b73` (poprawki znalezione przy kopiowaniu laboratorium chemicznego, kontrola jakości
GameLaboratory `tools/quality.mjs`):

- `js/behaviors/chem/air.js`: `add(k, …)` sprawdzało gaz przez `k in AIR_LIMITS` — klucz z łańcucha prototypów
  (`'toString'`, `'__proto__'`) przechodził. Teraz `Object.hasOwn(AIR_LIMITS, k)`.
- `js/labs/chemistry/scope.js`: przeciąganie obrazu w okularze kończyło tylko `pointerup` — po anulowaniu wskaźnika
  albo utracie przechwycenia stolik dalej jechał za kursorem. Teraz `onGestureEnd` z `js/core/gesture.js` (nowy plik,
  kopia: puszczenie, anulowanie, utrata przechwycenia; wspólny pomocnik GameLaboratory dla każdego gestu).
- `js/labs/chemistry/scope.js`, API mikroskopu (`ChemApi.scope`): zły argument kończył się błędem we wnętrzu
  (`suck(Infinity)`, `obj(Infinity)` — TypeError) albo pętlą bez końca (`run(Infinity)`). Teraz sprawdzenie z opisem przed
  zmianą: naczynie, część kropli `top` / `mid` / `bottom`, obiektyw z listy, przesunięcie ±50 000 µm, ostrość 0–1,
  `run` — sekundy 0–3600, krok 0,01–60 s, najwyżej 100 000 kroków.

W GameLaboratory ChemApi nie ma `_stage` (kontrola API przechodziła przez wnętrze sceny); tutaj zostaje bez zmian.

## 2026-12-18 — laboratorium modeli sprzętu chemicznego: widok „Wszystkie” (GameLaboratory 0.181.1)

`js/labs/chem-models/chem-models.js` (ta sama zmiana co w GameLaboratory `c90c01b`, właściciel przyjął propozycję):
w trybie „Wszystkie” duże meble (dygestorium, szafa na odczynniki, szafka pod blatem — wyższe niż 0,6 m albo szersze
niż 0,7 m) stały na blacie razem z resztą i zasłaniały ją, a kamera ze stałego miejsca (odległość 1,9 m nad środkiem
stołu) wypadała w środku dygestorium — widać było tylko jego ścianę. Teraz meble stoją na podłodze obok stołu (po
prawej, pod ścianą), a kamera startuje z obrysu modeli na stole (`allView`: środek i odległość z ich obrysu).

W GameLaboratory to laboratorium jest też w grupie Chemia (laboratorium · tryb gry · modele) — to tylko katalog stron.

## 2026-12-19 — kamera filmowa, studio filmowe, player: poprawki przy kopiowaniu (GameLaboratory 0.188.0)

Tutaj kod bez zmian (kopia, nie przeprowadzka) — opis do przeniesienia, gdy właściciel zechce:

- **Ujemny krok pierwszej klatki** (`js/labs/film-camera/film-camera.js`, `js/labs/film-studio/film-studio.js`, `loop`):
  znacznik czasu z `requestAnimationFrame` bywa wcześniejszy niż `last = performance.now()` przy starcie, więc pierwszy
  krok był ujemny i czas cofał się poniżej zera — kod czasowy pokazywał `-1:-1:-1:-12`. Teraz
  `dt = Math.max(0, Math.min(0.1, …))`.
- **FilmCameraApi.refine(n)** dokładało do 248 podklatek w jednym wywołaniu — na karcie programowej (testy bez okna)
  to dziesiątki sekund pracy karty i strona przestawała odpowiadać. Teraz w jednym wywołaniu najwyżej 64 nowe (po więcej
  — wołać znowu), a `n` spoza 1…256 lub nieliczba — błąd z opisem.
- **Złe argumenty API — błąd z opisem zamiast TypeError:** `FilmCameraApi.set(null)`, `FilmCameraApi.rig(obiekt)`
  (id spoza listy albo nie napis, `params` nie obiekt), `FilmStudioApi.worldKey(obiekt)` (klucz przez `Object.hasOwn`),
  `FilmStudioApi.ease(k, '__proto__')` (ścieżka ujęcia przez `Object.hasOwn`).
- **Przeciąganie bez drogi wyjścia:** obrót wolnej kamery (`pointerup` → `onGestureEnd` z GameLaboratory
  `js/core/gesture.js` — też anulowanie i utrata fokusu) i przewijanie paska playera (`js/tools/player/player.js`).
- **Player — zapis tylko poprawnych wartości:** `tornado.player.v1` czytany przez `loadState` (podklatki 1, 2, 4, 8,
  rozdzielczość 0,5 / 0,75 / 1, głośność 0…1).

W GameLaboratory poza tym: scena ze wspólnej sceny bazowej (`lab-stage.js` z `prepare(cam)` i `light`, płaski grunt
z trawą zamiast `js/world/ground.js`), usta ze skryptu `js/scripts/lipsync.js`, strony po polsku i angielsku (słownik
`js/labs/film-camera/lang.js` — kity filmu bez zmian). Ten sam film daje te same pozy kamery, auto i trąbę.
