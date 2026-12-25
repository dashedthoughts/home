// Everyone and everything that is not the courier: Hana, the people waiting on roofs, five kittens, the carp balloon,
// the company drone, and the knots of the red thread. All one-mesh props with a little motion in the vertex shader.
import * as THREE from 'three';
import { propMaterial } from './materials.js';
import { propBuilder } from './build.js';
import { createPerson, folkReady } from './people.js';

// a smooth skin over a row of ovals: [x, y, z, half width, half height], following their own line
function hide(S, n = 12, sub = 4) {
  const P = [], IX = [], L = [], cr = (A, B, C, D, w) => 0.5 * (2 * B + (C - A) * w + (2 * A - 5 * B + 4 * C - D) * w * w + (3 * B - A - 3 * C + D) * w * w * w);
  for (let k = 0; k < S.length - 1; k++) for (let j = 0; j < sub + (k === S.length - 2 ? 1 : 0); j++) L.push([0, 1, 2, 3, 4].map((e) => cr(S[Math.max(0, k - 1)][e], S[k][e], S[k + 1][e], S[Math.min(S.length - 1, k + 2)][e], j / sub)));
  const T = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3();
  L.forEach((q, i) => { const A = L[Math.max(0, i - 1)], B = L[Math.min(L.length - 1, i + 1)]; T.set(B[0] - A[0], B[1] - A[1], B[2] - A[2]).normalize(); X.set(T.z, 0, -T.x); if (X.lengthSq() < 0.02) X.set(1, 0, 0); X.normalize(); Y.crossVectors(T, X); for (let k = 0; k < n; k++) { const t = (k / n) * Math.PI * 2, u = Math.cos(t) * Math.max(1e-3, q[3]), v = Math.sin(t) * Math.max(1e-3, q[4]); P.push(q[0] + X.x * u + Y.x * v, q[1] + X.y * u + Y.y * v, q[2] + X.z * u + Y.z * v); } });
  for (let i = 0; i < L.length - 1; i++) for (let k = 0; k < n; k++) { const p = i * n + k, q = i * n + ((k + 1) % n); IX.push(p, q, q + n, p, q + n, p + n); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(IX); g.computeVertexNormals(); return g;
}
const skinned = (p) => (S, col, o, n, sub) => { const g = hide(S, n, sub); p.add(g, col, o); g.dispose(); };

// a young cat, sitting: back in one line from the ears to the tail, which lies round its feet. aBone 2 = tail, 3 = head
function kittenGeometry() {
  const p = propBuilder(), c = '#ffffff', add = skinned(p), W = '#ece6da', D = '#1d1a24';
  add([[0, 0.05, -0.25, 0.02, 0.02], [0, 0.13, -0.22, 0.13, 0.12], [0, 0.25, -0.12, 0.155, 0.15], [0, 0.4, 0.0, 0.125, 0.135], [0, 0.53, 0.07, 0.095, 0.11], [0, 0.63, 0.11, 0.07, 0.08], [0, 0.69, 0.13, 0.05, 0.05]], c, { id: 1 }, 14);
  add([[0, 0.27, 0.105, 0.02, 0.01], [0, 0.38, 0.12, 0.06, 0.03], [0, 0.5, 0.155, 0.06, 0.03], [0, 0.6, 0.17, 0.02, 0.01]], W, { id: 2 }, 8, 3);
  for (const s of [-1, 1]) {
    add([[s * 0.07, 0.42, 0.07, 0.05, 0.05], [s * 0.066, 0.24, 0.125, 0.034, 0.038], [s * 0.06, 0.07, 0.14, 0.027, 0.03], [s * 0.06, 0.03, 0.165, 0.034, 0.028], [s * 0.06, 0.02, 0.2, 0.024, 0.016]], c, { id: 1 }, 8, 3);
    add([[s * 0.1, 0.27, -0.14, 0.03, 0.05], [s * 0.135, 0.17, -0.08, 0.055, 0.12], [s * 0.135, 0.09, 0.02, 0.045, 0.075], [s * 0.125, 0.035, 0.12, 0.034, 0.03], [s * 0.12, 0.02, 0.18, 0.022, 0.014]], c, { id: 1 }, 9, 3);
    p.add('cone', c, { s: [0.052, 0.13, 0.026], p: [s * 0.075, 0.905, 0.11], r: [-0.12, s * 0.35, -s * 0.16], id: 1, b: 3 }).add('cone', '#8a6a66', { s: [0.032, 0.09, 0.012], p: [s * 0.074, 0.893, 0.133], r: [-0.12, s * 0.35, -s * 0.16], id: 3, b: 3 });
    p.add('ball', '#d9b45c', { s: [0.027, 0.02, 0.012], p: [s * 0.054, 0.785, 0.232], r: [0, s * 0.42, s * 0.22], em: 0.35, id: 4, b: 3 }).add('ball', D, { s: [0.007, 0.017, 0.008], p: [s * 0.054, 0.785, 0.2425], r: [0, s * 0.42, 0], id: 5, b: 3 });
  }
  add([[0, 0.76, 0.0, 0.02, 0.02], [0, 0.78, 0.05, 0.095, 0.088], [0, 0.785, 0.13, 0.118, 0.1], [0, 0.765, 0.2, 0.09, 0.075], [0, 0.745, 0.245, 0.046, 0.04], [0, 0.742, 0.268, 0.012, 0.012]], c, { id: 1, b: 3 }, 14);
  p.add('ball', W, { s: [0.042, 0.026, 0.03], p: [0, 0.732, 0.243], id: 2, b: 3 }).add('ball', '#7d5550', { s: [0.012, 0.008, 0.008], p: [0, 0.755, 0.272], id: 5, b: 3 });
  add([[0, 0.07, -0.26, 0.032, 0.032], [0.13, 0.04, -0.3, 0.032, 0.03], [0.25, 0.035, -0.16, 0.03, 0.03], [0.255, 0.035, 0.02, 0.029, 0.029], [0.17, 0.035, 0.17, 0.025, 0.026], [0.05, 0.035, 0.25, 0.012, 0.014]], c, { id: 6, b: 2 }, 8);
  const g = new THREE.TorusGeometry(0.066, 0.011, 6, 18); p.add(g, '#e8263f', { p: [0, 0.655, 0.118], r: [Math.PI / 2 - 0.45, 0, 0], id: 7, em: 0.4 }); g.dispose(); p.add('lowball', '#c9a650', { s: [0.018, 0.018, 0.018], p: [0, 0.615, 0.185], id: 8 });
  return p.geometry(true);
}
// a carp streamer: a tube of painted cotton with its mouth held open by a hoop, scales in rows, the tail cut like a swallow's
function carpGeometry() {
  const p = propBuilder(), add = skinned(p), INK = '#1f2c42', BLUE = '#34506e', PALE = '#cfc4ae', RAD = [[3.3, 0.92, 1.0], [2.4, 1.08, 1.26], [1.0, 1.06, 1.3], [-0.8, 0.84, 1.06], [-2.4, 0.5, 0.7], [-3.4, 0.24, 0.48]];
  const at = (z) => { let i = 0; while (i < RAD.length - 2 && z < RAD[i + 1][0]) i++; const A = RAD[i], B = RAD[i + 1], w = (z - A[0]) / (B[0] - A[0]); return [A[1] + (B[1] - A[1]) * w, A[2] + (B[2] - A[2]) * w]; };
  add(RAD.map(([z, w, h]) => [0, 0, z, w, h]), BLUE, { id: 1, em: 0.16 }, 22, 3); add(RAD.map(([z, w, h]) => [0, -h * 0.3, z - 0.02, w * 0.93, h * 0.74]), PALE, { id: 2, em: 0.34 }, 18, 3); add([[0, 0, 3.27, 0.86, 0.94], [0, 0, 1.6, 0.5, 0.6]], '#5a1f26', { id: 3 }, 18, 2);
  const disc = new THREE.CircleGeometry(1, 10), m = new THREE.Matrix4(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3();
  for (let r = 0; r < 11; r++) for (let k = -4; k <= 4; k++) { // each scale a dark disc and a lighter one, tucked under the row in front
    const z = 1.5 - r * 0.42, [w, h] = at(z), t = Math.PI / 2 + (k + (r % 2 ? 0.5 : 0)) * 0.36; if (Math.abs(t - Math.PI / 2) > 1.6) continue;
    Z.set(Math.cos(t) / w, Math.sin(t) / h, 0.12).normalize(); X.set(-Math.sin(t) * w, Math.cos(t) * h, 0).normalize(); Y.crossVectors(Z, X); const sz = 0.3 * (0.35 + 0.65 * w);
    for (const [q, off, col] of [[1, 0.02, INK], [0.8, 0.034, r % 3 === 1 ? '#50708c' : '#426180']]) { m.makeBasis(X, Y, Z).setPosition(Math.cos(t) * w + Z.x * (off + r * 0.001), Math.sin(t) * h + Z.y * (off + r * 0.001), z + (q < 1 ? 0.05 : 0)); p.add(disc, col, { s: [sz * q, sz * q, 1], m, id: q === 1 ? 4 : 5, em: q === 1 ? 0 : 0.2 }); }
  }
  for (const s of [-1, 1]) { const [w] = at(2.45); for (const [q, col, id] of [[0.46, INK, 9], [0.38, '#e6dcc6', 10], [0.2, '#14121c', 11]]) p.add(disc, col, { s: [q, q, 1], p: [s * (w + 0.05 - q * 0.05), 0.42, 2.42], r: [-0.22, s * Math.PI / 2, 0], id, em: q > 0.3 && q < 0.4 ? 0.6 : 0 }); }
  disc.dispose(); for (const z of [1.92, 1.78]) { const [w, h] = at(z), g = new THREE.TorusGeometry(1, 0.03, 5, 26); p.add(g, '#b8923f', { s: [w + 0.03, h + 0.03, 1], p: [0, 0, z], id: 12, em: 0.4 }); g.dispose(); }
  const hoop = new THREE.TorusGeometry(1, 0.05, 6, 28); p.add(hoop, '#cfc4ae', { s: [0.94, 1.02, 1], p: [0, 0, 3.3], id: 8, em: 0.5 }); hoop.dispose();
  const flat = (pts, col, o) => { const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map((q) => new THREE.Vector2(...q)))); p.add(g, col, o); g.dispose(); };
  flat([[0, 0.45], [0.7, 0.8], [2.1, 1.75], [1.75, 0.5], [1.35, 0], [1.75, -0.5], [2.1, -1.75], [0.7, -0.8], [0, -0.45]], BLUE, { p: [0, 0, -3.3], r: [0, Math.PI / 2, 0], id: 13, b: 2, em: 0.2 }); for (const y of [0.7, 0.35, -0.35, -0.7]) flat([[0.3, y * 0.5], [1.75, y * 1.9], [1.7, y * 1.75], [0.3, y * 0.4]], INK, { p: [0.02, 0, -3.3], r: [0, Math.PI / 2, 0], id: 14, b: 2 });
  flat([[0, 0], [0.5, 0.72], [1.9, 0.42], [2.5, 0]], INK, { p: [0, 1.22, 1.4], r: [0, Math.PI / 2, 0.0], id: 15 }); for (const s of [-1, 1]) flat([[0, 0.3], [0.9, 0.45], [1.25, -0.1], [0.8, -0.35], [0, -0.25]], BLUE, { p: [s * 0.95, -0.35, 1.1], r: [0, s > 0 ? 0.9 : Math.PI - 0.9, s * -0.5], id: 16 });
  for (const s of [-1, 1]) p.add('cyl', '#b9b0a0', { s: [0.012, 1.15, 0.012], p: [s * 0.46, -0.05, 3.72], r: [Math.PI / 2 - 0.0, 0, s * 0.0], id: 17 });
  p.add('cyl', '#e8263f', { s: [0.03, 5.4, 0.03], p: [0, -3.7, 3.2], id: 18, em: 0.7 }).add('lowball', '#e8263f', { s: [0.16, 0.16, 0.16], p: [0, -6.4, 3.2], id: 19, em: 0.7 });
  return p.geometry(true);
}
// the company's machine: dark, quiet, exact. aBone 1 = blades
function droneGeometry() {
  const p = propBuilder(), add = skinned(p), D = '#23252e', G = '#5b606b';
  add([[0, 0, -1.05, 0.1, 0.05], [0, 0.03, -0.8, 0.34, 0.16], [0, 0.06, -0.1, 0.44, 0.22], [0, 0.02, 0.6, 0.34, 0.18], [0, -0.03, 0.98, 0.16, 0.09]], G, { id: 1 }, 14); add([[0, 0.17, -0.6, 0.12, 0.05], [0, 0.23, -0.1, 0.24, 0.07], [0, 0.17, 0.5, 0.14, 0.05]], D, { id: 2 }, 10, 3);
  p.add('box', '#c94a3c', { s: [0.62, 0.09, 0.05], p: [0, 0.02, -1.02], em: 1, id: 3 });
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    add([[x * 0.3, 0.05, z * 0.35, 0.07, 0.07], [x * 0.8, 0.12, z * 0.85, 0.05, 0.05], [x * 1.2, 0.1, z * 1.2, 0.07, 0.06]], D, { id: 4 }, 8, 3); p.add('cyl', D, { s: [0.11, 0.26, 0.11], p: [x * 1.2, 0.18, z * 1.2], id: 5 }).add('box', '#8b8f98', { s: [1.5, 0.016, 0.1], p: [x * 1.2, 0.34, z * 1.2], r: [0, x * z * 0.7, 0], id: 6, b: 1 }).add('cyl', '#8b8f98', { s: [0.05, 0.06, 0.05], p: [x * 1.2, 0.34, z * 1.2], id: 6 });
    const g = new THREE.TorusGeometry(0.82, 0.025, 5, 28); p.add(g, D, { p: [x * 1.2, 0.28, z * 1.2], r: [Math.PI / 2, 0, 0], id: 7 }); g.dispose(); p.add('lowball', z > 0 ? '#f0e6d0' : '#d8402f', { s: [0.09, 0.05, 0.09], p: [x * 1.2, 0.03, z * 1.2], em: 1, id: 8 });
    add([[x * 0.3, -0.05, z * 0.4, 0.025, 0.025], [x * 0.55, -0.6, z * 0.45, 0.022, 0.022], [x * 0.58, -1.08, z * 0.46, 0.022, 0.022]], D, { id: 9 }, 6, 2);
  }
  for (const x of [-1, 1]) p.add('box', D, { s: [0.04, 0.04, 1.3], p: [x * 0.58, -1.1, 0], id: 9 });
  p.add('ball', '#101118', { s: [0.13, 0.13, 0.13], p: [0, -0.14, 0.88], id: 10 }).add('cyl', '#9fc4cc', { s: [0.05, 0.03, 0.05], p: [0, -0.15, 1.005], r: [Math.PI / 2, 0, 0], em: 0.9, id: 11 });
  p.add('box', '#8a7258', { s: [0.86, 0.62, 0.86], p: [0, -0.56, 0], id: 12 }).add('box', '#a89272', { s: [0.88, 0.02, 0.14], p: [0, -0.24, 0], id: 13 }).add('box', D, { s: [0.9, 0.66, 0.05], p: [0, -0.55, 0.28], id: 14 }).add('box', D, { s: [0.9, 0.66, 0.05], p: [0, -0.55, -0.28], id: 14 });
  return p.geometry(true);
}

export function createCast(scene, sim) {
  const keepers = [], keep = (o) => { keepers.push(o); return o; };
  const group = new THREE.Group(); scene.add(group);
  const folk = {}, all = [], mkFolk = (key) => { const m = createPerson(scene, key); keep(m); all.push(m); return m; };
  // Hana behind her counter, a few regulars on the stools at dawn
  const S = sim.city.stall, hana = mkFolk('hana'); hana.visible = true;
  const regulars = ['student', 'night', 'gran', 'driver', 'writer'].map(mkFolk);
  // the last morning: everyone you met tonight, out on a roof to look
  const extras = ['keeper', 'kid'].map(mkFolk), crowd = [...regulars, ...extras];
  const who = ['student', 'night', 'gran', null, 'writer', 'driver', 'keeper', null];
  sim.runs.forEach((r, i) => { const q = r.rings[r.rings.length - 1]; if (!q || !q.person || !who[i]) return; const m = mkFolk(who[i]); m.position.set(q.x, q.y - 1.4, q.z); folk[i] = m; });
  let gather = null, lastT = 0; const hv = new THREE.Vector3();
  const stools = () => { hana.position.set(S.x + 0.6, 0, S.z - 0.35); hana.rotation.y = 0; hana.cook = true; regulars.forEach((m, i) => { m.position.set(S.x - 2.5 + i * 1.25, 0, S.z + 1.7); m.rotation.y = Math.PI; m.sit = true; m.wave = 0; }); };
  const COAT = ['#b9793f', '#f4ecd8', '#4a4258', '#a37a52', '#9fa6b8'];
  const kg = keep(kittenGeometry());
  const kittens = COAT.map((c, i) => { const mat = keep(propMaterial({ head: 'attribute float aBone; uniform vec3 uCoat; uniform float uSeed;', uniforms: { uCoat: { value: new THREE.Color(c) }, uSeed: { value: i * 2.1 } }, vert: 'if (aCol.r > 0.99 && aCol.b > 0.99) vC = uCoat; if (aBone > 1.5 && aBone < 2.5) { float k = smoothstep(0.0, 0.3, p.z); p.y += k * (0.05 + 0.05 * sin(uTime * 1.9 + uSeed)); p.x += k * 0.03 * sin(uTime * 1.3 + uSeed); } if (aBone > 2.5) { float a = 0.35 * sin(uTime * 0.5 + uSeed) * smoothstep(0.2, 0.9, abs(sin(uTime * 0.21 + uSeed))); vec2 q = p.xz - vec2(0.0, 0.1); p.xz = vec2(cos(a) * q.x + sin(a) * q.y, cos(a) * q.y - sin(a) * q.x) + vec2(0.0, 0.1); n.xz = vec2(cos(a) * n.x + sin(a) * n.z, cos(a) * n.z - sin(a) * n.x); p.y += sin(uTime * 2.2 + uSeed) * 0.004; }' })); const m = new THREE.Mesh(kg, mat); m.scale.setScalar(1.7); m.visible = false; group.add(m); return m; });
  const carp = new THREE.Mesh(keep(carpGeometry()), keep(propMaterial({ side: THREE.DoubleSide, head: 'attribute float aBone;', vert: 'p.x += sin(uTime * 5.0 - p.z * 0.9) * 0.16 * (3.2 - p.z) * 0.4; if (aBone > 1.5) p.x += sin(uTime * 6.0 + p.y) * 0.12 * abs(p.y);' }))); carp.visible = false; carp.rotation.order = 'YXZ'; group.add(carp);
  const pb = propBuilder(); pb.add('box', '#b98a5c', { s: [0.62, 0.5, 0.5], id: 1, em: 0.3 }).add('box', '#e8263f', { s: [0.09, 0.52, 0.52], id: 2, em: 0.5 }).add('box', '#e8263f', { s: [0.64, 0.52, 0.09], id: 2, em: 0.5 });
  for (const q of [-1, 1]) pb.add('torus', '#e8263f', { s: [0.13, 0.09, 0.1], p: [q * 0.12, 0.33, 0], r: [0, 0, q * 0.5], id: 3 });
  const parcel = new THREE.Mesh(keep(pb.geometry(false)), keep(propMaterial())); parcel.visible = false; group.add(parcel);
  const drone = new THREE.Mesh(keep(droneGeometry()), keep(propMaterial({ head: 'attribute float aBone;', vert: 'if (aBone > 0.5) { vec2 o = sign(p.xz) * 1.2, q = p.xz - o; float a = uTime * 34.0 * o.x * o.y; p.xz = o + vec2(cos(a) * q.x - sin(a) * q.y, sin(a) * q.x + cos(a) * q.y); }' }))); drone.visible = false; drone.rotation.order = 'YXZ'; group.add(drone);

  return {
    group, hana, folk,
    dawn(on) { // back on their stools
      gather = null; for (const m of extras) m.visible = false; stools(); regulars[0].wearHat(true);
      for (const m of regulars) m.visible = on;
    },
    // everyone in a row at { x, y, z } looking along (dx, dz), a gap in the middle for what they are looking at
    gather(g) {
      gather = g; const rx = -g.dz, rz = g.dx, put = (m, u, back, k) => { m.visible = true; m.sit = m.cook = false; m.position.set(g.x + rx * u - g.dx * back, g.y, g.z + rz * u - g.dz * back); m.rotation.y = Math.atan2(g.dx, g.dz) - u * 0.05; if (k) m.scale.setScalar(k); };
      [[-1.5, 0.2], [2.9, 0.15], [-3.7, 0.1], [5.3, 0.3], [4.1, 0.9], [-4.9, 0.7], [-2.5, -0.25]].forEach(([u, b], i) => put(crowd[i], u, b));
      put(hana, 1.6, -0.1);
      kittens.forEach((m, i) => put(m, [0.75, 2.3, -0.7, -3.1, 3.5][i], [-0.9, -0.8, -0.95, -0.8, -0.85][i], 1.35));
    },
    update(o) { // { run, r, t, x, y, z (courier) }
      const { run, x, y, z, t } = o;
      const face = (m) => { m.rotation.y = Math.atan2(x - m.position.x, z - m.position.z); };
      const dt = Math.max(0.001, Math.min(0.1, t - lastT)); lastT = t;
      if (gather) { // arms go up one after another
        [...crowd, hana].forEach((m, i) => { m.wave += ((o.wave > 0.25 + (i * 5 % 8) * 0.16 ? 1 : 0) - m.wave) * 0.12; });
      } else { hana.wave += ((Math.hypot(x - S.x, z - S.z) < 45 ? 1 : 0) - hana.wave) * 0.06; hana.visible = Math.hypot(x - S.x, z - S.z) < 260; }
      const host = run && run.done ? folk[run.idx] : null; parcel.visible = !!host && folkReady() && o.given && !(run.idx === 0 && o.wear);
      for (const k in folk) { const m = folk[k], on = run && run.idx === +k, d = Math.hypot(x - m.position.x, y - m.position.y, z - m.position.z); m.visible = !!on && d < 420; if (on) { face(m); m.wave += ((run.done || d > 120 ? 0 : 1) - m.wave) * 0.08; m.hold += ((run.done && d < 9 && !(run.idx === 0 && o.wear) ? 1 : 0) - m.hold) * 0.09; if (+k === 0) m.wearHat(!!(run.done && o.wear)); } }
      for (const m of all) m.update(t, dt);
      if (parcel.visible) { const a = host.rotation.y; host.hands(hv); parcel.position.set(hv.x + Math.sin(a) * 0.12, hv.y + 0.16, hv.z + Math.cos(a) * 0.12); parcel.rotation.y = a; parcel.scale.setScalar(0.72); }
      const seek = run && run.found;
      if (!gather) kittens.forEach((m, i) => { m.visible = !!seek; if (!seek) return; const h = o.r.hides[i]; m.position.set(h.x, h.y - 0.9, h.z); face(m); if (run.found[i]) m.position.y += Math.abs(Math.sin(t * 6 + i)) * 0.5; });
      carp.visible = !!(run && run.carp); if (carp.visible) { const c = run.carp; const dx = c.x - carp.position.x, dz = c.z - carp.position.z, dy = c.y - carp.position.y; if (dx * dx + dz * dz > 1e-5) { const a = Math.atan2(dx, dz); let e = a - carp.rotation.y; while (e > Math.PI) e -= 6.2832; while (e < -Math.PI) e += 6.2832; carp.rotation.y += e * 0.12; carp.rotation.x = -Math.atan2(dy, Math.hypot(dx, dz)) * 0.7; } carp.position.set(c.x, c.y + 4, c.z); carp.scale.setScalar(run.done ? 1 : 1.15); }
      drone.visible = !!(run && run.rival); if (drone.visible) { const v = run.rival; const a = Math.atan2(v.fx, v.fz); let e = a - drone.rotation.y; while (e > Math.PI) e -= 6.2832; while (e < -Math.PI) e += 6.2832; drone.rotation.y += e * 0.1; drone.rotation.z = -e * 0.5; drone.rotation.x = run.started && !v.done ? 0.28 : 0; drone.position.x += (v.x - drone.position.x) * 0.25; drone.position.y += (v.y + Math.sin(t * 3) * 0.3 - drone.position.y) * 0.25; drone.position.z += (v.z - drone.position.z) * 0.25; if (Math.hypot(v.x - drone.position.x, v.z - drone.position.z) > 30) drone.position.set(v.x, v.y, v.z); drone.scale.setScalar(1.3); }
    },
    dispose() { scene.remove(group); for (const k of keepers) k.dispose(); },
  };
}
