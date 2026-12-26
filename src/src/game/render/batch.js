// Static geometry, merged by neighbourhood: each bucket is one draw call per material, culled as a whole.
import * as THREE from 'three';
import { Grow, ball, corners } from './grow.js';

export const CELL = 380;
/** a builder that may or may not come in steps, as steps */
export function* some(g) { const r = g && g.next ? yield* g : g; yield; return r; }
/** run a stepwise builder to its end in one go */
export const finish = (g) => { let r; do r = g.next(); while (!r.done); return r.value; };
// The home page drives one stretch of the lap: what can never come into view from there goes nowhere (place.js says what that is)
const lost = { push() {}, length: 0 }, NOWHERE = { a: new Proxy({}, { get: () => lost }), idx: lost, get n() { return 0; }, set n(_v) {} };
let scope = null; export const only = (f) => { scope = f; };
class Buf {
  constructor(spec) { this.spec = spec; this.a = {}; for (const k in spec) this.a[k] = new Grow(); this.idx = new Grow('u32'); this.n = 0; }
  geometry() {
    const g = new THREE.BufferGeometry();
    for (const k in this.spec) g.setAttribute(k, new THREE.BufferAttribute(this.a[k].done(), this.spec[k]));
    g.setIndex(new THREE.BufferAttribute(corners(this.idx, this.n), 1)); ball(g);
    return g;
  }
}
export class Batch {
  constructor(spec, cell = CELL) { this.spec = spec; this.cell = cell; this.cells = new Map(); }
  at(x, z) {
    if (scope && !scope(x, z)) return NOWHERE;
    const k = Math.floor(x / this.cell) * 1e6 + Math.floor(z / this.cell);
    let b = this.cells.get(k);
    if (!b) this.cells.set(k, (b = new Buf(this.spec)));
    return b;
  }
  meshes(mat) {
    const out = [];
    for (const b of this.cells.values()) { if (!b.n) continue; const m = new THREE.Mesh(b.geometry(), mat); m.matrixAutoUpdate = false; m.userData.static = true; out.push(m); }
    this.cells.clear();
    return out;
  }
  /** how far every tile has got; since(mark): what has been added after that, as plain arrays; graft(it): put that on the same tiles elsewhere */
  mark() { return new Map([...this.cells].map(([k, b]) => [k, [b.n, b.idx.length]])); }
  since(mark) { const out = []; for (const [k, b] of this.cells) { const [n, i] = mark.get(k) || [0, 0]; if (b.n === n) continue; const a = {}; for (const q in this.spec) a[q] = b.a[q].data.slice(n * this.spec[q], b.a[q].length); out.push({ k, n, more: b.n - n, a, idx: b.idx.data.slice(i, b.idx.length) }); } return out; }
  graft({ k, n, more, a, idx }) {
    let b = this.cells.get(k); if (!b) this.cells.set(k, (b = new Buf(this.spec))); const by = b.n - n; for (const q in this.spec) { const o = b.a[q].more(a[q].length); b.a[q].data.set(a[q], o); }
    const o = b.idx.more(idx.length), d = b.idx.data; for (let i = 0; i < idx.length; i++) d[o + i] = idx[i] + by; b.n += more;
  }
  /** the same, one tile at a time: step through it over as many frames as you like. take(mesh) gets each one */
  *steps(mat, take) { yield* this.sofar(mat, take, null); }
  /** the same for a town that comes in two parts: what stands so far, and the tiles stay open. The second time only tiles that have grown are made, whole, and left(mesh) hears which one each of them replaces */
  *sofar(mat, take, left) { for (const [k, b] of [...this.cells]) { if (b.n && b.n !== b.made) { const m = new THREE.Mesh(b.geometry(), mat); m.matrixAutoUpdate = false; m.userData.static = true; if (b.mesh) left(b.mesh); b.mesh = m; b.made = b.n; take(m); } if (!left) this.cells.delete(k); yield; } }
}

/** the same steps, each with a name, so a long one can be found in the log */
export function* named(name, steps) { for (let i = 0; ; i++) { const r = steps.next(); if (r.done) return r.value; yield `${name} ${i}${r.value ? ` ${r.value}` : ''}`; } }

// ---- structures: position, normal, baked colour (a = glow)
export const structBatch = () => new Batch({ position: 3, normal: 3, aC: 4 });
const L1 = new THREE.Vector3(0.35, 0.8, 0.45).normalize();
/** fixed night shading for a face: sky from above, a little from one side */
export const shade = (nx, ny, nz) => 0.5 + 0.32 * ny + 0.22 * (nx * L1.x + nz * L1.z);

export function quad(b, p0, p1, p2, p3, c, glow = 0, sh = true, far = c) { // counter-clockwise from outside; far = colour of p1 and p2, when light changes along it
  if (b === NOWHERE) return;
  // thirty thousand of them for one town: plain numbers, written straight into the lists
  const ax = p1[0] - p0[0], ay = p1[1] - p0[1], az = p1[2] - p0[2]; let bx = p3[0] - p0[0], by = p3[1] - p0[1], bz = p3[2] - p0[2];
  if (bx * bx + by * by + bz * bz < 1e-9) { bx = p2[0] - p0[0]; by = p2[1] - p0[1]; bz = p2[2] - p0[2]; } // a triangle written as a quad (the caps)
  let x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; const l = 1 / (Math.sqrt(x * x + y * y + z * z) || 1); x *= l; y *= l; z *= l;
  const k = glow > 0 || !sh ? 1 : shade(x, y, z), i = b.n, { position: P, normal: N, aC: C } = b.a, r = c[0] * k, g = c[1] * k, u = c[2] * k, r1 = far[0] * k, g1 = far[1] * k, u1 = far[2] * k;
  if (!P.more) { P.push(...p0.slice(0, 3), ...p1.slice(0, 3), ...p2.slice(0, 3), ...p3.slice(0, 3)); N.push(x, y, z, x, y, z, x, y, z, x, y, z); C.push(r, g, u, glow, r1, g1, u1, glow, r1, g1, u1, glow, r, g, u, glow); b.idx.push(i, i + 1, i + 2, i, i + 2, i + 3); b.n += 4; return; } // somebody only listens (the tests do)
  let o = P.more(12), d = P.data; d[o] = p0[0]; d[o + 1] = p0[1]; d[o + 2] = p0[2]; d[o + 3] = p1[0]; d[o + 4] = p1[1]; d[o + 5] = p1[2]; d[o + 6] = p2[0]; d[o + 7] = p2[1]; d[o + 8] = p2[2]; d[o + 9] = p3[0]; d[o + 10] = p3[1]; d[o + 11] = p3[2];
  o = N.more(12); d = N.data; for (let q = o; q < o + 12; q += 3) { d[q] = x; d[q + 1] = y; d[q + 2] = z; }
  o = C.more(16); d = C.data; d[o] = d[o + 12] = r; d[o + 1] = d[o + 13] = g; d[o + 2] = d[o + 14] = u; d[o + 4] = d[o + 8] = r1; d[o + 5] = d[o + 9] = g1; d[o + 6] = d[o + 10] = u1; d[o + 3] = d[o + 7] = d[o + 11] = d[o + 15] = glow;
  o = b.idx.more(6); d = b.idx.data; d[o] = d[o + 3] = i; d[o + 1] = i + 1; d[o + 2] = d[o + 4] = i + 2; d[o + 5] = i + 3; b.n += 4;
}
const v = new THREE.Vector3(), BOX = [[-0.5, -0.5, 0.5], [0.5, -0.5, 0.5], [0.5, 0.5, 0.5], [-0.5, 0.5, 0.5], [-0.5, -0.5, -0.5], [0.5, -0.5, -0.5], [0.5, 0.5, -0.5], [-0.5, 0.5, -0.5]], P = BOX.map(() => [0, 0, 0]);
/** a box through matrix m (unit cube centred at the origin) */
export function box(b, m, c, glow = 0, bottom = true) {
  if (b === NOWHERE) return;
  for (let i = 0; i < 8; i++) { v.set(BOX[i][0], BOX[i][1], BOX[i][2]).applyMatrix4(m); const p = P[i]; p[0] = v.x; p[1] = v.y; p[2] = v.z; }
  quad(b, P[0], P[1], P[2], P[3], c, glow); quad(b, P[5], P[4], P[7], P[6], c, glow); quad(b, P[1], P[5], P[6], P[2], c, glow); quad(b, P[4], P[0], P[3], P[7], c, glow); quad(b, P[3], P[2], P[6], P[7], c, glow); if (bottom) quad(b, P[4], P[5], P[1], P[0], c, glow);
}
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P0 = new THREE.Vector3(), E = new THREE.Euler();
/** centre x,y,z, size, heading (0 = north, clockwise), pitch, roll */
export const mat = (x, y, z, sx, sy, sz, h = 0, pitch = 0, roll = 0) => M.compose(P0.set(x, y, z), Q.setFromEuler(E.set(pitch, -h, roll, 'YXZ')), S.set(sx, sy, sz));
/** a square beam between two points */
const UP = new THREE.Vector3(0, 1, 0), D = new THREE.Vector3();
export function beam(b, x0, y0, z0, x1, y1, z1, t, c, glow = 0) {
  D.set(x1 - x0, y1 - y0, z1 - z0); const len = D.length(); D.divideScalar(len);
  Q.setFromUnitVectors(UP, D);
  M.compose(P0.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), Q, S.set(t, len, t));
  box(b, M, c, glow, false);
}
/** an upright cylinder or cone */
export function cyl(b, x, y, z, r0, r1, h, seg, c, glow = 0, cap = true) {
  for (let i = 0; i < seg; i++) {
    const a = (i / seg) * Math.PI * 2, d = ((i + 1) / seg) * Math.PI * 2;
    const p = (r, t, yy) => [x + Math.cos(t) * r, yy, z + Math.sin(t) * r];
    quad(b, p(r0, d, y), p(r0, a, y), p(r1, a, y + h), p(r1, d, y + h), c, glow);
    if (cap) quad(b, [x, y + h, z], p(r1, d, y + h), p(r1, a, y + h), [x, y + h, z], c, glow);
  }
}
export const rgb = (hex, k = 1) => { const c = new THREE.Color(hex); return [c.r * k, c.g * k, c.b * k]; };

// ---- facades: position, normal, aF (u, height, seed, style), aH (face height, base glow)
export const facadeBatch = () => new Batch({ position: 3, normal: 3, aF: 4, aH: 2 }, 640) /* few triangles, so bigger tiles */;
/** one block of building: heading h, footprint w x d, from y0 up by hgt */
export function block(b, x, z, w, d, y0, hgt, h, seed, style, glow, baseY = y0) {
  const c = Math.cos(h), s = Math.sin(h), corner = (u, vv) => [x + c * u - s * vv, z + s * u + c * vv];
  const A = corner(-w / 2, d / 2), B = corner(w / 2, d / 2), C = corner(w / 2, -d / 2), DD = corner(-w / 2, -d / 2);
  const faces = [[A, B, w], [B, C, d], [C, DD, w], [DD, A, d]];
  let k = 0;
  for (const [p, q, len] of faces) {
    const nx = (q[1] - p[1]) / len * -1, nz = (q[0] - p[0]) / len, i = b.n, off = k * 37.3;
    for (const [pt, yy, u] of [[p, 0, 0], [q, 0, len], [q, hgt, len], [p, hgt, 0]]) {
      b.a.position.push(pt[0], y0 + yy, pt[1]); b.a.normal.push(nx, 0, nz); b.a.aF.push(u + off, y0 - baseY + yy, seed, style); b.a.aH.push(y0 - baseY + hgt, glow);
    }
    b.idx.push(i, i + 1, i + 2, i, i + 2, i + 3); b.n += 4; k++;
  }
  const i = b.n;
  for (const pt of [A, B, C, DD]) { b.a.position.push(pt[0], y0 + hgt, pt[1]); b.a.normal.push(0, 1, 0); b.a.aF.push(0, 0, seed, style); b.a.aH.push(hgt, 0); }
  b.idx.push(i, i + 1, i + 2, i, i + 2, i + 3); b.n += 4;
}

// ---- signs: position, uv, brightness
export const signBatch = () => new Batch({ position: 3, normal: 3, uv: 2, aG: 1 });
/** an upright panel: centre, size, the heading it is READ from (you face heading h when reading it) */
export function panel(b, uv, x, y, z, w, hgt, h, gain = 1, pitch = 0) {
  const c = Math.cos(h), s = Math.sin(h), i = b.n, lean = Math.sin(pitch) * hgt / 2;
  const f = [Math.sin(h), -Math.cos(h)];
  for (const [u, vv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    b.a.position.push(x + c * u * w / 2 - f[0] * lean * vv, y + (vv * hgt) / 2, z + s * u * w / 2 - f[1] * lean * vv);
    b.a.normal.push(-f[0], 0, -f[1]);
    b.a.uv.push(u < 0 ? uv[0] : uv[2], vv < 0 ? uv[1] : uv[3]); b.a.aG.push(gain);
  }
  b.idx.push(i, i + 1, i + 2, i, i + 2, i + 3); b.n += 4;
}
