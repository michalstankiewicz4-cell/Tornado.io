# Dłonie (`js/models/human/fps-hands.js`)

Dłoń z przegubami i ramię z widoku pierwszej osoby, łokieć z kinematyki odwrotnej. Używa ich kuźnia ([`../labs/forge.md`](../labs/forge.md)).
Powstały tutaj, z proporcjami dłoni z LifeKit przy wzroście 1,75 m. Ludzie (LifeKit) są w GameLaboratory.

`makeArm({ side, skin, armSkin, nail, sleeve })` zwraca `{ group, hand, update(bark, macierzDłoni, kierunekŁokcia) }`. Początek układu dłoni
jest w nadgarstku: +Y ku palcom, +Z wnętrze dłoni, +X strona kciuka; lewa dłoń to odbicie prawej. Ułożenia palców są w `POSES`,
mieszanie robi `lerpPose`. `bakeHand` zamienia dłoń w zwykłą siatkę dla doktora (`python3 tools/doctor.py human/`).
