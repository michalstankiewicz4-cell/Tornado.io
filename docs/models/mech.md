# Elementy maszyn — MechKit i pokrewne (`js/models/mech/`)

Oglądane w laboratorium mechaniki ([`../labs/mechanics.md`](../labs/mechanics.md), tam wymiary i źródła). Ten plik to spis: gdzie co leży.
Element obrotowy ma oś +x i część wirującą w `userData.spin`. Nie wie, w jakim napędzie pracuje: kąty podaje zachowanie.

| Kit | Pliki | Co zawiera | Fizyka (`js/behaviors/mech/`) |
|---|---|---|---|
| MechKit | `mechkit.js` | zębatki, łańcuchy, pasy, wały, łożyska, sprzęgła, silnik, przekładnia planetarna, hamulec, śruba i listwa | `drive.js`, `physics.js`, `contact.js` |
| Złącza | `fasteners.js` | gwint metryczny ISO, śruby, nakrętki, podkładki (`METRIC`, `BOLT_CLASSES`) | `bolted-joint.js` |
| Sterowanie | `controls.js` | wyłączniki, przyciski, lampki, stycznik, falownik, przewody | `circuit.js` |
| Zasilanie | `power/` | akumulator AGM, Li-ion, LiFePO₄ | `battery.js` |
| Przekaźniki | `relays/` | czasowy (funkcje E, Wi, Bp, R) i sygnałowy | `timer-relay.js`, `relay.js` |
| Regulatory | `regulators/` | PID panelowy 48 × 48 mm, odśrodkowy Watta | `pid.js`, `governor.js` |
| Czujniki | `sensors/` | indukcyjny, enkoder, bariera optyczna | `sensors.js`, `signal.js` |
| Mechanizmy | `mechanisms/` | dźwignie trzech rodzajów, zatrzask z wyzwalaczem | `latch.js` |
| ClockKit | `clock/` | sprężyny, zapadka, koło zamachowe, wychwyt Grahama, zegar | `escapement.js` |
| FluidKit | `fluid/` | rury, pompy, zawory, siłownik, zbiorniki, manometr, przenośnik | `fluid.js`, `hydraulics.js`, `hydraulic-axis.js`, `fountain.js`, `conveyor.js` |
| OptiKit | `optics.js`, `optics/` | lustra, soczewki, pryzmaty, laser, LED, fotodioda, ekran | `optics.js`, `raytrace.js` |
| VideoKit | `video/` | kamera na statywie, monitor | obraz: `js/render/video/feed.js` |
| Strandbeest | `linkage/` | [`../labs/strandbeest.md`](../labs/strandbeest.md) | `strandbeest.js`, `rigid.js` |
| Pascaline | `pascaline/` | [`../labs/pascaline.md`](../labs/pascaline.md) | `pascaline.js`, `rigid.js` |

`common.js` trzyma wspólne materiały, porty i język podpisów. Części obsługiwane myszą mają `userData.control` i metody `press`, `release`,
`drag`, `tick`. Port części opisuje jej dziedzinę (`DOMAIN`: obrót, przesuw, prąd, sygnał, płyn, światło).

Nowa część: model w folderze swojego kitu, fizyka osobno w `js/behaviors/mech/`, wpis w katalogu laboratorium (`js/labs/mechanics/items/`).
Sprawdzenie: `python3 tools/doctor.py mech/`.
