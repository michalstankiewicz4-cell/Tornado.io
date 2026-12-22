# Kura

`labs/hen.html` — dorosła kura zielononóżka kuropatwiana (*Gallus gallus domesticus*). Właściciel, 2026-12-22: „jakiś gryzoń
proszę jeszcze, kura, i jeszcze jakiś ptak”. Rasa wybrana jako stara polska i dobrze opisana.

Dane gatunku: `js/models/life/creatures/hen.js`; ptaka składa BirdKit (`js/models/life/birdkit.js`), ruch `js/models/life/move/bird.js`,
strona `js/labs/shared/animal-lab.js`. Czynności: stoi, dziobie, idzie (0,4–3,2 km/h). Tempo, kamera, szkielet — jak u gołębia. API: `HenApi`.

## Liczby ze źródeł

| Co | Źródło | W modelu |
|---|---|---|
| Masa kury 1,7–2,0 kg | [1], [2] | ok. 1,9 kg (objętość bryły × 900 kg/m³ + 140 g) |
| Zielone (rezedowe) nogi, upierzenie kuropatwiane | [1], [3] | barwy |
| Częstość dwukroku 1,51 · v + 0,46 Hz, udział podparcia 0,78 − 0,18 · v (leghorn, odmiana duża) | [4] | chód bezpośrednio z tych równań |

Głowa kiwa się raz na krok jak u gołębia; trzymanie trwa do 57 % kroku i skraca się, gdy krok jest dłuższy niż zasięg szyi.

## Założenia (bez źródła)

Długości kości (skok ok. 8 cm), wymiary głowy, grzebienia, piór i ogona, gęstość ciała, odcienie i gęstość prążków, postawa,
rytm dziobania. Kura nie lata w tym laboratorium.

## Źródła

1. Wikipedia: Green-legged Partridge (masa kury 1,7 kg); fondazioneslowfood.com: Zielononóżka Partridge (1,8 kg)
2. roostscan.com: Zielononóżka Kuropatwiana (2 kg; źródło popularne)
3. PMC3793231 — historia genetyczna zielononóżki (barwa nóg i upierzenia)
4. *J. Exp. Biol.*, doi 10.1242/jeb.111393 — koszt i kinematyka chodu kur leghorn (dostępny był fragment z równaniami)
