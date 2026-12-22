# Wiewiórka

`labs/squirrel.html` — dorosła wiewiórka pospolita (*Sciurus vulgaris*), szata zimowa. Właściciel, 2026-12-22: „jakiś gryzoń proszę
jeszcze”. Wybrana, bo różni się od chomika ogonem, uszami, długimi stopami i sposobem biegu.

Dane gatunku: `js/models/life/creatures/squirrel.js`; ssaka składa MammalKit (`js/models/life/mammalkit.js`), ruch
`js/models/life/move/rodent.js` (`pose.gait: "bound"`), strona `js/labs/shared/animal-lab.js`. Czynności: siedzi, stoi, węszy, skacze
(1–14 km/h). Umaszczenie rude albo ciemne. API: `SquirrelApi`.

## Liczby ze źródeł

| Co | Źródło | W modelu |
|---|---|---|
| Głowa z tułowiem 180–332 mm (zwykle 190–230) | [1], [2] | ok. 226 mm wzdłuż grzbietu |
| Ogon 130–222 mm, stopa tylna 49–66 mm, ucho 20–35 mm | [1] | 175, 59, 28 mm |
| Masa 202–484 g (zwykle 250–340) | [1], [2] | ok. 305 g (objętość × 1050 kg/m³) |
| Barwa od rudej do prawie czarnej, spód biały lub kremowy, pędzelki na uszach zimą | [1], [3] | dwa umaszczenia |
| Wiewiórki biegają prawie wyłącznie chodami niesymetrycznymi: skoki, półskoki, galop | [4], [5] | bieg skokami |

## Bieg

Obie tylne łapy odbijają się razem, przednie lądują jedna tuż za drugą, a grzbiet zgina się i prostuje. Długość i częstość skoku
wiewiórki nie były podane w dostępnych źródłach, więc wynikają z pomiarów myszy przeliczonych na wielkość ciała (jak u chomika,
`docs/labs/hamster.md` → „Chód”). Droga stopy po ziemi ograniczona do zasięgu nogi (10,5 cm).

## Założenia (bez źródła)

Długości kości, kształt tułowia, długość włosa (tułów 12 mm, ogon do ok. 4 cm), kształt pędzelków, zgięcie grzbietu i wysokość
skoku, układ ogona w postawach, odcienie barw, zakres prędkości.

## Źródła

1. Bosch, Lurz: *The Eurasian Red Squirrel* (fragment; tabela wymiarów)
2. scientificlib.com, jungledragon.com: Sciurus vulgaris (19–23 cm, 250–340 g)
3. GBIF — opis gatunku (umaszczenie)
4. *Mechanics of Arboreal Locomotion in Swinhoe's Striped Squirrels* (500 z 501 cykli niesymetrycznych)
5. „The biomechanics of arboreal stability in gray squirrels…” (streszczenie)
