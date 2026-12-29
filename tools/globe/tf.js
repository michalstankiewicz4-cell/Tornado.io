/* Wypiekanie modeli na planetę (tools/globe/tf.js): zapis położeń wierzchołków z karty (transform feedback), wczytany przed skryptami strony.
   Każdy program dostaje do zapisu gl_Position; gdy window.__cap jest ustawione, rysowanie trójkątów trafia do __cap.list zamiast na ekran.
   W OpenGL ES 3.0 podczas zapisu nie wolno rysować z numerami, więc wierzchołki idą jako punkty, a trójkąty składa się tutaj z bufora numerów. */
(() => {
  const P = WebGL2RenderingContext.prototype, L = P.linkProgram, PTS = P.drawArraysInstanced; P.linkProgram = function (p) { this.transformFeedbackVaryings(p, ['gl_Position'], this.INTERLEAVED_ATTRIBS); return L.call(this, p); };
  // strony bez three.js: gdy jest window.__vp, macierz uVP na ekranie zastępuje nasza kamera, a tło i podłoże (rysunki z 3 wierzchołków) odpadają
  const LOC = P.getUniformLocation, UM = P.uniformMatrix4fv, scr = (g) => g.getParameter(g.FRAMEBUFFER_BINDING) === null; P.getUniformLocation = function (p, n) { const l = LOC.call(this, p, n); if (l) l.__n = n; return l; };
  P.uniformMatrix4fv = function (l, t, m, ...r) { return UM.call(this, l, t, window.__vp && l && l.__n === 'uVP' && scr(this) ? window.__vp : m, ...r); };
  for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) { const D = P[k]; P[k] = function (...a) {
    const C = window.__cap; if (window.__vp) { if (!scr(this)) return D.apply(this, a); if ((k.startsWith('drawElements') ? a[1] : a[2]) <= 5) return undefined; } if (!C || a[0] !== 4) return D.apply(this, a); const el = k.startsWith('drawElements'), cnt = el ? a[1] : a[2], N = k.endsWith('Instanced') ? a[a.length - 1] : 1; if (!(cnt * N > 0) || cnt * N > 3e7) return undefined;
    let ix, lo = 0, hi; if (el) { const T = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array }[a[2]]; ix = new T(cnt); this.getBufferSubData(this.ELEMENT_ARRAY_BUFFER, a[3], ix); hi = 0; for (const i of ix) if (i > hi) hi = i; hi++; } else { lo = a[1]; hi = lo + cnt; }
    const nv = hi - lo, B = this.TRANSFORM_FEEDBACK_BUFFER, b = this.createBuffer(), q = new Float32Array(nv * N * 4), out = new Float32Array(cnt * N * 4); this.bindBuffer(B, b); this.bufferData(B, q.byteLength, this.STREAM_READ); this.bindBufferBase(B, 0, b); this.enable(this.RASTERIZER_DISCARD); this.beginTransformFeedback(0); PTS.call(this, 0, lo, nv, N); this.endTransformFeedback(); this.disable(this.RASTERIZER_DISCARD); this.getBufferSubData(B, 0, q); this.bindBufferBase(B, 0, null); this.deleteBuffer(b);
    for (let n = 0, o = 0; n < N; n++) for (let i = 0; i < cnt; i++, o += 4) { const e = (n * nv + (ix ? ix[i] : i)) * 4; out[o] = q[e]; out[o + 1] = q[e + 1]; out[o + 2] = q[e + 2]; out[o + 3] = q[e + 3]; } C.list.push([C.name, out, N]); return undefined;
  }; }
})();
