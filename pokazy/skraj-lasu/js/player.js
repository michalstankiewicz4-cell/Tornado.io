// Ruch ciała i kamery na piersi: krok, bezwładność tułowia, wstrząsy, kolizje, klawiatura, mysz, dotyk.
import { height, SPAWN, HOUSE, CAR, wearAt, canopyAt } from './world.js';
import { clamp, lerp, noise } from './util.js';

export function makePlayer(camera, dom, circles, onStep) {
  const s = { x: SPAWN.x, z: SPAWN.z, vx: 0, vz: 0, yaw: SPAWN.yaw, pitch: -0.03, cy: SPAWN.yaw, cp: -0.03, vyaw: 0, phase: 0, crouch: 0, y: height(SPAWN.x, SPAWN.z), active: false, breath: 0, jolt: 0, joltV: 0, roll: 0, rollV: 0, speed: 0, foot: 1, t: 0, sens: 1 };
  const keys = new Set(), grid = new Map(), joy = { x: 0, y: 0 };
  for (const c of circles) { const k = `${Math.floor(c[0] / 4)},${Math.floor(c[1] / 4)}`; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(c); }
  addEventListener('keydown', e => { if (!s.active) return; keys.add(e.code); if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); }); addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
  const look = (dx, dy, k) => { s.yaw -= dx * k * s.sens; s.pitch = clamp(s.pitch - dy * k * s.sens, -1.25, 1.2); };
  let drag = false;
  addEventListener('mousemove', e => { if (s.active && (document.pointerLockElement === dom || drag)) look(clamp(e.movementX, -160, 160), clamp(e.movementY, -160, 160), 0.0019); });
  dom.addEventListener('mousedown', () => { drag = true; }); addEventListener('mouseup', () => { drag = false; });
  const touches = new Map();
  dom.addEventListener('touchstart', e => { for (const t of e.changedTouches) touches.set(t.identifier, { x: t.clientX, y: t.clientY, ox: t.clientX, oy: t.clientY, move: t.clientX < innerWidth * 0.42 }); e.preventDefault(); }, { passive: false });
  dom.addEventListener('touchmove', e => { for (const t of e.changedTouches) { const q = touches.get(t.identifier); if (!q) continue; if (q.move) { joy.x = clamp((t.clientX - q.ox) / 55, -1, 1); joy.y = clamp((t.clientY - q.oy) / 55, -1, 1); } else look(t.clientX - q.x, t.clientY - q.y, 0.005); q.x = t.clientX; q.y = t.clientY; } e.preventDefault(); }, { passive: false });
  const end = e => { for (const t of e.changedTouches) { if (touches.get(t.identifier)?.move) joy.x = joy.y = 0; touches.delete(t.identifier); } }; dom.addEventListener('touchend', end); dom.addEventListener('touchcancel', end);

  const boxes = [[HOUSE.x, HOUSE.z, HOUSE.rot, 4.35, 3.35], [HOUSE.x + Math.sin(HOUSE.rot) * 3.9, HOUSE.z + Math.cos(HOUSE.rot) * 3.9, HOUSE.rot, 1.35, 0.95], [CAR.x, CAR.z, CAR.rot, 2.6, 1.2]];
  function collide() {
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const c of grid.get(`${Math.floor(s.x / 4) + i},${Math.floor(s.z / 4) + j}`) || []) { const dx = s.x - c[0], dz = s.z - c[1], d = Math.hypot(dx, dz); if (d < c[2] && d > 1e-4) { s.x = c[0] + dx / d * c[2]; s.z = c[1] + dz / d * c[2]; } }
    for (const [bx, bz, rot, hw, hd] of boxes) { const c = Math.cos(rot), q = Math.sin(rot), dx = s.x - bx, dz = s.z - bz; let lx = dx * c - dz * q, lz = dx * q + dz * c; if (Math.abs(lx) < hw && Math.abs(lz) < hd) { if (hw - Math.abs(lx) < hd - Math.abs(lz)) lx = Math.sign(lx) * hw; else lz = Math.sign(lz) * hd; s.x = bx + lx * c + lz * q; s.z = bz - lx * q + lz * c; } }
    s.x = clamp(s.x, -72, 104); s.z = clamp(s.z, -82, 82);
  }
  s.update = dt => {
    s.t += dt;
    let fx = joy.x, fz = joy.y; const K = (...c) => c.some(q => keys.has(q)) ? 1 : 0;
    fx += K('KeyD', 'ArrowRight') - K('KeyA', 'ArrowLeft'); fz += K('KeyS', 'ArrowDown') - K('KeyW', 'ArrowUp');
    const l = Math.hypot(fx, fz); if (l > 1) { fx /= l; fz /= l; }
    const run = K('ShiftLeft', 'ShiftRight') && fz < 0, cr = K('KeyC', 'ControlLeft'); s.crouch += (cr - s.crouch) * Math.min(1, dt * 7);
    const v = (run ? 4.3 : 1.65) * (1 - s.crouch * 0.5), c = Math.cos(s.yaw), q = Math.sin(s.yaw), a = Math.min(1, dt * (l ? 5.5 : 8));
    s.vx += ((fx * c + fz * q) * v - s.vx) * a; s.vz += ((-fx * q + fz * c) * v - s.vz) * a;
    const px = s.x, pz = s.z; s.x += s.vx * dt; s.z += s.vz * dt; collide();
    const sp = Math.hypot(s.x - px, s.z - pz) / Math.max(dt, 1e-4); s.speed = sp;
    s.phase += dt * sp * (sp > 2.6 ? 2.35 : 4.0); // połówka cyklu = jeden krok
    const f = Math.sin(s.phase) >= 0 ? 1 : -1; if (f !== s.foot) { s.foot = f; if (sp > 0.4) { const k = clamp(sp / 4.3, 0.25, 1); s.joltV -= 0.32 * k + 0.05; s.rollV += f * 0.12 * k; onStep(k, canopyAt(s.x, s.z), wearAt(s.x, s.z)); } }
    s.breath = lerp(s.breath, sp > 2.6 ? 1 : 0, dt * 0.35);
    // sprężyny: uderzenie stopy i przechył tułowia
    s.joltV += (-s.jolt * 190 - s.joltV * 15) * dt; s.jolt += s.joltV * dt; s.rollV += (-s.roll * 110 - s.rollV * 11) * dt; s.roll += s.rollV * dt;
    const oy = s.cy; s.cy += (s.yaw - s.cy) * (1 - Math.exp(-dt * 13)); s.cp += (s.pitch - s.cp) * (1 - Math.exp(-dt * 14)); s.vyaw = lerp(s.vyaw, (s.cy - oy) / Math.max(dt, 1e-3), 0.4);
    const m = clamp(sp / 1.65, 0, 1.9), ph = s.phase, T = s.t, n = (a, b) => noise(T * a + b, b) - 0.5, br = Math.sin(T * (1.5 + s.breath * 2.6)) * (0.0035 + s.breath * 0.011);
    const gy = height(s.x, s.z); s.y += (gy - s.y) * Math.min(1, dt * 11);
    const bx = Math.cos(ph) * 0.022 * m, by = -Math.abs(Math.cos(ph)) * 0.03 * m + s.jolt * 1.3 + br, cc = Math.cos(s.cy), sq = Math.sin(s.cy);
    camera.position.set(s.x + bx * cc, s.y + 1.44 - s.crouch * 0.55 + by, s.z - bx * sq);
    camera.rotation.set(s.cp + s.jolt * 0.55 + Math.sin(ph * 2 + 0.6) * 0.0075 * m + n(0.7, 3) * 0.018 + n(5, 8) * 0.004 * (1 + m) + br * 0.8, s.cy + Math.cos(ph + 0.4) * 0.013 * m + n(0.55, 21) * 0.022 + n(6, 31) * 0.004 * (1 + m), s.roll * 0.85 + Math.sin(ph) * 0.011 * m + clamp(s.vyaw * -0.018, -0.07, 0.07) + n(0.45, 41) * 0.018, 'YXZ');
  };
  return s;
}
