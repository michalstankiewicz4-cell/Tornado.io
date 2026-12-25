import * as THREE from 'three/webgpu';
import { bake, height, CAR, canopyAt, SPAWN } from './world.js';
import { makeTextures } from './textures.js';
import { setMaps, U, SunShadows } from './shading.js';
import { makeForest } from './trees.js';
import { makeTerrain, makeGrass, makeLitter, makeUndergrowth } from './ground.js';
import { makeHouse } from './house.js';
import { makeCar } from './car.js';
import { makeProps } from './props.js';
import { makeSlime } from './slime.js';
import { makeFaces } from './faces.js';
import { makeSky } from './sky.js';
import { makePost } from './post.js';
import { makePlayer } from './player.js';
import { makeAudio } from './audio.js';
import { tick } from './util.js';

const $ = id => document.getElementById(id);
// scale = ułamek rozdzielczości, reszta to gęstości i koszt efektów
const Q = {
  low: { name: 'Niska', scale: 0.62, max: 1, grass: 0.4, litter: 0.4, trees: 0.75, lod: [16, 48], sh: [1024, 1024, 1024], ao: false, rays: 5, blur: 4 },
  mid: { name: 'Średnia', scale: 0.8, max: 1, grass: 0.72, litter: 0.75, trees: 1, lod: [23, 62], sh: [2048, 2048, 1024], ao: true, rays: 7, blur: 6 },
  high: { name: 'Wysoka', scale: 1, max: 1, grass: 1, litter: 1, trees: 1, lod: [32, 84], sh: [2048, 2048, 2048], ao: true, rays: 9, blur: 7 },
  ultra: { name: 'Ultra', scale: 1, max: 1.5, grass: 1.5, litter: 1.5, trees: 1.15, lod: [46, 120], sh: [4096, 4096, 2048], ao: true, rays: 14, blur: 10 },
};
let saved; try { saved = localStorage.getItem('tornado.pokazy.skraj-lasu.jakosc'); } catch { }
const phone = matchMedia('(pointer:coarse)').matches, qName = Q[saved] ? saved : phone ? 'low' : 'mid', opt = Q[qName];
const say = (t, f) => { $('msg').textContent = t; if (f != null) $('bar').style.width = `${f * 100}%`; };

async function boot() {
  if (!navigator.gpu) throw new Error('Ta scena wymaga WebGPU. Otwórz ją w aktualnym Chrome lub Edge albo w Safari 26.');
  const renderer = new THREE.WebGPURenderer({ antialias: false, powerPreference: 'high-performance' });
  await renderer.init();
  if (!renderer.backend.isWebGPUBackend) throw new Error('Przeglądarka nie udostępniła karty graficznej przez WebGPU. Włącz akcelerację sprzętową i odśwież stronę.');
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.NoToneMapping;
  document.body.prepend(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(74, 1, 0.06, 900); camera.layers.enable(1);

  say('Rzeźbię teren i ścieżkę', 0.03); await tick();
  const world = bake(); say('Maluję korę, liście i ściółkę', 0.12); await tick();
  const T = await makeTextures(f => say('Maluję korę, liście i ściółkę', 0.12 + f * 0.4)); setMaps(world, T.noise);
  say('Sadzę las', 0.54); await tick();
  const cube = new THREE.CubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const { sky, sun } = makeSky(scene); sun.shadow.shadowNode = null;
  const shadows = new SunShadows(sun, opt.sh, true); sun.shadow.shadowNode = shadows;
  makeTerrain(T, scene); const forest = makeForest(T, scene, opt); say('Sieję trawę i paprocie', 0.68); await tick();
  makeGrass(T, scene, opt); makeLitter(T, scene, opt); const logs = makeUndergrowth(T, scene, forest);
  say('Stawiam domek i auto', 0.76); await tick();
  const before = scene.children.length; makeHouse(T, scene, cube.texture); makeCar(scene, cube.texture); const extras = makeProps(T, scene);
  const audio = makeAudio(), solid = [...forest.colliders, ...logs, ...extras], player = makePlayer(camera, renderer.domElement, solid, audio.step);
  const slime = makeSlime(scene, cube.texture, shadows, audio, solid), faces = makeFaces(T, scene, forest, audio);

  // odbicia w lakierze i szybach: jednorazowe zdjęcie otoczenia auta
  say('Fotografuję odbicia do lakieru i szyb', 0.82); await tick();
  const cp = new THREE.Vector3(CAR.x, height(CAR.x, CAR.z) + 1.5, CAR.z), dir = new THREE.Vector3(0, 0, -1);
  U.cam.value.copy(cp); sky.position.copy(cp); forest.update(cp, true); shadows.update(cp, dir, true);
  const cc = new THREE.CubeCamera(0.3, 900, cube); cc.position.copy(cp); scene.add(cc);
  const late = scene.children.slice(before); late.forEach(o => { o.userData.v = o.visible; o.visible = false; });
  cc.update(renderer, scene); late.forEach(o => { o.visible = o.userData.v; }); scene.remove(cc); cube.texture.needsPMREMUpdate = true;

  const post = makePost(renderer, scene, camera, shadows, opt);
  let k = 1; const resize = () => { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio, opt.max) * opt.scale * k); renderer.setSize(w, h); camera.aspect = w / h; camera.fov = w > h ? 74 : 88; camera.updateProjectionMatrix(); };
  addEventListener('resize', resize); resize();

  const look = new THREE.Vector3(); let frame = 0;
  function step(dt) {
    player.update(dt); slime.update(dt, player); faces.update(dt, player); camera.updateMatrixWorld(); U.cam.value.copy(camera.position); U.frame.value = frame++ % 64; sky.position.copy(camera.position);
    camera.getWorldDirection(look); look.y = 0; look.normalize(); forest.update(camera.position); shadows.update(camera.position, look, frame < 3);
    post.lens.yawRate.value = Math.max(-0.05, Math.min(0.05, player.vyaw * 0.007)); post.render(dt);
    audio.update(dt, player.t, canopyAt(player.x, player.z), player.breath);
  }
  window.__app = { THREE, renderer, scene, camera, player, slime, faces, forest, shadows, post, step, U, opt };
  say('Kompiluję shadery', 0.9); await tick(); await tick();
  if (location.hash === '#test') { window.__ready = true; return; }
  step(0.016); await tick(); step(0.016); say('', 1);
  $('load').hidden = true; $('go').hidden = false; $('start').classList.add('ready');

  const locked = () => document.pointerLockElement === renderer.domElement;
  const play = () => { player.active = true; document.body.classList.add('on'); audio.start(); if (!phone) { try { renderer.domElement.requestPointerLock()?.catch?.(() => { }); } catch { } } };
  $('go').onclick = play; renderer.domElement.addEventListener('click', () => { if (player.active && !phone && !locked()) play(); });
  document.addEventListener('pointerlockchange', () => { if (!locked() && player.active && !phone) { player.active = false; document.body.classList.remove('on'); $('go').textContent = 'Wróć na ścieżkę'; } });
  document.querySelectorAll('[data-q]').forEach(b => { b.setAttribute('aria-pressed', b.dataset.q === qName); b.onclick = () => { try { localStorage.setItem('tornado.pokazy.skraj-lasu.jakosc', b.dataset.q); } catch { } location.reload(); }; });
  addEventListener('keydown', e => { if (e.code === 'KeyM') audio.toggle(); if (e.code === 'KeyH') $('hud').hidden = !$('hud').hidden; if (e.code === 'KeyF') { const f = post.lens.fx; f.value = f.value ? 0 : 1; post.lens.k.value = f.value ? 0.42 : 0.05; } });

  // zegar kamery i pilnowanie płynności: obraz schodzi z rozdzielczości, zanim zacznie rwać
  const t0 = Date.UTC(2026, 7, 14, 14, 32, 7), begin = performance.now(); let last = begin, acc = 0, n = 0, hold = 0;
  renderer.setAnimationLoop(now => {
    const raw = (now - last) / 1000; last = now; const dt = Math.min(0.05, Math.max(0.001, raw)); step(dt);
    if (raw < 0.5) { acc += raw; n++; }
    if (acc > 1.5) { const ms = acc / n * 1000; $('fps').textContent = `${Math.round(1000 / ms)} kl./s`; if (hold > 0) hold--; else if (ms > 25 && k > 0.55) { k *= 0.87; resize(); hold = 2; } acc = n = 0; }
    $('clock').textContent = new Date(t0 + now - begin).toISOString().slice(0, 19).replace('T', ' ');
  });
}
boot().catch(e => { console.error(e); $('load').hidden = true; $('err').hidden = false; $('err').textContent = e.message; });
