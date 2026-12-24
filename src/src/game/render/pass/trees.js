// Cedars, maples, bushes and grass. One plant is a few crossed cards and a trunk; there are thousands of each, instanced in tiles, and a tile
// is only drawn when it is near enough to matter: whole trees by the road, plain cards further off, and beyond that the hill's own dark coat.
import * as THREE from 'three';
import { main, map, paths, sample, SCENE, links, inTunnel } from '../../track/circuit.js';
import { plantMaterial } from './skin.js';
import { lightAt } from './lamps.js';
import { LAKE } from './land.js';
import { cedars } from './yard.js';

const inPoly = (poly, x, z) => { let r = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [a, b] = poly[i], [c, d] = poly[j]; if ((b > z) !== (d > z) && x < ((c - a) * (z - b)) / (d - b) + a) r = !r; } return r; };
/** the lines along which a driver reads the board of each way out, for the 130 m before it and from either side: [eye, board], each x y z */
export function sightlines() {
  const o = {}, at = (s, x, y) => { sample(main, ((s % main.L) + main.L) % main.L, o); return [o.x + Math.cos(o.h) * x, o.y + y, o.z + Math.sin(o.h) * x]; }, out = [];
  for (const l of links) for (const way of [l.out, l.in]) { const k = way === l.out ? 1 : -1, s = way.s - k * 62; if (!inTunnel(0, s)) for (const d of [-1, 1]) for (let e = 14; e <= 130; e += 9) out.push([at(s + d * e, 0, 2.4), at(s, 0, 6.6)]); }
  return out;
}
/** does something this wide and this high hide one of them? */
export const hides = (lines, x, z, top, r) => lines.some(([a, b]) => { const dx = b[0] - a[0], dz = b[2] - a[2], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[2]) * dz) / (dx * dx + dz * dz))); return Math.hypot(a[0] + dx * t - x, a[2] + dz * t - z) < r + 1 + 1.9 * t && top > a[1] + (b[1] - a[1]) * t - 1.2; });
function shape(parts) { // parts: ['card', y0, y1, half width, turn, part, lean] or ['trunk', y1, r0, r1]
  const P = [], N = [], A = [], I = [];
  for (const p of parts) {
    const b = P.length / 3;
    if (p[0] === 'trunk') { const [, y1, r0, r1] = p, m = 5; for (let i = 0; i <= m; i++) { const a = (i / m) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); P.push(c * r0, -0.04, s * r0, c * r1, y1, s * r1); N.push(c, 0, s, c, 0, s); A.push(i / m, 0, 0, i / m, 1, 0); if (i) { const k = b + i * 2; I.push(k - 2, k, k - 1, k - 1, k, k + 1); } } }
    else { const [, y0, y1, w, t, part, lean = 0] = p, c = Math.cos(t), s = Math.sin(t); for (const [u, v] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { P.push(c * w * u - s * lean * v, y0 + (y1 - y0) * v, s * w * u + c * lean * v); N.push(-s, 0.2, c); A.push(u * 0.5, v, part); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aU', new THREE.Float32BufferAttribute(A, 3)); g.setIndex(I); return g;
}
const PI = Math.PI, SHAPES = {
  tall: shape([['trunk', 0.86, 0.017, 0.007], ['card', 0.4, 1, 0.13, 0, 1], ['card', 0.36, 0.98, 0.13, PI / 3, 1], ['card', 0.38, 0.99, 0.13, (2 * PI) / 3, 1]]),      // a planted cedar: bare below, needles above
  young: shape([['trunk', 0.4, 0.02, 0.012], ['card', 0.05, 1, 0.21, 0, 1], ['card', 0.04, 0.98, 0.21, PI / 3, 1], ['card', 0.06, 0.99, 0.21, (2 * PI) / 3, 1]]),
  card: shape([['card', 0, 1, 0.2, 0, 1], ['card', 0, 1, 0.2, PI / 2, 1]]),
  maple: shape([['trunk', 0.55, 0.03, 0.016], ['card', 0.22, 1, 0.46, 0, 2], ['card', 0.2, 0.96, 0.46, PI / 3, 2], ['card', 0.25, 0.98, 0.46, (2 * PI) / 3, 2]]),
  bush: shape([['card', -0.1, 1, 0.75, 0.2, 2], ['card', -0.1, 0.94, 0.75, 1.7, 2]]),
  grass: shape([['card', -0.05, 1, 0.7, 0, 3, 0.16], ['card', -0.05, 0.92, 0.7, 1.9, 3, -0.14]]),
};
const WIDE = { tall: 0.13, young: 0.21, maple: 0.46, card: 0.2 }, FAR = { tall: 330, young: 330, card: 1500, maple: 300, bush: 150, grass: 85 }, TILE = { tall: 160, young: 160, card: 480, maple: 240, bush: 120, grass: 80 };

export function* buildTrees({ land, add, ticks, lite, phone, clear }) {
  let seed = 8641; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), k = phone || lite ? 0.45 : 1, M = plantMaterial(), tiles = new Map(), o = {}, S = SCENE;
  const E = S.view, blocks = (x, z, top) => { const dx = x - E.x, dz = z - E.z, d = Math.hypot(dx, dz); return d < 1200 && top > E.y - 0.6 - d * 0.082 && (dx * Math.sin(E.h) - dz * Math.cos(E.h)) / d > 0.74; };
  const lines = sightlines(), steep = (x, z, y) => { const a = land.drawn(x + 2, z), b = land.drawn(x, z + 2); return a == null || b == null || Math.hypot(a - y, b - y) > 3.6; }; // nothing tall stands on a wall of rock
  const put = (kind, x, z, h, w = 1, tint = 0, y = land.drawn(x, z)) => { if (y == null || (h > 2 && blocks(x, z, y + h))) return; if (h > 4 && kind !== 'card' && (steep(x, z, y) || hides(lines, x, z, y + h, h * WIDE[kind] * w))) return; const u = land.under(x, z); if (u && u[1] < 1 + h * 0.2 && y < u[0] + 7.5 && y + h > u[0] - 1) return; // nor up through a tunnel
    const T = TILE[kind], id = `${kind},${Math.floor(x / T)},${Math.floor(z / T)}`; let t = tiles.get(id); if (!t) tiles.set(id, (t = { kind, T: [], S: [], L: [] })); const l = lightAt(x, y + h * 0.25, z), e = Math.min(1, l.e * 1.3); t.T.push(x, y - 0.12 * Math.min(1, h), z, h); t.S.push(r(), w, tint, r() * 6.283); t.L.push(l.c[0] * e, l.c[1] * e, l.c[2] * e); };
  const wood = (s) => s > S.dark[0] - 30 && s < S.dark[1] + 60, city = (s) => s > map.at.togallery.s0 - 30 && s < map.at.shoulder.s1 - 20 || s > map.at.es1.s0 && s < map.at.overcrest.s1 + 20;
  // beside every road, tree by tree
  for (const path of paths) {
    const W = path.closed ? main : null; let n = 0;
    for (let s = 2; s < path.L - 2; s += 1) {
      if (++n % 40 === 0) yield; if (path.tube && (path.tube[0] > path.L / 2 ? s > path.mouth - 6 : s < path.mouth + 6)) continue;
      sample(path, s, o); const deep = W ? wood(s) : path.id === 'char', many = (deep ? 0.86 : 0.36) * k;
      for (const side of [-1, 1]) {
        const w = side < 0 ? o.wl : o.wr, at = (e) => [o.x + Math.cos(o.h) * side * (w + e), o.z + Math.sin(o.h) * side * (w + e)];
        if (r() < many) { const e = deep ? 2.6 + r() * r() * 42 : 5 + r() * 52, [x, z] = at(e), q = land.near(x, z); if (q.d > (deep ? 2.2 : 3.8) && q.d > e * 0.5 && !land.under(x, z) && !inPoly(LAKE, x, z) && !clear(x, z, 2.2)) {
          const y = land.drawn(x, z), low = y < o.y - 2, h = deep ? 17 + r() * 9 : 9 + r() * 9, view = W && city(s) && low;                               // where the road looks at the city nothing may stand in the way
          if (y != null && !(view && y + h > o.y + 0.8) && !(low && y + h > o.y + 6 && r() < 0.55 && !deep)) { if (!deep && r() < 0.09) put('maple', x, z, 5 + r() * 4, 1, 0.45 + r() * 0.55, y); else put(deep || r() < 0.5 ? 'tall' : 'young', x, z, h, 0.85 + r() * 0.4, 0, y); } } }
        if (r() < 0.3 * k) { const e = 1.9 + r() * r() * 9, [x, z] = at(e); if (land.out(x, z) > 1.4 && !clear(x, z, 1)) put('bush', x, z, 0.7 + r() * 1.3, 0.9 + r() * 0.5, r() < 0.2 ? 0.8 : r() * 0.25); }
        if (r() < 0.8 * k) { const e = 1.25 + r() * r() * 4.5, [x, z] = at(e), q = land.out(x, z); if (q > 1.05 && !clear(x, z, 0.5)) put('grass', x, z, 0.4 + r() * (s > map.at.crestrun.s0 && s < map.at.fall.s1 ? 1.1 : 0.55), 0.8 + r() * 0.6, r()); }
      }
    }
  }
  // the old cedars round the shrine yard
  for (const [x, z, h, w] of cedars()) put('tall', x, z, h, w, 0, S.yard.y - 0.1);
  // and over the hills behind, in cards
  const [X0, Z0, X1, Z1] = land.box, want = 9000 * k; let got = 0;
  for (let t = 0; t < want * 4 && got < want; t++) {
    if (t % 30 === 29) yield; let x, z; if (r() < 0.75) { const i = (r() * main.n) | 0, a = r() * 6.283, d = 60 + r() * 330; x = main.X[i] + Math.cos(a) * d; z = main.Z[i] + Math.sin(a) * d; } else { x = X0 + 20 + r() * (X1 - X0 - 900); z = Z0 + 20 + r() * (Z1 - Z0 - 40); }
    if (x < X0 + 10 || z < Z0 + 10 || x > X1 - 10 || z > Z1 - 10 || land.out(x, z) < 52 || inPoly(LAKE, x, z)) continue; const y = land.drawn(x, z); if (x > 620 && r() < 0.6) continue; put('card', x, z, 11 + r() * 10, 0.9 + r() * 0.5, 0, y); got++;
  }
  // into tiles
  const list = [];
  for (const t of tiles.values()) {
    const g = SHAPES[t.kind].clone(), n = t.T.length / 4; g.instanceCount = n; g.setAttribute('iT', new THREE.InstancedBufferAttribute(new Float32Array(t.T), 4)); g.setAttribute('iS', new THREE.InstancedBufferAttribute(new Float32Array(t.S), 4)); g.setAttribute('iL', new THREE.InstancedBufferAttribute(new Float32Array(t.L), 3));
    const B = new THREE.Box3(), v = new THREE.Vector3(); for (let i = 0; i < n; i++) { B.expandByPoint(v.set(t.T[i * 4], t.T[i * 4 + 1], t.T[i * 4 + 2])); B.expandByPoint(v.set(t.T[i * 4], t.T[i * 4 + 1] + t.T[i * 4 + 3], t.T[i * 4 + 2])); } g.boundingSphere = B.getBoundingSphere(new THREE.Sphere()); g.boundingSphere.radius += 6;
    const m = new THREE.Mesh(g, M); m.matrixAutoUpdate = false; m.frustumCulled = true; add(m, { mirror: t.kind === 'tall' || t.kind === 'young' }); list.push([m, g.boundingSphere, FAR[t.kind] * (phone ? 0.7 : 1)]); yield;
  }
  ticks.push((dt, clock, st, calm, cam, reach) => { const p = cam.position, all = reach > 2000 ? 1.4 : 1; for (const [m, b, far] of list) m.visible = b.center.distanceTo(p) - b.radius < far * all; });
  return tiles;
}
