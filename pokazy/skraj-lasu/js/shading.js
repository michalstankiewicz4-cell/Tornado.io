// Wspólne klocki TSL: mapa świata, wiatr, instancje, model światła dla liści, kaskady cieni.
import * as THREE from 'three/webgpu';
import {
  Fn, If, float, vec2, vec3, vec4, ivec2, uniform, attribute, texture, positionLocal, normalLocal, normalView, positionWorld, positionViewDirection,
  diffuseColor, BRDF_Lambert, sin, cos, mix, smoothstep, dot, max, abs, fract, time, varying, screenCoordinate, shadow, transformNormalToView, select, cameraPosition, normalWorld
} from 'three/tsl';
import { SIZE, SUN } from './world.js';

export const U = {
  wind: uniform(0.55), frame: uniform(0), cam: uniform(new THREE.Vector3()), slime: uniform(new THREE.Vector3(1e4, 0, 0)), vp: uniform(new THREE.Matrix4()), vpOld: uniform(new THREE.Matrix4()), sun: uniform(SUN),
  sunColor: uniform(new THREE.Color(1, 0.9, 0.74).multiplyScalar(14)),
};
let WORLD, NOISE;
export const setMaps = (w, n) => { WORLD = w; NOISE = n; };
export const worldMap = xz => texture(WORLD, xz.div(SIZE).add(0.5)).level(0);
export const noiseAt = uv => texture(NOISE, uv);
export const noiseLod = uv => texture(NOISE, uv).level(0);
export const ign = p => fract(float(52.9829189).mul(fract(dot(p, vec2(0.06711056, 0.00583715)))));
export const hash = p => { const a = fract(vec3(p.x, p.y, p.x).mul(0.1031)), b = a.add(dot(a, a.yzx.add(33.33))); return fract(b.x.add(b.y).mul(b.z)); };

// podmuchy przesuwające się po terenie
export const gust = xz => {
  const a = noiseLod(xz.mul(0.011).sub(vec2(time.mul(0.021), time.mul(0.012)))).r;
  return smoothstep(0.35, 0.72, a).mul(0.9).add(0.18).mul(U.wind);
};
// zaciemnienie światła nieba pod koronami; h = wysokość nad gruntem
export const canopyAO = (h = 0) => {
  const m = varying(worldMap(positionWorld.xz).g);
  return mix(float(1), float(0.34).add(smoothstep(0, 16, float(h)).mul(0.4)), m);
};

// --- własne instancje: iPos = xyz + skala, iRot = obrót, odcień, faza, pochylenie ---
export const instanced = (geo, pos, rot, count) => {
  const g = new THREE.InstancedBufferGeometry();
  g.index = geo.index; for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]);
  g.setAttribute('iPos', pos); g.setAttribute('iRot', rot); g.instanceCount = count;
  return g;
};
export const instMesh = (geo, pos, rot, count, mat, shadowOn = true) => {
  const m = new THREE.Mesh(instanced(geo, pos, rot, count), mat);
  m.frustumCulled = false; m.castShadow = shadowOn; m.receiveShadow = true; m.matrixAutoUpdate = false;
  return m;
};
const rotY = (v, a) => { const s = sin(a), c = cos(a); return vec3(v.x.mul(c).add(v.z.mul(s)), v.y, v.z.mul(c).sub(v.x.mul(s))); };
// kind: 'wood' | 'leaf' | 'static'
export const placeInstance = (kind, bend = 1) => Fn(() => {
  const ip = attribute('iPos', 'vec4'), ir = attribute('iRot', 'vec4');
  const p = positionLocal.toVar(), a = ir.x;
  p.assign(rotY(vec3(p.x.add(p.y.mul(ir.w)), p.y, p.z), a));
  normalLocal.assign(rotY(normalLocal, a).normalize());
  const w = p.mul(ip.w).toVar();
  if (kind !== 'static') {
    const g = gust(ip.xz), t = time, h = max(w.y, 0);
    const sway = h.mul(h).mul(0.00085 * bend).mul(g);
    const ph = ir.z.mul(6.283);
    w.x.addAssign(sway.mul(sin(t.mul(0.9).add(ph)).mul(0.6).add(0.8)));
    w.z.addAssign(sway.mul(cos(t.mul(0.73).add(ph)).mul(0.5).add(0.4)));
    if (kind === 'leaf') {
      const d = attribute('aData', 'vec3'), q = d.y.mul(6.283).add(ph);
      const f = g.mul(d.z);
      w.x.addAssign(sin(t.mul(2.1).add(q)).mul(0.055).add(sin(t.mul(6.3).add(q.mul(3))).mul(0.018)).mul(f));
      w.y.addAssign(sin(t.mul(2.7).add(q.mul(2))).mul(0.05).mul(f));
      w.z.addAssign(cos(t.mul(2.4).add(q.mul(1.7))).mul(0.045).mul(f));
    }
  }
  return w.add(ip.xyz);
})();

// światło przechodzące przez liść + miękki połysk; reszta jak Lambert
class LeafLight extends THREE.PhongLightingModel {
  constructor(trans, gloss) { super(false); this.trans = trans; this.gloss = gloss; }
  direct(d, b) {
    super.direct(d, b);
    const { lightDirection: L, lightColor, reflectedLight } = d;
    const back = normalView.dot(L).negate().clamp(), thru = positionViewDirection.dot(L.negate()).clamp().pow(4);
    const tc = diffuseColor.rgb.mul(vec3(1.3, 1.22, 0.55));
    reflectedLight.directDiffuse.addAssign(lightColor.mul(BRDF_Lambert({ diffuseColor: tc })).mul(back.mul(0.65).add(thru.mul(0.9)).add(0.1)).mul(this.trans));
    const H = L.add(positionViewDirection).normalize(), s = normalView.dot(H).clamp().pow(22);
    reflectedLight.directSpecular.addAssign(lightColor.mul(s.mul(this.gloss)).mul(normalView.dot(L).clamp()));
  }
}
export class LeafMaterial extends THREE.MeshLambertNodeMaterial {
  constructor(p, trans = 1, gloss = 0.05) { super(p); this.trans = trans; this.gloss = gloss; }
  setupLightingModel() { return new LeafLight(this.trans, this.gloss); }
}
export const flatNormal = () => transformNormalToView(varying(normalLocal)).normalize();

// --- cienie: trzy kaskady, dwie dalsze odświeżane tylko po przejściu kawałka drogi ---
class LwLight extends THREE.Object3D { constructor() { super(); this.target = new THREE.Object3D(); this.castShadow = true; } }
const RANGE = 230;
const VOGEL = n => Array.from({ length: n }, (_, i) => { const r = Math.sqrt((i + 0.5) / n), a = i * 2.39996; return [Math.cos(a) * r, Math.sin(a) * r]; });

export class SunShadows extends THREE.ShadowBaseNode {
  constructor(light, sizes, gpu) {
    super(light);
    const f = SUN.clone().negate(), r = new THREE.Vector3().crossVectors(f, new THREE.Vector3(0, 1, 0)).normalize(), u = new THREE.Vector3().crossVectors(r, f);
    this.axes = { r, u, f };
    this.defs = [{ half: 13, move: 0 }, { half: 46, move: 5 }, { half: 165, move: 30 }].map((d, i) => {
      const lw = new LwLight(), s = light.shadow.clone(), c = s.camera;
      c.left = c.bottom = -d.half; c.right = c.top = d.half; c.near = 0; c.far = RANGE; c.updateProjectionMatrix();
      s.mapSize.set(sizes[i], sizes[i]); s.autoUpdate = false; s.needsUpdate = false;
      s.bias = -[0.0002, 0.0005, 0.0016][i]; s.normalBias = [0.015, 0.05, 0.2][i];
      // warstwy: 1 = bliska trawa i ściółka (tylko pierwsza kaskada)
      c.layers.mask = i === 0 ? 0b100011 : 0b100001;
      if (gpu) s.filterNode = i === 2 ? null : penumbra(d.half * 2, i === 0 ? 7 : 6);
      lw.shadow = s;
      const node = shadow(lw, s), rt = new THREE.RenderTarget(sizes[i], sizes[i]);
      const dt = new THREE.DepthTexture(sizes[i], sizes[i]); dt.compareFunction = THREE.LessEqualCompare; dt.minFilter = dt.magFilter = THREE.LinearFilter;
      rt.depthTexture = dt; node.setupRenderTarget = () => ({ shadowMap: rt, depthTexture: dt });
      return { ...d, lw, shadow: s, node, depth: dt, center: uniform(new THREE.Vector3(1e6, 0, 0)), matrix: uniform(s.matrix), size: sizes[i] };
    });
  }
  setup(builder) {
    return Fn(() => {
      this.setupShadowPosition(builder);
      const ret = float(1).toVar(), R = vec3(this.axes.r), Up = vec3(this.axes.u);
      const dist = c => { const d = positionWorld.sub(c); return max(abs(dot(d, R)), abs(dot(d, Up))); };
      const j = ign(screenCoordinate.xy.add(U.frame.mul(3.7))).mul(0.14).add(0.83);
      const [a, b, c] = this.defs;
      If(dist(a.center).lessThan(j.mul(a.half)), () => { ret.assign(a.node); })
        .ElseIf(dist(b.center).lessThan(j.mul(b.half)), () => { ret.assign(b.node); })
        .Else(() => { ret.assign(c.node); });
      return ret;
    })();
  }
  update(cam, dir, force) {
    const { r, u } = this.axes;
    this.defs.forEach((d, i) => {
      // bliską kaskadę przesuwam w stronę patrzenia
      const p = cam.clone().addScaledVector(dir, i === 0 ? 8.5 : i === 1 ? 14 : 0);
      if (!force && d.move && p.distanceTo(d.center.value) < d.move) return;
      const t = d.half * 2 / d.size, a = Math.round(p.dot(r) / t) * t, b = Math.round(p.dot(u) / t) * t;
      const q = p.clone().addScaledVector(r, a - p.dot(r)).addScaledVector(u, b - p.dot(u));
      d.center.value.copy(q);
      d.lw.position.copy(q).addScaledVector(SUN, RANGE * 0.5); d.lw.target.position.copy(q);
      d.lw.updateMatrixWorld(); d.lw.target.updateMatrixWorld();
      d.shadow.needsUpdate = true;
    });
  }
}
// półcień rosnący z odległością od przeszkody (tarcza słoneczna, a nie punkt)
function penumbra(width, taps) {
  const search = 0.24 / width, blk = VOGEL(5), pcf = VOGEL(taps);
  return Fn(({ depthTexture, shadowCoord, shadow: s }) => {
    const size = s.mapSize.x, z = shadowCoord.z, uv = shadowCoord.xy;
    const a = ign(screenCoordinate.xy.add(U.frame.mul(5.588))).mul(6.2832), ca = cos(a), sa = sin(a);
    const rot = v => vec2(ca.mul(v[0]).sub(sa.mul(v[1])), sa.mul(v[0]).add(ca.mul(v[1])));
    const sum = float(0).toVar(), n = float(0).toVar(), out = float(1).toVar();
    for (const o of blk) {
      const d = texture(depthTexture).load(ivec2(uv.add(rot(o).mul(search)).clamp(0, 0.9995).mul(size))).r.toVar();
      const hit = select(d.lessThan(z.sub(0.0004)), float(1), float(0)); sum.addAssign(d.mul(hit)); n.addAssign(hit);
    }
    If(n.greaterThan(0), () => {
      const r = z.sub(sum.div(n)).mul(RANGE * 0.0078 / width).clamp(0.75 / size, search);
      const acc = float(0).toVar();
      for (const o of pcf) acc.addAssign(texture(depthTexture, uv.add(rot(o).mul(r))).compare(z));
      out.assign(acc.div(taps));
    });
    return out;
  });
}
export const mossy = (col, amount) => {
  const n = noiseAt(positionWorld.xz.mul(0.31).add(positionWorld.y.mul(0.23)));
  const k = smoothstep(0.42, 0.75, normalWorld.y.mul(0.45).add(n.r.mul(0.75)).add(amount).sub(0.25)).clamp();
  return mix(col, vec3(0.048, 0.058, 0.019).mul(n.b.mul(1.1).add(0.5)), k);
};
