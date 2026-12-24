// Small mesh builders shared by the city, the props and the characters. Everything merges into a few draw calls.
import * as THREE from 'three';

export const rgb = (h) => { const n = parseInt(h.slice(1), 16); return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
export const mul = (c, k) => [Math.min(1, c[0] * k), Math.min(1, c[1] * k), Math.min(1, c[2] * k)];

// facade builder: position, normal, colour, id, style, seed, lit
export function facadeBuilder() {
  const P = [], N = [], C = [], ID = [], ST = [], SE = [], LI = [], IX = [], FU = [], FW = []; // FU, FW: where on its own wall a point is, and how big that wall is
  let v = 0, wall = null;
  const cur = { col: [1, 1, 1], st: 7, seed: 0, lit: 0, id: 1 };
  const set = (o) => { cur.col = o.col || [0.5, 0.5, 0.5]; cur.st = o.st ?? 7; cur.seed = o.seed || 0; cur.lit = o.lit || 0; cur.id = o.id || 0; return api; };
  const vert = (p, n, f) => { P.push(p[0], p[1], p[2]); N.push(n[0], n[1], n[2]); C.push(cur.col[0], cur.col[1], cur.col[2]); ID.push((1 + ((((cur.id * 7 + f * 3) % 229) + 229) % 229)) / 255); ST.push(cur.st); SE.push(cur.seed); LI.push(cur.lit); FU.push(wall ? wall[3] : 0); FW.push(wall ? wall[0] : 4, wall ? wall[1] : 0, wall ? wall[2] : 4); };
  function quad(a, b, c, d, f = 0, nn = null) {
    let n = nn;
    if (!n) { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = d[0] - a[0], wy = d[1] - a[1], wz = d[2] - a[2]; n = [uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx]; const l = Math.hypot(...n) || 1; n = [n[0] / l, n[1] / l, n[2] / l]; }
    vert(a, n, f); vert(b, n, f); vert(c, n, f); vert(d, n, f);
    IX.push(v, v + 1, v + 2, v, v + 2, v + 3); v += 4;
  }
  function tri(a, b, c, f = 0) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2];
    let n = [uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx]; const l = Math.hypot(...n) || 1; n = [n[0] / l, n[1] / l, n[2] / l];
    vert(a, n, f); vert(b, n, f); vert(c, n, f); IX.push(v, v + 1, v + 2); v += 3;
  }
  // an upright wall that knows its own width, foot and top, so windows can be shared out evenly along it
  function side(a, b, c, d, f, n) {
    const w = Math.hypot(b[0] - a[0], b[2] - a[2]), W = [w, a[1], d[1], 0], ax = Math.abs(n[0]) > 0.5 ? 2 : 0; // measured from its left end as you face it, so writing reads the right way round
    [a, b, c, d].forEach((p) => { wall = W; W[3] = Math.abs(p[ax] - a[ax]); vert(p, n, f); }); wall = null; IX.push(v, v + 1, v + 2, v, v + 2, v + 3); v += 4;
  }
  function box(x0, y0, z0, x1, y1, z1, bottom = false, flat = false) {
    const k = flat ? 0 : 1;
    side([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], 0, [-1, 0, 0]);
    side([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], k, [1, 0, 0]);
    side([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], 2 * k, [0, 0, -1]);
    side([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], 3 * k, [0, 0, 1]);
    quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], 4 * k, [0, 1, 0]);
    if (bottom) quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], 5 * k, [0, -1, 0]);
  }
  // n-gon prism or cone, smooth-ish flat sides that share one ID
  function prism(cx, cz, y0, y1, r0, r1, n = 8, cap = true) {
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2, b = ((k + 1) / n) * Math.PI * 2;
      const A = [cx + Math.cos(a) * r0, y0, cz + Math.sin(a) * r0], B = [cx + Math.cos(b) * r0, y0, cz + Math.sin(b) * r0];
      if (r1 < 0.01) tri(B, A, [cx, y1, cz], 0);
      else quad(B, A, [cx + Math.cos(a) * r1, y1, cz + Math.sin(a) * r1], [cx + Math.cos(b) * r1, y1, cz + Math.sin(b) * r1], 0);
    }
    if (cap && r1 > 0.01) for (let k = 1; k < n - 1; k++) { const p = (i) => [cx + Math.cos((i / n) * Math.PI * 2) * r1, y1, cz + Math.sin((i / n) * Math.PI * 2) * r1]; tri(p(0), p(k + 1), p(k), 1); }
  }
  // a branch, a brace: a tapering bar from A to B
  function limb(A, B, r0, r1, n = 5) {
    const d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], l = Math.hypot(...d) || 1, u = d.map((e) => e / l), s = Math.abs(u[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    let a = [u[1] * s[2] - u[2] * s[1], u[2] * s[0] - u[0] * s[2], u[0] * s[1] - u[1] * s[0]]; const q = Math.hypot(...a); a = a.map((e) => e / q); const b = [u[1] * a[2] - u[2] * a[1], u[2] * a[0] - u[0] * a[2], u[0] * a[1] - u[1] * a[0]];
    const P0 = (c, r, k) => { const t = (k / n) * Math.PI * 2, x = Math.cos(t) * r, y = Math.sin(t) * r; return [c[0] + a[0] * x + b[0] * y, c[1] + a[1] * x + b[1] * y, c[2] + a[2] * x + b[2] * y]; };
    for (let k = 0; k < n; k++) quad(P0(A, r0, k), P0(A, r0, k + 1), P0(B, r1, k + 1), P0(B, r1, k), 0);
  }
  // a rough round blob (leaves): squashed icosahedron
  const T = (1 + Math.sqrt(5)) / 2, IV = [[-1, T, 0], [1, T, 0], [-1, -T, 0], [1, -T, 0], [0, -1, T], [0, 1, T], [0, -1, -T], [0, 1, -T], [T, 0, -1], [T, 0, 1], [-T, 0, -1], [-T, 0, 1]].map((q) => q.map((e) => e / Math.hypot(1, T)));
  const IF = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  function blob(cx, cy, cz, rx, ry, rz) { const q = (i) => [cx + IV[i][0] * rx, cy + IV[i][1] * ry, cz + IV[i][2] * rz]; for (const f of IF) tri(q(f[0]), q(f[1]), q(f[2]), 0); }
  function geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(N.map((e) => Math.round(e * 127))), 3, true));
    g.setAttribute('aCol', new THREE.BufferAttribute(new Uint8Array(C.map((e) => Math.round(e * 255))), 3, true));
    g.setAttribute('aId', new THREE.Float32BufferAttribute(ID, 1));
    g.setAttribute('aStyle', new THREE.BufferAttribute(new Uint8Array(ST), 1));
    g.setAttribute('aSeed', new THREE.Float32BufferAttribute(SE, 1));
    g.setAttribute('aLit', new THREE.Float32BufferAttribute(LI, 1));
    g.setAttribute('aU', new THREE.Float32BufferAttribute(FU, 1)); g.setAttribute('aWall', new THREE.Float32BufferAttribute(FW, 3));
    g.setIndex(IX);
    g.computeBoundingSphere();
    return g;
  }
  const api = { set, quad, tri, box, prism, limb, blob, geometry, get count() { return v; } };
  return api;
}

// prop builder: merges three.js primitives with a colour, a glow amount and an ID per part
export function propBuilder() {
  const P = [], N = [], C = [], E = [], I = [], IX = [], B = [];
  const e3 = new THREE.Euler(), q = new THREE.Quaternion(), m = new THREE.Matrix4(), nm = new THREE.Matrix3(), a = new THREE.Vector3(), s3 = new THREE.Vector3(), t3 = new THREE.Vector3();
  const cache = {};
  const prim = (kind) => cache[kind] || (cache[kind] = kind === 'box' ? new THREE.BoxGeometry(1, 1, 1) : kind === 'ball' ? new THREE.SphereGeometry(1, 14, 10) : kind === 'lowball' ? new THREE.SphereGeometry(1, 8, 6) : kind === 'cyl' ? new THREE.CylinderGeometry(1, 1, 1, 12) : kind === 'cone' ? new THREE.ConeGeometry(1, 1, 12) : kind === 'hemi' ? new THREE.SphereGeometry(1, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2) : kind === 'cap' ? new THREE.CapsuleGeometry(1, 1, 4, 10) : new THREE.TorusGeometry(1, 0.2, 6, 20));
  function add(geo, col, o = {}) {
    const g = typeof geo === 'string' ? prim(geo) : geo;
    e3.set(...(o.r || [0, 0, 0])); q.setFromEuler(e3); s3.set(...(o.s || [1, 1, 1])); t3.set(...(o.p || [0, 0, 0]));
    m.compose(t3, q, s3); if (o.m) m.premultiply(o.m); nm.getNormalMatrix(m);
    const base = P.length / 3, pos = g.attributes.position, nor = g.attributes.normal, c = Array.isArray(col) ? col : rgb(col);
    for (let k = 0; k < pos.count; k++) {
      a.fromBufferAttribute(pos, k); if (o.f) o.f(a); a.applyMatrix4(m); P.push(a.x, a.y, a.z);
      a.fromBufferAttribute(nor, k).applyMatrix3(nm).normalize(); N.push(a.x, a.y, a.z);
      C.push(c[0], c[1], c[2]); E.push(o.em || 0); I.push(o.id || 0); B.push(o.b || 0);
    }
    if (g.index) for (let k = 0; k < g.index.count; k++) IX.push(base + g.index.getX(k)); else for (let k = 0; k < pos.count; k++) IX.push(base + k);
    return api;
  }
  function geometry(bones = false) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('aCol', new THREE.Float32BufferAttribute(C, 3));
    g.setAttribute('aEm', new THREE.Float32BufferAttribute(E, 1));
    g.setAttribute('aId', new THREE.Float32BufferAttribute(I, 1));
    if (bones) g.setAttribute('aBone', new THREE.Float32BufferAttribute(B, 1));
    g.setIndex(IX); g.computeBoundingSphere();
    for (const k in cache) cache[k].dispose();
    return g;
  }
  const api = { add, geometry };
  return api;
}
