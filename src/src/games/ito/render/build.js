// Small mesh builders shared by the city, the props and the characters. Everything merges into a few draw calls.
import * as THREE from 'three';

export const rgb = (h) => { const n = parseInt(h.slice(1), 16); return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
// once the card has it, the page need not keep a second copy (a lost card means a reload here)
const handOver = (a) => a.onUpload(function () { this.array = null; });
const grow = (a, n) => { const q = new a.constructor(n); q.set(a); return q; };
export const mul = (c, k) => [Math.min(1, c[0] * k), Math.min(1, c[1] * k), Math.min(1, c[2] * k)];

// facade builder: position, normal, colour, id, style, seed, lit
// start: about how many points it will hold; room that is not used costs nothing, moving house does
export function facadeBuilder(start = 4096) {
  // written straight into flat arrays that double when they fill: a whole city goes through here while the game opens
  let cap = start, v = 0, ix = 0, P = new Float32Array(cap * 3), N = new Int8Array(cap * 3), C = new Uint8Array(cap * 3), ID = new Float32Array(cap), ST = new Uint8Array(cap), SE = new Float32Array(cap), LI = new Float32Array(cap), FU = new Float32Array(cap), FW = new Float32Array(cap * 3), IX = new Uint32Array(cap * 2); // FU, FW: where on its own wall a point is, and how big that wall is
  const cur = { st: 7, seed: 0, lit: 0, id: 1 }; let cr = 255, cg = 255, cb = 255; const GREY = [0.5, 0.5, 0.5];
  const set = (o) => { const c = o.col || GREY; cr = Math.round(c[0] * 255); cg = Math.round(c[1] * 255); cb = Math.round(c[2] * 255); cur.st = o.st ?? 7; cur.seed = o.seed || 0; cur.lit = o.lit || 0; cur.id = o.id || 0; return api; };
  const put = (x, y, z, nx, ny, nz, f, u, w0, w1, w2) => {
    if (v >= cap) { cap *= 2; P = grow(P, cap * 3); N = grow(N, cap * 3); C = grow(C, cap * 3); ID = grow(ID, cap); ST = grow(ST, cap); SE = grow(SE, cap); LI = grow(LI, cap); FU = grow(FU, cap); FW = grow(FW, cap * 3); IX = grow(IX, cap * 2); }
    const k = v * 3; P[k] = x; P[k + 1] = y; P[k + 2] = z; N[k] = Math.round(nx * 127); N[k + 1] = Math.round(ny * 127); N[k + 2] = Math.round(nz * 127); C[k] = cr; C[k + 1] = cg; C[k + 2] = cb;
    ID[v] = (1 + ((((cur.id * 7 + f * 3) % 229) + 229) % 229)) / 255; ST[v] = cur.st; SE[v] = cur.seed; LI[v] = cur.lit; FU[v] = u; FW[k] = w0; FW[k + 1] = w1; FW[k + 2] = w2; v++;
  };
  const vert = (p, n, f) => put(p[0], p[1], p[2], n[0], n[1], n[2], f, 0, 4, 0, 4);
  const face = () => { const q = v - 4; IX[ix] = q; IX[ix + 1] = q + 1; IX[ix + 2] = q + 2; IX[ix + 3] = q; IX[ix + 4] = q + 2; IX[ix + 5] = q + 3; ix += 6; };
  function quad(a, b, c, d, f = 0, nn = null) {
    let n = nn;
    if (!n) { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = d[0] - a[0], wy = d[1] - a[1], wz = d[2] - a[2]; n = [uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx]; const l = Math.hypot(...n) || 1; n = [n[0] / l, n[1] / l, n[2] / l]; }
    vert(a, n, f); vert(b, n, f); vert(c, n, f); vert(d, n, f); face();
  }
  function tri(a, b, c, f = 0) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2];
    let n = [uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx]; const l = Math.hypot(...n) || 1; n = [n[0] / l, n[1] / l, n[2] / l];
    vert(a, n, f); vert(b, n, f); vert(c, n, f); IX[ix++] = v - 3; IX[ix++] = v - 2; IX[ix++] = v - 1;
  }
  // an upright wall that knows its own width, foot and top, so windows can be shared out evenly along it,
  // measured from its left end as you face it, so writing reads the right way round
  function side(ax, az, bx, bz, y0, y1, f, nx, nz) {
    const w = Math.abs(bx - ax) + Math.abs(bz - az);
    put(ax, y0, az, nx, 0, nz, f, 0, w, y0, y1); put(bx, y0, bz, nx, 0, nz, f, w, w, y0, y1); put(bx, y1, bz, nx, 0, nz, f, w, w, y0, y1); put(ax, y1, az, nx, 0, nz, f, 0, w, y0, y1); face();
  }
  function box(x0, y0, z0, x1, y1, z1, bottom = false, flat = false) {
    const k = flat ? 0 : 1;
    side(x0, z0, x0, z1, y0, y1, 0, -1, 0); side(x1, z1, x1, z0, y0, y1, k, 1, 0); side(x1, z0, x0, z0, y0, y1, 2 * k, 0, -1); side(x0, z1, x1, z1, y0, y1, 3 * k, 0, 1);
    put(x0, y1, z1, 0, 1, 0, 4 * k, 0, 4, 0, 4); put(x1, y1, z1, 0, 1, 0, 4 * k, 0, 4, 0, 4); put(x1, y1, z0, 0, 1, 0, 4 * k, 0, 4, 0, 4); put(x0, y1, z0, 0, 1, 0, 4 * k, 0, 4, 0, 4); face();
    if (bottom) { put(x0, y0, z0, 0, -1, 0, 5 * k, 0, 4, 0, 4); put(x1, y0, z0, 0, -1, 0, 5 * k, 0, 4, 0, 4); put(x1, y0, z1, 0, -1, 0, 5 * k, 0, 4, 0, 4); put(x0, y0, z1, 0, -1, 0, 5 * k, 0, 4, 0, 4); face(); }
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
    return api;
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
  function geometry() { // once: the arrays are given away
    const g = new THREE.BufferGeometry(), a = (name, arr, n, norm) => g.setAttribute(name, handOver(new THREE.BufferAttribute(arr.slice(0, v * n), n, norm)));
    a('position', P, 3); a('normal', N, 3, true); a('aCol', C, 3, true); a('aId', ID, 1); a('aStyle', ST, 1); a('aSeed', SE, 1); a('aLit', LI, 1); a('aU', FU, 1); a('aWall', FW, 3);
    g.setIndex(handOver(new THREE.BufferAttribute(v < 65536 ? new Uint16Array(IX.subarray(0, ix)) : IX.slice(0, ix), 1))); g.computeBoundingSphere(); P = N = C = ID = ST = SE = LI = FU = FW = IX = null; return g;
  }
  const api = { set, quad, tri, box, prism, limb, blob, geometry, get count() { return v; } };
  return api;
}

// prop builder: merges three.js primitives with a colour, a glow amount and an ID per part
export function propBuilder() {
  let cap = 1024, room = 4096, v = 0, ix = 0, P = new Float32Array(cap * 3), N = new Float32Array(cap * 3), C = new Float32Array(cap * 3), E = new Float32Array(cap), I = new Float32Array(cap), B = new Float32Array(cap), IX = new Uint32Array(room);
  const e3 = new THREE.Euler(), q = new THREE.Quaternion(), m = new THREE.Matrix4(), nm = new THREE.Matrix3(), a = new THREE.Vector3(), s3 = new THREE.Vector3(), t3 = new THREE.Vector3();
  const cache = {};
  const prim = (kind) => cache[kind] || (cache[kind] = kind === 'box' ? new THREE.BoxGeometry(1, 1, 1) : kind === 'ball' ? new THREE.SphereGeometry(1, 14, 10) : kind === 'lowball' ? new THREE.SphereGeometry(1, 8, 6) : kind === 'cyl' ? new THREE.CylinderGeometry(1, 1, 1, 12) : kind === 'cone' ? new THREE.ConeGeometry(1, 1, 12) : kind === 'hemi' ? new THREE.SphereGeometry(1, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2) : kind === 'cap' ? new THREE.CapsuleGeometry(1, 1, 4, 10) : new THREE.TorusGeometry(1, 0.2, 6, 20));
  function add(geo, col, o = {}) {
    const g = typeof geo === 'string' ? prim(geo) : geo;
    e3.set(...(o.r || [0, 0, 0])); q.setFromEuler(e3); s3.set(...(o.s || [1, 1, 1])); t3.set(...(o.p || [0, 0, 0]));
    m.compose(t3, q, s3); if (o.m) m.premultiply(o.m); nm.getNormalMatrix(m);
    const base = v, pos = g.attributes.position, nor = g.attributes.normal, c = Array.isArray(col) ? col : rgb(col);
    const n = pos.count, m2 = g.index ? g.index.count : n, em = o.em || 0, id = o.id || 0, bone = o.b || 0;
    if (v + n > cap) { while (v + n > cap) cap *= 2; P = grow(P, cap * 3); N = grow(N, cap * 3); C = grow(C, cap * 3); E = grow(E, cap); I = grow(I, cap); B = grow(B, cap); }
    if (ix + m2 > room) { while (ix + m2 > room) room *= 2; IX = grow(IX, room); }
    for (let k = 0; k < n; k++, v++) {
      const j = v * 3; a.fromBufferAttribute(pos, k); if (o.f) o.f(a); a.applyMatrix4(m); P[j] = a.x; P[j + 1] = a.y; P[j + 2] = a.z;
      a.fromBufferAttribute(nor, k).applyMatrix3(nm).normalize(); N[j] = a.x; N[j + 1] = a.y; N[j + 2] = a.z;
      C[j] = c[0]; C[j + 1] = c[1]; C[j + 2] = c[2]; E[v] = em; I[v] = id; B[v] = bone;
    }
    if (g.index) { const q = g.index.array; for (let k = 0; k < m2; k++) IX[ix++] = base + q[k]; } else for (let k = 0; k < m2; k++) IX[ix++] = base + k;
    return api;
  }
  function geometry(bones = false) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P.slice(0, v * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(N.slice(0, v * 3), 3));
    g.setAttribute('aCol', new THREE.BufferAttribute(C.slice(0, v * 3), 3));
    g.setAttribute('aEm', new THREE.BufferAttribute(E.slice(0, v), 1));
    g.setAttribute('aId', new THREE.BufferAttribute(I.slice(0, v), 1));
    if (bones) g.setAttribute('aBone', new THREE.BufferAttribute(B.slice(0, v), 1));
    g.setIndex(new THREE.BufferAttribute(v < 65536 ? new Uint16Array(IX.subarray(0, ix)) : IX.slice(0, ix), 1)); g.computeBoundingSphere();
    for (const k in cache) cache[k].dispose();
    return g;
  }
  const api = { add, geometry };
  return api;
}
