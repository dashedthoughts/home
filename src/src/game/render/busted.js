// The cut scene of an arrest, drawn. What it shows and from where is worked out in ../busted.js; here it is put on the road: your own car and
// its lamps, the cars that really stand round it (render/police.js draws them, exactly where the chase left them), and an officer with a torch (officer.js).
// No shader of its own, no light of its own: the torch borrows the beam of your headlamps, which are out by then.
import * as THREE from 'three';
import { headOf } from './beam.js';
import { plan, cast, shotAt, blackAt, lampsAt, walkAt, under, CUTS } from '../busted.js';
import { paths } from '../track/circuit.js';
import { createOfficers } from './officer.js';
import { Mesh, SLOT } from './vehicles.js';
import { U } from './lib.js';

const { HEAD, TAIL, DRL } = SLOT, col = (h) => new THREE.Color(h), WHITE = col('#dfeaff'), BEAM = col('#fff0d6'), HAZE = col('#b9c4e6'), BLACK = col('#ffffff');
const mix = (a, b, t) => a + (b - a) * t;
/**
 * What really stands round a place, taken off the map's own triangles once, while the picture is black: walls, masts, wires, the road overhead.
 * Hands back free(p, q): nothing between the two, and room for a lens at p
 */
function solids(root, c, R = 15, H = 16) {
  const T = [], M = new THREE.Matrix4(), t = new Float64Array(9), x0 = c.x - R, x1 = c.x + R, z0 = c.z - R, z1 = c.z + R, y0 = c.y + 0.25, y1 = c.y + H, ball = new THREE.Sphere();
  const take = (g, m) => {
    const P = g.attributes.position, I = g.index, n = I ? I.count : P.count, e = m.elements, a = P.isInterleavedBufferAttribute ? null : P.array, w = P.itemSize; if (!a) return;
    for (let i = 0; i < n; i += 3) { let lx = 1e9, hx = -1e9, lz = 1e9, hz = -1e9, ly = 1e9, hy = -1e9; for (let k = 0; k < 3; k++) { const j = (I ? I.array[i + k] : i + k) * w, x = a[j], y = a[j + 1], z = a[j + 2], X = e[0] * x + e[4] * y + e[8] * z + e[12], Z = e[2] * x + e[6] * y + e[10] * z + e[14]; if (k === 0 && (X < x0 - 60 || X > x1 + 60 || Z < z0 - 60 || Z > z1 + 60)) { lx = 1e9; break; } const Y = e[1] * x + e[5] * y + e[9] * z + e[13]; t[k * 3] = X; t[k * 3 + 1] = Y; t[k * 3 + 2] = Z; if (X < lx) lx = X; if (X > hx) hx = X; if (Y < ly) ly = Y; if (Y > hy) hy = Y; if (Z < lz) lz = Z; if (Z > hz) hz = Z; }
      if (lx < x1 && hx > x0 && lz < z1 && hz > z0 && ly < y1 && hy > y0) T.push(t[0], t[1], t[2], t[3] - t[0], t[4] - t[1], t[5] - t[2], t[6] - t[0], t[7] - t[1], t[8] - t[2]); }
  };
  root.traverse((o) => {
    if (!o.isMesh || o.geometry.isInstancedBufferGeometry || !o.geometry.attributes.position) return; const m = Array.isArray(o.material) ? o.material[0] : o.material; if (m.transparent || m.depthWrite === false || o.userData.road) return; const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); const near = (q) => { ball.copy(g.boundingSphere).applyMatrix4(q); return Math.hypot(ball.center.x - c.x, ball.center.z - c.z) < ball.radius + R * 1.5; };
    if (o.isInstancedMesh) { for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); M.premultiply(o.matrixWorld); if (near(M)) take(g, M); } } else if (near(o.matrixWorld)) take(g, o.matrixWorld);
  });
  const F = Float32Array.from(T, (q, i) => (i % 9 < 3 ? q - (i % 3 === 0 ? c.x : i % 3 === 1 ? c.y : c.z) : q)), hit = (ax, ay, az, dx, dy, dz) => { // does the piece from a, d long, cross a triangle?
    for (let i = 0; i < F.length; i += 9) { const ux = F[i + 3], uy = F[i + 4], uz = F[i + 5], vx = F[i + 6], vy = F[i + 7], vz = F[i + 8], px = dy * vz - dz * vy, py = dz * vx - dx * vz, pz = dx * vy - dy * vx, det = ux * px + uy * py + uz * pz; if (Math.abs(det) < 1e-9) continue; const q = 1 / det, tx = ax - F[i], ty = ay - F[i + 1], tz = az - F[i + 2], a = (tx * px + ty * py + tz * pz) * q; if (a < 0 || a > 1) continue; const wx = ty * uz - tz * uy, wy = tz * ux - tx * uz, wz = tx * uy - ty * ux, b = (dx * wx + dy * wy + dz * wz) * q; if (b < 0 || a + b > 1) continue; const s = (vx * wx + vy * wy + vz * wz) * q; if (s >= 0 && s <= 1) return true; } return false; };
  const free = (p, q) => { const x = p[0] - c.x, y = p[1] - c.y, z = p[2] - c.z, r = 0.4; return !hit(x - r, y, z, 2 * r, 0, 0) && !hit(x, y, z - r, 0, 0, 2 * r) && !hit(x, y - 0.3, z, 0, 0.75, 0) && !hit(x, y, z, q[0] - p[0], q[1] - p[1], q[2] - p[2]); }; free.count = F.length / 9; return free;
}

/** h = what world.js lends: add, me, seat(), light(), plant(), tails(), police, glows, pools, shades, fovFor(), root() = everything the map is made of */
export function createBusted(h) {
  /** a patch of light that lies as the road does under it, uphill and across: a level one would be cut off where it goes under the asphalt */
  const lay = (x, z, up, s, c, a, len, t) => { const f = [Math.sin(t), -Math.cos(t)], y = under(P.st, x, z).y, pitch = Math.atan(under(P.st, x + f[0], z + f[1]).y - y), roll = Math.atan((under(P.st, x - f[1], z + f[0]).y - y) * Math.cos(pitch)); h.pools.add(x, y + up, z, s, c, a, len, t, pitch, roll); };
  const { add, camera, glows, shades } = h, cop = createOfficers({ low: !!h.low }), V = new THREE.Vector3(), R0 = new THREE.Vector3(), D = new THREE.Vector3(), A = {}, L = {}; add(cop.root); const mate = cop.mate; add(mate); let P = null, lamp = null, C = null, fine = 0;
  /** the clothes of the two come as a file (officer.js, finer), when somebody is after you and not before: fetched once, and the card gets their shader at once, long before they step into the picture. On a bad line it is tried again in the next chase */
  const chased = () => { if (fine) return; fine = 1; cop.finer().then((ok) => { if (ok) h.early?.(cop.root); else setTimeout(() => { fine = 0; }, 20000); }); };
  /** the street on him: its lamps and its signs, and never less than a lamp's edge, or he is a black shape in the place where you look for a man */
  const lit = (path, s, S) => { h.light(cop, path, s, S.x, S); const u = cop.uniforms; u.uSt.value = 0; u.uLamp.value = Math.max(0.8, u.uLamp.value); };
  /** how far he has to turn his head to look at you, who sit in your car or stand beside your bike: + = left */
  const toYou = (x, z, a) => { const m = (C?.man && P.st.boxes.find((b) => b.who === 'man')) || P.st.me, e = a - Math.atan2(m.x - x, z - m.z); return Math.max(-0.95, Math.min(0.95, Math.atan2(Math.sin(e), Math.cos(e)))); };
  /** put your car back as it was */
  function end() { if (C) { h.offFoot(h.me()); if (C.unit) { prop(C.unit, false); C.unit.rider.visible = true; C.unit.root.visible = false; } C = null; } P = null; cop.root.visible = mate.visible = false; if (cop.change()) h.early?.(cop.root); if (lamp) { lamp.m[HEAD].w = lamp.head; lamp.m[DRL].w = lamp.drl; lamp = null; } }
  /** off the bike: it lies there, you stand beside it, and the one who caught you sits on his behind the lamp until he comes over with the torch */
  function people(S, path, off, t, dt, still) {
    const me = h.me(), { foot: F, man, his, unit: v } = C;
    if (F) { const side = F.side < 0 ? -1 : 1, w = me.afoot(); w.on = true; me.rider.visible = false; me.pose(0, 0, 0, side * 0.42, 0); h.seat(me.root, path, F.bd + off, F.bx, F.bh || 0); me.lay(side, 1); if (!w.root.parent) add(w.root); h.seat(w.root, path, man.d + off, man.x, man.turn); w.root.visible = true; w.step(STAND, dt, side); w.root.updateMatrixWorld(); h.light(w, path, man.d + off, man.x, S); const p = w.root.position; shades.add(p.x, p.y + 0.014, p.z, 0.72, BLACK, 0.7, 0.72, -w.root.rotation.y);
      const b = me.root.position; shades.add(b.x, b.y - me.laid[2] + 0.012, b.z, 1, BLACK, 0.8, me.L * 0.98, -me.root.rotation.y); }
    if (v) { v.root.visible = true; h.offFoot(v); const left = !!P.officer && t >= CUTS[2]; v.rider.visible = !left; prop(v, left); v.pose(0, 0, 0, left ? -0.7 : 0.08, 0); h.seat(v.root, path, his.d + off, his.x, his.turn); v.ride(left ? -LEAN : 0, 0, null, 0, left ? null : v.wait()); /* he has got off: it leans on its stand, the bar turned in */ v.root.updateMatrixWorld(); h.light(v, path, his.d + off, his.x, S); v.brake(0); h.plant(v); h.lampsOf(v, still); }
  }
  /** the side stand of the bike he has left, and how far it leans on it (radians, to the left): one leg from under the frame to the road */
  const LEAN = 0.16; let leg = null; const prop = (v, on) => { if (on && !leg) { const m = new Mesh(); m.tube([[-0.1, 0.3, 0.1, 0.014, 0.014], [-0.19, 0.16, 0.135, 0.012, 0.012], [-0.27, 0.06, 0.16, 0.012, 0.012]], SLOT.METAL, 5, 8); m.ball(-0.275, 0.05, 0.165, 0.034, 0.008, 0.026, SLOT.RUBBER, 10, 6); leg = new THREE.Mesh(m.build(), v.mat); } if (leg) { if (on && leg.parent !== v.rider.parent) v.rider.parent.add(leg); leg.visible = on; } };
  const STAND = { phase: 'run', V: 0, side: 1, t: 0 };
  return {
    get plan() { return P; }, get cast() { return C; }, end, cop, chased,
    /** t = seconds into the scene, dt = since the last picture. still = no movement and no quick lights */
    draw(S, t, dt, still, frame) {
      const me = h.me(), path = paths[S.pi], s = S.pi ? S.bs : S.d, B = S.B; if (!P) { h.seat(me.root, path, s, S.x, B.phi + B.beta, 0); me.root.updateMatrixWorld(); const size = [me.W + 0.02, me.L / 2, me.bike ? 1.2 : 1.25]; C = me.bike && S.brawl ? cast(S, size) : null; P = plan(C ? C.S : S, C ? C.size : size, solids(h.root(), R0.copy(me.root.position))); if (C) C.unit = C.by ? h.unit(S.patrol.indexOf(C.by)) : null; }
      if (!lamp || lamp.car !== me) { if (lamp) { lamp.m[HEAD].w = lamp.head; lamp.m[DRL].w = lamp.drl; } const m = me.mat.uniforms.uMt.value; lamp = { car: me, m, head: m[HEAD].w, drl: m[DRL].w }; }
      const on = lampsAt(t, L), R = me.root; h.seat(R, path, s, S.x, B.phi + B.beta, 0); me.root.visible = true; me.pose(0, 0, 0, Math.max(-0.5, Math.min(0.5, B.delta)), 0); me.ride(0, 0, null, 0, me.wait()); if (C) people(S, path, s - S.d, t, dt, still); h.light(me, path, s, S.x, S); me.brake(on.brake); lamp.m[TAIL].w *= 0.05 + 0.95 * Math.max(on.brake, on.head); lamp.m[HEAD].w = Math.max(0.02, lamp.head * on.head); lamp.m[DRL].w = Math.max(0.02, lamp.drl * on.head);
      if (on.head > 0.5) h.tails(me, on.brake, true); else h.plant(me);
      headOf(me, U.uHeadP.value, U.uHeadD.value); U.uHeadI.value = on.head;
      h.police.update(S, dt, { play: true, on: true, still, scene: true });
      // their headlamps on the wet road, as far as they reach
      for (const b of P.st.boxes) if (b.who && b.who.role && b.who.lights && !b.who.out) { const one = b.who.bike, f = b.hl + 4.6, x = b.x + b.n * f, z = b.z - b.c * f; lay(x, z, 0.04, 5.2, BEAM, 0.16, 9, b.h); for (const sd of one ? [0] : [-1, 1]) glows.add(b.x + b.n * b.hl + b.c * sd * b.hw * 0.7, b.y + (one ? 0.95 : 0.68), b.z - b.c * b.hl + b.n * sd * b.hw * 0.7, one ? 1.7 : 2.1, BEAM, 0.55); }
      // the officer
      const O = P.officer; shotAt(t, still, A); cop.root.visible = !!O && t >= CUTS[1]; if (cop.root.visible) {
        const w = still ? 0.62 : walkAt(t), x = mix(O.a[0], O.b[0], w), z = mix(O.a[1], O.b[1], w), g = under(P.st, x, z).y, far = Math.hypot(O.b[0] - O.a[0], O.b[1] - O.a[1]), go = still ? 0.85 : Math.min(1, (1 - w) * 6), to = toYou(x, z, O.h); // he goes, and where he stops he stands: weight on one leg, the torch on you, his head turned to you
        cop.root.position.set(x, g, z); cop.root.rotation.y = -O.h; cop.step(w * far, go, to * (A.i === 2 ? 0.25 + 0.35 * w : 1), still ? 0 : Math.sin(t * 1.3) * 0.8, still ? 0 : 0.5 + 0.5 * Math.sin(t * 1.7));
        lit(path, s, S); cop.root.updateMatrixWorld(); cop.beam(V, D);
        U.uHeadP.value.copy(V); U.uHeadD.value.copy(D); U.uHeadI.value = 0.42; const cx = camera.position.x - V.x, cy = camera.position.y - V.y, cz = camera.position.z - V.z, d = Math.hypot(cx, cy, cz) || 1, k = Math.max(0, (cx * D.x + cy * D.y + cz * D.z) / d);
        glows.add(V.x, V.y, V.z, 0.15 + 0.5 * k ** 14, WHITE, 0.45 + 0.45 * k ** 8); /* small: behind it one wants to see his chest */ for (let i = 0; i < 2; i++) { cop.foot(i, R0); shades.add(R0.x, g + 0.016, R0.z, 0.15, BLACK, 0.85 * Math.max(0, 1 - (R0.y - g - 0.085) * 7), 0.24, O.h); } // and a dark spot under each sole that is down lay(V.x + D.x * 2.6, V.z + D.z * 2.6, 0.05, 1.7, WHITE, 0.34, 3.4, Math.atan2(D.x, -D.z));
        { const bx = x - Math.sin(O.h) * 3.4, bz = z + Math.cos(O.h) * 3.4, by = under(P.st, bx, bz).y; glows.add(bx, by + 1.15, bz, 5.4, HAZE, 0.3); glows.add(bx, by + 0.7, bz, 2.6, BEAM, 0.24); lay(bx, bz, 0.04, 4.6, BEAM, 0.2, 7, O.h); } // the light of the cars behind him, hanging in the wet air: he stands out against it
        shades.add(x, g + 0.014, z, 0.75, BLACK, 0.75, 0.75, O.h); if (O.back) shades.add(x + Math.sin(O.h) * 1.25, g + 0.013, z - Math.cos(O.h) * 1.25, 0.62, BLACK, 0.5, 2.7, O.h); // and the long shadow their headlamps give them
      }
      { const M = P.mate; mate.visible = !!M && t >= CUTS[2]; if (mate.visible) { const y = under(P.st, M.x, M.z).y; mate.position.set(M.x, y, M.z); mate.rotation.y = -M.h; cop.wait(still ? 0 : Math.sin(t * 0.7) * 0.16, still ? 0 : 0.5 + 0.5 * Math.sin(t * 1.5 + 1)); if (!P.officer) { lit(path, s, S); } shades.add(M.x, y + 0.014, M.z, 0.75, BLACK, 0.75, 0.75, M.h); } }
      // the lens
      const q = P.shots[A.i], u = A.i === 3 ? A.u : A.u * A.u * (3 - 2 * A.u); camera.position.set(mix(q.p0[0], q.p1[0], u), mix(q.p0[1], q.p1[1], u), mix(q.p0[2], q.p1[2], u)); camera.up.set(0, 1, 0); if (q.last) camera.up.set(Math.sin(P.st.h), 0, -Math.cos(P.st.h)); camera.lookAt(mix(q.t0[0], q.t1[0], u), mix(q.t0[1], q.t1[1], u), mix(q.t0[2], q.t1[2], u)); camera.fov = h.fovFor(q.fov * (A.i < 2 && camera.aspect < 0.9 ? (A.i ? 1.45 : 1.65) : 1)); /* an upright phone would cut the car in half */ if (A.i === 3) { h.shift.x = frame.x; h.shift.y = frame.y; } // beside the numbers
      h.police.cone(camera.position); return blackAt(t, still);
    },
  };
}
