// Tools both cities are built with: what is free ground, a tower, a row of buildings along a road.
import { paths, main, branches, sample, inWater, BURIED, KEEP, GROUND, SCENE } from '../track/circuit.js';
import { mulberry } from '../sim.js';
import { box, mat, beam, block } from './batch.js';

// ---------------------------------------------------------------- placing things so nothing stands in a road
const HASH = 24;
/** every road of the map in use, and its KEEP strips, in a grid. clear(x, z, w, d, h, margin): may this rectangle stand here? */
export function keepClear(KEPT = KEEP) { // [] for the roads alone: what stands under the railway asks that
  const cells = new Map(), put = (x, z, w) => { const k = Math.floor(x / HASH) * 65536 + Math.floor(z / HASH); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(x, z, w); };
  paths.forEach((p) => {
    for (let i = 0; i <= p.n; i += 2) {
      const s = i * p.ds; if (p === main && BURIED.some((b) => s > b[0] && s < b[1])) continue;     // under the hill
      if (p.TUN && !SCENE?.circuit && p.Y[i] < GROUND.y - 8) continue; // a link road, deep enough to build on
      const u = (p.WR[i] - p.WL[i]) / 2; put(p.X[i] + Math.cos(p.H[i]) * u, p.Z[i] + Math.sin(p.H[i]) * u, (p.WL[i] + p.WR[i]) / 2); // round the middle of the asphalt: a fork widens one side only
    }
  });
  for (const k of KEPT) { const n = Math.ceil(Math.hypot(k.x1 - k.x0, k.z1 - k.z0) / 8); for (let i = 0; i <= n; i++) put(k.x0 + (k.x1 - k.x0) * (n ? i / n : 0), k.z0 + (k.z1 - k.z0) * (n ? i / n : 0), k.half); }
  const wide = Math.max(22, ...KEPT.map((k) => k.half + 6));
  return function clear(x, z, w, d, h, margin) {
    const c = Math.cos(h), s = Math.sin(h), R = Math.hypot(w, d) / 2 + wide, n = Math.ceil(R / HASH);
    const ci = Math.floor(x / HASH), cj = Math.floor(z / HASH);
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
      const L = cells.get((ci + i) * 65536 + cj + j); if (!L) continue;
      for (let k = 0; k < L.length; k += 3) {
        const rw = L[k + 2], dx = L[k] - x, dz = L[k + 1] - z, u = Math.max(0, Math.abs(dx * c + dz * s) - w / 2), v = Math.max(0, Math.abs(-dx * s + dz * c) - d / 2);
        if (Math.sqrt(u * u + v * v) < rw + margin) return false;
      }
    }
    return true;
  }
}

/** is this point on the asphalt of a side road, at about its height? Pavements, posts and paving laid along the main road stop there */
export function onSideRoad() {
  const P = []; for (const b of branches) for (let i = 0; i <= b.path.n; i++) P.push([b.path.X[i], b.path.Z[i], b.path.Y[i], Math.cos(b.path.H[i]), Math.sin(b.path.H[i]), b.path.WL[i], b.path.WR[i], b.path.ds]);
  const cells = new Map(); for (const p of P) { const k = `${Math.floor(p[0] / HASH)},${Math.floor(p[1] / HASH)}`; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(p); }
  return (x, y, z, out = 0) => { const ci = Math.floor(x / HASH), cj = Math.floor(z / HASH); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [X, Z, Y, c, s, l, r, ds] of cells.get(`${ci + i},${cj + j}`) || []) {
    const dx = x - X, dz = z - Z; if (Math.abs(dx * s - dz * c) > ds || Math.abs(y - Y) > 2.6) continue; const u = dx * c + dz * s; if (u > -l - out && u < r + out) return true; } return false; };
}

/** the tools for putting up a city. S, F, G: the struct, facade and sign batches (batch.js) */
export function cityKit(S, F, G, { detail = 1, seed: first = 2077 } = {}) {
  const r = mulberry(first), placed = [], lights = [], clearOfRoads = keepClear();
  const free = (x, z, q) => { for (let i = 0; i < placed.length; i++) { const p = placed[i], u = p[0] - x, v = p[1] - z; if (Math.sqrt(u * u + v * v) < p[2] + q) return false; } return true; };
  const tower = (x, z, w, d, hgt, h, style, glow, o = {}) => {
    const seed = r(), b = F.at(x, z);
    placed.push([x, z, (w + d) * 0.25 + 1]);
    if (o.plain || hgt < 30 || r() < 0.4) block(b, x, z, w, d, 0, hgt, h, seed, style, glow);
    else if (r() < 0.55) { const k = 0.55 + r() * 0.2; block(b, x, z, w, d, 0, hgt * k, h, seed, style, glow); block(b, x, z, w * 0.74, d * 0.74, hgt * k, hgt * (1 - k), h, seed, style, 0, 0); }
    else { block(b, x, z, w * 0.62, d, 0, hgt, h, seed, style, glow); const c = Math.cos(h), s = Math.sin(h), q = w * 0.36; block(b, x + c * q, z + s * q, w * 0.36, d * 0.8, 0, hgt * (0.6 + r() * 0.25), h, seed * 0.7, style, glow); }
    if (hgt > 70 && r() < 0.7) { lights.push([x, hgt + 7, z, 1]); beam(S.at(x, z), x, hgt, z, x, hgt + 7, z, 0.4, [0.05, 0.05, 0.06]); }
    if (hgt < 60 && detail > 0.7) { const sb = S.at(x, z); for (let k = 0; k < 2; k++) box(sb, mat(x + (r() - 0.5) * w * 0.5, hgt + 0.9, z + (r() - 0.5) * d * 0.5, 2 + r() * 2.5, 1.8, 2 + r() * 2, h), [0.045, 0.047, 0.055]); }
  };
  const o = {};
  // ---- along the lap
  const row = function* (path, s0, s1, side, opt) { // yield* it: a few buildings at a time
    let s = s0, n = 0;
    while (s < s1) {
      if (++n % 5 === 0) yield;
      const w = opt.w[0] + r() * (opt.w[1] - opt.w[0]), d = opt.d[0] + r() * (opt.d[1] - opt.d[0]);
      sample(path, s + w / 2, o);
      const edge = side < 0 ? o.bl : o.br;
      const off = side * (edge + opt.off[0] + r() * (opt.off[1] - opt.off[0]) + d / 2);
      const x = o.x + Math.cos(o.h) * off, z = o.z + Math.sin(o.h) * off, h = o.h + Math.PI / 2;
      s += w + opt.gap[0] + r() * (opt.gap[1] - opt.gap[0]);
      if (r() < (opt.skip || 0) || inWater(x, z) || !clearOfRoads(x, z, d, w, o.h, opt.margin ?? 2.5) || !free(x, z, (w + d) * 0.17)) continue;
      const hgt = opt.h[0] + Math.pow(r(), opt.pow || 1.6) * (opt.h[1] - opt.h[0]);
      // the block's long face looks at the road: heading turned a quarter, so w runs along the road
      tower(x, z, w, d, hgt, h, opt.style[(r() * opt.style.length) | 0], opt.glow ?? 1, { plain: opt.plain });
      opt.dress?.(x, z, w, d, hgt, o.h, side, o);
    }
  };
  const face = (x, z, d, rh, side) => [x - Math.cos(rh) * side * (d / 2 + 0.12), z - Math.sin(rh) * side * (d / 2 + 0.12), rh + side * Math.PI / 2];
  return { r, placed, lights, free, tower, row, face, clearOfRoads };
}
