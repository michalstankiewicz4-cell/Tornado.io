# Ludzie i dłonie (`js/models/human/`)

| Plik | Co robi | Gdzie używany |
|---|---|---|
| `human.js` | człowiek LifeKit: szkielet z 19 kości, skóra zginana w stawach, ubranie; proporcje ok. 7,5 głowy | obsada filmu (`js/labs/film-camera/cast.js`) |
| `face.js` | głowa z otworami oczu i ust; mimika jako morph targets (`jawOpen`, `mouthSmileLeft`…) | jak wyżej; ustami porusza LipsyncKit |
| `walk.js` | chód i bieg dwunoga, mieszanie póz i warstwy (skradanie, machanie, przytakiwanie) | jak wyżej |
| `data/` | niskopoligonowa głowa i popiersie, z których bierze się kształt | `face.js`, `human.js` |
| `fps-hands.js` | dłoń z przegubami i ramię z widoku pierwszej osoby, łokieć z kinematyki odwrotnej | cięcie kamienia ([`../labs/stone-cut.md`](../labs/stone-cut.md)) |

Pierwsze cztery to kopie LifeKit z GameLaboratory (opis pełny: tamtejsze `docs/labs/life.md` i `human.md`). `fps-hands.js` powstał tutaj,
z proporcjami dłoni z LifeKit przy wzroście 1,75 m.

## Dłonie

`makeArm({ side, skin, armSkin, nail, sleeve })` zwraca `{ group, hand, update(bark, macierzDłoni, kierunekŁokcia) }`. Początek układu dłoni
jest w nadgarstku: +Y ku palcom, +Z wnętrze dłoni, +X strona kciuka; lewa dłoń to odbicie prawej. Ułożenia palców są w `POSES`,
mieszanie robi `lerpPose`. `bakeHand` zamienia dłoń w zwykłą siatkę dla doktora (`python3 tools/doctor.py human/`).
