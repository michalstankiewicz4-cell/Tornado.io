# Budynki z części — HouseKit (`js/models/houses/`)

Budynek jest złożony z tego, z czego się go buduje: fundament, ściany dzielone przez otwory na filary, podokienniki i nadproża, ramy, szyby,
drzwi, stropy, szczyty, połacie, attyka, komin. Każda część zna materiał i to, na czym stoi, więc może się zawalić
([`../behaviors/destruct.md`](../behaviors/destruct.md)). Metry, y w górę, środek obrysu w (0, 0, 0), front patrzy na +z.

## Rodzaje (`housekit.js`, `HOUSE_TYPES`)

| id | Budynek |
|---|---|
| `cottage` | parterowy dom z czerwonej cegły, strop drewniany, dach dwuspadowy z dachówki, komin |
| `kostka` | piętrowy dom z lat 70.: cegła pod tynkiem, stropy betonowe, płaski dach z papy |
| `barn` | stodoła z pionowych desek, duże wrota, dach z blachy falistej |
| `garage` | garaż z pustaków, blaszana brama, dach jednospadowy z blachy |
| `shed` | drewniana szopa, dach z papy |
| `block` | czteropiętrowy blok z wielkiej płyty |

`buildHouse(type, { seed })` → `{ type, name, size: [W, H, D], parts, tint }`. Część:

```js
{ id, name, mat, poly: [[x, y]], t, pos: [x, y, z], quat: [x, y, z, w],
  anchor: 'bottom' | 'sides' | 'perimeter', supports: [id | -1], need, fixed }
```

`supports` to części pod spodem (−1 — grunt), `need` — ułamek podpór, który musi zostać, `fixed` — część nie pęka (fundament).

## Budynki Warszawy (`landmark-house.js`)

`landmarkHouse(id)` przelicza budynek z mapy ([`city.md`](city.md)) na takie same części: ściany po krawędziach obrysu, stropy podzielone
na wielokąty wypukłe, dach płaski albo z trójkątów. Pominięte są dziedzińce w stropach, a wysokie części mają po kilka pięter w jednej
ścianie, żeby liczba części została rozsądna. Lista: `LANDMARKS`.

## Nowy budynek

Nowy rodzaj to funkcja w `housekit.js` i wpis w `HOUSE_TYPES`. Po zmianie: `python3 tools/doctor.py houses/`.
