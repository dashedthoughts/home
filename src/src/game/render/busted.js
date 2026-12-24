// The cut scene of an arrest, drawn. What it shows and from where is worked out in ../busted.js; here it is put on the road: your own car and
// its lamps, the cars that really stand round it (render/police.js draws them, exactly where the chase left them), and an officer with a torch.
// No shader of its own, no light of its own: the torch borrows the beam of your headlamps, which are out by then.
import * as THREE from 'three';
import { plan, shotAt, blackAt, lampsAt, walkAt, under, CUTS } from '../busted.js';
import { paths } from '../track/circuit.js';
import { joined } from './police.js';
import { vehicleMaterial, dress, SLOT } from './vehicles.js';
import { U } from './lib.js';

const { PAINT, STRIPE, TRIM, RUBBER, METAL, HEAD, TAIL, CLOTH, DRL } = SLOT, col = (h) => new THREE.Color(h), WHITE = col('#dfeaff'), BEAM = col('#fff0d6'), HAZE = col('#b9c4e6'), BLACK = col('#ffffff');
const Cy = (r0, r1, l, seg = 12) => new THREE.CylinderGeometry(r0, r1, l, seg), Bx = (w, h, d) => new THREE.BoxGeometry(w, h, d), Ball = (x, y, z) => { const g = new THREE.SphereGeometry(1, 14, 10).scale(x, y, z); g.computeVertexNormals(); return g; }, flat = (g, z) => { g.scale(1, 1, z); g.computeVertexNormals(); return g; };

/** one invented night patrolwoman: a long coat with pale bands, a flat cap, boots. No crest */
function officer() {
  const mat = dress(vehicleMaterial(), { body: '#06070a', stripe: '#1c1a30', trim: '#040507', flake: 0 }), root = new THREE.Group(), leg = () => joined([[flat(Cy(0.092, 0.074, 0.5), 1.05), PAINT, 0, -0.22, 0], [flat(Cy(0.074, 0.078, 0.36), 1), PAINT, 0, -0.62, 0], [Bx(0.1, 0.08, 0.25), RUBBER, 0, -0.83, -0.045]]), mesh = (g, at) => { const m = new THREE.Mesh(g, mat); at.add(m); return m; };
  const body = new THREE.Group(); body.position.y = 0.87; root.add(body);
  mesh(joined([
    [flat(Cy(0.165, 0.222, 0.66, 18), 0.72), PAINT, 0, -0.17, 0], [flat(Cy(0.215, 0.16, 0.44, 18), 0.62), PAINT, 0, 0.36, 0], [Ball(0.218, 0.075, 0.135), PAINT, 0, 0.575, 0], // the coat
    [flat(Cy(0.172, 0.172, 0.05, 18), 0.72), TRIM, 0, 0.14, 0], [Bx(0.06, 0.11, 0.09), TRIM, -0.17, 0.08, 0], // belt, and what hangs on it
    [flat(Cy(0.216, 0.221, 0.045, 18), 0.72), METAL, 0, -0.36, 0], [flat(Cy(0.196, 0.188, 0.045, 18), 0.65), METAL, 0, 0.29, 0], [Bx(0.035, 0.3, 0.012), METAL, -0.1, 0.44, -0.128], [Bx(0.035, 0.3, 0.012), METAL, 0.1, 0.44, -0.128], [Bx(0.035, 0.34, 0.012), METAL, 0.1, 0.42, 0.128], [Bx(0.035, 0.34, 0.012), METAL, -0.1, 0.42, 0.128], // pale bands
    [flat(Cy(0.075, 0.1, 0.09), 1), TRIM, 0, 0.655, 0], [Cy(0.05, 0.055, 0.08), CLOTH, 0, 0.7, 0], [Ball(0.082, 0.115, 0.098), CLOTH, 0, 0.82, 0], [Ball(0.09, 0.09, 0.1), TRIM, 0, 0.845, 0.018], // collar, neck, head, hair
    [Cy(0.105, 0.092, 0.06, 18), PAINT, 0, 0.91, 0], [flat(Cy(0.132, 0.108, 0.045, 18), 1), PAINT, 0, 0.955, 0.004], [Cy(0.096, 0.096, 0.02, 18), STRIPE, 0, 0.888, 0], [flat(Cy(0.085, 0.085, 0.014, 16), 0.85), TRIM, 0, 0.872, -0.095], [Bx(0.026, 0.04, 0.03), CLOTH, 0, 0.812, -0.098], [Ball(0.05, 0.05, 0.05), TRIM, 0, 0.79, 0.105], // the cap
    [flat(Cy(0.055, 0.045, 0.3), 1), PAINT, -0.255, 0.42, 0.01, 0.05, 0, -0.14], [flat(Cy(0.045, 0.036, 0.28), 1), PAINT, -0.285, 0.15, -0.03, 0.3, 0, -0.04], [Ball(0.04, 0.055, 0.045), RUBBER, -0.29, -0.02, -0.075],
  ]), body);
  const arm = new THREE.Group(); arm.position.set(0.24, 0.55, 0); body.add(arm);
  mesh(joined([[flat(Cy(0.055, 0.047, 0.28), 1), PAINT, 0.03, -0.12, -0.02, 0.3, 0, 0.12], [flat(Cy(0.046, 0.038, 0.3), 1), PAINT, 0.045, -0.2, -0.2, 1.35, 0, 0], [Ball(0.045, 0.045, 0.055), RUBBER, 0.045, -0.165, -0.365], [Cy(0.02, 0.02, 0.2), TRIM, 0.045, -0.155, -0.43, Math.PI / 2, 0, 0], [Cy(0.034, 0.024, 0.07), METAL, 0.045, -0.155, -0.56, Math.PI / 2, 0, 0], [Cy(0.029, 0.029, 0.012), HEAD, 0.045, -0.155, -0.598, Math.PI / 2, 0, 0]]), arm);
  const legs = [-1, 1].map((s) => { const g = new THREE.Group(); g.position.set(s * 0.088, 0.87, 0); root.add(g); mesh(leg(), g); return g; }); root.visible = false; root.rotation.order = 'YXZ';
  const m = mat.uniforms.uMt.value; m[HEAD].w = 7; mat.uniforms.uCol.value[METAL].set('#8f95a6'); m[METAL].x = 0.05; m[METAL].y = 0.6; mat.uniforms.uCol.value[CLOTH].set('#0d0908'); m[PAINT].y = 0.85; m[CLOTH].y = 0.9; // a shape with pale bands, not a face
  return { root, body, arm, legs, mat, uniforms: mat.uniforms, tip: new THREE.Vector3(0.045, -0.155, -0.63) };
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
  const { add, camera, glows, pools, shades } = h, cop = officer(), V = new THREE.Vector3(), R0 = new THREE.Vector3(), D = new THREE.Vector3(), A = {}, L = {}; add(cop.root); let P = null, lamp = null;
  const mix = (a, b, t) => a + (b - a) * t;
  /** put your car back as it was */
  function end() { P = null; cop.root.visible = false; if (lamp) { lamp.m[HEAD].w = lamp.head; lamp.m[DRL].w = lamp.drl; lamp = null; } }
  return {
    get plan() { return P; }, end, cop,
    /** t = seconds into the scene, dt = since the last picture. still = no movement and no quick lights */
    draw(S, t, dt, still, frame) {
      const me = h.me(), path = paths[S.pi], s = S.pi ? S.bs : S.d, B = S.B; if (!P) { h.seat(me.root, path, s, S.x, B.phi + B.beta, 0); me.root.updateMatrixWorld(); P = plan(S, [me.W + 0.02, me.L / 2, me.bike ? 1.2 : 1.25], solids(h.root(), R0.copy(me.root.position))); }
      if (!lamp || lamp.car !== me) { if (lamp) { lamp.m[HEAD].w = lamp.head; lamp.m[DRL].w = lamp.drl; } const m = me.mat.uniforms.uMt.value; lamp = { car: me, m, head: m[HEAD].w, drl: m[DRL].w }; }
      const on = lampsAt(t, L), R = me.root; h.seat(R, path, s, S.x, B.phi + B.beta, 0); me.root.visible = true; me.pose(0, 0, 0, Math.max(-0.5, Math.min(0.5, B.delta)), 0); me.ride(0); h.light(me, path, s, S.x, S); me.brake(on.brake); lamp.m[TAIL].w *= 0.05 + 0.95 * Math.max(on.brake, on.head); lamp.m[HEAD].w = Math.max(0.02, lamp.head * on.head); lamp.m[DRL].w = Math.max(0.02, lamp.drl * on.head);
      if (on.head > 0.5) h.tails(me, on.brake, true); else h.plant(me);
      V.set(0, 0.62, -me.L / 2).applyMatrix4(R.matrixWorld); U.uHeadP.value.copy(V); D.set(0, 0, -1).transformDirection(R.matrixWorld); U.uHeadD.value.copy(D); U.uHeadI.value = on.head;
      h.police.update(S, dt, { play: true, on: true, still, scene: true });
      // their headlamps on the wet road, as far as they reach
      for (const b of P.st.boxes) if (b.who && b.who.role && b.who.lights && !b.who.out) { const f = b.hl + 4.6, x = b.x + b.n * f, z = b.z - b.c * f, y = under(P.st, x, z).y; pools.add(x, y + 0.04, z, 5.2, BEAM, 0.16, 9, b.h); for (const sd of [-1, 1]) glows.add(b.x + b.n * b.hl + b.c * sd * b.hw * 0.7, b.y + 0.68, b.z - b.c * b.hl + b.n * sd * b.hw * 0.7, 2.1, BEAM, 0.55); }
      // the officer
      const O = P.officer; shotAt(t, still, A); cop.root.visible = !!O && t >= CUTS[1]; if (cop.root.visible) {
        const w = still ? 0.62 : walkAt(t), x = mix(O.a[0], O.b[0], w), z = mix(O.a[1], O.b[1], w), g = under(P.st, x, z).y, far = Math.hypot(O.b[0] - O.a[0], O.b[1] - O.a[1]), step = still ? 0.7 : (w * far) / 0.7 * Math.PI, go = still ? 0.7 : w < 1 ? Math.min(1, (1 - w) * 6) : 0, q = Math.sin(step) * 0.44 * go;
        cop.root.position.set(x, g + Math.abs(Math.cos(step)) * 0.022 * go, z); cop.root.rotation.y = -O.h; cop.legs[0].rotation.x = q; cop.legs[1].rotation.x = -q; cop.body.rotation.y = q * 0.13; cop.body.rotation.x = -0.03 * go; const swing = still ? 0.1 : Math.sin(t * 1.9) * 0.2; cop.arm.rotation.set(-0.16 + (still ? 0 : Math.sin(t * 2.7) * 0.05), swing, 0);
        h.light(cop, path, s, S.x, null); cop.uniforms.uSt.value = 0; cop.root.updateMatrixWorld(); V.copy(cop.tip).applyMatrix4(cop.arm.matrixWorld); D.set(0, 0, -1).transformDirection(cop.arm.matrixWorld);
        U.uHeadP.value.copy(V); U.uHeadD.value.copy(D); U.uHeadI.value = 0.42; const cx = camera.position.x - V.x, cy = camera.position.y - V.y, cz = camera.position.z - V.z, d = Math.hypot(cx, cy, cz) || 1, k = Math.max(0, (cx * D.x + cy * D.y + cz * D.z) / d);
        glows.add(V.x, V.y, V.z, 0.3 + 1.15 * k ** 14, WHITE, 0.5 + 0.5 * k ** 8); pools.add(V.x + D.x * 2.6, g + 0.05, V.z + D.z * 2.6, 1.7, WHITE, 0.34, 3.4, Math.atan2(D.x, -D.z));
        { const bx = x - Math.sin(O.h) * 3.4, bz = z + Math.cos(O.h) * 3.4, by = under(P.st, bx, bz).y; glows.add(bx, by + 1.15, bz, 5.4, HAZE, 0.3); glows.add(bx, by + 0.7, bz, 2.6, BEAM, 0.24); pools.add(bx, by + 0.04, bz, 4.6, BEAM, 0.2, 7, O.h); } // the light of the cars behind her, hanging in the wet air: she is a shape against it
        shades.add(x, g + 0.014, z, 0.75, BLACK, 0.75, 0.75, O.h); if (O.back) shades.add(x + Math.sin(O.h) * 1.25, g + 0.013, z - Math.cos(O.h) * 1.25, 0.62, BLACK, 0.5, 2.7, O.h); // and the long shadow their headlamps give them
      }
      // the lens
      const q = P.shots[A.i], u = A.i === 3 ? A.u : A.u * A.u * (3 - 2 * A.u); camera.position.set(mix(q.p0[0], q.p1[0], u), mix(q.p0[1], q.p1[1], u), mix(q.p0[2], q.p1[2], u)); camera.up.set(0, 1, 0); if (q.last) camera.up.set(Math.sin(P.st.h), 0, -Math.cos(P.st.h)); camera.lookAt(mix(q.t0[0], q.t1[0], u), mix(q.t0[1], q.t1[1], u), mix(q.t0[2], q.t1[2], u)); camera.fov = h.fovFor(q.fov * (A.i < 2 && camera.aspect < 0.9 ? (A.i ? 1.45 : 1.65) : 1)); /* an upright phone would cut the car in half */ if (A.i === 3) { h.shift.x = frame.x; h.shift.y = frame.y; } // beside the numbers
      h.police.cone(camera.position); return blackAt(t, still);
    },
  };
}
