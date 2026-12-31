// The vehicles with flat sides: a cab or a bus as one skin, level by level from the sill to the middle of the roof. Each level is half of the outline seen from above: across the front, round
// the corner, along the side, round the back corner, across the back. The same saw as for the cars (cops/frame.js) then cuts wheels, windows and lamps out of it. Metres, forward is -z.
import { pursuit, sheet, mix, clamp } from '../cops/frame.js';
import { Skin } from '../marques/cage.js';

const { sin, cos, PI, max, min } = Math;
/** levels: [y, z of the front, half the width, z of the back, how round the front corner is, the back corner, how far the front bows back towards its corners]. lift(y, z) = how much higher (or lower) a level runs there. crown = how much the roof still rises */
export function slabSkin({ levels, along = 5, lift = () => 0, crown = 0.03 }) {
  return ({ mid }) => {
    if (!mid) along = Math.ceil(along / 2);
    const A = mid ? [0, 0.35, 0.7, 1] : [0, 0.6, 1], C = mid ? 5 : 3, row = ([y, zf, w, zb, rf, rr, bow = 0]) => {
      const o = [], f = (x) => zf + bow * (x / w) ** 2, a = f(w - rf) , put = (x, z) => o.push([max(0, x), y + lift(y, z), z]);
      for (const u of A) put((w - rf) * u, f((w - rf) * u)); for (let i = 1; i <= C; i++) { const t = (i / C) * PI / 2; put(w - rf + rf * sin(t), a + (rf + bow * 0.4) * (1 - cos(t))); }
      const z0 = a + rf + bow * 0.4, z1 = zb - rr; for (let i = 1; i <= along; i++) put(w, mix(z0, z1, i / along)); for (let i = 1; i <= C; i++) { const t = (i / C) * PI / 2; put(w - rr + rr * cos(t), z1 + rr * sin(t)); } for (const u of [0.5, 0]) put((w - rr) * u, zb); return o; };
    const G = levels.map(row), top = G[G.length - 1], za = min(...top.map((p) => p[2])), zb = max(...top.map((p) => p[2])), in0 = za + (zb - za) * 0.12, in1 = zb - (zb - za) * 0.12;
    for (const s of [0.45, 1]) G.push(top.map(([x, y, z]) => [x * (1 - s), y + crown * (1 - (1 - s) ** 2), mix(z, clamp(z, in0, in1), s)]));
    const T = sheet(G, 0, [1, 0, 0]), seen = new Set();
    for (const t of T) for (let i = 0; i < 3; i++) { const p = t[i]; if (seen.has(p)) continue; seen.add(p); if (p[0] < 1e-6) p[3] = 0; const l = Math.hypot(p[3], p[4], p[5]); if (l < 0.2) { p[3] = 0; p[4] = 1; p[5] = 0; } else { p[3] /= l; p[4] /= l; p[5] /= l; } }
    const sk = new Skin(); sk.t = T.filter(([a, b, c]) => { const u = [0, 1, 2].map((i) => b[i] - a[i]), v = [0, 1, 2].map((i) => c[i] - a[i]); return Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) > 1e-9; }); 
    for (const t of sk.t) { const [a, b, c] = t, u = [0, 1, 2].map((i) => b[i] - a[i]), v = [0, 1, 2].map((i) => c[i] - a[i]), x = u[1] * v[2] - u[2] * v[1], y = u[2] * v[0] - u[0] * v[2], z = u[0] * v[1] - u[1] * v[0]; if (x * (a[3] + b[3] + c[3]) + y * (a[4] + b[4] + c[4]) + z * (a[5] + b[5] + c[5]) < 0) { t[1] = c; t[2] = b; } }
    sk.all = sk.t.map((t) => [...t]); return sk;
  };
}
/** a vehicle of this kind from its measures; the curves the game asks of any car are read off the levels */
export function slab(D) {
  const { levels } = D.slab, W = max(...levels.map((l) => l[2])), H = levels[levels.length - 1][0] + (D.slab.crown ?? 0.03), z0 = D.end[0] + 0.05, z1 = D.end[1] - 0.05, y0 = D.sill ?? levels[0][0], flat = (v) => [[z0, v], [z1, v]];
  return pursuit({ solid: true, step: 0.6, stations: [z0, z0 + 0.25, (z0 + z1) / 2, z1 - 0.1, z1], backView: 'rear', screenView: 'front', ...D, skin: slabSkin(D.slab), form: { W: flat(D.wide ?? W), yb: flat(y0), cy: flat(H * 0.55), yc: flat(H), ...D.form }, cabin: { z: D.roof ?? [z0 + 0.3, 0, z1 - 0.2] } });
}
/** a plain block with its own six faces, on both sides of the car alike: x from the middle outwards, rise = how much higher it is for each metre further back. skip = faces nobody sees */
export function brick(k, [x0, x1], [y0, y1], [z0, z1], slot, { rise = 0, skip = '' } = {}) {
  const P = (x, y, z) => [x, y + rise * z, z], put = (a, b, c, d, n) => { const [A, B, C, E] = [a, b, c, d].map((p) => [...P(...p), ...n]); k.half.push([A, B, C, slot], [A, C, E, slot]); };
  if (!skip.includes('o')) put([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1], [1, 0, 0]); if (x0 > 0 && !skip.includes('i')) put([x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [x0, y0, z0], [-1, 0, 0]);
  if (!skip.includes('u')) put([x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [0, 1, 0]); if (!skip.includes('d')) put([x0, y0, z1], [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [0, -1, 0]);
  if (!skip.includes('f')) put([x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [x1, y0, z0], [0, 0, -1]); if (!skip.includes('b')) put([x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [x0, y0, z1], [0, 0, 1]);
}
/** a mudguard: part of a ring over a wheel, from angle a0 to a1 (0 = behind the wheel, PI = in front) */
export function guard(k, z, y, r, [x0, x1], [a0, a1], slot, thick = 0.02) {
  const N = k.mid ? 10 : 5, A = Array.from({ length: N + 1 }, (_, i) => a0 + ((a1 - a0) * i) / N), at = (a, q, x) => [x, y + sin(a) * q, z + cos(a) * q];
  k.half.push(...sheet(A.map((a) => [at(a, r + thick, x0), at(a, r + thick, x1)]), slot, [0, 1, 0]), ...sheet(A.map((a) => [at(a, r, x0), at(a, r, x1)]), k.RUBBER, [0, -1, 0]), ...sheet(A.map((a) => [at(a, r, x1), at(a, r + thick, x1)]), slot, [1, 0, 0]));
}
/** the second tyre of a pair, on the inside of the wheel you see */
export function twin(k, x, y, z, r, w) { k.m.mirrorX(() => k.m.cyl(x, y, z, r, r, w, k.RUBBER, 'x', k.mid ? 18 : 10)); }
/** an upright mirror in a dark shell, its glass set in behind, on an arm. x, y = from, to */
export function mirrors(k, { x, y, z, foot, d = 0.045, r = 0.013 }) {
  const { m, TRIM, METAL, mid } = k, X = (x[0] + x[1]) / 2, Y = (y[0] + y[1]) / 2, w = (x[1] - x[0]) / 2, h = (y[1] - y[0]) / 2;
  m.mirrorX(() => { m.surf((t, a) => { const s = t < 0.5 ? 0.72 : 1, e = 0.28, c = cos(a), q = sin(a), p = (v) => Math.sign(v) * Math.abs(v) ** e; return [X + w * s * p(c), Y + h * s * p(q), z - d + d * t]; }, [0, 0.5, 1], Array.from({ length: mid ? 17 : 9 }, (_, i) => (i / (mid ? 16 : 8)) * PI * 2), TRIM); m.box(X, Y, z - d + 0.004, w * 1.35, h * 1.35, 0.006, TRIM); m.box(X, Y, z - 0.008, w * 1.8, h * 1.86, 0.006, METAL); });
  k.rod([foot, [x[0] + 0.01, y[0] + (y[1] - y[0]) * 0.3, z - d * 0.5]], r, TRIM, 5, { tube: (...a) => m.mirrorX(() => m.tube(...a)) });
}
