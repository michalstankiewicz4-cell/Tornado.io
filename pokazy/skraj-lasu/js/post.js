// Obraz z kamery nasobnej: AO, smugi światła, TAA, rozmycie ruchu, automatyczna ekspozycja, rybie oko, matryca i kompresja.
import * as THREE from 'three/webgpu';
import {
  Fn, If, Loop, float, int, vec2, vec3, vec4, mat4, uniform, texture, uv, pass, mrt, output, positionWorld, mix, smoothstep, dot, max, min, exp, log2, exp2, pow, abs, sin, floor, fract, screenCoordinate, screenSize, rtt, getViewPosition, length, select, time
} from 'three/tsl';
import { ao } from 'three/addons/tsl/display/GTAONode.js';
import { traa } from 'three/addons/tsl/display/TRAANode.js';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { U, ign, hash, worldMap, noiseLod } from './shading.js';
import { SUN } from './world.js';

const LUM = vec3(0.2126, 0.7152, 0.0722);

export function makePost(renderer, scene, camera, shadows, opt) {
  const pipe = new THREE.RenderPipeline(renderer); pipe.outputColorTransform = false;
  const cur = uniform(new THREE.Matrix4()), prev = uniform(new THREE.Matrix4());
  const velNode = Fn(() => { const a = cur.mul(vec4(positionWorld, 1)), b = prev.mul(vec4(positionWorld, 1)); return vec4(a.xy.div(a.w).sub(b.xy.div(b.w)), 0, 1); })();
  const sp = pass(scene, camera, { samples: 0 }); sp.setMRT(mrt({ output, velocity: velNode }));
  const color = sp.getTextureNode('output'), depth = sp.getTextureNode('depth'), vel = sp.getTextureNode('velocity');
  const pInv = uniform(camera.projectionMatrixInverse), cWorld = uniform(camera.matrixWorld), hazeK = uniform(1);

  let aoTex = null;
  if (opt.ao) { const g = ao(depth, null, camera); g.resolutionScale = 0.5; g.radius.value = 0.55; g.thickness.value = 0.6; g.samples.value = 9; g.scale.value = 1.25; g.useTemporalFiltering = true; aoTex = g.getTextureNode(); }

  const composite = Fn(() => {
    const p = uv(), c = color.sample(p).rgb.min(vec3(400)).toVar(), z = depth.sample(p).r.toVar(), sky = z.greaterThanEqual(0.99999);
    const vp = getViewPosition(p, z.min(0.99999), pInv), wp = cWorld.mul(vec4(vp, 1)).xyz, ray = wp.sub(U.cam).toVar(), d = select(sky, float(420), length(ray)).toVar(); ray.assign(ray.normalize());
    if (aoTex) c.mulAssign(select(sky, float(1), mix(1, aoTex.sample(p).r.pow(1.15), smoothstep(70, 30, d).mul(0.88))));
    // rozproszenie w powietrzu: bliskie smugi próbkują mapę cieni, dal jest zamglona równo
    const mu = dot(ray, vec3(SUN)), g = 0.76, ph = float((1 - g * g) * 0.0796).div(pow(float(1 + g * g).sub(mu.mul(2 * g)), 1.5)).add(0.035);
    const S = shadows.defs[1], n = opt.rays, reach = min(d, 48), lit = float(0).toVar(), j = ign(screenCoordinate.xy.add(U.frame.mul(5.31)));
    if (n) { Loop({ start: int(0), end: int(n), type: 'int', condition: '<' }, ({ i }) => { const q = U.cam.add(ray.mul(reach.mul(float(i).add(j).div(n)))), s = S.matrix.mul(vec4(q, 1)).xyz; lit.addAssign(texture(S.depth, vec2(s.x, s.y.oneMinus())).compare(s.z.sub(0.001)).mul(exp(max(q.y.sub(U.cam.y).sub(1), 0).mul(-0.06)))); }); lit.divAssign(n); } else lit.assign(0.35);
    const beta = hazeK.mul(0.0013), tr = exp(d.mul(beta).negate()), inside = worldMap(U.cam.xz).g;
    const amb = vec3(0.62, 0.78, 1.0).mul(mix(1.35, 0.75, inside)), sunC = U.sunColor;
    const near = sunC.mul(ph).mul(lit).mul(reach).mul(beta).mul(mix(1.0, 3.2, inside)), farS = sunC.mul(ph).mul(max(d.sub(48), 0)).mul(beta).mul(0.3);
    const hz = select(sky, float(0.12), tr.oneMinus());
    c.assign(mix(c, amb, hz).add(near).add(select(sky, vec3(0), farS)));
    return vec4(c, 1);
  })();
  const beauty = rtt(composite); beauty.renderTarget.texture.type = THREE.HalfFloatType;
  const taa = traa(beauty, depth, vel, camera); taa.useSubpixelCorrection = true;
  const taaTex = taa.getTextureNode();

  // --- automatyczna ekspozycja (pomiar centralnie ważony, z bezwładnością) ---
  const RT = (w, h) => new THREE.RenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const lumRT = RT(24, 14), exA = RT(1, 1), exB = RT(1, 1);
  const quad = new THREE.QuadMesh(), src = texture(taa._resolveRenderTarget.texture), hist = texture(exA.texture), rate = uniform(1), copyMat = new THREE.NodeMaterial(), lumMat = new THREE.NodeMaterial(), exMat = new THREE.NodeMaterial();
  lumMat.fragmentNode = Fn(() => { const s = float(0).toVar(); for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) s.addAssign(log2(dot(src.sample(uv().add(vec2((x - 1) / 72, (y - 1) / 42))).level(0).rgb, LUM).clamp(0.002, 60))); return vec4(s.div(9), 0, 0, 1); })();
  const lumT = texture(lumRT.texture);
  exMat.fragmentNode = Fn(() => {
    const s = float(0).toVar(), w = float(0).toVar();
    Loop({ start: int(0), end: int(24), type: 'int', condition: '<' }, ({ i }) => { Loop({ start: int(0), end: int(14), type: 'int', condition: '<', name: 'j' }, ({ j }) => { const p = vec2(float(i).add(0.5).div(24), float(j).add(0.5).div(14)), k = exp(length(p.sub(vec2(0.5, 0.54)).mul(vec2(1.5, 1.7))).pow(2).mul(-2.4)); s.addAssign(lumT.sample(p).level(0).r.mul(k)); w.addAssign(k); }); });
    const target = s.div(w).negate().add(log2(float(0.135))).clamp(-5, 2.6), old = hist.sample(vec2(0.5)).level(0).r;
    return vec4(mix(old, target, rate), 0, 0, 1);
  })();
  copyMat.fragmentNode = texture(exB.texture).sample(vec2(0.5)).level(0);
  const exTex = texture(exA.texture), exposure = exp2(exTex.sample(vec2(0.5)).level(0).r);

  // --- rozmycie ruchu ---
  const shutter = uniform(0.5);
  const mb = rtt(Fn(() => {
    const p = uv(), v = vel.sample(p).xy.mul(vec2(0.5, -0.5)).mul(shutter).toVar(), L = length(v).max(1e-6); v.mulAssign(min(L, 0.05).div(L));
    const j = ign(screenCoordinate.xy.add(U.frame.mul(2.3))).sub(0.5), acc = vec3(0).toVar(), n = opt.blur;
    for (let i = 0; i < n; i++) acc.addAssign(taaTex.sample(p.add(v.mul(float((i + 0.5) / n - 0.5).add(j.div(n))))).rgb);
    return vec4(acc.div(n).mul(exposure), 1);
  })()); mb.renderTarget.texture.type = THREE.HalfFloatType;
  const bl = bloom(mb, 0.12, 0.7, 1.5).getTextureNode();

  // --- obiektyw, matryca, kompresja ---
  const lens = { k: uniform(0.42), yawRate: uniform(0), fx: uniform(1) };
  const tone = c => { const x = c.max(0).mul(1.22), y = vec3(1).sub(exp(x.negate())), g = y.pow(vec3(1 / 2.2)); return mix(g, g.mul(g).mul(vec3(3).sub(g.mul(2))), 0.74); };
  pipe.outputNode = Fn(() => {
    const p = uv(), asp = screenSize.x.div(screenSize.y), q = p.sub(0.5).mul(vec2(asp, 1)).toVar(), r2 = dot(q, q), rm = asp.mul(asp).add(1).mul(0.25), f = r2.mul(lens.k).add(1).div(rm.mul(lens.k).add(1));
    const at = s => q.mul(f.mul(s)).div(vec2(asp, 1)).add(0.5).add(vec2(p.y.sub(0.5).mul(lens.yawRate), 0));
    const w = at(1).toVar(), px = vec2(1).div(screenSize), ca = r2.mul(0.0042).mul(lens.fx);
    const base = vec3(mb.sample(at(float(1).add(ca))).r, mb.sample(w).g, mb.sample(at(float(1).sub(ca))).b).toVar();
    // agresywne wyostrzanie z procesora kamery + rozmyty kolor (podpróbkowanie chrominancji)
    const n = mb.sample(w.add(vec2(0, px.y.mul(1.25)))).rgb, s = mb.sample(w.sub(vec2(0, px.y.mul(1.25)))).rgb, e = mb.sample(w.add(vec2(px.x.mul(1.25), 0))).rgb, o = mb.sample(w.sub(vec2(px.x.mul(1.25), 0))).rgb;
    const halo = bl.sample(w).rgb, smear = float(1).add(smoothstep(0.55, 0.8, noiseLod(p.mul(vec2(0.55, 0.33))).r).mul(1.1));
    const c0 = tone(base.add(halo.mul(smear))), blur = tone(n.add(s).add(e).add(o).mul(0.25).add(halo.mul(smear))), l0 = dot(c0, LUM), sharp = l0.sub(dot(blur, LUM)).mul(0.85).mul(lens.fx).clamp(-0.09, 0.09);
    const c = mix(vec3(l0), mix(c0, blur.sub(dot(blur, LUM)).add(l0), 0.6), 0.86).add(sharp).toVar();
    // tania matryca: zimno-zielone cienie, żółtawe światła, podniesiona czerń
    const l = dot(c, LUM); c.mulAssign(mix(vec3(0.95, 1.03, 1.0), vec3(1.025, 1.005, 0.955), smoothstep(0.1, 0.75, l))); c.assign(c.mul(0.985).add(vec3(0.007, 0.01, 0.011)));
    const rr = length(p.sub(0.5).mul(vec2(mix(asp, 1.35, 0.5), 1.12))); c.mulAssign(smoothstep(1.12, 0.45, rr).mul(0.62).add(0.38));
    // szum: drobny + kolorowe plamy, silniejszy w cieniach i przy podbitej czułości
    const fr = U.frame, g1 = hash(screenCoordinate.xy.add(fr.mul(vec2(17.3, 9.1)))), g2 = hash(screenCoordinate.xy.add(fr.mul(vec2(5.7, 23.9))).add(91)), cell = floor(screenCoordinate.xy.div(2)).add(fr.mul(vec2(3.1, 7.7)));
    const iso = exposure.mul(0.03).add(0.016).min(0.038).mul(mix(1.35, 0.4, l)).mul(lens.fx);
    c.addAssign(g1.add(g2).sub(1).mul(iso)); c.addAssign(vec3(hash(cell), hash(cell.add(37)), hash(cell.add(71))).sub(0.5).mul(iso.mul(0.75)));
    // ślad bloków 8x8 na płaskich plamach
    const bk = floor(screenCoordinate.xy.div(8)); c.addAssign(hash(bk.add(floor(fr.div(6)))).sub(0.5).mul(0.010).mul(smoothstep(0.03, 0.0, abs(sharp))).mul(lens.fx));
    return vec4(c.clamp(), 1);
  })();

  let first = 0; const M = new THREE.Matrix4();
  return {
    pipe, lens, shutter, hazeK, taa,
    dbg: { scene: sp.renderTarget, beauty: beauty.renderTarget, taa: taa._resolveRenderTarget, mb: mb.renderTarget, lum: lumRT, exA, exB },
    reset() { first = 0; },
    render(dt) {
      camera.updateMatrixWorld(); camera.updateProjectionMatrix();
      M.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); prev.value.copy(first ? cur.value : M); cur.value.copy(M);
      shutter.value = Math.min(1, 0.011 / Math.max(dt, 0.004));
      pipe.render();
      rate.value = first < 6 ? 1 : 1 - Math.exp(-dt * 2.1); first++;
      const old = renderer.getRenderTarget();
      renderer.setRenderTarget(lumRT); quad.material = lumMat; quad.render(renderer);
      renderer.setRenderTarget(exB); quad.material = exMat; quad.render(renderer);
      renderer.setRenderTarget(exA); quad.material = copyMat; quad.render(renderer); renderer.setRenderTarget(old);
    },
  };
}
