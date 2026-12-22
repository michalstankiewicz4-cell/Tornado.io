/* LifeKit — barwy dawcy jako obraz (js/models/life/genes/coat.js). Skóra każdego gatunku jest rozwijana na prostokąt:
   poziomo miejsce wzdłuż ciała (s — jak w donors.js), pionowo kąt dookoła; pod spodem przednia i tylna noga (biodro →
   palce). Dzięki temu wzór jaszczurki może leżeć na piórach, a pasy chomika na łuskach: miejsce odpowiada miejscu.
   Ssaki i ptaki: barwę daje ta sama funkcja stref, której używa ich zestaw. Gady i płazy: ten sam wzór GLSL, policzony
   raz na karcie graficznej. Zwraca { tex, w, h, axis(s, v, kolor), leg(front, t, v, kolor), uvAxis, uvLeg, REST }. */
import { THREE } from '../../../core/three-global.js';
import { HerpKit } from '../herpkit.js';
import { donor, S_TAIL } from './donors.js';
import { REST } from '../../../behaviors/life/chameleon-skin.js';

const TAU = Math.PI * 2, SIZE = { mammal: [768, 192], bird: [512, 96], herp: [1024, 256] }, half = () => 0.5;
const enc = (v) => { v = Math.max(0, Math.min(1, v)); return Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055)); }, dec = new Float32Array(256).map((_, i) => { const v = i / 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });

// ---------- strefy ptaka i ssaka w punkcie skóry (także długość pióra i włosa — dla pokrycia) ----------
const q0 = { x: 0, y: 0, z: 0, up: 0, side: 0, r: half };
/** pióro dawcy w miejscu (s, a): o.c, o.len, o.w (m w wielkości dawcy), o.k rodzaj wzoru, o.iri połysk */
export function featherAt(d, s, a, o, r = half) {
  const D = d.D, p = d.point(Math.max(s, S_TAIL + 0.001), a), hd = p.kind === 'head', u = d.u; o.iri = 0; o.k = 0; o.len = 0.012; o.w = 0.008; o.skip = false;
  q0.x = p.x / u; q0.y = p.y / u - D.hip - (hd ? D.nh[0] : 0); q0.z = p.z / u - (hd ? D.nh[1] : 0); q0.up = p.n.y; q0.side = Math.abs(p.n.x); q0.r = r; (hd ? D.headZone : D.zone)(o, q0); o.len *= u; o.w *= u; return o;
}
export function legFeatherAt(d, t, o, r = half) { const D = d.D; o.iri = 0; o.k = 0; o.skip = false; q0.x = D.leg.hx; q0.y = -t * (D.leg.a + D.leg.b); q0.z = 0; q0.up = 0; q0.side = 1; q0.r = r; D.legZone(o, q0); o.len *= d.u; o.w *= d.u; return o; }
const IND = { spotTop: false, tuft: 1 };
/** sierść dawcy: o.c, o.L ułamek długości, o.tk ciemne końce, o.f kierunek (x bok, y góra, z przód); de — odległość od oka */
export function furAt(d, s, a, o, de = 1) { const p = d.point(s, a); o.L = 1; o.tk = 0; d.D.zone(o, { kind: p.kind === 'tail' ? 'tail' : 'body', x: p.x, y: p.y, z: p.z, n: p.n, M: d.D.morphs[d.D.morph || 0], ind: IND, front: false, de, v: 0 }); return o; }
const nl = new THREE.Vector3();
export function legFurAt(d, front, t, a, o) { const G = front ? d.D.fore : d.D.hind; o.L = 1; o.tk = 0; nl.set(Math.sin(a), 0, Math.cos(a)); d.D.zone(o, { kind: 'leg', x: G.x, y: G.y - t * (G.a + G.b), z: G.z, n: nl, M: d.D.morphs[d.D.morph || 0], ind: IND, front, de: 1, v: t }); return o; }

// ---------- wzór gada policzony na karcie ----------
function bakeHerp(d, W, H) {
  const D = d.D, HL = H / 4, N = W * (H + 2 * HL), P = new Float32Array(N * 4), Q = new Float32Array(N * 4), ar = D.skin.around, S0 = d.fore ? 1 : 0;
  let along = 0, lx = null; for (let i = 0; i < W; i++) { const s = (i + 0.5) / W, c = d.point(s, 0); if (lx) along += Math.hypot(c.z - lx[0], c.y - lx[1]) / Math.max(1e-5, TAU * c.x / ar); lx = [c.z, c.y];
    for (let j = 0; j < H; j++) { const v = (j + 0.5) / H, p = d.point(s, v * TAU - Math.PI / 2), k = (j * W + i) * 4; P.set([p.x, p.y, p.z, 0], k); Q.set([p.n.x, p.n.y, p.n.z, along], k); } }
  for (const [row, G] of [[0, D.fore], [1, D.hind]]) { const g = row ? d.hind : d.fore; let al = 0; for (let i = 0; i < W; i++) { const t = (i + 0.5) / W; let R = 0.001, x = 0; if (S0) { const L = g.a + g.b + g.c; x = t * L; let q = 1; while (q < g.r.length - 1 && g.r[q][0] < x) q++; const [d0, r0] = g.r[q - 1], [d1, r1] = g.r[q]; R = r0 + (r1 - r0) * Math.max(0, Math.min(1, (x - d0) / Math.max(1e-6, d1 - d0))); al += L / W / Math.max(1e-5, TAU * R / (G.around || ar * 0.45)); }
    for (let j = 0; j < HL; j++) { const a = (j + 0.5) / HL * TAU - Math.PI / 2, k = ((H + row * HL + j) * W + i) * 4, at = S0 ? G.at : [0, 0.005, 0]; P.set([at[0] + x, at[1] + Math.sin(a) * R, at[2] + Math.cos(a) * R, row + 1], k); Q.set([0, Math.sin(a), Math.cos(a), al], k); } } }
  const cv = document.createElement('canvas'); cv.width = W; cv.height = N / W; const gl = cv.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true }), uni = D.uniforms ? D.uniforms({ THREE, S: (v) => v, r: half }) : {};
  const sh = (type, src) => { const o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; }, pg = gl.createProgram();
  gl.attachShader(pg, sh(gl.VERTEX_SHADER, '#version 300 es\nvoid main() { vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }'));
  gl.attachShader(pg, sh(gl.FRAGMENT_SHADER, `#version 300 es
precision highp float; precision highp sampler2D; uniform sampler2D tP, tQ; uniform float uScale, uSeed; ${Object.keys(uni).map((k) => `uniform ${uni[k].type} ${k};`).join(' ')} out vec4 frag; vec2 vC = vec2(${REST.a.toFixed(4)}, ${REST.m.toFixed(4)});
${HerpKit.NOISE}${HerpKit.SCALES[D.skin.type]}
${D.glsl}
vec3 enc(vec3 c) { c = clamp(c, 0.0, 1.0); return mix(1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, c * 12.92, step(c, vec3(0.0031308))); }
void main() { ivec2 i = ivec2(gl_FragCoord.xy); vec4 p = texelFetch(tP, i, 0), q = texelFetch(tQ, i, 0); float v = (gl_FragCoord.y < ${H.toFixed(1)} ? gl_FragCoord.y / ${H.toFixed(1)} : fract((gl_FragCoord.y - ${H.toFixed(1)}) / ${HL.toFixed(1)}));
  frag = vec4(enc(pattern(p.xyz, normalize(q.xyz), p.w, cellOf(vec2(q.w, v * ${ar.toFixed(1)})))), 1.0); }`));
  gl.linkProgram(pg); if (!gl.getProgramParameter(pg, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pg)); gl.useProgram(pg);
  let unit = 0; const T = (name, w, h, data) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, w, h, 0, gl.RGBA, gl.FLOAT, data); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); gl.uniform1i(gl.getUniformLocation(pg, name), unit++); };
  T('tP', W, N / W, P); T('tQ', W, N / W, Q); gl.uniform1f(gl.getUniformLocation(pg, 'uScale'), 1); gl.uniform1f(gl.getUniformLocation(pg, 'uSeed'), 7.31);
  for (const k in uni) if (uni[k].type === 'sampler2D') T(k, uni[k].value.image.width, uni[k].value.image.height, uni[k].value.image.data); else gl.uniform1f(gl.getUniformLocation(pg, k), k === 'uCalm' ? 0.2 : uni[k].value);
  gl.viewport(0, 0, W, N / W); gl.drawArrays(gl.TRIANGLES, 0, 3); const out = new Uint8Array(N * 4); gl.readPixels(0, 0, W, N / W, gl.RGBA, gl.UNSIGNED_BYTE, out); const lose = gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext(); return out;
}

const cache = {};
/** barwy dawcy; eye — z obwódką oka (tylko gdy głowa jest tego samego gatunku) */
export function coat(id, eye) {
  const d = donor(id), key = id + (eye && d.kit === 'mammal' ? '/e' : ''); if (cache[key]) return cache[key];
  const [W, H] = SIZE[d.kit], HL = H / 4, h = H + 2 * HL; let px;
  if (d.kit === 'herp') px = bakeHerp(d, W, H);
  else {
    px = new Uint8Array(W * h * 4); const o = { c: new THREE.Color(), f: new THREE.Vector3() }, E = d.D.eye.at, put = (i, j) => { const k = (j * W + i) * 4; px[k] = enc(o.c.r); px[k + 1] = enc(o.c.g); px[k + 2] = enc(o.c.b); px[k + 3] = 255; };
    for (let i = 0; i < W; i++) { const s = (i + 0.5) / W; for (let j = 0; j < H; j++) { const a = (j + 0.5) / H * TAU - Math.PI / 2; if (d.kit === 'bird') featherAt(d, s, a, o); else { const p = eye ? d.point(s, a) : null; furAt(d, s, a, o, p ? Math.hypot(Math.abs(p.x) - E[0], p.y - E[1], p.z - E[2]) : 1); } put(i, j); }
      for (let row = 0; row < 2; row++) for (let j = 0; j < HL; j++) { if (d.kit === 'bird') { if (row) legFeatherAt(d, s, o); else o.c.set(d.D.wing.cov); } else legFurAt(d, !row, s, (j + 0.5) / HL * TAU - Math.PI / 2, o); put(i, H + row * HL + j); } }
  }
  const tex = new THREE.DataTexture(px, W, h); tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.anisotropy = 4; tex.needsUpdate = true;
  const cl = (v, a, b) => Math.max(a, Math.min(b, v)), at = (x, y, c) => { const k = (Math.round(cl(y, 0, h - 1)) * W + Math.round(cl(x, 0, W - 1))) * 4; return c.setRGB(dec[px[k]], dec[px[k + 1]], dec[px[k + 2]]); };
  const cu = (s) => cl(s, 0.5 / W, 1 - 0.5 / W), rowY = (front) => H + (front ? 0 : HL);
  return (cache[key] = { d, tex, w: W, h, axis: (s, v, c) => at(s * W - 0.5, v * (H - 1), c), leg: (front, t, v, c) => at(t * W - 0.5, rowY(front) + v * (HL - 1), c),
    uvAxis: (s, v) => [cu(s), (0.5 + v * (H - 1)) / h], uvLeg: (front, t, v) => [cu(t), (rowY(front) + 0.5 + v * (HL - 1)) / h] });
}
