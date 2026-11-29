// BuildKit — materiały budowlane: cegły (pełna, dziurawka, kratówka, klinkier, silikatowa, rozbiórkowa), zaprawa w spoinach,
// deski (sosna, świerk, modrzew, dąb), posadzki (gres, terakota, deski podłogowe, panele, klepka) i warstwy wykończenia ściany
// (tynk gipsowy, farba). Pliki: materials.js (dane i wygląd z MatKit), elements.js (bryły), finish.js (tynk i farba na licu).
// Laboratorium: labs/building.html (docs/labs/building.md).
export * from './materials.js';
export * from './elements.js';
export { createFinish } from './finish.js';
