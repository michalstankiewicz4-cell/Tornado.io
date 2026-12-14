// Zwalnianie zasobów karty graficznej obiektu, który właśnie odpada (przebudowa modelu, zmiana podglądu): geometrie,
// materiały (także tablice materiałów), bufory InstancedMesh, mapy cieni świateł, tekstury kości szkieletów, pomocniki (SkeletonHelper, linie). Tekstury — tylko na
// życzenie (bywają wspólne: mapy z pamięci podręcznej kitów, MatKit) — poza teksturami własnymi modelu
// (`texture.userData.owned` — np. napisy i tarcze na płótnie, zrobione przy tej budowie): te zawsze, nawet bez materiałów. Materiał wspólny z innym, wciąż widocznym
// obiektem po zwolnieniu nic nie psuje — renderer przygotuje go od nowa przy następnym rysowaniu (koszt jednej klatki).
//   disposeObject(root, { geometry = true, materials = true, textures = false, keep = null }) → liczba zwolnionych
//     keep — Set materiałów lub geometrii, których nie ruszać (współdzielone na stałe)
//   disposeMaterial(m, textures = false)
//   disposeLate(...textures)  zwalnia teraz i jeszcze raz dwie klatki później (obejście three.js r186, niżej)
export function disposeMaterial(m, textures = false) {
  if (!m) return;
  if (textures) {
    for (const k of Object.keys(m)) { const t = m[k]; if (t && t.isTexture) t.dispose(); }
    if (m.uniforms) for (const u of Object.values(m.uniforms)) if (u && u.value && u.value.isTexture) u.value.dispose();   // własne shadery: tekstury w mundurach
  }
  m.dispose();
}

export function disposeObject(root, { geometry = true, materials = true, textures = false, keep = null } = {}) {
  if (!root) return 0;
  let n = 0;
  const seen = new Set();
  root.traverse((o) => {
    if (o.isInstancedMesh && typeof o.dispose === 'function') { o.dispose(); n++; }
    if (o.isSkinnedMesh && o.skeleton && !seen.has(o.skeleton)) { seen.add(o.skeleton); o.skeleton.dispose(); n++; }   // tekstura kości (boneTexture) — tylko przez szkielet
    if (o.isLight && o.shadow && o.shadow.map && typeof o.dispose === 'function') { o.dispose(); n++; }   // mapa cieni (tekstura + głębia) zostaje do dispose()
    if (geometry && o.geometry && !seen.has(o.geometry) && !(keep && keep.has(o.geometry))) { seen.add(o.geometry); o.geometry.dispose(); n++; }
    if (o.material) for (const m of Array.isArray(o.material) ? o.material : [o.material]) {   // tekstury własne modelu
      if (!m || seen.has(m)) continue;
      for (const k of Object.keys(m)) { const t = m[k]; if (t && t.isTexture && t.userData && t.userData.owned && !seen.has(t)) { seen.add(t); t.dispose(); n++; } }
    }
    if (materials && o.material) {
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        if (!m || seen.has(m) || (keep && keep.has(m))) continue;
        seen.add(m); disposeMaterial(m, textures); n++;
      }
    }
  });
  return n;
}

// three.js r186: wspólny materiał głębi przebiegu cieni (WebGLShadowMap, getDepthMaterial) dostaje material.map każdego
// rzucającego cień (`result.map = material.map`) bez zmiany programu — jego mundur `map` potrafi więc trzymać teksturę
// już zwolnioną, a następny rzucający cień bez mapy (dach budynku) wysyła ją na kartę jeszcze raz: nowa tekstura,
// której nikt nie zwolni (kontrola jakości leak/gpu, laboratorium miasta 0.172.1). Do klatki później mundur trzyma
// już żywą mapę (przebieg cieni przeszedł przez części z mapami), więc drugie dispose() zwalnia ewentualną kopię;
// tekstura niewysłana — drugie dispose() nic nie robi. Dla tekstur części, które same odpadają z cieniem (przebudowa).
export function disposeLate(...textures) {
  const list = textures.filter((t) => t && t.isTexture);
  list.forEach((t) => t.dispose());
  if (!list.length || typeof requestAnimationFrame !== 'function') return;
  requestAnimationFrame(() => requestAnimationFrame(() => list.forEach((t) => t.dispose())));
}
