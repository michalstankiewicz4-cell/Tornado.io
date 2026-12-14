// CompositeKit — złożenie klatki montażu przed potokiem kamery (LookPipeline): korekcja barwna każdego ujęcia
// w świetle liniowym (ekspozycja w działkach przysłony, temperatura i odcień bieli, nasycenie, kontrast wokół
// 18 % szarości w skali logarytmicznej), przenikanie dwóch ujęć, przejście do czerni. Napisy — osobną warstwą
// na gotowy obraz (płótno 2D → tekstura), żeby tonemapping ich nie zmieniał.
// createComposite(renderer) → { render(texA, gradeA, texB, gradeB, mix, fade, w, h) → tekstura HDR, overlay, drawOverlay(target) }
import * as THREE from '../../../vendor/three/three.module.js';

const VERT = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const FRAG = /* glsl */`
precision highp float;
uniform sampler2D tA, tB; uniform vec4 gA, gB; uniform float cA, cB, mixAB, fade, hasB; varying vec2 vUv;
// g: x — ekspozycja (działki), y — temperatura, z — odcień, w — nasycenie; c — kontrast
vec3 grade(vec3 c, vec4 g, float k) {
  c *= exp2(g.x);
  c *= vec3(1.0 + g.y * 0.25, 1.0 - g.z * 0.18, 1.0 - g.y * 0.25);
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = max(mix(vec3(l), c, g.w), 0.0);
  return 0.18 * pow(c / 0.18 + 1e-6, vec3(k));
}
void main() {
  vec3 a = grade(texture2D(tA, vUv).rgb, gA, cA);
  if (hasB > 0.5) a = mix(grade(texture2D(tB, vUv).rgb, gB, cB), a, mixAB);
  gl_FragColor = vec4(a * (1.0 - fade), 1.0);
}`;

export function createComposite(renderer) {
  const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, depthTest: false, depthWrite: false,
    uniforms: { tA: { value: null }, tB: { value: null }, gA: { value: new THREE.Vector4(0, 0, 0, 1) }, gB: { value: new THREE.Vector4(0, 0, 0, 1) }, cA: { value: 1 }, cB: { value: 1 }, mixAB: { value: 1 }, fade: { value: 0 }, hasB: { value: 0 } } });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); quad.frustumCulled = false;
  const scene = new THREE.Scene(); scene.add(quad); const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  let rt = null;
  // obraz złożonej klatki dla potoku kamery (look.render(show, cam))
  const showMat = new THREE.MeshBasicMaterial({ toneMapped: false }); const showQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), showMat); showQuad.frustumCulled = false;
  const show = new THREE.Scene(); show.add(showQuad);
  // napisy: płótno 2D na całe płótno WebGL, nakładane na gotowy obraz
  const canvas = document.createElement('canvas');
  // tekstura płótna — nowa przy każdej zmianie rozmiaru (raz przydzielona pamięć karty ma stały rozmiar; mniejsze
  // płótno wgrane w starą trafiłoby tylko w jej róg)
  const mkTex = () => { const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; return t; };
  let tex = mkTex();
  const ovMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false });
  const ov = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), ovMat); ov.frustumCulled = false; const ovScene = new THREE.Scene(); ovScene.add(ov);
  const g4 = (v, g) => v.set(g.exposure, g.temperature, g.tint, g.saturation);
  return {
    show, camera: cam, canvas,
    render(texA, gradeA, texB, gradeB, mix, fade, w, h) {
      if (!rt || rt.width !== w || rt.height !== h) { if (rt) rt.dispose(); rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false }); }
      const u = mat.uniforms;
      u.tA.value = texA; g4(u.gA.value, gradeA); u.cA.value = gradeA.contrast;
      u.hasB.value = texB ? 1 : 0; u.tB.value = texB || texA; if (texB) { g4(u.gB.value, gradeB); u.cB.value = gradeB.contrast; }
      u.mixAB.value = mix; u.fade.value = fade;
      const prev = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.setRenderTarget(prev);
      showMat.map = rt.texture; showMat.needsUpdate = true;
      return rt.texture;
    },
    // płótno napisów w rozmiarze w × h (piksele płótna WebGL); draw(g) rysuje; potem nałożenie na obraz na ekranie
    overlay(w, h, draw) {
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; tex.dispose(); tex = mkTex(); ovMat.map = tex; ovMat.needsUpdate = true; }
      const g = canvas.getContext('2d'); g.clearRect(0, 0, w, h); const any = draw(g); tex.needsUpdate = true; return any !== false;
    },
    drawOverlay() { const ac = renderer.autoClear; renderer.autoClear = false; renderer.setRenderTarget(null); renderer.render(ovScene, cam); renderer.autoClear = ac; },
    dispose() { if (rt) rt.dispose(); mat.dispose(); showMat.dispose(); ovMat.dispose(); tex.dispose(); },
  };
}
