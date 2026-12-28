const KLUCZ = 'tornado.pokazy.krew.jezyk'; let z = null; try { z = localStorage.getItem(KLUCZ); } catch {}
export const JEZ = z === 'pl' || z === 'en' ? z : /^pl\b/i.test(navigator.language || '') ? 'pl' : 'en';
export const zmien = (j) => { try { localStorage.setItem(KLUCZ, j); } catch {} location.reload(); };
const T = {
  tyt: ['Krew w powiększeniu', 'Blood, magnified'], opis: ['Wnętrze żyłki o średnicy 40 µm, mniejszej niż grubość włosa', 'Inside a venule 40 µm across, thinner than a hair'], lad: ['Układam tysiąc krwinek', 'Arranging a thousand blood cells'],
  prad: ['Z prądem', 'With the flow'], sciana: ['Przy ścianie', 'At the wall'], bok: ['Przekrój', 'Cutaway'], widok: ['Widok', 'View'],
  rytm: ['Rytm serca', 'Heartbeat'], podpisy: ['Podpisy', 'Labels'], pauza: ['Pauza', 'Pause'], tempo: ['Tempo', 'Speed'], wolniej: ['zwolnione {} razy', 'slowed {} times'], jak: ['Jakość', 'Quality'], auto: ['auto', 'auto'], wys: ['wysoka', 'high'], nis: ['niska', 'low'],
  pow: ['powiększenie ok. {}×', 'about {}× magnification'], ud: ['{} uderzeń na minutę', '{} beats per minute'],
  cz: ['Krwinka czerwona', 'Red blood cell'], cz_: ['erytrocyt, 7,8 µm · niesie tlen', 'erythrocyte, 7.8 µm · carries oxygen'], n: ['Krwinka biała', 'White blood cell'], n_: ['neutrofil, 13 µm · toczy się po ścianie i szuka zakażenia', 'neutrophil, 13 µm · rolls along the wall looking for infection'], l_: ['limfocyt, 8 µm · rozpoznaje obce komórki', 'lymphocyte, 8 µm · recognises foreign cells'], pl: ['Trombocyt (płytka krwi)', 'Thrombocyte (platelet)'], pl_: ['ok. 2,5 µm · zatyka uszkodzone naczynie', 'about 2.5 µm · plugs a damaged vessel'],
  brak: ['Ta przeglądarka nie obsługuje WebGL 2, więc nie pokaże tej sceny.', 'This browser does not support WebGL 2, so it cannot show this scene.'], blad: ['Nie udało się uruchomić sceny: ', 'The scene could not start: '], przec: ['Przeciągnij, żeby się rozejrzeć. Kółko albo dwa palce zbliżają.', 'Drag to look around. Scroll or pinch to zoom.'],
};
export const t = (k, v) => { const s = T[k][JEZ === 'pl' ? 0 : 1]; return v === undefined ? s : s.replace('{}', v); };
