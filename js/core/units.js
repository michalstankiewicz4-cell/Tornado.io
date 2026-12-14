// Jednostki i skala silnika GameLaboratory — jedno miejsce (właściciel, 2026-11-30). Kity, zachowania, scena bazowa
// i laboratorium skali biorą stąd; nowa stała fizyczna albo skala też tutaj. Opis: docs/guides/engine-api.md.
//
// Scena: 1 jednostka = 1 metr — na lądzie, na wodzie, pod ziemią i dla statków w kosmosie (API sceny: metry i stopnie,
// Y w górę). Kosmos ma dwie skale, bo prawdziwe odległości i wielkości ciał są nieczytelne (planeta z sąsiedniej orbity
// to piksel):
//  - w scenie (edytor, gra): ciało niebieskie to model o promieniu SPACE.bodyRadius m (wielkość — skalą obiektu),
//    układ planetarny — jednostki SystemKit × SPACE.systemScale m, a ląd planety — rozmiar BodyKit × SPACE.planetMetres
//    metrów promienia (laboratorium lądu, powierzchnia);
//  - w grze Space (laboratorium skali, js/envs/space/config.js): jednostki świata gry — czytelność ponad realizm
//    (orbity ±1200 jednostek, statek 0,45), nie metry.

// metr: jednostka sceny
export const M = 1;
// Ziemia: przyspieszenie ziemskie (m/s²), gęstość powietrza przy morzu (kg/m³), wody słodkiej i morskiej (kg/m³),
// ciśnienie atmosferyczne (Pa)
export const G = 9.81;
export const AIR = 1.225;
export const WATER = 1000;
export const SEA_WATER = 1025;
export const P_ATM = 101325;
// kosmos w scenie
export const SPACE = {
  bodyRadius: 50,        // m — promień modelu ciała niebieskiego w scenie (js/scene/prefabs.js)
  systemScale: 12.5,     // m na jednostkę SystemKit (gwiazda ~4 → ok. 50 m, jak słońce sceny)
  planetMetres: 8000,    // m promienia planety na jednostkę rozmiaru BodyKit (ląd z planety: SurfaceKit, laboratorium lądu)
};
// fizyka jądrowa (js/behaviors/nuclear/): energie w MeV, długości w fm (10⁻¹⁵ m), masy jako nadwyżki masy w MeV (NUBASE)
export const NUCLEAR = {
  e2: 1.439964,          // MeV·fm — e²/(4πε₀) (energia Coulomba dwóch ładunków elementarnych w odległości 1 fm)
  hbarc: 197.3269804,    // MeV·fm — ħc
  hbar: 6.582119569e-22, // MeV·s — ħ (szerokość stanu ↔ czas życia)
  u: 931.49410242,       // MeV — jednostka masy atomowej
  mN: 939.0,             // MeV — masa nukleonu (średnia, do kinematyki)
  me: 0.51099895,        // MeV — masa elektronu
};
