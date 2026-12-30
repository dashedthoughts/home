// The cut scene of an arrest, drawn. What it shows and from where is worked out in ../busted.js; here it is put on the road: your own car and
// its lamps, the cars that really stand round it (render/police.js draws them, exactly where the chase left them), and an officer with a torch.
// No shader of its own, no light of its own: the torch borrows the beam of your headlamps, which are out by then.
import * as THREE from 'three';
import { plan, cast, shotAt, blackAt, lampsAt, walkAt, under, CUTS } from '../busted.js';
import { paths } from '../track/circuit.js';
import { joined } from './police.js';
import { vehicleMaterial, dress, SLOT } from './vehicles.js';
import { U } from './lib.js';

const { PAINT, STRIPE, TRIM, RUBBER, METAL, HEAD, TAIL, CLOTH, DRL } = SLOT, col = (h) => new THREE.Color(h), WHITE = col('#dfeaff'), BEAM = col('#fff0d6'), HAZE = col('#b9c4e6'), BLACK = col('#ffffff');
const mix = (a, b, t) => a + (b - a) * t;
const Cy = (r0, r1, l, seg = 16) => new THREE.CylinderGeometry(r0, r1, l, seg), Ball = (x, y, z) => { const g = new THREE.SphereGeometry(1, 18, 12).scale(x, y, z); g.computeVertexNormals(); return g; };
/** rings with a skin over them, closed at both ends. One surface with smooth light on it: nothing is stuck on anything. rings = [[x, y, z, radius across, radius deep, tilt], ...] */
function skin(rings, n = 20) {
  const P = [], I = [], m = rings.length; for (const [x, y, z, a, b = a, t = 0] of rings) for (let i = 0; i < n; i++) { const q = (i / n) * 6.2832, d = Math.sin(q) * b; P.push(x + Math.cos(q) * a, y + d * Math.sin(t), z + d * Math.cos(t)); }
  for (let j = 0; j < m - 1; j++) for (let i = 0; i < n; i++) { const k = (i + 1) % n, a = j * n + i, b = j * n + k, c = a + n, d = b + n; I.push(a, c, b, b, c, d); }
  for (const [j, up] of [[0, 0], [m - 1, 1]]) { const c = P.length / 3; P.push(rings[j][0], rings[j][1], rings[j][2]); for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + ((i + 1) % n); if (up) I.push(c, b, a); else I.push(c, a, b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
/** a sleeve or a leg through a line of places [x, y, z, radius], round at both ends */
function limb(pts, n = 14) {
  const P = [], I = [], up = new THREE.Vector3(1, 0, 0), a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), at = (i) => new THREE.Vector3(...pts[i]), rows = [], m = pts.length;
  for (let i = 0; i < m; i++) { d.copy(at(Math.min(m - 1, i + 1))).sub(at(Math.max(0, i - 1))).normalize(); const r = pts[i][3], c = at(i), w = d.clone(); if (!i) for (const [k, q] of [[-1, 0.02], [-0.8, 0.6], [-0.45, 0.9]]) rows.push([c.clone().addScaledVector(w, r * k), r * q, w]); rows.push([c, r, w]); if (i === m - 1) for (const [k, q] of [[0.45, 0.9], [0.8, 0.6], [1, 0.02]]) rows.push([c.clone().addScaledVector(w, r * k), r * q, w]); }
  for (const [c, r, w] of rows) { b.crossVectors(w, up).normalize(); a.crossVectors(b, w).normalize(); for (let i = 0; i < n; i++) { const q = (i / n) * 6.2832; P.push(c.x + (a.x * Math.cos(q) + b.x * Math.sin(q)) * r, c.y + (a.y * Math.cos(q) + b.y * Math.sin(q)) * r, c.z + (a.z * Math.cos(q) + b.z * Math.sin(q)) * r); } }
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n; i++) { const k = (i + 1) % n, p = j * n + i, q = j * n + k; I.push(p, q, p + n, q, q + n, p + n); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}

/** one invented night patrolwoman: a long belted coat with pale bands, a peaked cap, boots. No crest. She is read as a shape, so the shape is one piece */
export function officer() {
  const mat = dress(vehicleMaterial(), { body: '#06070a', stripe: '#1c1a30', trim: '#040507', flake: 0 }), root = new THREE.Group(), mesh = (g, at) => { const m = new THREE.Mesh(g, mat); at.add(m); return m; };
  const leg = () => joined([[limb([[0, 0, 0, 0.082], [0, -0.3, 0.004, 0.064], [0, -0.42, 0.006, 0.056], [0, -0.52, 0.012, 0.057], [0, -0.72, 0.006, 0.043], [0, -0.79, 0, 0.041]]), PAINT], [limb([[0, -0.812, 0.03, 0.04], [0, -0.822, -0.06, 0.04], [0, -0.838, -0.135, 0.028]]), RUBBER]]);
  const body = new THREE.Group(); body.position.y = 0.87; root.add(body);
  /** the coat from hem to collar: height, half width, half depth. The bands are laid on the same shape, a hair outside it */
  const COAT = [[-0.5, 0.2, 0.158], [-0.485, 0.206, 0.163], [-0.3, 0.202, 0.154], [-0.12, 0.19, 0.138], [0.02, 0.172, 0.124], [0.12, 0.148, 0.108], [0.17, 0.146, 0.107], [0.28, 0.162, 0.115], [0.4, 0.18, 0.122], [0.475, 0.19, 0.116], [0.53, 0.186, 0.1], [0.565, 0.158, 0.086], [0.592, 0.112, 0.078], [0.612, 0.078, 0.07], [0.655, 0.066, 0.068], [0.662, 0.056, 0.058]];
  const wide = (y) => { let i = 0; while (i < COAT.length - 2 && COAT[i + 1][0] < y) i++; const a = COAT[i], b = COAT[i + 1], t = Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0]))); return [mix(a[1], b[1], t), mix(a[2], b[2], t)]; }, ring = (y0, y1, out) => skin([[y0, 0], [y0 + 0.004, out], [y1 - 0.004, out], [y1, 0]].map(([y, e]) => { const [a, b] = wide(y); return [0, y, 0, a + e, b + e]; }), 28);
  mesh(joined([
    [skin(COAT.map(([y, a, b]) => [0, y, 0, a, b]), 28), PAINT], [ring(0.12, 0.17, 0.008), TRIM], [skin([[0, 0.127, -0.112, 0.024, 0.012], [0, 0.163, -0.112, 0.024, 0.012]], 8), METAL], [skin([[-0.155, 0.02, 0.01, 0.028, 0.05], [-0.16, 0.135, 0.01, 0.03, 0.052]], 10), TRIM], // the coat, a belt with a buckle, a pouch on it
    [ring(-0.42, -0.375, 0.004), METAL], [ring(0.335, 0.375, 0.004), METAL], // two pale bands
    [limb([[0, 0.62, 0.006, 0.05], [0, 0.7, 0.004, 0.048], [0, 0.77, 0.004, 0.048]]), CLOTH], [skin([[0, 0.7, -0.012, 0.03, 0.03], [0, 0.715, -0.018, 0.047, 0.054], [0, 0.75, -0.012, 0.064, 0.078], [0, 0.8, -0.002, 0.074, 0.092], [0, 0.85, 0, 0.076, 0.096], [0, 0.89, 0, 0.074, 0.094]]), CLOTH], [Ball(0.011, 0.02, 0.016), CLOTH, 0, 0.795, -0.09], [skin([[0, 0.74, 0.052, 0.045, 0.03], [0, 0.78, 0.038, 0.074, 0.064], [0, 0.84, 0.022, 0.083, 0.084], [0, 0.89, 0.016, 0.08, 0.084]]), TRIM], [Ball(0.042, 0.042, 0.038), TRIM, 0, 0.775, 0.102], // face, hair, a knot at the back
    [skin([[0, 0.868, 0.004, 0.084, 0.1, 0.1], [0, 0.905, 0.004, 0.086, 0.102, 0.1], [0, 0.925, 0.002, 0.105, 0.118, 0.13], [0, 0.95, 0, 0.13, 0.138, 0.16], [0, 0.962, 0, 0.132, 0.14, 0.17], [0, 0.972, 0.002, 0.12, 0.127, 0.17], [0, 0.978, 0.004, 0.05, 0.05, 0.17]], 28), PAINT], [skin([[0, 0.876, 0.004, 0.088, 0.104, 0.1], [0, 0.896, 0.004, 0.089, 0.105, 0.1]], 28), STRIPE], [skin([[0, 0.862, -0.1, 0.07, 0.056, 0.34], [0, 0.871, -0.099, 0.072, 0.058, 0.34]], 18), TRIM], // the cap: band, crown wider than the head and higher in front, peak
    [limb([[-0.166, 0.505, 0, 0.06], [-0.196, 0.42, 0.004, 0.058], [-0.222, 0.26, 0.016, 0.046], [-0.228, 0.14, 0.004, 0.042], [-0.226, 0, -0.03, 0.038]]), PAINT], [limb([[-0.225, 0.045, -0.02, 0.043], [-0.225, 0.02, -0.026, 0.043]]), METAL], [limb([[-0.224, -0.045, -0.042, 0.032], [-0.22, -0.095, -0.055, 0.024]]), RUBBER],
  ]), body);
  const arm = new THREE.Group(); arm.position.set(0.166, 0.505, 0); body.add(arm);
  mesh(joined([[limb([[0, 0, 0, 0.06], [0.034, -0.085, 0.006, 0.058], [0.062, -0.2, 0.004, 0.049], [0.064, -0.225, -0.05, 0.046], [0.06, -0.2, -0.16, 0.04], [0.056, -0.175, -0.27, 0.036]]), PAINT], [limb([[0.057, -0.181, -0.24, 0.041], [0.057, -0.177, -0.262, 0.041]]), METAL], [limb([[0.055, -0.165, -0.31, 0.034], [0.055, -0.16, -0.36, 0.033]]), RUBBER], [Cy(0.018, 0.018, 0.2), TRIM, 0.055, -0.15, -0.42, Math.PI / 2, 0, 0], [Cy(0.034, 0.02, 0.07), TRIM, 0.055, -0.15, -0.55, Math.PI / 2, 0, 0], [Cy(0.029, 0.029, 0.012), HEAD, 0.055, -0.15, -0.588, Math.PI / 2, 0, 0]]), arm);
  const legs = [-1, 1].map((s) => { const g = new THREE.Group(); g.position.set(s * 0.082, 0.87, 0); root.add(g); mesh(leg(), g); return g; }); root.visible = false; root.rotation.order = 'YXZ';
  const m = mat.uniforms.uMt.value; m[HEAD].w = 7; mat.uniforms.uCol.value[METAL].set('#a4a9b8'); m[METAL].x = 0.05; m[METAL].y = 0.6; m[METAL].w = 0.07; mat.uniforms.uCol.value[CLOTH].set('#0d0908'); m[PAINT].y = 0.85; m[CLOTH].y = 0.9; // a shape with pale bands, not a face
  return { root, body, arm, legs, mat, uniforms: mat.uniforms, tip: new THREE.Vector3(0.055, -0.15, -0.62) };
}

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
  const { add, camera, glows, shades } = h, cop = officer(), V = new THREE.Vector3(), R0 = new THREE.Vector3(), D = new THREE.Vector3(), A = {}, L = {}; add(cop.root); const mate = cop.root.clone(); mate.children[0].children[1].rotation.x = -0.95; add(mate); let P = null, lamp = null, C = null;
  /** put your car back as it was */
  function end() { if (C) { h.offFoot(h.me()); if (C.unit) { C.unit.rider.visible = true; C.unit.root.visible = false; } C = null; } P = null; cop.root.visible = mate.visible = false; if (lamp) { lamp.m[HEAD].w = lamp.head; lamp.m[DRL].w = lamp.drl; lamp = null; } }
  /** off the bike: it lies there, you stand beside it, and the one who caught you sits on his behind the lamp until he comes over with the torch */
  function people(S, path, off, t, dt, still) {
    const me = h.me(), { foot: F, man, his, unit: v } = C;
    if (F) { const side = F.side < 0 ? -1 : 1, w = me.afoot(); w.on = true; me.rider.visible = false; me.pose(0, 0, 0, side * 0.42, 0); h.seat(me.root, path, F.bd + off, F.bx, F.bh || 0); me.lay(side, 1); if (!w.root.parent) add(w.root); h.seat(w.root, path, man.d + off, man.x, man.turn); w.root.visible = true; w.step(STAND, dt, side); w.root.updateMatrixWorld(); h.light(w, path, man.d + off, man.x, S); const p = w.root.position; shades.add(p.x, p.y + 0.014, p.z, 0.72, BLACK, 0.7, 0.72, -w.root.rotation.y);
      const b = me.root.position; shades.add(b.x, b.y - me.laid[2] + 0.012, b.z, 1, BLACK, 0.8, me.L * 0.98, -me.root.rotation.y); }
    if (v) { v.root.visible = true; h.offFoot(v); v.rider.visible = !(P.officer && t >= CUTS[2]); v.pose(0, 0, 0, 0.08, 0); h.seat(v.root, path, his.d + off, his.x, his.turn); v.ride(0, 0, null, 0, v.wait()); v.root.updateMatrixWorld(); h.light(v, path, his.d + off, his.x, S); v.brake(0); h.plant(v); h.lampsOf(v, still); }
  }
  const STAND = { phase: 'run', V: 0, side: 1, t: 0 };
  return {
    get plan() { return P; }, get cast() { return C; }, end, cop,
    /** t = seconds into the scene, dt = since the last picture. still = no movement and no quick lights */
    draw(S, t, dt, still, frame) {
      const me = h.me(), path = paths[S.pi], s = S.pi ? S.bs : S.d, B = S.B; if (!P) { h.seat(me.root, path, s, S.x, B.phi + B.beta, 0); me.root.updateMatrixWorld(); const size = [me.W + 0.02, me.L / 2, me.bike ? 1.2 : 1.25]; C = me.bike && S.brawl ? cast(S, size) : null; P = plan(C ? C.S : S, C ? C.size : size, solids(h.root(), R0.copy(me.root.position))); if (C) C.unit = C.by ? h.unit(S.patrol.indexOf(C.by)) : null; }
      if (!lamp || lamp.car !== me) { if (lamp) { lamp.m[HEAD].w = lamp.head; lamp.m[DRL].w = lamp.drl; } const m = me.mat.uniforms.uMt.value; lamp = { car: me, m, head: m[HEAD].w, drl: m[DRL].w }; }
      const on = lampsAt(t, L), R = me.root; h.seat(R, path, s, S.x, B.phi + B.beta, 0); me.root.visible = true; me.pose(0, 0, 0, Math.max(-0.5, Math.min(0.5, B.delta)), 0); me.ride(0, 0, null, 0, me.wait()); if (C) people(S, path, s - S.d, t, dt, still); h.light(me, path, s, S.x, S); me.brake(on.brake); lamp.m[TAIL].w *= 0.05 + 0.95 * Math.max(on.brake, on.head); lamp.m[HEAD].w = Math.max(0.02, lamp.head * on.head); lamp.m[DRL].w = Math.max(0.02, lamp.drl * on.head);
      if (on.head > 0.5) h.tails(me, on.brake, true); else h.plant(me);
      V.set(0, 0.62, -me.L / 2).applyMatrix4(R.matrixWorld); U.uHeadP.value.copy(V); D.set(0, 0, -1).transformDirection(R.matrixWorld); U.uHeadD.value.copy(D); U.uHeadI.value = on.head;
      h.police.update(S, dt, { play: true, on: true, still, scene: true });
      // their headlamps on the wet road, as far as they reach
      for (const b of P.st.boxes) if (b.who && b.who.role && b.who.lights && !b.who.out) { const one = b.who.bike, f = b.hl + 4.6, x = b.x + b.n * f, z = b.z - b.c * f; lay(x, z, 0.04, 5.2, BEAM, 0.16, 9, b.h); for (const sd of one ? [0] : [-1, 1]) glows.add(b.x + b.n * b.hl + b.c * sd * b.hw * 0.7, b.y + (one ? 0.95 : 0.68), b.z - b.c * b.hl + b.n * sd * b.hw * 0.7, one ? 1.7 : 2.1, BEAM, 0.55); }
      // the officer
      const O = P.officer; shotAt(t, still, A); cop.root.visible = !!O && t >= CUTS[1]; if (cop.root.visible) {
        const w = still ? 0.62 : walkAt(t), x = mix(O.a[0], O.b[0], w), z = mix(O.a[1], O.b[1], w), g = under(P.st, x, z).y, far = Math.hypot(O.b[0] - O.a[0], O.b[1] - O.a[1]), step = still ? 0.7 : (w * far) / 0.7 * Math.PI, go = still ? 0.7 : w < 1 ? Math.min(1, (1 - w) * 6) : 0, q = Math.sin(step) * 0.34 * go;
        cop.root.position.set(x, g + Math.abs(Math.cos(step)) * 0.022 * go, z); cop.root.rotation.y = -O.h; cop.legs[0].rotation.x = q; cop.legs[1].rotation.x = -q; cop.body.rotation.y = q * 0.13; cop.body.rotation.x = -0.03 * go; const swing = still ? 0.1 : Math.sin(t * 1.9) * 0.2; cop.arm.rotation.set(-0.16 + (still ? 0 : Math.sin(t * 2.7) * 0.05), swing, 0);
        h.light(cop, path, s, S.x, null); cop.uniforms.uSt.value = 0; cop.root.updateMatrixWorld(); V.copy(cop.tip).applyMatrix4(cop.arm.matrixWorld); D.set(0, 0, -1).transformDirection(cop.arm.matrixWorld);
        U.uHeadP.value.copy(V); U.uHeadD.value.copy(D); U.uHeadI.value = 0.42; const cx = camera.position.x - V.x, cy = camera.position.y - V.y, cz = camera.position.z - V.z, d = Math.hypot(cx, cy, cz) || 1, k = Math.max(0, (cx * D.x + cy * D.y + cz * D.z) / d);
        glows.add(V.x, V.y, V.z, 0.3 + 1.15 * k ** 14, WHITE, 0.5 + 0.5 * k ** 8); lay(V.x + D.x * 2.6, V.z + D.z * 2.6, 0.05, 1.7, WHITE, 0.34, 3.4, Math.atan2(D.x, -D.z));
        { const bx = x - Math.sin(O.h) * 3.4, bz = z + Math.cos(O.h) * 3.4, by = under(P.st, bx, bz).y; glows.add(bx, by + 1.15, bz, 5.4, HAZE, 0.3); glows.add(bx, by + 0.7, bz, 2.6, BEAM, 0.24); lay(bx, bz, 0.04, 4.6, BEAM, 0.2, 7, O.h); } // the light of the cars behind her, hanging in the wet air: she is a shape against it
        shades.add(x, g + 0.014, z, 0.75, BLACK, 0.75, 0.75, O.h); if (O.back) shades.add(x + Math.sin(O.h) * 1.25, g + 0.013, z - Math.cos(O.h) * 1.25, 0.62, BLACK, 0.5, 2.7, O.h); // and the long shadow their headlamps give them
      }
      { const M = P.mate; mate.visible = !!M && t >= CUTS[2]; if (mate.visible) { const y = under(P.st, M.x, M.z).y; mate.position.set(M.x, y, M.z); mate.rotation.y = -M.h; mate.children[0].rotation.y = still ? 0 : Math.sin(t * 0.7) * 0.07; if (!P.officer) { h.light(cop, path, s, S.x, null); cop.uniforms.uSt.value = 0; } shades.add(M.x, y + 0.014, M.z, 0.75, BLACK, 0.75, 0.75, M.h); } }
      // the lens
      const q = P.shots[A.i], u = A.i === 3 ? A.u : A.u * A.u * (3 - 2 * A.u); camera.position.set(mix(q.p0[0], q.p1[0], u), mix(q.p0[1], q.p1[1], u), mix(q.p0[2], q.p1[2], u)); camera.up.set(0, 1, 0); if (q.last) camera.up.set(Math.sin(P.st.h), 0, -Math.cos(P.st.h)); camera.lookAt(mix(q.t0[0], q.t1[0], u), mix(q.t0[1], q.t1[1], u), mix(q.t0[2], q.t1[2], u)); camera.fov = h.fovFor(q.fov * (A.i < 2 && camera.aspect < 0.9 ? (A.i ? 1.45 : 1.65) : 1)); /* an upright phone would cut the car in half */ if (A.i === 3) { h.shift.x = frame.x; h.shift.y = frame.y; } // beside the numbers
      h.police.cone(camera.position); return blackAt(t, still);
    },
  };
}
