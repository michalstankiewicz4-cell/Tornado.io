/* Ruch krwinek w odcinku żyłki. Bez obrazu, więc działa w wątku i w node.
   Jednostki: µm i sekundy prawdziwego czasu (spowolnienie robi strona). Oś naczynia to x, odcinek jest zamknięty w pętlę o długości L.
   Krwinka czerwona to 7 kulek: środek i sześć na obwodzie. Płyn niesie każdą kulkę z prędkością w jej miejscu, kulki różnych krwinek
   i ściana odpychają się, a błona ciągnie całość z powrotem do krążka. Koziołkowanie, wyginanie i ścisk wychodzą z tego same. */
export const R = 20, L = 240, OS = 1500, N_CZ = 1000, N_PL = 50, TOCZ = 36;   // promień, długość odcinka, prędkość w osi µm/s, liczby komórek, toczenie neutrofila µm/s
const NP = 2.6, OBW = 2.75, KO = 1.22, KS = 1.05, PLR = 1.15, S3 = Math.sqrt(3) / 2;   // wykładnik profilu, promień obwodu kulek, promienie kulek
const CS = [1, .5, -.5, -1, -.5, .5], SN = [0, S3, S3, 0, -S3, -S3];
export const pred = (r) => OS * (1 - Math.pow(Math.min(r / R, 1), NP) * .97);      // profil spłaszczony, jak w krwi, a nie parabola
export const scin = (r) => OS * NP * Math.pow(Math.min(r / R, 1), NP - 1) / R;
function los(z) { let a = z >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export function ruch(ziarno = 7) {
  const u = los(ziarno), N = N_CZ * 7, M = N + N_PL, X = new Float32Array(M), Y = new Float32Array(M), Z = new Float32Array(M), Q = new Float32Array(N_CZ * 18), PN = new Float32Array(N_PL * 3);
  /* białe: dwa neutrofile toczące się po ścianie i limfocyt niesiony prądem; [x, y, z, promień, rodzaj, kąt na ścianie] i obrót */
  const B = [{ r: 6.5, k: 0, f: .33, x: 60 }, { r: 6.2, k: 0, f: 2.72, x: 178 }, { r: 4.1, k: 1, x: 128, y: 4, z: -7 }].map((b) => ({ ...b, q: [0, 0, 0, 1], v: 0 }));
  for (const b of B) if (b.k === 0) { b.y = Math.cos(b.f) * (R - b.r + .35); b.z = Math.sin(b.f) * (R - b.r + .35); }
  for (let i = 0; i < N_CZ; i++) {
    const rr = Math.sqrt(u()) * (R - 3.2), f = u() * 6.283, x = u() * L, y = Math.cos(f) * rr, z = Math.sin(f) * rr; let a = u() * 2 - 1, b = u() * 6.283, c = Math.sqrt(1 - a * a);
    const n = [a, c * Math.cos(b), c * Math.sin(b)], h = Math.abs(n[0]) < .8 ? [1, 0, 0] : [0, 1, 0]; let e = [n[1] * h[2] - n[2] * h[1], n[2] * h[0] - n[0] * h[2], n[0] * h[1] - n[1] * h[0]]; const l = Math.hypot(...e); e = e.map((v) => v / l); const g = [n[1] * e[2] - n[2] * e[1], n[2] * e[0] - n[0] * e[2], n[0] * e[1] - n[1] * e[0]];
    X[i * 7] = x; Y[i * 7] = y; Z[i * 7] = z; for (let k = 0; k < 6; k++) { const j = i * 7 + 1 + k; X[j] = x + OBW * (CS[k] * e[0] + SN[k] * g[0]); Y[j] = y + OBW * (CS[k] * e[1] + SN[k] * g[1]); Z[j] = z + OBW * (CS[k] * e[2] + SN[k] * g[2]); }
  }
  for (let i = 0; i < N_PL; i++) { const f = u() * 6.283, rr = R * (i % 5 ? .88 + .05 * u() : .85 * Math.sqrt(u())); X[N + i] = u() * L; Y[N + i] = Math.cos(f) * rr; Z[N + i] = Math.sin(f) * rr; const a = u() * 2 - 1, b = u() * 6.283, c = Math.sqrt(1 - a * a); PN.set([a, c * Math.cos(b), c * Math.sin(b)], i * 3); }
  const H = 2.5, nx = Math.floor(L / H), hx = L / nx, ny = Math.ceil(2 * R / H) + 1, NC = nx * ny * ny, ST = new Int32Array(NC + 1), CE = new Int32Array(M), ID = new Int32Array(M), sx = new Float32Array(M), sy = new Float32Array(M), sz = new Float32Array(M), sr = new Float32Array(M), sc = new Int32Array(M);
  const RAD = new Float32Array(M); for (let j = 0; j < M; j++) RAD[j] = j >= N ? PLR : j % 7 ? KO : KS;
  const SAS = []; for (let dz = -1; dz < 2; dz++) for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) if (dz > 0 || (dz === 0 && (dy > 0 || (dy === 0 && dx > 0)))) SAS.push([dx, dy, dz]);
  const kam = { on: 0, x: 0, y: 0, z: 0, r: 5, dx: 0, dy: 0, dz: 0, r2: 5 };   /* wolne miejsce przed kamerą: stożek od (x,y,z) o wektor d, promień od r do r2 */
  const obroc = (q, ax, ay, az, w) => { const s = Math.sin(w / 2), c = Math.cos(w / 2), x = ax * s, y = ay * s, z = az * s, [a, b, d, e] = q; q[0] = c * a + x * e + y * d - z * b; q[1] = c * b - x * d + y * e + z * a; q[2] = c * d + x * b - y * a + z * e; q[3] = c * e - x * a - y * b - z * d; const l = Math.hypot(...q); for (let i = 0; i < 4; i++) q[i] /= l; };

  function zderzenia() {
    ST.fill(0); for (let j = 0; j < M; j++) { let x = X[j] % L; if (x < 0) x += L; const i = Math.min(nx - 1, (x / hx) | 0), a = Math.max(0, Math.min(ny - 1, ((Y[j] + R) / H) | 0)), b = Math.max(0, Math.min(ny - 1, ((Z[j] + R) / H) | 0)); const c = (b * ny + a) * nx + i; CE[j] = c; ST[c + 1]++; }
    for (let c = 0; c < NC; c++) ST[c + 1] += ST[c]; const P = ST.slice(0, NC); for (let j = 0; j < M; j++) { const k = P[CE[j]]++; ID[k] = j; sx[k] = X[j]; sy[k] = Y[j]; sz[k] = Z[j]; sr[k] = RAD[j]; sc[k] = j < N ? (j / 7) | 0 : j; }
    const para = (i, j) => { if (sc[i] === sc[j]) return; let dx = sx[i] - sx[j]; dx -= L * Math.round(dx / L); const m = sr[i] + sr[j]; if (dx > m || dx < -m) return; const dy = sy[i] - sy[j], dz = sz[i] - sz[j], d2 = dx * dx + dy * dy + dz * dz; if (d2 >= m * m || d2 < 1e-8) return; const d = Math.sqrt(d2), k = (m - d) / d * .42; sx[i] += dx * k; sy[i] += dy * k; sz[i] += dz * k; sx[j] -= dx * k; sy[j] -= dy * k; sz[j] -= dz * k; };
    for (let cz = 0; cz < ny; cz++) for (let cy = 0; cy < ny; cy++) for (let cx = 0; cx < nx; cx++) {
      const c = (cz * ny + cy) * nx + cx, a = ST[c], b = ST[c + 1]; if (a === b) continue;
      for (let i = a; i < b; i++) for (let j = i + 1; j < b; j++) para(i, j);
      for (const [dx, dy, dz] of SAS) { const y = cy + dy, z = cz + dz; if (y < 0 || y >= ny || z >= ny) continue; const c2 = (z * ny + y) * nx + (cx + dx + nx) % nx, a2 = ST[c2], b2 = ST[c2 + 1]; for (let i = a; i < b; i++) for (let j = a2; j < b2; j++) para(i, j); }
    }
    for (let k = 0; k < M; k++) { const j = ID[k]; X[j] = sx[k]; Y[j] = sy[k]; Z[j] = sz[k]; }
    for (const b of B) { let fx = 0, fy = 0, fz = 0; for (let j = 0; j < M; j++) { let dx = X[j] - b.x; dx -= L * Math.round(dx / L); const m = b.r + RAD[j] * .85; if (dx > m || dx < -m) continue; const dy = Y[j] - b.y, dz = Z[j] - b.z, d2 = dx * dx + dy * dy + dz * dz; if (d2 >= m * m || d2 < 1e-6) continue; const d = Math.sqrt(d2), k = (m - d) / d; X[j] += dx * k; Y[j] += dy * k; Z[j] += dz * k; fx -= dx * k; fy -= dy * k; fz -= dz * k; } if (b.k === 1) { const o = .03; b.x += fx * o; b.y += fy * o; b.z += fz * o; const r = Math.hypot(b.y, b.z), m = R - b.r - .3; if (r > m) { b.y *= m / r; b.z *= m / r; } } }
    if (kam.on) { const l2 = kam.dx * kam.dx + kam.dy * kam.dy + kam.dz * kam.dz || 1; for (let j = 0; j < M; j++) { let dx = X[j] - kam.x; dx -= L * Math.round(dx / L); let dy = Y[j] - kam.y, dz = Z[j] - kam.z; const h = Math.min(1, Math.max(0, (dx * kam.dx + dy * kam.dy + dz * kam.dz) / l2)); dx -= kam.dx * h; dy -= kam.dy * h; dz -= kam.dz * h; const m = kam.r + (kam.r2 - kam.r) * h, d2 = dx * dx + dy * dy + dz * dz; if (d2 >= m * m || d2 < 1e-6) continue; const d = Math.sqrt(d2), k = Math.min((m - d) / d, .5 / d); X[j] += dx * k; Y[j] += dy * k; Z[j] += dz * k; } }
    for (let j = 0; j < M; j++) { const m = R - .25 - RAD[j], r2 = Y[j] * Y[j] + Z[j] * Z[j]; if (r2 > m * m) { const k = m / Math.sqrt(r2); Y[j] *= k; Z[j] *= k; } }
  }

  /* jeden krok: dt prawdziwego czasu w sekundach; przesunięcie w osi najwyżej ok. 0,8 µm */
  function krok(dt, plynie = 1) {
    const w = Math.min(dt * OS / .5, 2), kb = 1 - Math.pow(1 - .10, w), kp = 1 - Math.pow(1 - .30, w), lis = 1 - Math.pow(.62, w);
    if (plynie) {
      for (let j = 0; j < N; j++) X[j] += pred(Math.sqrt(Y[j] * Y[j] + Z[j] * Z[j])) * dt;
      for (let i = 0; i < N_PL; i++) { const j = N + i, r = Math.hypot(Y[j], Z[j]) || 1e-4, g = -scin(r), ry = Y[j] / r, rz = Z[j] / r; X[j] += pred(r) * dt; let a = PN[i * 3], b = PN[i * 3 + 1], c = PN[i * 3 + 2]; const pr = b * ry + c * rz, W = -.82, ex = .5 * g * pr, er = .5 * g * a, pe = 2 * ex * a; a += dt * (ex + W * (ex - a * pe)); b += dt * (-er * ry + W * (er * ry - b * pe)); c += dt * (-er * rz + W * (er * rz - c * pe)); const l = Math.hypot(a, b, c); PN[i * 3] = a / l; PN[i * 3 + 1] = b / l; PN[i * 3 + 2] = c / l; }
      for (const b of B) { if (b.k === 0) { b.x += TOCZ * dt; obroc(b.q, 0, -Math.sin(b.f), Math.cos(b.f), -TOCZ * dt / b.r); } else { const r = Math.hypot(b.y, b.z) || 1e-4; b.x += pred(r) * dt * .97; obroc(b.q, 0, -b.z / r, b.y / r, -.5 * scin(r) * dt); } if (b.x >= L) b.x -= L; }
      /* siła nośna przy ścianie: miękkie krwinki odsuwają się od niej, więc przy ścianie zostaje sama plazma i tam trafiają płytki */
      for (let i = 0; i < N_CZ; i++) { const j = i * 7, r = Math.hypot(Y[j], Z[j]); if (r < 6) continue; const d = Math.max(R - r, 1.5), v = scin(r) * dt * .10 * 36 / (d * d) / r; for (let k = 0; k < 7; k++) { Y[j + k] -= Y[j] * v; Z[j + k] -= Z[j] * v; } }
    }
    zderzenia();
    for (let i = 0; i < N_CZ; i++) {
      const o = i * 7; let cx = 0, cy = 0, cz = 0; for (let k = 0; k < 7; k++) { cx += X[o + k]; cy += Y[o + k]; cz += Z[o + k]; } cx /= 7; cy /= 7; cz /= 7;
      let ax = 0, ay = 0, az = 0, bx = 0, by = 0, bz = 0; for (let k = 0; k < 6; k++) { const j = o + 1 + k, c = CS[k], s = SN[k]; ax += X[j] * c; ay += Y[j] * c; az += Z[j] * c; bx += X[j] * s; by += Y[j] * s; bz += Z[j] * s; }
      let nX = ay * bz - az * by, nY = az * bx - ax * bz, nZ = ax * by - ay * bx, l = Math.hypot(nX, nY, nZ) || 1; nX /= l; nY /= l; nZ /= l;
      let eX = ax + by * nZ - bz * nY, eY = ay + bz * nX - bx * nZ, eZ = az + bx * nY - by * nX; const q = eX * nX + eY * nY + eZ * nZ; eX -= q * nX; eY -= q * nY; eZ -= q * nZ; l = Math.hypot(eX, eY, eZ) || 1; eX /= l; eY /= l; eZ /= l; const fX = nY * eZ - nZ * eY, fY = nZ * eX - nX * eZ, fZ = nX * eY - nY * eX;
      for (let k = 0; k < 7; k++) { const j = o + k, c = k ? OBW * CS[k - 1] : 0, s = k ? OBW * SN[k - 1] : 0, dx = cx + c * eX + s * fX - X[j], dy = cy + c * eY + s * fY - Y[j], dz = cz + c * eZ + s * fZ - Z[j], dn = dx * nX + dy * nY + dz * nZ, h = kb - kp; X[j] += kp * dx + h * dn * nX; Y[j] += kp * dy + h * dn * nY; Z[j] += kp * dz + h * dn * nZ; }
      if (X[o] >= L) for (let k = 0; k < 7; k++) X[o + k] -= L; else if (X[o] < 0) for (let k = 0; k < 7; k++) X[o + k] += L;
      /* powierzchnia środkowa jako wielomian: c + a0 (u²+v²) + a u + b v + d (u²−v²) + e 2uv, gdzie (u, v) = 1 na obwodzie kulek */
      const p = i * 18, wy = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]; for (let m = 0; m < 3; m++) { const A = m === 0 ? X : m === 1 ? Y : Z, c = A[o]; let s0 = 0, a = 0, b = 0, d = 0, e = 0; for (let k = 0; k < 6; k++) { const v = A[o + 1 + k] - c, cc = CS[k], ss = SN[k]; s0 += v; a += v * cc; b += v * ss; d += v * (cc * cc - ss * ss); e += v * 2 * cc * ss; } wy[m] = c; wy[3 + m] = s0 / 6; wy[6 + m] = a / 3; wy[9 + m] = b / 3; wy[12 + m] = d / 3; wy[15 + m] = e / 3; }
      const skok = Math.abs(wy[0] - Q[p]) > 20; for (let m = 0; m < 18; m++) Q[p + m] = skok || m < 3 ? wy[m] : Q[p + m] + (wy[m] - Q[p + m]) * lis;
    }
    for (let j = N; j < M; j++) { if (X[j] >= L) X[j] -= L; else if (X[j] < 0) X[j] += L; }
  }

  /* gęstość krwinek w siatce: z niej obraz liczy, ile światła dochodzi */
  const GX = 96, GY = 20, G = new Float32Array(GX * GY * GY), G8 = new Uint8Array(G.length);
  function gestosc() { G.fill(0); const sX = GX / L, sY = GY / (2 * R), vol = 94 / 7 * sX * sY * sY; for (let j = 0; j < N; j++) { const x = X[j] * sX - .5 + GX, y = (Y[j] + R) * sY - .5, z = (Z[j] + R) * sY - .5, i = Math.floor(x), a = Math.floor(y), b = Math.floor(z), fx = x - i, fy = y - a, fz = z - b; for (let q = 0; q < 8; q++) { const yy = a + (q >> 1 & 1), zz = b + (q >> 2); if (yy < 0 || zz < 0 || yy >= GY || zz >= GY) continue; G[(zz * GY + yy) * GX + (i + (q & 1)) % GX] += vol * (q & 1 ? fx : 1 - fx) * (q & 2 ? fy : 1 - fy) * (q & 4 ? fz : 1 - fz); } } for (let i = 0; i < G.length; i++) G8[i] = Math.min(255, G[i] * 200); return G8; }
  for (let i = 0; i < 90; i++) krok(1 / 3000, 0);
  function stan() { const p = new Float32Array(N_PL * 6), b = new Float32Array(B.length * 9); for (let i = 0; i < N_PL; i++) p.set([X[N + i], Y[N + i], Z[N + i], PN[i * 3], PN[i * 3 + 1], PN[i * 3 + 2]], i * 6); B.forEach((q, i) => b.set([q.x, q.y, q.z, q.r, q.k, ...q.q], i * 9)); return { q: Q.slice(), p, b, g: gestosc().slice() }; }
  return { krok, stan, kam, X, Y, Z, PN, B, Q, N, M, dalej(t) { const n = Math.max(1, Math.ceil(t * OS / .7)); for (let i = 0; i < n; i++) krok(t / n); } };
}
