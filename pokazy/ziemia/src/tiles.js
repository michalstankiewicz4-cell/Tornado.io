import { KZ, PI, RE, TAU, add, clamp, dot, gl, loadBmp, mul, nrm, ss } from './base.js';

/* ============================================================
   3. KAFELKI: mapa 32 768 px (miejscami 65 536 px) doczytywana tam, gdzie patrzy kamera
   ============================================================ */
/* kafelki leżą w arkuszach .webp po kilku sąsiadów; kilka ostatnich zdekodowanych arkuszy zostaje w pamięci */
const SH = new Map(); let shT = 0;
function sheet(g) { let e = SH.get(g); if (!e) { e = { p: loadBmp(`dane/kafelki/${g}.webp`) }; e.p.catch(() => SH.delete(g)); SH.set(g, e); } e.u = ++shT; return e; }
function shTrim() { while (SH.size > 5) { let w = null, b = Infinity; for (const [k, q] of SH) if (!q.n && q.u < b) { b = q.u; w = k; } if (!w) return; const q = SH.get(w); SH.delete(w); q.p.then((m) => m.close && m.close(), () => {}); } }
async function tileBmp(k) { const q = DATA.pk[k]; if (!q) throw new Error('brak ' + k); const e = sheet(q[0]); e.n = (e.n || 0) + 1; try { return await createImageBitmap(await e.p, q[1], q[2], q[3], q[3], { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); } finally { e.n--; shTrim(); } }
class Tiles {
  constructor(dir, max, layers, int, fmt, extra) {
    this.dir = dir; this.max = max; this.n = layers; this.fmt = fmt; this.extra = extra || new Set(); this.lv = extra ? max + 1 : max; const mk = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, v); return t; };
    this.a = { t: mk(), target: gl.TEXTURE_2D_ARRAY }; gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, int, 1040, 1040, layers); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    this.p = { t: mk(), target: gl.TEXTURE_2D_ARRAY }; gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA8, 64, 32, 6); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    this.tab = Array.from({ length: 6 }, () => new Uint8Array(64 * 32 * 4)); this.map = new Map(); this.free = [...Array(layers).keys()]; this.busy = new Set(); this.fail = new Map(); this.dirty = true; this.frame = 0; this.loaded = 0;
  }
  has(l, x, y) { return l <= this.max || l === this.max + 1 && this.extra.has(x + '_' + y); }
  put(k, bmp) { let L = this.free.pop(); if (L === undefined) { let w = null, b = Infinity; for (const [q, e] of this.map) if (!e.pin && e.use < b) { b = e.use; w = q; } if (w === null || b >= this.frame - 1) { bmp.close?.(); return false; } L = this.map.get(w).layer; this.map.delete(w); } gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.a.t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, L, 1040, 1040, 1, this.fmt, gl.UNSIGNED_BYTE, bmp); bmp.close?.(); this.map.set(k, { layer: L, use: this.frame, t: performance.now(), pin: +k[0] <= (this.dir === 't' ? 1 : 0) }); this.dirty = true; this.loaded++; return true; }
  async get(k) { if (this.busy.has(k) || this.map.has(k)) return; const f = this.fail.get(k); if (f && performance.now() < f) return; this.busy.add(k); try { const b = await tileBmp(`${this.dir}/${k}`); this.put(k, b); } catch (e) { this.fail.set(k, performance.now() + 8000); } this.busy.delete(k); }
  want(list) { this.frame++; const need = new Map(); for (const [l, x, y, w] of list) for (let q = Math.min(l, this.lv), X = x, Y = y; q >= 0; q--) { const d = l - q; const a = X >> d, b = Y >> d; if (!this.has(q, a, b)) continue; const k = `${q}_${a}_${b}`; need.set(k, (need.get(k) || 0) + w); } for (const [k] of need) { const e = this.map.get(k); if (e) e.use = this.frame; } const miss = [...need].filter(([k]) => !this.map.has(k) && !this.busy.has(k)).sort((a, b) => +a[0][0] - +b[0][0] || b[1] - a[1]); for (const [k] of miss) { if (this.busy.size >= 6) break; this.get(k); } this.missing = miss.length + this.busy.size; }
  table(now) { let fade = false; for (const e of this.map.values()) { e.f = clamp((now - e.t) / 450); if (e.f < 1) fade = true; } if (!this.dirty && !fade && !this.wasFade) return; this.wasFade = fade; this.dirty = false; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.p.t); for (let l = 0; l < 6; l++) { const w = 2 << l, h = 1 << l, T = this.tab[l]; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let q = l, e = null; for (; q >= 0; q--) { e = this.map.get(`${q}_${x >> (l - q)}_${y >> (l - q)}`); if (e) break; } const o = (y * 64 + x) * 4; if (!e) { T[o] = T[o + 1] = 0; T[o + 2] = 255; continue; } const par = q ? this.map.get(`${q - 1}_${x >> (l - q + 1)}_${y >> (l - q + 1)}`) : null; T[o] = e.layer; T[o + 1] = q; T[o + 2] = par ? Math.round(e.f * 255) : 255; T[o + 3] = par ? par.layer : 0; } gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, l, 64, 32, 1, gl.RGBA, gl.UNSIGNED_BYTE, T); } }
}
let VA = null, VN = null;
/* które kafelki widać: siatka promieni liczona na procesorze */
function feedback(cam) {
  const LA = [], LN = [], nx = 28, ny = 18, O = cam.o, px = cam.pix; let lit = 0, hits = 0, noc = 0; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const u = (i / nx * 2 - 1) * cam.tan[0], v = (j / ny * 2 - 1) * cam.tan[1], r = add(add(mul(cam.x, u), cam.y, v), cam.z, -1), d = nrm([r[0], r[1], r[2] * KZ]), b = dot(O, d), q = add(O, d, -b), c = 1 - dot(q, q); if (c < 0) continue; const t = -b - Math.sqrt(c); if (t < 0) continue; const p = add(O, d, t), n = nrm([p[0], p[1], p[2] * KZ]), cv = Math.max(-dot(d, p), .03), fp = t * RE * px / Math.sqrt(cv); const lv = Math.log2(40075 / 2048 / fp) + .35; const U = Math.atan2(n[1], n[0]) / TAU + .5, V = .5 - Math.asin(clamp(n[2], -1, 1)) / PI, m = dot(n, cam.sun); hits++; lit += ss(-.10, .25, m); if (lv < 5.4) void 0; const l = clamp(Math.ceil(lv), 0, VA.lv), at = (L) => [L, Math.min((2 << L) - 1, Math.floor(U * (2 << L))), Math.min((1 << L) - 1, Math.floor(V * (1 << L)))]; LA.push([...at(l), cv]); if (m < .1) { noc++; LN.push([...at(Math.min(l, 3)), cv]); } }
  VA.want(LA); if (LN.length) VN.want(LN); return { lit: hits ? lit / hits : 0, hits: hits / ((nx + 1) * (ny + 1)), noc };
}

export const setVA = (v) => (VA = v); // zapis z innych plików
export const setVN = (v) => (VN = v); // zapis z innych plików
export { Tiles, VA, VN, feedback };
