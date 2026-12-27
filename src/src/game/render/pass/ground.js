// The hill as a picture: strips that hug both edges of every road (fine enough for a cutting to look like rock), and tiles for all the rest,
// small near a road and large far off. The tiles lie a metre under the strips where the two overlap, so there is never a gap between them.
import * as THREE from 'three';
import { main, paths, sample, SCENE, TUNNELS } from '../../track/circuit.js';
import { landMaterial, shine } from './skin.js';

const smooth = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
const OFF = [0.5, 1.15, 2, 3.1, 4.6, 6.6, 9.4, 12.8, 16.5];
const h2 = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
const vn = (x, z) => { const i = Math.floor(x), j = Math.floor(z), a = x - i, b = z - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return (h2(i, j) * (1 - u) + h2(i + 1, j) * u) * (1 - v) + (h2(i, j + 1) * (1 - u) + h2(i + 1, j + 1) * u) * v; };

/** where a road lies open to the sky (or under the gallery's roof, whose hill side still shows) */
export const open = (path, s) => { const holes = path.closed ? TUNNELS.filter((t) => t !== SCENE.gallery && t[0] !== SCENE.gallery[0]) : path.TUN || []; return !holes.some((t) => s > t[0] && s < t[1]); };

export function* buildGround({ land, add, addStatic, lite, phone }) {
  const M = landMaterial(), o = {};
  // every triangle of it by the square it lies in, so that whatever stands on the hill can stand on the hill you see: drawn(x, z) = its height, or null where there is none
  const G = 12, near = new Map(), tiles = new Map(), T = 96, [X0, Z0, X1, Z1] = land.box, sq = (i, j) => (i + 4096) * 8192 + j + 4096;
  const keep = (P, a, b, c) => { a *= 3; b *= 3; c *= 3; for (let i = Math.floor(Math.min(P[a], P[b], P[c]) / G), i1 = Math.max(P[a], P[b], P[c]) / G; i <= i1; i++) for (let j = Math.floor(Math.min(P[a + 2], P[b + 2], P[c + 2]) / G), j1 = Math.max(P[a + 2], P[b + 2], P[c + 2]) / G; j <= j1; j++) { const k = sq(i, j); let l = near.get(k); if (!l) near.set(k, (l = [])); l.push(P, a, b, c); } };
  land.drawn = (x, z) => {
    let y = null; const t = tiles.get(sq(Math.floor((x - X0) / T), Math.floor((z - Z0) / T)));
    if (t) { const u = (x - t.x) / t.cs, v = (z - t.z) / t.cs, i = Math.min(t.n - 1, u | 0), j = Math.min(t.n - 1, v | 0), a = u - i, b = v - j, k = (j + 1) * t.W + i + 1, H = t.H; if (!t.hole || !t.hole.has(j * t.n + i)) y = a + b < 1 ? H[k] + (H[k + 1] - H[k]) * a + (H[k + t.W] - H[k]) * b : H[k + 1 + t.W] + (H[k + t.W] - H[k + 1 + t.W]) * (1 - a) + (H[k + 1] - H[k + 1 + t.W]) * (1 - b); }
    const l = near.get(sq(Math.floor(x / G), Math.floor(z / G))); if (l) for (let q = 0; q < l.length; q += 4) { const P = l[q], a = l[q + 1], b = l[q + 2], c = l[q + 3], d = (P[b + 2] - P[c + 2]) * (P[a] - P[c]) + (P[c] - P[b]) * (P[a + 2] - P[c + 2]); if (Math.abs(d) < 1e-6) continue; const u = ((P[b + 2] - P[c + 2]) * (x - P[c]) + (P[c] - P[b]) * (z - P[c + 2])) / d, v = ((P[c + 2] - P[a + 2]) * (x - P[c]) + (P[a] - P[c]) * (z - P[c + 2])) / d; if (u < 0 || v < 0 || u + v > 1) continue; const h = P[a + 1] * u + P[b + 1] * v + P[c + 1] * (1 - u - v); if (y == null || h > y) y = h; }
    return y;
  };
  const mesh = (P, K, I, N = null) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 3)); if (N) g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); if (!N) g.computeVertexNormals(); shine(g); const m = new THREE.Mesh(g, M); m.matrixAutoUpdate = false; m.userData.static = true; addStatic(m); return m; };
  /** the pieces of the hill that a link tunnel is dug through: they are there until somebody drives in (tubes.js) */
  const plugs = (m, by) => { for (const [w, I] of by) { const g = new THREE.BufferGeometry(), a = m.geometry.attributes; for (const k in a) g.setAttribute(k, a[k]); g.setIndex(I); g.boundingSphere = m.geometry.boundingSphere; const n = new THREE.Mesh(g, M); n.matrixAutoUpdate = false; n.userData.hill = true; n.userData.plug = w; add(n); } };
  // ---- the strips
  const dam = SCENE.dam, cuts = SCENE.grid || [];
  for (const path of paths) for (const side of [-1, 1]) {
    const st = Math.max(1, Math.round((lite || phone ? 6 : 4) / path.ds)), chunk = 34, rows = OFF.length;
    for (let c = 0; c < path.n; c += st * chunk) {
      const P = [], K = [], I = []; let k = 0, was = false, ww = 0; const end = Math.min(path.n, c + st * chunk);
      for (let i = c; ; i = Math.min(end, i + st)) {
        const s = i * path.ds, here = open(path, s) && !(path.closed && s > dam.from + 2 && s < dam.to - 2) && (!path.tube || (path.tube[0] > path.L / 2 ? s < path.mouth + 2 : s > path.mouth - 2));
        sample(path, path.closed && i === path.n ? 0 : s, o); const w = side < 0 ? o.wl : o.wr, cx = Math.cos(o.h), sz = Math.sin(o.h), R = side * o.k > 1e-4 ? 1 / Math.abs(o.k) - w - 0.4 : 1e9, grid = path.closed && cuts.some((q) => q.side === side && s > q.from && s < q.to) ? 2 : 1;
        const pi = paths.indexOf(path), clear = land.other(o.x + cx * side * (w + 0.5), o.z + sz * side * (w + 0.5), pi) > 0.4; let lx = 0, ly = 0, lz = 0, stop = false; // clear: not where another road's asphalt already lies
        for (let r = 0; r < rows; r++) {
          const e = Math.min(OFF[r], R), x = side * (w + e), px = o.x + cx * x, pz = o.z + sz * x;
          if (r > 1 && !stop) { const q = land.near(px, pz); if (q.d < e * 0.72 - 0.4 || q.d < 0.4) stop = true; } if (r && !stop && land.other(px, pz, pi) < 0.5) stop = true; if (r && !stop) { const u = land.under(px, pz); if (u && u[1] < 1.6 && land.at(px, pz) < u[0] + 7) stop = true; } // nor into a tunnel beside it          // another road is nearer: that one has its own strip
          if (!stop) {
            const edge = o.y - Math.sin(o.cam) * side * w; let y = land.at(px, pz); if (r < 2) y = edge - 0.1 - r * 0.06;
            else if (y > edge + 0.8) y += (vn(px * 0.42, pz * 0.42) - 0.42) * Math.min(1.8, (e - 1) * 0.7); // the rock stands out and falls back
            if (r === rows - 1) y -= 0.9; lx = px; ly = y; lz = pz;
          }
          P.push(lx, ly, lz); K.push(grid, s, stop ? 99 : e);
        }
        if (k && here && clear && was && Math.abs(w - ww) < 2) { const a = (k - 1) * rows, b = k * rows; for (let r = 0; r < rows - 1; r++) { if (side > 0) I.push(a + r, b + r, a + r + 1, b + r, b + r + 1, a + r + 1); else I.push(a + r, a + r + 1, b + r, b + r, a + r + 1, b + r + 1); } }
        k++; was = here && clear; ww = w; // a sudden step in the width is the mouth of a side road
        if (i >= end) break; if (k % 6 === 0) yield;
      }
      if (I.length) { mesh(P, K, I); for (let q = 0; q < I.length; q += 3) keep(P, I[q], I[q + 1], I[q + 2]); } yield;
    }
  }
  // ---- the tiles
  const big = 384, coarse = lite || phone;
  for (let bx = X0; bx < X1 - 1; bx += big) for (let bz = Z0; bz < Z1 - 1; bz += big) {
    const P = [], N = [], K = [], I = [], dugs = new Map(), plug = (w, ...v) => { if (!w) return; if (!dugs.has(w)) dugs.set(w, []); dugs.get(w).push(...v); };
    for (let tx = bx; tx < Math.min(X1 - 1, bx + big); tx += T) for (let tz = bz; tz < Math.min(Z1 - 1, bz + big); tz += T) {
      let d = 1e9; for (const [a, b] of [[0.5, 0.5], [0, 0], [1, 0], [0, 1], [1, 1], [0.5, 0], [0.5, 1], [0, 0.5], [1, 0.5]]) d = Math.min(d, land.out(tx + a * T, tz + b * T));
      const cs = d < 30 ? (coarse ? 8 : 6) : d < 59 ? 12 : distTo(tx + T / 2, tz + T / 2) < 420 ? 24 : 48, n = T / cs, W = n + 3, H = new Float32Array(W * W), base = P.length / 3;
      for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) { const x = tx + (i - 1) * cs, z = tz + (j - 1) * cs; let y = land.at(x, z); if (d < 59) { const e = land.out(x, z); y -= 1.7 * smooth(17, 11, e) + (e < 5 ? 1.1 : 0); if (e < cs * 1.5) { const l = land.low(x, z, cs * 1.5); if (l != null && y > l - 0.6) y = l - 0.6; } } H[j * W + i] = y; }
      const tile = { x: tx, z: tz, cs, n, W, H, hole: null }; tiles.set(sq(Math.round((tx - X0) / T), Math.round((tz - Z0) / T)), tile); yield;
      for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
        const k = (j + 1) * W + i + 1, nx = H[k - 1] - H[k + 1], nz = H[k - W] - H[k + W], ny = 2 * cs, l = Math.hypot(nx, ny, nz); P.push(tx + i * cs, H[k], tz + j * cs); N.push(nx / l, ny / l, nz / l); K.push(0, 0, 0);
        if (i && j) { // not across a tunnel's mouth
          const a = base + j * (n + 1) + i; const lo = Math.min(H[k], H[k - 1], H[k - W], H[k - W - 1]), hi = Math.max(H[k], H[k - 1], H[k - W], H[k - W - 1]), m = cs < 13 ? 1 : cs / 8; let hole = false, link = 0;
          for (let p = 0; p < m * m && !hole; p++) { const u = land.under(tx + (i - 1 + ((p % m) + 0.5) / m) * cs, tz + (j - 1 + (Math.floor(p / m) + 0.5) / m) * cs); hole = !!u && u[1] < Math.max(2.5, (cs / m) * 0.7) && lo < u[0] + 6.6 && hi > u[0] - 1.5; if (hole) link = u[2]; }
          const two = [a, a - n - 1, a - 1, a - 1, a - n - 1, a - n - 2]; if (hole) { plug(link, ...two); (tile.hole ||= new Set()).add((j - 1) * n + i - 1); } else I.push(...two);
        }
      }
      // a skirt, so that a small tile beside a large one shows no slit
      const rim = []; for (let i = 0; i <= n; i++) rim.push(i); for (let j = 1; j <= n; j++) rim.push(j * (n + 1) + n); for (let i = n - 1; i >= 0; i--) rim.push(n * (n + 1) + i); for (let j = n - 1; j >= 0; j--) rim.push(j * (n + 1)); const s0 = P.length / 3;
      rim.forEach((q, r) => { const v = (base + q) * 3; P.push(P[v], P[v + 1] - cs * 0.35, P[v + 2]); N.push(N[v], N[v + 1], N[v + 2]); K.push(0, 0, 0); const w = r && (base + rim[r - 1]) * 3; let dug = false, link = 0; if (r) for (let k = 0; k <= 8; k++) { const t = k / 8, u = land.under(P[v] * t + P[w] * (1 - t), P[v + 2] * t + P[w + 2] * (1 - t)); if (u && u[1] < 4) { dug = true; link = u[2]; } } const two = r && [base + rim[r - 1], s0 + r - 1, base + q, base + q, s0 + r - 1, s0 + r]; if (dug) plug(link, ...two); else if (r) I.push(...two); });
    }
    plugs(mesh(P, K, I, N), dugs); yield;
  }
  function distTo(x, z) { let d = 1e9; for (let i = 0; i < main.n; i += 24) d = Math.min(d, Math.abs(main.X[i] - x) + Math.abs(main.Z[i] - z)); return d; }
}

// ---------------------------------------------------------------- the lake behind the dam: black water that holds the lamps of the wall
export function lakeMesh(level, U, COMMON, outline, lamps) {
  const sh = new THREE.Shape(outline.map(([x, z]) => new THREE.Vector2(x, -z))), g = new THREE.ShapeGeometry(sh).rotateX(-Math.PI / 2), at = lamps.slice(0, 6), v = at.map((l) => new THREE.Vector4(l.x, l.y, l.z, l.k)); while (v.length < 6) v.push(new THREE.Vector4(0, -999, 0, 0));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...U, uL: { value: v } }, vertexShader: `varying vec3 vWp; void main(){ vWp = position + vec3(0., ${level.toFixed(2)}, 0.); gl_Position = projectionMatrix * viewMatrix * vec4(vWp, 1.); }`,
    fragmentShader: `${COMMON} uniform vec4 uL[6]; varying vec3 vWp; void main(){ vec3 V = normalize(vWp - cameraPosition); float d = length(vWp - cameraPosition), k = smoothstep(500., 20., d);
      vec2 p = vWp.xz; vec3 n = normalize(vec3((vn(p * .7 + uTime * .5) - .5) * .11 * k + (vn(p * .13 - uTime * .2) - .5) * .05, 1., (vn(p * vec2(.8, .6) - uTime * .45) - .5) * .11 * k));
      vec3 R = reflect(V, n); R.y = abs(R.y); float f = .04 + .96 * spow(1. - max(0., -V.y), 5.); vec3 c = vec3(.004, .007, .009) + mix(uFog, uFogTop, clamp(R.y * 3., 0., 1.)) * f;
      for (int i = 0; i < 6; i++) { vec3 l = uL[i].xyz - vWp; float m = length(l); l /= m; float a = max(0., dot(normalize(vec3(R.x, R.y * .32, R.z)), normalize(vec3(l.x, l.y * .32, l.z)))); c += vec3(.75, .88, 1.) * uL[i].w * (spow(a, 900.) * 1.6 + spow(a, 90.) * .05) * smoothstep(420., 60., m); }
      c += uSunC * spow(max(0., dot(R, uSunD)), 90.) * 1.2 * sunSeen(vWp, vec3(0., 1., 0.)); // SUN
      c += vec3(1., .95, .85) * headlight(vWp, vec3(0., 1., 0.)) * .02; gl_FragColor = vec4(fogged(c, vWp), 1.); }` }));
  m.matrixAutoUpdate = false; return m;
}
