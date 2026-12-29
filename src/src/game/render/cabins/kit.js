// What a cabin is built from. Every block here gives finished edges: a corner is a small round with flat faces left and right of it, so the light
// draws one crisp line along it. Everything a driver sees lies in Parts: points, normals, a slot (what it is made of) and three numbers of its own,
// aX = [how deep in shadow 0..1, metres along, metres across or -1..1]. bake() fills the first one in: where things meet, they darken each other.
// Car space: forward is -z, right is +x, metres. A block that takes M sits in its own space: x right, y up, z towards the driver.
import * as THREE from 'three';
import { Mesh, curve, lin } from '../vehicles.js';

export { curve, lin, THREE };
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;

/** the skin of a loft as a function: f(a, s), a = where along the rows (their own numbers, as), s = which point of the row. It lies exactly on the mesh, so what is laid on it never sinks in */
export const skin = (rows, as) => (a, s) => { let j = 0; while (j < as.length - 2 && as[j + 1] < a) j++; const e = (a - as[j]) / (as[j + 1] - as[j]), n = rows[0].length, i = Math.min(n - 2, Math.max(0, Math.floor(s))), f = s - i; return [0, 1, 2].map((k) => mix(mix(rows[j][i][k], rows[j][i + 1][k], f), mix(rows[j + 1][i][k], rows[j + 1][i + 1][k], f), e)); };
/** what a point is made of. The first fifteen have a fixed job (hands, sleeves, signs). SKIN SEAT CARPET ACCENT DARK A B are the car's own */
export const S = { SOFT: 0, SUEDE: 1, GLOSS: 2, METAL: 3, CARBON: 4, BODY: 5, STITCH: 6, GLOVE: 7, ARMOUR: 8, SLEEVE: 9, LED: 10, KNOB: 11, LINING: 12, RUBBER: 13, HOT: 14, SKIN: 15, SEAT: 16, CARPET: 17, ACCENT: 18, DARK: 19, A: 20, B: 21, RIM: 22, GROUND: 23, LIGHT: 24, SHADE: 25, HUE: 26, DEEP: 27 }; // the last six belong to the mark on the wheel: emblems.js
export const SLOTS = 28;
/** the feel of a slot, for look(): the fourth number of an entry */
export const FEEL = { PLAIN: 0, LEATHER: 1, SUEDE: 2, WEAVE: 3, BRUSHED: 4, KNURL: 5, PERF: 6, CARPET: 7 };

export const mat4 = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(sx, sy, sz));
/** M, then a step in its own space */
export const on = (M, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => M.clone().multiply(mat4(x, y, z, rx, ry, rz));

// ---------------------------------------------------------------- outlines: flat shapes, [x, y], counter clockwise
/** any outline with its corners rounded. p = [[x, y, radius?]...]. A corner of radius 0 stays sharp */
export function fillet(p, r = 0, seg = 4, closed = true) {
  const o = [], n = p.length; for (let i = 0; i < n; i++) {
    const b = p[i], rr = b[2] ?? r; if ((!closed && (i === 0 || i === n - 1)) || rr <= 0) { o.push([b[0], b[1]]); continue; }
    const a = p[(i + n - 1) % n], c = p[(i + 1) % n], ux = a[0] - b[0], uy = a[1] - b[1], vx = c[0] - b[0], vy = c[1] - b[1], lu = Math.hypot(ux, uy) || 1, lv = Math.hypot(vx, vy) || 1, k = Math.min(rr, lu * 0.49, lv * 0.49);
    for (let j = 0; j <= seg; j++) { const t = j / seg, q = (1 - t) * (1 - t), m = 2 * t * (1 - t), w = t * t, A = [b[0] + (ux / lu) * k, b[1] + (uy / lu) * k], C = [b[0] + (vx / lv) * k, b[1] + (vy / lv) * k]; const mm = m * 0.92, s = q + mm + w; o.push([(A[0] * q + b[0] * mm + C[0] * w) / s, (A[1] * q + b[1] * mm + C[1] * w) / s]); }
  } return o;
}
export const rrect = (w, h, r = 0.004, seg = 3) => fillet([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], r, seg);
export const disc = (r, n = 24) => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * Math.PI * 2) * r, Math.sin((i / n) * Math.PI * 2) * r]);
/** the outline moved in (d > 0) or out (d < 0), point for point */
export function inset(o, d) { const n = o.length; return o.map((b, i) => { const a = o[(i + n - 1) % n], c = o[(i + 1) % n]; let ax = b[1] - a[1], ay = a[0] - b[0], cx = c[1] - b[1], cy = b[0] - c[0]; const la = Math.hypot(ax, ay) || 1, lc = Math.hypot(cx, cy) || 1; ax /= la; ay /= la; cx /= lc; cy /= lc; let x = ax + cx, y = ay + cy; const l2 = x * x + y * y; if (l2 < 1e-6) return [b[0] - ax * d, b[1] - ay * d]; const k = Math.min(2 / l2, 1.6) * d; return [b[0] - x * k, b[1] - y * k]; }); }

const V3 = (a) => new THREE.Vector3(...a), hyp = Math.hypot;
/** a smooth line through points [x, y, z, ...more], read at t = 0..1 */
export function spline(p) { const c = p[0].map((_, k) => curve(p.map((q, i) => [i, q[k]]))), n = p.length - 1; return (t) => c.map((f) => f(t * n)); }

// ---------------------------------------------------------------- the mesh with the blocks on it
export class Parts extends Mesh {
  /** eye = where the driver looks from, in this mesh's own space: which side of a skin is the outside */
  constructor(eye = [0, 1, 1]) { super(); this.fine = true; this.x = []; this.eye = V3(eye); }
  room(n, fill) { const { x } = this; for (let k = 0; k < n; k++) x.push(0, 0, 0); return super.room(n, fill); }
  mirrorX(fn) { const a = this.c; super.mirrorX(fn); const n = (this.c - a) / 2; for (let k = 0; k < n * 3; k++) this.x[(a + n) * 3 + k] = this.x[a * 3 + k]; return this; }
  /** takes in another Parts, turned and moved by M */
  join(o, M) { const st = this.c, v = new THREE.Vector3(), N = new THREE.Matrix3().getNormalMatrix(M), flip = M.determinant() < 0; this.room(o.c, (P, Q) => { for (let i = 0; i < o.c; i++) { v.fromArray(o.p, i * 3).applyMatrix4(M); v.toArray(P, (st + i) * 3); v.fromArray(o.n, i * 3).applyMatrix3(N).normalize(); v.toArray(Q, (st + i) * 3); } });
    for (const s of o.s) this.s.push(s); for (let i = 0; i < o.i.length; i += 3) this.i.push(st + o.i[i], st + o.i[i + (flip ? 2 : 1)], st + o.i[i + (flip ? 1 : 2)]); for (let i = 0; i < o.x.length; i++) this.x[st * 3 + i] = o.x[i]; return this; }
  put(p, n, slot, x) { this.p.push(p[0], p[1], p[2]); this.n.push(n[0], n[1], n[2]); this.s.push(slot); this.x.push(x[0], x[1], x[2]); return this.c++; }

  /** THE block: rows of points -> a skin. rows[j][i] = [x,y,z]. Flat parts stay flat and rounds stay round, because a point leans to the bigger face beside it.
   *  Where two strips meet at more than `hard` degrees the edge is a true crease. slot = one, or (i) => slot of the strip from i to i+1.
   *  loop = the strips close (a tube), ring = the rows close (a hoop). uv(j, i) = metres along and across, for knurls and brushed metal */
  loft(rows, slot, { loop = false, ring = false, hard = 42, uv = null, M = null } = {}) {
    const m = rows.length, n = rows[0].length, J = ring ? m : m - 1, I = loop ? n : n - 1, W = n * 3, P = new Float64Array(m * W), F = new Float64Array(J * I * 3), { p, n: Q, x, s: Sl, i: Ix } = this;
    for (let j = 0, k = 0; j < m; j++) for (let i = 0; i < n; i++) { const q = rows[j][i]; if (M) { const e = M.elements; P[k++] = e[0] * q[0] + e[4] * q[1] + e[8] * q[2] + e[12]; P[k++] = e[1] * q[0] + e[5] * q[1] + e[9] * q[2] + e[13]; P[k++] = e[2] * q[0] + e[6] * q[1] + e[10] * q[2] + e[14]; } else { P[k++] = q[0]; P[k++] = q[1]; P[k++] = q[2]; } }
    const dot = new Float64Array(n), size = new Float64Array(n); // how strips i-1 and i turn into each other, over all rows
    for (let j = 0, k = 0; j < J; j++) { const r0 = j * W, r1 = ((j + 1) % m) * W, f0 = k; for (let i = 0; i < I; i++, k += 3) { const i1 = ((i + 1) % n) * 3, a = r0 + i * 3, b = r1 + i * 3, c = r1 + i1, d = r0 + i1, ux = P[c] - P[a], uy = P[c + 1] - P[a + 1], uz = P[c + 2] - P[a + 2], vx = P[d] - P[b], vy = P[d + 1] - P[b + 1], vz = P[d + 2] - P[b + 2]; F[k] = uy * vz - uz * vy; F[k + 1] = uz * vx - ux * vz; F[k + 2] = ux * vy - uy * vx; }
      for (let i = loop ? 0 : 1; i < I; i++) { const a = f0 + ((i + I - 1) % I) * 3, b = f0 + i * 3, l = Math.sqrt((F[a] ** 2 + F[a + 1] ** 2 + F[a + 2] ** 2) * (F[b] ** 2 + F[b + 1] ** 2 + F[b + 2] ** 2)); if (l > 1e-16) { dot[i] += F[a] * F[b] + F[a + 1] * F[b + 1] + F[a + 2] * F[b + 2]; size[i] += l; } } }
    const cut = Math.cos((hard * Math.PI) / 180), crease = Array.from({ length: n }, (_, i) => (!loop && (i === 0 || i === n - 1)) || (size[i] > 0 && dot[i] / size[i] < cut)), sl = typeof slot === 'function' ? slot : () => slot, R = J + 1;
    const col = (i, side, sw) => { const st = this.c, ii = i % n, cr = crease[ii], L = side <= 0 || !cr, Rr = side >= 0 || !cr; for (let j = 0; j < R; j++) { let a = 0, b = 0, c = 0; for (let t = 0; t < 2; t++) { let f = j - t; if (ring) f = (f + J) % J; else if (f < 0 || f >= J) continue; f *= I * 3; if (L && (loop || i > 0)) { const k = f + ((i - 1 + I) % I) * 3; a += F[k]; b += F[k + 1]; c += F[k + 2]; } if (Rr && (loop || i < I)) { const k = f + (i % I) * 3; a += F[k]; b += F[k + 1]; c += F[k + 2]; } }
      const l = Math.sqrt(a * a + b * b + c * c), k = (j % m) * W + ii * 3; p.push(P[k], P[k + 1], P[k + 2]); if (l > 1e-14) Q.push(a / l, b / l, c / l); else Q.push(0, 1, 0); Sl.push(sw); if (uv) { const w = uv(j, i); x.push(0, w[0], w[1]); } else x.push(0, 0, 0); } this.c += R; return st; };
    let L = null, was = null; for (let i = 0; i < I; i++) { const sw = sl(i); if (L == null || crease[i % n] || was !== sw) L = col(i, 1, sw); was = sw; const hardE = crease[(i + 1) % n], r = col(i + 1, hardE ? -1 : 0, sw);
      for (let j = 0; j < J; j++) Ix.push(L + j, L + j + 1, r + j + 1, L + j, r + j + 1, r + j); L = i + 1 === I || hardE ? null : r; }
    return this;
  }
  /** a flat face inside an outline, holes allowed */
  face(M, o, slot, { z = 0, holes = [], flip = false } = {}) {
    const v = new THREE.Vector3(), n = v.set(0, 0, flip ? -1 : 1).transformDirection(M).toArray(), st = this.c, m = o.length, P = (a) => a.map((q) => new THREE.Vector2(q[0], q[1])); for (const l of [o, ...holes]) for (const q of l) this.put(v.set(q[0], q[1], z).applyMatrix4(M).toArray(), n, slot, [0, q[0], q[1]]);
    let turn = 0, round = !holes.length; for (let i = 0; round && i < m; i++) { const a = o[i], b = o[(i + 1) % m], c = o[(i + 2) % m], k = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]); if (k * turn < -1e-14) round = false; if (Math.abs(k) > 1e-14) turn = Math.sign(k); }
    if (round) for (let i = 1; i < m - 1; i++) this.i.push(st, st + i, st + i + 1); else for (const t of THREE.ShapeUtils.triangulateShape(P(o), holes.map(P))) this.i.push(st + t[0], st + t[1], st + t[2]); return this;
  }
  /** a piece cut from plate: its face at z = 0 looks at you, d thick, the edge broken by a bevel. top = what the face is made of */
  plate(M, o, d, slot, { bevel = 0.0012, top = slot, holes = [], face = true } = {}) {
    const ring = (q, z) => q.map((a) => [a[0], a[1], z]), a = inset(o, bevel * 0.3), b = inset(o, bevel); this.loft([ring(o, -d), ring(o, -bevel), ring(a, -bevel * 0.3), ring(b, 0)], slot, { loop: true, M }); for (const h of holes) this.loft([ring(h, 0), ring(h, -d)], slot, { loop: true, M }); if (face) this.face(M, b, top, { holes }); return this;
  }
  /** a thin frame round an opening: t wide, d deep, the inner lip goes in by `lip` */
  bezel(M, o, t, d, slot, { lip = 0.004, bevel = 0.0008 } = {}) { const R = (k, z) => inset(o, k).map((a) => [a[0], a[1], z]); return this.loft([R(0, -d), R(0, -bevel), R(bevel, 0), R(t - bevel, 0), R(t, -bevel), R(t, -lip)], slot, { loop: true, M }); }
  /** a section carried along a path. path = control points [x, y, z, sx, sy, roll]; prof = outline [[a, b]], a to the right of the way it runs, b up. Rounded ends unless cap is 0 */
  sweep(path, prof, slot, { n = 12, up = [0, 1, 0], loop = true, cap = 0.0015, hard = 42, ts = null } = {}) {
    const f = spline(path.map((p) => [p[0], p[1], p[2], p[3] ?? 1, p[4] ?? p[3] ?? 1, p[5] ?? 0])), T = new THREE.Vector3(), R = new THREE.Vector3(), Y = new THREE.Vector3(), Q = V3(up), rows = [], L = []; let len = 0, was = null;
    const ring = (t, k = 1, push = 0) => { const q = f(t), a = f(Math.max(0, t - 0.004)), b = f(Math.min(1, t + 0.004)); T.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); R.crossVectors(T, Q).normalize(); Y.crossVectors(R, T); const c = Math.cos(q[5]), s = Math.sin(q[5]);
      if (was) len += hyp(q[0] - was[0], q[1] - was[1], q[2] - was[2]); was = q; L.push(len); rows.push(prof.map(([x, y]) => { const u = (x * c - y * s) * q[3] * k, v = (x * s + y * c) * q[4] * k; return [q[0] + R.x * u + Y.x * v + T.x * push, q[1] + R.y * u + Y.y * v + T.y * push, q[2] + R.z * u + Y.z * v + T.z * push]; })); };
    let size = 0; for (const p of prof) size = Math.max(size, hyp(p[0], p[1])); const k = 1 - cap / size; if (cap && loop) { ring(0, 1e-4, -cap); ring(0, k, -cap); ring(0, 1 - (1 - k) * 0.3, -cap * 0.3); }
    for (const t of ts || lin(0, 1, n)) ring(t); if (cap && loop) { ring(1, 1 - (1 - k) * 0.3, cap * 0.3); ring(1, k, cap); ring(1, 1e-4, cap); }
    return this.loft(rows, slot, { loop, hard, uv: (j, i) => [L[Math.min(j, L.length - 1)], i * 0.004] });
  }
  /** something turned on a lathe about z: prof = [[radius, z, slot?]...] from the back to the middle of the front */
  turn(M, prof, slot, { seg = 24, hard = 30 } = {}) {
    const rows = Array.from({ length: seg }, (_, j) => { const a = (j / seg) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); return prof.map((p) => [c * p[0], s * p[0], p[1]]); }); let r0 = 0; for (const p of prof) r0 = Math.max(r0, p[0]);
    return this.loft(rows, (i) => prof[i + 1][2] ?? slot, { ring: true, hard, M, uv: (j, i) => [(j / seg) * Math.PI * 2 * r0, prof[i][1]] });
  }
  /** a knob: knurled side, bevelled cap, a mark on it. r = radius, h = how far it stands out, z = 0 is the panel */
  knob(M, r, h, { side = S.DARK, cap = S.METAL, mark = S.KNOB, seg = 24, turn = 0.6 } = {}) {
    this.turn(M, [[r * 1.14, 0], [r * 1.14, 0.0012], [r * 1.02, 0.0016], [r, 0.0022, side], [r, h - 0.0016, side], [r * 0.95, h - 0.0004, cap], [r * 0.9, h, cap], [r * 0.78, h, cap], [r * 0.74, h - 0.0006, cap], [0.0001, h - 0.0006, cap]], cap, { seg });
    if (mark != null) this.plate(on(M, Math.sin(turn) * r * 0.5, Math.cos(turn) * r * 0.5, h + 0.0002, 0, 0, -turn), rrect(r * 0.09, r * 0.42, r * 0.03, 1), 0.0009, mark, { bevel: 0.0002 }); return this;
  }
  /** a bat switch in its ringed nut. up = which way it is thrown, -1..1 */
  toggle(M, h = 0.016, { slot = S.METAL, nut = S.DARK, up = 1 } = {}) { this.turn(M, [[0.0062, 0], [0.0062, 0.0014], [0.0056, 0.002], [0.004, 0.002], [0.0036, 0.0036], [0.0001, 0.0036]], nut, { seg: 14 }); return this.turn(on(M, 0, 0, 0.002, -up * 0.42), [[0.0014, 0], [0.0017, h * 0.55], [0.0027, h * 0.86], [0.0024, h * 0.97], [0.0001, h]], slot, { seg: 10, hard: 60 }); }
  /** a push key: a flat cap standing in a dark gap. w, h = the opening */
  key(M, w, h, { slot = S.DARK, out = 0.0022, r = 0.002, gap = 0.0009, mark = null, dish = 0 } = {}) { const o = rrect(w, h, r, 2); this.face(M, o, S.RUBBER, { z: 0.0003 }); this.plate(on(M, 0, 0, out), inset(o, gap), out, slot, { bevel: 0.0007 }); if (mark != null) this.plate(on(M, 0, -h * 0.3 + dish, out + 0.0002), rrect(w * 0.42, 0.0014, 0.0004, 1), 0.0003, mark, { bevel: 0.0001 }); return this; }
  /** a round-headed bolt with a hexagon in it */
  bolt(M, r = 0.0035, slot = S.METAL) { this.turn(M, [[r, 0], [r, r * 0.35], [r * 0.82, r * 0.55], [r * 0.5, r * 0.55]], slot, { seg: 12 }); return this.turn(on(M), [[r * 0.5, r * 0.55], [r * 0.46, r * 0.2], [0.0001, r * 0.2]], S.RUBBER, { seg: 6 }); }
  /** an air vent let into a panel: frame, a dark box behind it, slats with real thickness. across = slats stand upright. lean = how the slats are turned */
  vent(M, w, h, { n = 4, across = false, d = 0.03, lean = 0.35, frame = S.DARK, slat = S.DARK, tip = null, r = 0.004, t = 0.002, tab = true } = {}) {
    const o = rrect(w, h, r, 3); this.bezel(M, o, t, 0.004, frame, { lip: 0.006 }); const I = inset(o, t); this.loft([I.map((q) => [q[0], q[1], -0.004]), I.map((q) => [q[0] * 0.96, q[1] * 0.92, -d])], S.RUBBER, { loop: true, M }); this.face(M, I, S.RUBBER, { z: -d });
    const L = (across ? h : w) - t * 2, W = (across ? w : h) - t * 2, prof = fillet([[-0.007, -0.0004], [0.006, -0.0009], [0.007, 0], [0.006, 0.0009], [-0.007, 0.0004]], 0.0004, 1); // thin at the back, a rounded nose to you
    for (let k = 0; k < n; k++) { const p = -W / 2 + ((k + 0.5) * W) / n, rows = [-L / 2, L / 2].map((q) => prof.map(([a, b]) => { const c = Math.cos(lean), s = Math.sin(lean), u = a * c - b * s, v = a * s + b * c; return across ? [p + v, q, u - 0.009] : [q, p + v, u - 0.009]; })); this.loft(rows, tip != null ? (i) => (rows[0][i][2] > -0.0042 && rows[0][(i + 1) % prof.length][2] > -0.0042 ? tip : slat) : slat, { loop: true, M, hard: 60 }); }
    if (tab) this.plate(on(M, across ? 0 : w * 0.16, 0, 0.0004), rrect(across ? 0.004 : 0.007, across ? h * 0.3 : Math.min(h * 0.5, 0.014), 0.0012, 2), 0.004, tip ?? frame, { bevel: 0.0006 }); return this;
  }
  /** soft shadow on the skin round a thing that stands on it. base = what that skin is made of */
  contact(M, o, base, spread = 0.012, dark = 0.8) { const st = this.c, n = o.length, v = new THREE.Vector3(), N = v.set(0, 0, 1).transformDirection(M).toArray(); [[o, dark], [inset(o, -spread * 0.4), dark * 0.4], [inset(o, -spread), 0]].forEach(([q, k], j) => { for (const a of q) this.put(v.set(a[0], a[1], 0.0004 - j * 0.0001).applyMatrix4(M).toArray(), N, base, [k, 0, 0]); }); for (let j = 0; j < 2; j++) for (let i = 0; i < n; i++) { const a = st + j * n + i, b = st + j * n + ((i + 1) % n); this.i.push(a, b, b + n, a, b + n, a + n); } this.keep = (this.keep || []).concat([[st, this.c]]); return this; }

  // ---- lines laid on a skin. f(a, b) -> [x, y, z] is the skin; pts = [[a, b]...] the way over it
  /** points and normals along a way over a skin */
  trace(f, pts, n = 24) { const w = spline(pts), o = [], v = new THREE.Vector3(), u = new THREE.Vector3(), N = new THREE.Vector3(), e = 0.002; const span = [0, 1].map((k) => Math.max(0.02, Math.max(...pts.map((p) => p[k])) - Math.min(...pts.map((p) => p[k])))); for (const t of lin(0, 1, n)) { const [a, b] = w(t), p = f(a, b), a1 = f(a + e * span[0], b), a0 = f(a - e * span[0], b), b1 = f(a, b + e * span[1]), b0 = f(a, b - e * span[1]); N.crossVectors(u.set(a1[0] - a0[0], a1[1] - a0[1], a1[2] - a0[2]), v.set(b1[0] - b0[0], b1[1] - b0[1], b1[2] - b0[2])).normalize(); if (v.set(this.eye.x - p[0], this.eye.y - p[1], this.eye.z - p[2]).dot(N) < 0) N.negate(); o.push({ p, n: N.toArray() }); } return o; }
  /** a flat band along a trace, w wide */
  band(tr, w, slot, { lift = 0.0009, sew = 0, dark = 0 } = {}) { const T = new THREE.Vector3(), B = new THREE.Vector3(), N = new THREE.Vector3(), st = this.c; let len = 0; tr.forEach((q, i) => { const a = tr[Math.max(0, i - 1)].p, b = tr[Math.min(tr.length - 1, i + 1)].p; if (i) { const z = tr[i - 1].p; len += hyp(q.p[0] - z[0], q.p[1] - z[1], q.p[2] - z[2]); } B.crossVectors(T.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), N.fromArray(q.n)).normalize(); for (const s of [-1, 1]) this.put([0, 1, 2].map((k) => q.p[k] + q.n[k] * lift + B.getComponent(k) * s * w * 0.5), q.n, slot, [dark, len, sew ? sew + s : s]); if (i) { const k = st + i * 2; this.i.push(k - 2, k - 1, k + 1, k - 2, k + 1, k); } }); if (dark) this.keep = (this.keep || []).concat([[st, this.c]]); return this; }
  /** a sewn seam: a fold with a row of thread on each side (two = false: one row). base = the slot it runs over */
  seam(tr, base, { w = 0.013, two = true, lift = 0.0009 } = {}) { return this.band(tr, w, base, { sew: two ? 4 : 8, lift }); }
  /** a gap between two panels */
  gap(tr, w = 0.0022, { lift = 0.0006 } = {}) { return this.band(tr, w, S.RUBBER, { dark: 1, lift }); }
  /** a line of light with a dark channel round it */
  light(tr, w = 0.003, slot = S.LED) { this.band(tr, w * 2.6, S.RUBBER, { dark: 0.9, lift: 0.0006 }); return this.band(tr, w, slot, { lift: 0.0012 }); }
  /** a round cord sewn into an edge */
  piping(tr, r, slot, ring = 6) { return this.loft(tr.map((q, i) => { const a = tr[Math.max(0, i - 1)].p, b = tr[Math.min(tr.length - 1, i + 1)].p, T = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), N = V3(q.n), B = T.clone().cross(N); return Array.from({ length: ring }, (_, k) => { const g = (k / ring) * Math.PI * 2, c = Math.cos(g) * r, s = Math.sin(g) * r; return [0, 1, 2].map((d) => q.p[d] + N.getComponent(d) * s + B.getComponent(d) * c); }); }), slot, { loop: true, hard: 180 }); }

  /** how much of the light round about each point is taken by what stands near it. Fills aX[0]. Lines of light throw no shadow. It costs more than all the
   *  rest, so it is only noted here: cockpit.js does it in the page's spare moments (shadows below), and the shade settles in before anybody is seated */
  bake(o = {}) { this.shade = o; return this; }
  *shadows({ cell = 0.013, reach = 9, strength = 1.1, eye = this.eye, floor = -9 } = {}) {
    const { p, n, s, i: I, x } = this, lo = [9, 9, 9], hi = [-9, -9, -9]; for (let k = 0; k < p.length; k++) { const d = k % 3; if (p[k] < lo[d]) lo[d] = p[k]; if (p[k] > hi[d]) hi[d] = p[k]; } for (let d = 0; d < 3; d++) { lo[d] = Math.max(lo[d], -1.1, d === 1 ? floor : -9) - cell * 2; hi[d] = Math.min(hi[d], 1.4) + cell * 2; }
    const [NX, NY, NZ] = lo.map((a, d) => Math.max(1, Math.ceil((hi[d] - a) / cell))), g = new Uint8Array(NX * NY * NZ), [lx, ly, lz] = lo, C = 1 / cell;
    for (let t = 0, all = this.lid ?? I.length; t < all; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3; if (!(t % 1500)) yield; if (s[I[t]] === S.LED || x[a + 2] > 1.5) continue; const ax = (p[a] - lx) * C, ay = (p[a + 1] - ly) * C, az = (p[a + 2] - lz) * C, bx = (p[b] - lx) * C - ax, by = (p[b + 1] - ly) * C - ay, bz = (p[b + 2] - lz) * C - az, cx = (p[c] - lx) * C - ax, cy = (p[c + 1] - ly) * C - ay, cz = (p[c + 2] - lz) * C - az;
      const m = Math.min(80, Math.max(1, Math.ceil(Math.sqrt(Math.max(bx * bx + by * by + bz * bz, cx * cx + cy * cy + cz * cz, (bx - cx) ** 2 + (by - cy) ** 2 + (bz - cz) ** 2)) * 1.2)));
      for (let u = 0; u <= m; u++) for (let w = 0; w <= m - u; w++) { const f = u / m, h = w / m, i = (ax + bx * f + cx * h) | 0, j = (ay + by * f + cy * h) | 0, k = (az + bz * f + cz * h) | 0; if (i >= 0 && j >= 0 && k >= 0 && i < NX && j < NY && k < NZ) g[(k * NY + j) * NX + i] = 1; } }
    const D = []; for (let k = 0; k < 20; k++) { const y = 1 - (2 * (k + 0.5)) / 20, r = Math.sqrt(1 - y * y), a = k * 2.39996; D.push([Math.cos(a) * r, y, Math.sin(a) * r]); }
    const own = new Uint8Array(this.c); for (const [a, b] of this.keep || []) own.fill(1, a, b);
    for (let v = 0; v < this.c; v++) { if (!(v % 250)) yield; if (own[v]) continue; const o = v * 3; let a = n[o], b = n[o + 1], c = n[o + 2]; if ((eye.x - p[o]) * a + (eye.y - p[o + 1]) * b + (eye.z - p[o + 2]) * c < 0) { a = -a; b = -b; c = -c; } const X = (p[o] - lx) * C + a * 1.1, Y = (p[o + 1] - ly) * C + b * 1.1, Z = (p[o + 2] - lz) * C + c * 1.1; let sum = 0, all = 0;
      for (const d of D) { const w = d[0] * a + d[1] * b + d[2] * c; if (w < 0.12) continue; all += w; for (let q = 0; q < reach; q++) { const r = 1.2 + q, i = (X + d[0] * r) | 0, j = (Y + d[1] * r) | 0, k = (Z + d[2] * r) | 0; if (i < 0 || j < 0 || k < 0 || i >= NX || j >= NY || k >= NZ) break; if (g[(k * NY + j) * NX + i]) { sum += w * (1 - q / reach); break; } } }
      x[o] = all ? clamp((sum / all) * strength, 0, 0.96) : 0; }
  }
  build() { const g = super.build(), a = new THREE.Float32BufferAttribute(this.x, 3); g.setAttribute('aX', a); if (this.shade) { const me = this; g.userData.bake = (function* () { yield* me.shadows(me.shade); for (let k = 0; k < me.c; k++) a.array[k * 3] = me.x[k * 3]; a.needsUpdate = true; delete g.userData.bake; })(); } return g; }
}

// ---------------------------------------------------------------- pictures: pieces of the dial canvas and of the mirror
export const CW = 1024, CH = 256;
/** a rectangle on the dial canvas, in pixels from its top left corner, as the four corners a panel wants */
export const area = (x, y, w, h) => [x / CW, 1 - (y + h) / CH, (x + w) / CW, 1 - y / CH];
/** the same for a tall picture (w x h) drawn lying on its side with ui.upright: it takes h across the canvas and w down it */
export const tall = (x, y, w, h) => { const [a, b, c, d] = area(x, y, h, w); return (u, v) => [a + (c - a) * v, d + (b - d) * u]; };
export const panels = () => ({ p: [], u: [], i: [] });
export const panelGeo = (o) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(o.u, 2)); g.setIndex(o.i); return g; };
/** a flat or bowed panel with its own piece of a picture. uv = area(...) or tall(...). bow = how far its ends come forward. r = round corners (then it is flat) */
export function panel(out, M, w, h, uv, bow = 0, r = 0) {
  const at = typeof uv === 'function' ? uv : (a, b) => [uv[0] + (uv[2] - uv[0]) * a, uv[1] + (uv[3] - uv[1]) * b], nx = 9, ny = 3, v = new THREE.Vector3(), st = out.p.length / 3;
  if (r) { const o = rrect(w, h, r, 5); [[0, 0], ...o].forEach(([x, y]) => { v.set(x, y, 0).applyMatrix4(M); out.p.push(v.x, v.y, v.z); out.u.push(...at(x / w + 0.5, y / h + 0.5)); }); for (let i = 0; i < o.length; i++) out.i.push(st, st + 1 + i, st + 1 + ((i + 1) % o.length)); return; }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = i / (nx - 1), b = j / (ny - 1); v.set((a - 0.5) * w, (b - 0.5) * h, bow * (2 * a - 1) ** 2).applyMatrix4(M); out.p.push(v.x, v.y, v.z); out.u.push(...at(a, b)); }
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const k = st + j * nx + i; out.i.push(k, k + 1, k + nx + 1, k, k + nx + 1, k + nx); }
}
/** a round glass. uv = one patch of the canvas, or two: the upper half of the picture and the lower half, for twice the lines */
export function disk(out, M, r, uv, two = null, n = 28) {
  const v = new THREE.Vector3(); for (const [a0, q, lo] of two ? [[0, uv, 0], [Math.PI, two, 1]] : [[0, uv, -1]]) { const st = out.p.length / 3, m = two ? n : n * 2, put = (x, y) => { v.set(x * r, y * r, 0).applyMatrix4(M); out.p.push(v.x, v.y, v.z); const b = lo < 0 ? y * 0.5 + 0.5 : lo ? y + 1 : y; out.u.push(q[0] + (q[2] - q[0]) * (x * 0.5 + 0.5), q[1] + (q[3] - q[1]) * b); };
    put(0, 0); for (let i = 0; i <= m; i++) { const a = a0 + (i / n) * Math.PI; put(Math.cos(a), i === 0 || i === n ? 0 : Math.sin(a)); } for (let i = 0; i < m; i++) out.i.push(st, st + 1 + i, st + 2 + i); }
}
/** a screen let into its frame: black glass, a bezel as thin as t round it, the picture in the middle. M = the middle of the glass */
export function screen(m, out, M, w, h, uv, { t = 0.004, d = 0.008, r = 0.006, frame = S.DARK, rim = 0.0014 } = {}) { const o = rrect(w + t * 2 + rim * 2, h + t * 2 + rim * 2, r + t, 4); m.plate(on(M, 0, 0, -0.0012), inset(o, rim), d - 0.0012, S.GLOSS, { bevel: 0.0006 }); m.bezel(on(M, 0, 0, 0.0004), o, rim, d, frame, { lip: 0.002, bevel: 0.0004 }); panel(out, M, w, h, uv, 0, r); }

/** a pane: f(u 0..1, v 0..1) -> [x,y,z], g(u,v) -> metres on the glass */
export function pane(f, g, nu = 17, nv = 9) {
  const P = [], T = [], G = [], I = []; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const u = i / (nu - 1), v = j / (nv - 1); P.push(...f(u, v)); T.push(u, v); G.push(...g(u, v)); }
  for (let j = 0; j < nv - 1; j++) for (let i = 0; i < nu - 1; i++) { const k = j * nu + i; I.push(k, k + 1, k + nu + 1, k, k + nu + 1, k + nu); }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); o.setAttribute('aG', new THREE.Float32BufferAttribute(G, 2)); o.setIndex(I); return o;
}
/** windscreen, side window and wipers from the seat's own numbers. belt = the lower edge of the side glass */
export function glazing(D, belt = D.base[0] + 0.045) {
  const [by, bz] = D.base, [hy, hz] = D.head, slope = hyp(hy - by, hz - bz), W0 = D.wb, W1 = D.wt, reach = Math.min(0.62, slope * 0.74); // both blades stay on the glass
  const front = pane((u, v) => { const x = u * 2 - 1; return [x * (W0 + (W1 - W0) * v), by + (hy - by) * v + 0.035 + 0.022 * Math.sin(Math.PI * v), bz + (hz - bz) * v + 0.045 * x * x * (1 - v * 0.4) - 0.045]; }, (u, v) => [(u * 2 - 1) * (W0 + (W1 - W0) * v), v * slope]);
  const side = pane((u, v) => [0.792 - (0.792 - D.wt - 0.03) * v, belt + (hy + 0.03 - belt) * v, -0.62 + u * 1.5 + v * 0.45 * (1 - u)], (u, v) => [v * 0.4, u * 1.5]);
  return { glass: [front, side], slope, wipers: [new THREE.Vector4(0.6, 0.02, reach, 0.12), new THREE.Vector4(-0.02, 0.02, reach * 0.94, 0.12)] };
}
/** which part of the picture behind each mirror shows */
export const BEHIND_L = [0.04, 0.1, 0.36, 0.9], BEHIND_R = [0.64, 0.1, 0.96, 0.9], BEHIND_M = [0.27, 0.12, 0.73, 0.88];
