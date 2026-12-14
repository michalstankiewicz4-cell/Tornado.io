// ShootKit — klatka filmu z podklatek, jak w prawdziwej kamerze: przez czas otwarcia migawki świat się porusza
// (rozmycie ruchu), a światło wpada przez całą średnicę otworu przysłony (głębia ostrości). Każda podklatka bierze
// jedną chwilę z czasu otwarcia i jeden punkt z otworu przysłony (model soczewki cienkiej: kamera przesunięta
// w płaszczyźnie obiektywu, ostrosłup ścięty tak, że płaszczyzna ostrości trafia w te same piksele), do tego drobne
// przesunięcie o ułamek piksela (wygładzanie krawędzi). Średnia podklatek to klatka — bez przybliżeń na głębi
// obrazu, więc obiekty przed i za płaszczyzną ostrości, przezroczystości i ruch rozmywają się poprawnie.
// Klatka zostaje w teksturze HDR (half float); potok LookPipeline (js/render/sea/look.js) robi z niej obraz.
// createShoot(renderer) → { render(scene, o), texture, count, resize(w, h), dispose() }
//   o: { t — czas klatki (s, koniec otwarcia migawki), exposure — czas otwarcia (s), samples — podklatki na klatkę,
//        add — dołożyć podklatki do poprzedniej klatki (zatrzymany obraz doszlifowuje się), aperture — średnica otworu (m),
//        focus — odległość ostrości (m), tanW, tanH — połowa kadru widoku na odległość 1 m, cx, cy — przesunięcie
//        środka widoku (przesuw obiektywu, w tych samych jednostkach; + w prawo / w górę), near, far,
//        pose(time) → { position, quaternion } — świat i kamera w chwili time (laboratorium ustawia, co się rusza),
//        maxAdd — najwięcej podklatek łącznie przy doszlifowaniu, onSub(camera, first) — przed każdą podklatką (first:
//        pierwsza w tym wywołaniu) }
import * as THREE from '../../../vendor/three/three.module.js';

const VERT = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
// średnia bieżąca: nowa = poprzednia + (podklatka − poprzednia) / (k + 1) — wartości nie rosną, half float wystarcza
const MIX = 'precision highp float;uniform sampler2D tPrev,tNew;uniform float wNew;varying vec2 vUv;void main(){gl_FragColor=vec4(mix(texture2D(tPrev,vUv).rgb,texture2D(tNew,vUv).rgb,wNew),1.);}';
const SHOW = 'precision highp float;uniform sampler2D t;varying vec2 vUv;void main(){gl_FragColor=vec4(texture2D(t,vUv).rgb,1.);}';

// ciągi o małej rozbieżności: R2 (punkt w otworze), złoty podział (chwila), Halton 2 i 3 (ułamek piksela)
const fract = (x) => x - Math.floor(x);
const halton = (i, b) => { let f = 1, r = 0; for (let n = i; n > 0; n = Math.floor(n / b)) { f /= b; r += f * (n % b); } return r; };
// punkt w kole o promieniu 1 z kwadratu (odwzorowanie współśrodkowe Shirleya — równomiernie, bez zagęszczenia w środku)
function disk(u, v) {
  const a = 2 * u - 1, b = 2 * v - 1;
  if (a === 0 && b === 0) return [0, 0];
  let r, phi;
  if (Math.abs(a) > Math.abs(b)) { r = a; phi = (Math.PI / 4) * (b / a); } else { r = b; phi = Math.PI / 2 - (Math.PI / 4) * (a / b); }
  return [r * Math.cos(phi), r * Math.sin(phi)];
}
export function sampleAt(j) {
  const [dx, dy] = disk(fract(0.5 + j * 0.7548776662466927), fract(0.5 + j * 0.5698402909980532));
  return { lens: [dx, dy], time: fract(0.5 + j * 0.6180339887498949), pixel: [halton(j + 1, 2) - 0.5, halton(j + 1, 3) - 0.5] };
}

export function createShoot(renderer) {
  const cam = new THREE.PerspectiveCamera();
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false;
  const qScene = new THREE.Scene(); qScene.add(quad); const qCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const mixMat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: MIX, uniforms: { tPrev: { value: null }, tNew: { value: null }, wNew: { value: 1 } }, depthTest: false, depthWrite: false });
  const showMat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: SHOW, uniforms: { t: { value: null } }, depthTest: false, depthWrite: false });
  // obraz klatki do potoku kamery: scena z jednym prostokątem na cały ekran
  const show = new THREE.Scene(), showQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), showMat); showQuad.frustumCulled = false; show.add(showQuad);
  let sub = null, accA = null, accB = null, W = 0, H = 0, msaa = -1, k = 0;
  const right = new THREE.Vector3(), up = new THREE.Vector3();

  function resize(w, h) {
    w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h));
    if (w === W && h === H && accA) return;
    W = w; H = h; k = 0;
    for (const rt of [accA, accB]) if (rt) rt.dispose();
    const o = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    accA = new THREE.WebGLRenderTarget(W, H, o); accB = new THREE.WebGLRenderTarget(W, H, o);
    msaa = -1;   // podklatka — przy następnej klatce
  }
  function ensureSub(samples) {
    const want = samples < 4 ? 4 : 0;   // mało podklatek — wygładzanie sprzętowe; dużo — wystarczy przesuwanie o ułamek piksela
    if (sub && msaa === want && sub.width === W && sub.height === H) return;
    if (sub) sub.dispose();
    sub = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: want, depthBuffer: true });
    msaa = want;
  }
  function blend() {
    mixMat.uniforms.tPrev.value = accA.texture; mixMat.uniforms.tNew.value = sub.texture; mixMat.uniforms.wNew.value = 1 / (k + 1);
    quad.material = mixMat; renderer.setRenderTarget(accB); renderer.render(qScene, qCam);
    const t = accA; accA = accB; accB = t; k++;
  }
  // jedna podklatka numer j
  function subframe(scene, o, j) {
    const s = sampleAt(j), ts = o.t - o.exposure * (1 - s.time);
    const p = o.pose(ts);
    cam.position.copy(p.position); cam.quaternion.copy(p.quaternion); cam.updateMatrixWorld(true);
    // punkt w otworze przysłony: przesunięcie kamery w płaszczyźnie obiektywu
    const R = o.aperture / 2, ax = s.lens[0] * R, ay = s.lens[1] * R;
    right.setFromMatrixColumn(cam.matrixWorld, 0); up.setFromMatrixColumn(cam.matrixWorld, 1);
    cam.position.addScaledVector(right, ax).addScaledVector(up, ay); cam.updateMatrixWorld(true);
    // ostrosłup ścięty: płaszczyzna ostrości (odległość focus) w tych samych pikselach; do tego ułamek piksela
    const n = o.near, sx = -ax / o.focus + s.pixel[0] * 2 * o.tanW / W + (o.cx || 0), sy = -ay / o.focus + s.pixel[1] * 2 * o.tanH / H + (o.cy || 0);
    cam.projectionMatrix.makePerspective((-o.tanW + sx) * n, (o.tanW + sx) * n, (o.tanH + sy) * n, (-o.tanH + sy) * n, n, o.far);
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    if (o.onSub) o.onSub(cam, j === o.first);
    renderer.setRenderTarget(sub); renderer.render(scene, cam);
    blend();
  }
  return {
    camera: cam, show, resize,
    get texture() { return accA ? accA.texture : null; }, get count() { return k; },
    // klatka: od nowa (samples podklatek) albo dołożenie podklatek do zatrzymanej klatki (add), do maxAdd łącznie
    render(scene, o) {
      if (!accA) return 0;
      const n = Math.max(1, Math.min(256, Math.round(o.samples || 1)));
      if (!o.add) k = 0;
      ensureSub(o.add ? Math.max(n, k) : n);
      const todo = o.add ? Math.max(0, Math.min(n, (o.maxAdd || 256) - k)) : n;
      o.first = k;
      const prev = renderer.getRenderTarget();
      for (let i = 0; i < todo; i++) subframe(scene, o, k);
      renderer.setRenderTarget(prev);
      showMat.uniforms.t.value = accA.texture;
      return todo;
    },
    dispose() { for (const rt of [sub, accA, accB]) if (rt) rt.dispose(); mixMat.dispose(); showMat.dispose(); quad.geometry.dispose(); showQuad.geometry.dispose(); },
  };
}
