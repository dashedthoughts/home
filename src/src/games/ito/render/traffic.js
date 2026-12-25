// Cars and people of the street. Shapes are lofted from a few cross sections; all of them ride along the streets in the vertex shader.
import * as THREE from 'three';
import { HALF } from '../sim/city.js';
import { propMaterial, additive, shared } from './materials.js';
import { propBuilder } from './build.js';

// streams along the streets: [x, z, dx, dz, length, width]
export function streams(city) {
  const out = [], L = 2 * HALF;
  for (let i = 0; i < city.sx.length; i++) if (i !== 5) out.push([city.sx[i], -HALF, 0, 1, L, city.wx[i]]);
  for (let j = 0; j < city.sz.length; j++) out.push([-HALF, city.sz[j], 1, 0, L, city.wz[j]]);
  return out;
}
const attrs = (g, S, D2, X) => { g.setAttribute('aStart', new THREE.InstancedBufferAttribute(new Float32Array(S), 3)); g.setAttribute('aDir', new THREE.InstancedBufferAttribute(new Float32Array(D2), 2)); g.setAttribute('aMove', new THREE.InstancedBufferAttribute(new Float32Array(X), 4)); g.instanceCount = X.length / 4; };
// aMove = length, speed, phase, tint
const HEAD = 'attribute vec3 aStart; attribute vec2 aDir; attribute vec4 aMove; ';
const PAINT = 'vec3 hue(float h) { return h < 0.3 ? vec3(0.8, 0.79, 0.77) : h < 0.48 ? vec3(0.5, 0.52, 0.55) : h < 0.68 ? vec3(0.1, 0.105, 0.13) : h < 0.8 ? vec3(0.13, 0.2, 0.34) : h < 0.9 ? vec3(0.46, 0.4, 0.3) : vec3(0.16, 0.26, 0.2); }';
const CLOTH = 'vec3 hue(float h) { return h < 0.28 ? vec3(0.16, 0.17, 0.23) : h < 0.46 ? vec3(0.54, 0.47, 0.38) : h < 0.6 ? vec3(0.34, 0.36, 0.38) : h < 0.74 ? vec3(0.22, 0.3, 0.36) : h < 0.88 ? vec3(0.7, 0.68, 0.64) : vec3(0.4, 0.29, 0.25); }';

// rings [z, half width at the foot, half width at the top, foot, top] joined into a skin with soft shoulders
export function loft(S, round = 0.16) {
  const P = [], IX = [], M = 12;
  for (const [z, w0, w1, y0, y1] of S) { const h = y1 - y0, r = Math.min(round, h * 0.45, w1 * 0.9), k = [[-w0 * 0.94, y0], [w0 * 0.94, y0], [w0, y0 + r * 0.7], [w0, y0 + h * 0.5], [w1 + r * 0.1, y1 - r], [w1 - r * 0.35, y1 - r * 0.3], [w1 - r * 1.1, y1], [-w1 + r * 1.1, y1], [-w1 + r * 0.35, y1 - r * 0.3], [-w1 - r * 0.1, y1 - r], [-w0, y0 + h * 0.5], [-w0, y0 + r * 0.7]]; for (const q of k) P.push(q[0], q[1], z); }
  for (let s = 0; s < S.length - 1; s++) for (let k = 0; k < M; k++) { const a = s * M + k, b = s * M + ((k + 1) % M), c = a + M, d = b + M; IX.push(a, b, d, a, d, c); }
  const e = (S.length - 1) * M; for (let k = 1; k < M - 1; k++) { IX.push(0, k + 1, k); IX.push(e, e + k, e + k + 1); }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(IX);
  // crease: faces that turn sharply keep their edge
  const n = g.toNonIndexed(); n.computeVertexNormals(); const pos = n.attributes.position, nor = n.attributes.normal, key = (i) => `${pos.getX(i).toFixed(3)},${pos.getY(i).toFixed(3)},${pos.getZ(i).toFixed(3)}`, by = new Map();
  for (let i = 0; i < pos.count; i++) { const q = key(i); if (!by.has(q)) by.set(q, []); by.get(q).push(i); }
  const out = new Float32Array(pos.count * 3); for (const l of by.values()) for (const i of l) { let x = 0, y = 0, z = 0; for (const j of l) if (nor.getX(i) * nor.getX(j) + nor.getY(i) * nor.getY(j) + nor.getZ(i) * nor.getZ(j) > 0.62) { x += nor.getX(j); y += nor.getY(j); z += nor.getZ(j); } const q = Math.hypot(x, y, z) || 1; out[i * 3] = x / q; out[i * 3 + 1] = y / q; out[i * 3 + 2] = z / q; }
  n.setAttribute('normal', new THREE.BufferAttribute(out, 3)); g.dispose(); return n;
}
const GLASS = [0.05, 0.06, 0.09], TYRE = [0.045, 0.045, 0.06], TRIM = [0.12, 0.12, 0.15], CHROME = [0.62, 0.62, 0.66];
// kind 0 saloon, 1 small tall box, 2 van, 3 cab
function carGeometry(kind) {
  const p = propBuilder(), add = (g, c, o) => { p.add(g, c, o); g.dispose(); }, W = kind === 1 ? 0.74 : 0.86, Z = [2.25, 1.68, 2.3, 2.3][kind], wb = [1.38, 1.18, 1.45, 1.4][kind];
  if (kind === 0 || kind === 3) {
    add(loft([[-Z, W * 0.86, W * 0.78, 0.42, 0.86], [-Z + 0.18, W * 0.97, W * 0.9, 0.3, 1.0], [-1.25, W, W * 0.94, 0.26, 1.03], [0.75, W, W * 0.94, 0.26, 0.97], [Z - 0.5, W * 0.98, W * 0.88, 0.28, 0.85], [Z - 0.12, W * 0.93, W * 0.8, 0.32, 0.74], [Z, W * 0.82, W * 0.72, 0.4, 0.66]]), '#ffffff', { id: 0 });
    add(loft([[-1.62, W * 0.86, W * 0.72, 0.95, 1.0], [-0.98, W * 0.88, W * 0.68, 0.95, 1.44], [0.12, W * 0.88, W * 0.68, 0.93, 1.47], [1.02, W * 0.85, W * 0.7, 0.9, 0.96]], 0.12), GLASS, { id: 1 });
    add(loft([[-1.06, W * 0.7, W * 0.62, 1.41, 1.45], [-0.8, W * 0.71, W * 0.64, 1.42, 1.5], [0.02, W * 0.71, W * 0.64, 1.43, 1.51], [0.22, W * 0.7, W * 0.6, 1.42, 1.46]], 0.05), '#ffffff', { id: 0 });
    for (const s of [-1, 1]) { p.add('box', '#ffffff', { s: [0.05, 0.5, 0.1], p: [s * W * 0.79, 1.19, -0.42], r: [0, 0, s * 0.3], id: 0 }); p.add('box', '#ffffff', { s: [0.05, 0.62, 0.09], p: [s * W * 0.77, 1.19, 0.6], r: [-1.02, 0, s * 0.2], id: 0 }); p.add('box', '#ffffff', { s: [0.05, 0.6, 0.16], p: [s * W * 0.77, 1.18, -1.28], r: [0.95, 0, s * 0.2], id: 0 }); p.add('box', TRIM, { s: [0.14, 0.1, 0.1], p: [s * (W + 0.05), 1.0, 0.72], id: 1 }); }
    if (kind === 3) p.add('box', '#ffd58a', { s: [0.42, 0.13, 0.16], p: [0, 1.58, -0.3], em: 1, id: 2 });
  } else {
    const H = kind === 1 ? 1.68 : 1.92, f = kind === 1 ? 0.34 : 0.42;
    add(loft([[-Z, W * 0.94, W * 0.92, 0.34, 1.02], [-Z + 0.12, W, W * 0.97, 0.26, 1.04], [Z - 0.7, W, W * 0.97, 0.26, 1.02], [Z - 0.16, W * 0.96, W * 0.88, 0.28, 0.9], [Z, W * 0.88, W * 0.78, 0.36, 0.78]]), '#ffffff', { id: 0 });
    add(loft([[-Z + 0.05, W * 0.96, W * 0.84, 0.98, H - 0.1], [-Z + 0.22, W * 0.97, W * 0.86, 0.98, H - 0.04], [Z - 0.7 - f, W * 0.97, W * 0.86, 0.98, H - 0.06], [Z - 0.42, W * 0.92, W * 0.84, 0.94, 1.02]], 0.12), GLASS, { id: 1 });
    add(loft([[-Z + 0.02, W * 0.86, W * 0.76, H - 0.12, H - 0.03], [-Z + 0.2, W * 0.88, W * 0.8, H - 0.12, H], [Z - 0.85 - f, W * 0.88, W * 0.8, H - 0.12, H], [Z - 0.6 - f, W * 0.86, W * 0.76, H - 0.12, H - 0.05]], 0.06), '#ffffff', { id: 0 });
    for (const s of [-1, 1]) { for (const z of kind === 1 ? [-Z + 0.1, -0.35] : [-Z + 0.1, 0.35]) p.add('box', '#ffffff', { s: [0.05, H - 1.02, 0.11], p: [s * W * 0.93, (H + 0.98) / 2 - 0.02, z], r: [0, 0, s * 0.12], id: 0 }); if (kind === 2) p.add('box', '#ffffff', { s: [0.06, 0.78, 2.3], p: [s * W * 0.94, 1.42, -0.95], r: [0, 0, s * 0.1], id: 0 }); p.add('box', TRIM, { s: [0.14, 0.18, 0.1], p: [s * (W + 0.06), 1.08, Z - 0.9], id: 1 }); }
  }
  p.add('box', TRIM, { s: [W * 1.7, 0.16, 0.12], p: [0, 0.4, Z - 0.03], id: 1 }).add('box', TRIM, { s: [W * 1.72, 0.14, 0.1], p: [0, 0.42, -Z], id: 1 }).add('box', CHROME, { s: [0.34, 0.11, 0.05], p: [0, 0.56, -Z - 0.02], id: 1 });
  for (const s of [-1, 1]) {
    p.add('box', '#fff1cf', { s: [0.32, 0.12, 0.1], p: [s * W * 0.68, 0.64 + (kind ? 0.06 : 0), Z - 0.06], r: [0, s * 0.35, 0], em: 1, id: 2 }); p.add('box', '#ff3a2c', { s: [0.3, 0.13, 0.08], p: [s * W * 0.7, 0.8, -Z - 0.0], em: 1, id: 3 });
    for (const z of [-wb, wb - 0.05]) { p.add('cyl', TYRE, { s: [0.32, 0.2, 0.32], p: [s * (W - 0.09), 0.32, z], r: [0, 0, Math.PI / 2], id: 1 }); p.add('cyl', CHROME, { s: [0.18, 0.03, 0.18], p: [s * (W + 0.015), 0.32, z], r: [0, 0, Math.PI / 2], id: 1 }); p.add('cyl', TYRE, { s: [0.39, 0.05, 0.39], p: [s * (W - 0.03), 0.36, z], r: [0, 0, Math.PI / 2], id: 1 }); }
  }
  return p.geometry();
}

// Many of one thing: the few that are near and in view get the full shape, the rest a plain one, and what is behind the camera nothing.
// at(k, t, out) gives where number k is; data is one stride of floats per instance for each named attribute.
export function swarm(keep, n, data, at, near, far, mat, range, limit) {
  const make = (src) => { if (!src) return null; const g = keep(new THREE.InstancedBufferGeometry()); g.index = src.index; for (const k in src.attributes) g.setAttribute(k, src.attributes[k]); const A = Object.entries(data).map(([k, [arr, size]]) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * size), size); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return { a, arr, size }; }); g.instanceCount = 0; const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.matrixAutoUpdate = false; return { m, g, A, c: 0, put(k) { for (const q of A) for (let i = 0; i < q.size; i++) q.a.array[this.c * q.size + i] = q.arr[k * q.size + i]; this.c++; }, done() { g.instanceCount = this.c; m.visible = this.c > 0; for (const q of A) { q.a.clearUpdateRanges(); q.a.addUpdateRange(0, this.c * q.size); q.a.needsUpdate = true; } this.c = 0; } }; };
  const N = make(near), F = make(far), group = new THREE.Group(), p = { x: 0, z: 0 }; group.add(N.m); if (F) group.add(F.m); let wait = 0;
  const e = new THREE.Vector3(), old = new THREE.Vector3(9e9);
  return { group, update(t, cam) {
    const c = shared.uCamPos.value; cam.getWorldDirection(e); if (--wait > 0 && old.dot(e) > 0.995) return; wait = 6; old.copy(e); const h = Math.hypot(e.x, e.z), fx = h > 0.3 ? e.x / h : 0, fz = h > 0.3 ? e.z / h : 0;
    for (let k = 0; k < n; k++) { at(k, t, p); const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz); if (d > limit || dx * fx + dz * fz < d * 0.1 - 26) continue; if (d < range) N.put(k); else if (F) F.put(k); }
    N.done(); F?.done();
  } };
}
const along = (S, D2, X) => (k, t, o) => { const u = (((X[k * 4 + 2] + t * X[k * 4 + 1]) % X[k * 4]) + X[k * 4]) % X[k * 4]; o.x = S[k * 3] + D2[k * 2] * u; o.z = S[k * 3 + 2] + D2[k * 2 + 1] * u; };

export function makeCars(city, rnd, keep, scale, lean) {
  const group = new THREE.Group(), sets = [0, 1, 2, 3].map(() => ({ S: [], D: [], X: [] })), all = { S: [], D: [], X: [] };
  for (const [sx, sz, dx, dz, len, w] of streams(city)) for (const lo of w >= 28 ? [2.4, 6.6] : [2.2, 5.4]) for (const sg of [1, -1]) {
    const n = Math.max(1, Math.round((len / 62) * scale)), sp = 7 + rnd() * 5, off = rnd() * len;
    for (let k = 0; k < n; k++) {
      const ox = -dz * lo * -sg, oz = dx * lo * -sg, r = rnd(), t = r < 0.36 ? 0 : r < 0.6 ? 1 : r < 0.76 ? 2 : 3, s = [sg > 0 ? sx + ox : sx + ox + dx * len, 0, sg > 0 ? sz + oz : sz + oz + dz * len], q = [len, sp, off + ((k + rnd() * 0.5) * len) / n, rnd()];
      for (const o of [sets[t], all]) { o.S.push(...s); o.D.push(dx * sg, dz * sg); o.X.push(...q); }
    }
  }
  const MOVE = 'float t = mod(aMove.z + uTime * aMove.y, aMove.x); vec2 f = aDir; mat3 rot = mat3(f.y, 0.0, -f.x, 0.0, 1.0, 0.0, f.x, 0.0, f.y); float ends = smoothstep(0.0, 10.0, t) * smoothstep(0.0, 10.0, aMove.x - t);';
  const mat = keep(propMaterial({ gloss: 1, head: HEAD + PAINT, vert: `${MOVE} p = rot * (p * ends) + aStart + vec3(f.x, 0.0, f.y) * t; n = rot * n; if (aCol.r > 0.99 && aEm < 0.5) vC = hue(aMove.w); vI += floor(aMove.z * 3.7) * 4.0;` }));
  const low = propBuilder(); low.add('box', '#ffffff', { s: [1.7, 0.72, 4.3], p: [0, 0.66, 0], id: 0 }).add('box', GLASS, { s: [1.42, 0.5, 2.1], p: [0, 1.25, -0.3], id: 1 }).add('box', '#ffffff', { s: [1.3, 0.08, 1.7], p: [0, 1.5, -0.3], id: 0 }).add('box', '#fff1cf', { s: [1.5, 0.12, 0.06], p: [0, 0.68, 2.16], em: 1, id: 2 }).add('box', '#ff3a2c', { s: [1.5, 0.12, 0.06], p: [0, 0.8, -2.16], em: 1, id: 3 }); const lowG = keep(low.geometry());
  const herds = sets.map((q, k) => { const h = swarm(keep, q.X.length / 4, { aStart: [q.S, 3], aDir: [q.D, 2], aMove: [q.X, 4] }, along(q.S, q.D, q.X), keep(carGeometry(k)), lowG, mat, lean ? 38 : 62, 330); group.add(h.group); return h; });
  // what the lamps put on the road, before and behind, and the dark under each car
  const P = [-1.1, 0.045, 2.2, 1.1, 0.045, 2.2, 2.6, 0.045, 12, -2.6, 0.045, 12, -1.6, 0.045, -5, 1.6, 0.045, -5, 1, 0.045, -2.2, -1, 0.045, -2.2], g = keep(new THREE.InstancedBufferGeometry());
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1, 0, 3, 1, 3, 1, 2, 0, 2], 2)); g.setIndex([0, 2, 1, 0, 3, 2, 4, 6, 5, 4, 7, 6]); attrs(g, all.S, all.D, all.X);
  const lamps = new THREE.Mesh(g, keep(new THREE.ShaderMaterial({ uniforms: { ...shared }, side: THREE.DoubleSide, ...additive(), vertexShader: `uniform float uTime; ${HEAD} varying vec2 vUv; varying float vE; void main() { ${MOVE} vUv = uv; vE = ends; vec3 p = rot * position + aStart + vec3(f.x, 0.0, f.y) * t; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`, fragmentShader: 'uniform float uNeon; varying vec2 vUv; varying float vE; void main() { float back = step(1.5, vUv.y), y = back > 0.5 ? vUv.y - 2.0 : vUv.y, x = abs(vUv.x - 0.5) * 2.0; float a = (1.0 - y) * (1.0 - y) * (1.0 - x * x) * smoothstep(0.0, 0.08, y); gl_FragColor = vec4(mix(vec3(1.0, 0.84, 0.58) * 0.75, vec3(1.0, 0.16, 0.1) * 0.6, back) * uNeon, a * vE); }' })));
  lamps.frustumCulled = false; group.add(lamps); return { group, update(t, cam) { for (const h of herds) h.update(t, cam); } };
}

const lathe = (pts) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 9);
export function makePeople(city, rnd, keep, count) {
  const p = propBuilder(), add = (g, c, o) => { p.add(g, c, o); g.dispose(); }, SKIN = [0.74, 0.56, 0.44];
  add(lathe([[0.001, 1.46], [0.07, 1.46], [0.13, 1.43], [0.2, 1.36], [0.21, 1.2], [0.185, 1.02], [0.2, 0.86], [0.235, 0.6], [0.2, 0.58], [0.001, 0.6]]), '#ffffff', { s: [1.05, 1, 0.68], id: 0 });
  p.add('cyl', SKIN, { s: [0.05, 0.1, 0.05], p: [0, 1.48, 0.01], id: 1 }).add('lowball', SKIN, { s: [0.083, 0.115, 0.095], p: [0, 1.6, 0.02], id: 1 }).add('lowball', [0.09, 0.075, 0.09], { s: [0.098, 0.112, 0.108], p: [0, 1.64, -0.012], id: 2 }).add('box', [0.2, 0.17, 0.17], { s: [0.09, 0.26, 0.24], p: [0.27, 0.86, -0.02], id: 2, em: 0.004 });
  add(lathe([[0.001, 0.02], [0.05, 0.03], [0.055, 0.3], [0.075, 0.5], [0.09, 0.72], [0.001, 0.74]]), [0.13, 0.13, 0.17], { p: [-0.085, 0.03, 0], id: 3, em: 0.01 }); add(lathe([[0.001, 0.02], [0.05, 0.03], [0.055, 0.3], [0.075, 0.5], [0.09, 0.72], [0.001, 0.74]]), [0.13, 0.13, 0.17], { p: [0.085, 0.03, 0], id: 3, em: 0.02 });
  for (const s of [-1, 1]) { p.add('box', [0.07, 0.06, 0.08], { s: [0.09, 0.07, 0.25], p: [s * 0.085, 0.04, 0.05], id: 3, em: s < 0 ? 0.01 : 0.02 }); add(lathe([[0.001, 0.84], [0.036, 0.85], [0.05, 1.08], [0.062, 1.32], [0.001, 1.39]]), '#ffffff', { p: [s * 0.225, 0, 0], r: [0, 0, s * 0.03], id: 0, em: s < 0 ? 0.014 : 0.007 }); p.add('lowball', SKIN, { s: [0.035, 0.06, 0.04], p: [s * 0.245, 0.81, 0.01], id: 1, em: s < 0 ? 0.014 : 0.007 }); }
  p.add('hemi', '#ffffff', { s: [0.62, 0.26, 0.62], p: [0.1, 1.78, 0.04], id: 2, em: 0.03 }).add('cyl', [0.1, 0.1, 0.12], { s: [0.012, 0.95, 0.012], p: [0.1, 1.45, 0.12], id: 2, em: 0.03 }); // umbrella, folded away when dry
  const S = [], Dd = [], X = [], L = streams(city);
  for (let k = 0; k < count; k++) { const [sx, sz, dx, dz, len, w] = L[Math.floor(rnd() * L.length)], sg = rnd() < 0.5 ? 1 : -1, lo = (w / 2 - 1.2 + (rnd() - 0.5) * 1.6) * (rnd() < 0.5 ? 1 : -1); S.push((sg > 0 ? sx : sx + dx * len) - dz * lo, 0.02, (sg > 0 ? sz : sz + dz * len) + dx * lo); Dd.push(dx * sg, dz * sg); X.push(len, 1.1 + rnd() * 0.7, rnd() * len, rnd()); }
  const mat = keep(propMaterial({ side: THREE.DoubleSide, head: HEAD + CLOTH, vert: `
    float t = mod(aMove.z + uTime * aMove.y, aMove.x); vec2 f = aDir; mat3 rot = mat3(f.y, 0.0, -f.x, 0.0, 1.0, 0.0, f.x, 0.0, f.y); float st = t * 3.9, tall = 0.92 + 0.14 * fract(aMove.z * 0.37);
    if (aEm > 0.025) { p.xz *= uWet > 0.95 ? 1.0 : 0.0; p.y = uWet > 0.95 ? p.y : 1.2; }
    else if (aEm > 0.017 || (aEm > 0.008 && aEm < 0.012)) { float a = sin(st + (aEm > 0.015 ? 3.1416 : 0.0)) * 0.48, c = cos(a), s = sin(a); vec2 q = vec2(p.y - 0.78, p.z); p.y = q.x * c - q.y * s + 0.78; p.z = q.x * s + q.y * c; }
    else if (aEm > 0.003) { float a = sin(st + (aEm > 0.012 ? 3.1416 : 0.0)) * (aEm > 0.005 ? 0.34 : 0.12), c = cos(a), s = sin(a); vec2 q = vec2(p.y - 1.34, p.z); p.y = q.x * c - q.y * s + 1.34; p.z = q.x * s + q.y * c; }
    p.y += abs(cos(st)) * 0.03; p *= tall; vE = 0.0;
    p = rot * p + aStart + vec3(f.x, 0.0, f.y) * t; n = rot * n; if (aCol.r > 0.99) vC = hue(fract(aMove.w * (aEm > 0.02 ? 7.0 : 1.0))); vI += floor(aMove.z * 3.7) * 4.0;` }));
  return swarm(keep, count, { aStart: [S, 3], aDir: [Dd, 2], aMove: [X, 4] }, along(S, Dd, X), keep(p.geometry()), null, mat, 105, 105);
}
