# Źródła danych i licencje

- Mapa powierzchni: NASA Blue Marble, kafelki z pakietu `@freetiler/nasa-bluemarble` (MIT); bieguny, światła miast, chmury i rzeźba z obrazów w repozytorium [franky-adl/threejs-earth](https://github.com/franky-adl/threejs-earth).
- Księżyc: mapa barw `lroc_color_poles_2k.tif` z [CGI Moon Kit](https://svs.gsfc.nasa.gov/4720) (2019, autor wizualizacji Ernie Wright), złożona ze zdjęć sondy
  Lunar Reconnaissance Orbiter. Podpis: NASA's Scientific Visualization Studio. Zmniejszona do 1024 × 512 i zamieniona na odcienie szarości. Pobrana przez kopię
  w repozytorium [RussGuo/silkify](https://github.com/RussGuo/silkify/blob/main/examples/CREDITS.md) i porównana z drugą, w c2-x/ap2-solar-system: ta sama mapa.
- Granice: `world-atlas` (ISC), dane Natural Earth; polskie nazwy krajów: `i18n-iso-countries` (MIT).
- Wiatr: dane NOAA z [mapbox/webgl-wind](https://github.com/mapbox/webgl-wind) (ISC, niżej).
- Gwiazdy: [ofrohn/d3-celestial](https://github.com/ofrohn/d3-celestial) (BSD, niżej).

## mapbox/webgl-wind

```
ISC License

Copyright (c) 2016, Mapbox

Permission to use, copy, modify, and/or distribute this software for any purpose
with or without fee is hereby granted, provided that the above copyright notice
and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH
REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND
FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT,
INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS
OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER
TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF
THIS SOFTWARE.
```

## ofrohn/d3-celestial

```
Copyright (c) 2015, Olaf Frohn
All rights reserved.

Redistribution and use in source and binary forms, with or without modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this list of conditions and the following disclaimer.

2. Redistributions in binary form must reproduce the above copyright notice, this list of conditions and the following disclaimer in the documentation and/or other materials provided with the distribution.

3. Neither the name of the copyright holder nor the names of its contributors may be used to endorse or promote products derived from this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.```
