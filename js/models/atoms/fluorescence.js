// Luminescencja jonów pierwiastków pod lampą UV: główne pasma albo linie emisji (nm) i warunki, w których je widać.
//   ION_FLUO[symbol] → [{ ion, nm (główna emisja), vis (czy widzialna), pl, en }]
// Jony lantanowców świecą wąskimi liniami przejść f–f; w roztworach wodnych słabo (pasma f–f pochłaniają bardzo słabo,
// ε < 10 M⁻¹cm⁻¹, a drgania O–H wody gaszą stan wzbudzony), jasno w kryształach, szkłach i kompleksach z ligandem
// pochłaniającym UV („antena”). Uranyl świeci zielono także w roztworze i w szkle uranowym.
export const ION_FLUO = {
  Ce: [{ ion: 'Ce³⁺', nm: 350, vis: false, pl: 'pasmo 5d→4f, w wodzie ok. 350 nm (UV); w kryształach przesunięte do niebieskiego albo żółtego (granat YAG:Ce ok. 550 nm)', en: '5d→4f band, about 350 nm in water (UV); shifted to blue or yellow in crystals (YAG:Ce garnet about 550 nm)' }],
  Nd: [{ ion: 'Nd³⁺', nm: 1064, vis: false, pl: 'linia 1064 nm (podczerwień — laser Nd:YAG)', en: '1064 nm line (infrared — the Nd:YAG laser)' }],
  Sm: [{ ion: 'Sm³⁺', nm: 600, vis: true, pl: 'linie 563, 600 i 645 nm — pomarańczowoczerwona', en: 'lines at 563, 600 and 645 nm — orange-red' }],
  Eu: [{ ion: 'Eu³⁺', nm: 614, vis: true, pl: 'linia 614 nm (i 592 nm) — czerwona; czerwony luminofor lamp i ekranów', en: '614 nm line (and 592 nm) — red; the red phosphor of lamps and screens' },
    { ion: 'Eu²⁺', nm: 450, vis: true, pl: 'pasmo 5d→4f, w kryształach niebieskie (ok. 450 nm)', en: '5d→4f band, blue in crystals (about 450 nm)' }],
  Gd: [{ ion: 'Gd³⁺', nm: 311, vis: false, pl: 'linia 311 nm (UV) — niewidoczna', en: '311 nm line (UV) — invisible' }],
  Tb: [{ ion: 'Tb³⁺', nm: 545, vis: true, pl: 'linia 545 nm (i 490, 585, 620 nm) — zielona; zielony luminofor świetlówek', en: '545 nm line (and 490, 585, 620 nm) — green; the green phosphor of fluorescent lamps' }],
  Dy: [{ ion: 'Dy³⁺', nm: 575, vis: true, pl: 'linie 480 i 575 nm — żółtawobiała', en: 'lines at 480 and 575 nm — yellowish white' }],
  Er: [{ ion: 'Er³⁺', nm: 545, vis: true, pl: 'w kryształach 545 nm (zielona) i 1530 nm (podczerwień — wzmacniacze światłowodowe)', en: 'in crystals 545 nm (green) and 1530 nm (infrared — fibre amplifiers)' }],
  Tm: [{ ion: 'Tm³⁺', nm: 455, vis: true, pl: 'linie ok. 455 i 480 nm — niebieska (w kryształach)', en: 'lines at about 455 and 480 nm — blue (in crystals)' }],
  Yb: [{ ion: 'Yb³⁺', nm: 980, vis: false, pl: 'ok. 980 nm (podczerwień)', en: 'about 980 nm (infrared)' }],
  U: [{ ion: 'UO₂²⁺ (uranyl)', nm: 520, vis: true, pl: 'pasmo z prążkami ok. 490–535 nm — zielona; świeci w roztworze, w solach i w szkle uranowym', en: 'banded emission about 490–535 nm — green; glows in solution, in salts and in uranium glass' }],
  Mn: [{ ion: 'Mn²⁺', nm: 525, vis: true, pl: 'w kryształach: zielona ok. 525 nm (otoczenie tetraedryczne, willemit) albo pomarańczowoczerwona ok. 610 nm (oktaedryczne, kalcyt); w roztworze nie świeci', en: 'in crystals: green about 525 nm (tetrahedral site, willemite) or orange-red about 610 nm (octahedral, calcite); does not glow in solution' }],
  Cr: [{ ion: 'Cr³⁺', nm: 694, vis: true, pl: 'linie 692–694 nm w korundzie (rubin) — czerwona', en: '692–694 nm lines in corundum (ruby) — red' }],
  Cu: [{ ion: 'Cu⁺', nm: 530, vis: true, pl: 'w siarczku cynku (ZnS:Cu) zielona ok. 530 nm — klasyczny luminofor', en: 'in zinc sulfide (ZnS:Cu) green about 530 nm — a classic phosphor' }],
  Tl: [{ ion: 'Tl⁺', nm: 415, vis: true, pl: 'w jodku sodu (NaI:Tl) niebieska ok. 415 nm — scyntylator', en: 'in sodium iodide (NaI:Tl) blue about 415 nm — a scintillator' }],
};
