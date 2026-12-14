// FilmLibrary — galeria filmów w przeglądarce (IndexedDB „tornado-films”): nagrania MP4 ze studia z okładką i opisem,
// czytane przez player (tools/player.html). Plik zostaje tylko w tej przeglądarce — do przeniesienia służy Pobierz.
// saveFilm({ name, title, blob, poster, width, height, seconds, fps, video, audio }) → id; listFilms() → opisy bez plików;
// getFilm(id) → z plikiem; removeFilm(id)
const DB = 'tornado-films', STORE = 'films';
function open() {
  return new Promise((ok, no) => {
    if (typeof indexedDB === 'undefined') { no(new Error('Ta przeglądarka nie ma IndexedDB')); return; }
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => { const db = r.result; if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'id', autoIncrement: true }); };
    r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
  });
}
const tx = async (mode, fn) => { const db = await open(); return new Promise((ok, no) => { const t = db.transaction(STORE, mode), st = t.objectStore(STORE), q = fn(st); t.oncomplete = () => { db.close(); ok(q && 'result' in q ? q.result : undefined); }; t.onerror = t.onabort = () => { db.close(); no(t.error); }; }); };
export const saveFilm = (f) => tx('readwrite', (st) => st.add({ ...f, created: Date.now(), size: f.blob ? f.blob.size : 0 }));
export const listFilms = async () => (await tx('readonly', (st) => st.getAll())).map(({ blob, ...rest }) => rest).sort((a, b) => b.created - a.created);
export const getFilm = (id) => tx('readonly', (st) => st.get(id));
export const removeFilm = (id) => tx('readwrite', (st) => st.delete(id));
