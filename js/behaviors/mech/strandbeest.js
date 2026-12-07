// Strandbeest w ruchu (środowisko ląd): bryły i sworznie z modelu (js/models/mech/linkage/strandbeest.js) w świecie
// brył sztywnych XPBD (js/behaviors/mech/rigid.js), grunt z hitboksami, wiatr.
//
// Napęd jest tylko jeden — wiatr. Działa siłami w punktach brył:
//   • łopaty wirnika Savoniusa: każdy z 10 pasków łopaty dostaje siłę parcia F = ½·ρ·Cd·A·|vn|·vn wzdłuż swojej
//     normalnej, gdzie vn — składowa prędkości powietrza względem paska (wiatr − prędkość paska); od strony wklęsłej
//     Cd = 2,3, od wypukłej 1,2 (pomiary półwalca) — ta różnica daje moment na wale; zasłanianie łopat pominięte,
//   • rury (nogi, rama, wał): opór walca w poprzek przepływu, Cd = 1,1, siła w środku odcinka.
// Wał obraca się, bo działa na niego moment od łopat; nogi kroczą, bo czopy wału pchają pręty przez sworznie,
// a stopy stoją na piasku dzięki tarciu (hitboksy z gruntem). Niczego nie ustawiamy kątem.
//
// createStrandbeest({ ground, model, substeps }) → { world, model, byKey, step(dt, wind: [vx, vy, vz]), state }
import { createRigid } from './rigid.js';

export const RHO_AIR = 1.2, CD_CONCAVE = 2.3, CD_CONVEX = 1.2, CD_TUBE = 1.1;

export function createStrandbeest({ ground, model, substeps = 40 }) {
  const world = createRigid({ ground, substeps });
  const byKey = {};
  for (const p of model.parts) {
    const loc = (w) => [w[0] - p.x[0], w[1] - p.x[1], w[2] - p.x[2]];
    const b = world.addBody({ m: p.m, I: p.I, x: p.x, colliders: p.colliders.map((c) => ({ ...c, p: loc(c.p) })), name: p.key });
    b.part = p;
    b.tubes = (p.segs || []).map(([a, c, s]) => ({ a: loc(a), b: loc(c), d: s && s.D ? s.D : 0.032 }));
    byKey[p.key] = b;
  }
  for (const pn of model.pins) world.addPin(byKey[pn.a], byKey[pn.b], pn.p, pn.axis, { half: pn.half, damping: pn.damping, points: pn.points });

  // paski łopat w układzie wału: środek, normalna ku stronie wklęsłej, pole
  const crank = byKey.crank, strips = [];
  for (const bk of model.parts.find((q) => q.kind === 'crank').buckets) {
    for (const s of bk.segs) {
      const a = (s.a0 + s.a1) / 2, ax = bk.cx + bk.rb * Math.cos(a), ay = bk.rb * Math.sin(a);   // względem osi wału (x0, axisY)
      const pw = [crank.part.axisPt[0] + ax, crank.part.axisPt[1] + ay, bk.zc];
      strips.push({ p: [pw[0] - crank.x[0], pw[1] - crank.x[1], pw[2] - crank.x[2]], n: [-Math.cos(a), -Math.sin(a), 0], A: bk.rb * (s.a1 - s.a0) * bk.w });
    }
  }
  crank.strips = strips;

  const state = { torque: 0, power: 0, omega: 0, speed: 0, x: 0, dist: 0, feet: 0, gap: 0, windF: 0 };
  const x0 = world.bodies.find((b) => b.part.kind === 'frame').x[0];
  const _p = [0, 0, 0], _n = [0, 0, 0], _v = [0, 0, 0], _F = [0, 0, 0];
  const axisW = [0, 0, 0];

  function windForces(wind) {
    let torque = 0, Fx = 0;
    world.dirToWorld(crank, [0, 0, 1], axisW);
    for (const s of strips) {
      world.toWorld(crank, s.p, _p); world.dirToWorld(crank, s.n, _n); world.pointVel(crank, _p, _v);
      const rx = wind[0] - _v[0], ry = wind[1] - _v[1], rz = wind[2] - _v[2], vn = rx * _n[0] + ry * _n[1] + rz * _n[2];
      const cd = vn > 0 ? CD_CONVEX : CD_CONCAVE, f = 0.5 * RHO_AIR * cd * s.A * Math.abs(vn) * vn;   // vn > 0: powietrze idzie ku stronie wklęsłej — trafia w wypukłą
      _F[0] = _n[0] * f; _F[1] = _n[1] * f; _F[2] = _n[2] * f; world.addForce(crank, _p, _F);
      const rr = [_p[0] - crank.x[0], _p[1] - crank.x[1], _p[2] - crank.x[2]];
      torque += (rr[1] * _F[2] - rr[2] * _F[1]) * axisW[0] + (rr[2] * _F[0] - rr[0] * _F[2]) * axisW[1] + (rr[0] * _F[1] - rr[1] * _F[0]) * axisW[2];
      Fx += _F[0];
    }
    for (const b of world.bodies) {
      for (const t of b.tubes) {
        const a = world.toWorld(b, t.a, [0, 0, 0]), c = world.toWorld(b, t.b, [0, 0, 0]);
        const dx = c[0] - a[0], dy = c[1] - a[1], dz = c[2] - a[2], len = Math.hypot(dx, dy, dz); if (len < 1e-4) continue;
        const ux = dx / len, uy = dy / len, uz = dz / len, mid = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2];
        world.pointVel(b, mid, _v);
        let rx = wind[0] - _v[0], ry = wind[1] - _v[1], rz = wind[2] - _v[2]; const ax = rx * ux + ry * uy + rz * uz;
        rx -= ax * ux; ry -= ax * uy; rz -= ax * uz; const vp = Math.hypot(rx, ry, rz), k = 0.5 * RHO_AIR * CD_TUBE * t.d * len * vp;
        _F[0] = k * rx; _F[1] = k * ry; _F[2] = k * rz; world.addForce(b, mid, _F); Fx += _F[0];
      }
    }
    return { torque, Fx };
  }

  const frame = world.bodies.find((b) => b.part.kind === 'frame');
  function step(dt, wind) {
    const w = windForces(wind);
    world.step(dt);
    world.dirToWorld(crank, [0, 0, 1], axisW);
    const omega = crank.w[0] * axisW[0] + crank.w[1] * axisW[1] + crank.w[2] * axisW[2] - (frame.w[0] * axisW[0] + frame.w[1] * axisW[1] + frame.w[2] * axisW[2]);
    let feet = 0; for (const b of world.bodies) for (const c of b.colliders) if (c.foot && c.on) feet++;
    Object.assign(state, { torque: w.torque, omega, power: w.torque * omega, speed: frame.v[0], x: frame.x[0], dist: frame.x[0] - x0, feet, gap: world.stats.gap, windF: w.Fx });
  }
  return { world, model, byKey, step, state, frame, crank };
}
