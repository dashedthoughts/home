// Heads and hair, sculpted apart from the body so that every person can have their own.
//   MESHOPT=<folder with node_modules/meshoptimizer> node heads.mjs <name> [out.json]     name: head-courier | head-young | head-grown | head-old | hair-<cut>
// The face is a soft egg with real features on it, but its normals are those of the egg: light then makes one clean edge across it, as on a drawing.
import { writeFileSync } from 'node:fs';
import { ellipsoid, cone, loft, curve, frame, smin, smax, clamp, sm, mix, sub, len, norm, add, mulv, cross, dot } from './sdf.mjs';
import { buildParts, packMesh } from './pack.mjs';
import { B } from '../../../../../src/games/ito/render/rig.js';

const name = process.argv[2] || 'head-young', out = process.argv[3] || new URL(`../../../../../src/games/ito/render/${name}.json`, import.meta.url).pathname;
// jaw: how wide the angle of the jaw is; chin: how broad; cheek: fullness beside the mouth
// corner: how much of an angle the jaw has; brow, neck: 1 as sculpted. young says neither man nor woman
const TYPE = { young: { jaw: 1.03, chin: 1.1, cheek: 0 }, courier: { jaw: 1.09, chin: 1.28, cheek: 0, corner: 1, brow: 1.3, neck: 1.16 }, grown: { jaw: 1.13, chin: 1.42, cheek: 0.001, corner: 1.3, brow: 1.5, neck: 1.22 }, old: { jaw: 0.99, chin: 1.0, cheek: 0.004, neck: 0.92, brow: 0.8 } };
const headOf = (o) => {
  const j = o.jaw, c = o.chin, co = o.corner || 0, br = o.brow || 1, nk = o.neck || 1;
  const P = curve([[1.5475, 0.0125 * c, 0.013, 0.064], [1.553, 0.021 * c, 0.022, 0.0575], [1.564, 0.0345 * (c + j) * 0.5, 0.0385, 0.043], [1.58, 0.0475 * j, 0.054, 0.028], [1.6, 0.0575 * j, 0.0655, 0.0175], [1.625, 0.0638, 0.0752, 0.0105], [1.655, 0.0675, 0.0825, 0.0045], [1.69, 0.0708, 0.0885, -0.002], [1.73, 0.0675, 0.0855, -0.008]]);
  return (p) => {
    const m = [Math.abs(p[0]), p[1], p[2]];
    let d = loft(p, P, 1.549, 1.725, 2.08, 0.017); d = smin(d, ellipsoid(p, [0, 1.688, -0.008], [0.0745, 0.088, 0.0955]), 0.03); // skull
    d = smin(d, cone(m, [0.014 * c, 1.5615, 0.0575], [0.049 * j, 1.594, 0.0], 0.0118, 0.0135), 0.022); // the jaw bone, back to its angle under the ear
    if (co) d = smin(d, cone(m, [0.03, 1.5655, 0.034], [0.0505, 1.588, 0.0], 0.0105 + 0.001 * co, 0.0125 + 0.002 * co), 0.016); // a corner to it
    d = smin(d, cone(m, [0.046, 1.626, 0.05], [0.06, 1.636, 0.022], 0.0095, 0.008), 0.034); // cheekbone
    if (o.cheek) d = smin(d, ellipsoid(m, [0.036, 1.592, 0.046], [0.017, 0.02, 0.018]), 0.03) - o.cheek * Math.exp(-(((p[1] - 1.592) / 0.025) ** 2)) * 0.5;
    d = smin(d, cone(m, [0.004, 1.672, 0.0815], [0.046, 1.674, 0.063], 0.0055 * br, 0.0045 * br), 0.022); // brow
    d = smax(d, -ellipsoid(m, [0.0325, 1.65, 0.0995], [0.021, 0.0125, 0.0155]), 0.013); // sockets
    d = smin(d, cone(p, [0, 1.66, 0.0815], [0, 1.6225, 0.0935], 0.0036, 0.0046), 0.013); d = smin(d, ellipsoid(p, [0, 1.6195, 0.0945], [0.0068, 0.0052, 0.0072]), 0.008); // nose: bridge, small tip
    d = smin(d, ellipsoid(p, [0, 1.5945, 0.0818], [0.0145, 0.0034, 0.0052]), 0.006); d = smin(d, ellipsoid(p, [0, 1.5865, 0.0805], [0.0115, 0.0042, 0.0058]), 0.006); // lips
    d = smax(d, -ellipsoid(p, [0, 1.5905, 0.0925], [0.017, 0.0011, 0.0065]), 0.003); d = smax(d, -ellipsoid(p, [0, 1.5765, 0.096], [0.015, 0.005, 0.0115]), 0.01); // the line between, the dip under
    const e = frame([0.071, 1.64, -0.014], 0.14, -0.16, 0.07).inv(m); d = smin(d, smax(ellipsoid(e, [0, 0, 0], [0.0062, 0.0265, 0.0155]), -ellipsoid(e, [0.0068, 0.003, 0.003], [0.0045, 0.0165, 0.009]), 0.003), 0.006); // ear, laid flat
    d = smin(d, cone(p, [0, 1.45, -0.02], [0, 1.59, -0.024], 0.0395 * nk, 0.0335 * nk), 0.01); d = smin(d, cone([m[0], p[1], p[2]], [0.014, 1.462, 0.018], [0.036 * nk, 1.59, -0.034], 0.008, 0.007), 0.012); // neck
    return d;
  };
};
const egg = (p, n) => {
  const ax = Math.abs(p[0]), nose = sm(0.013, 0.006, ax) * sm(1.606, 1.614, p[1]) * sm(1.66, 1.645, p[1]) * sm(0.082, 0.088, p[2]), jawline = sm(1.548, 1.562, p[1]), side = sm(0.0, 0.03, p[2]), k = clamp(0.97 * jawline * mix(sm(-0.03, 0.02, p[2]), 1, side)) * (1 - 0.45 * nose) * (p[1] > 1.553 ? 1 : 0);
  const r = norm([p[0] * 1.02, (p[1] - 1.642) * 0.36, (p[2] + 0.012) * 0.92]); return [mix(n[0], r[0], k), mix(n[1], r[1], k), mix(n[2], r[2], k)];
};

// ---------- hair: a cap, and on it 25 to 40 broad blades from the crown, each drawn to a point ----------
const HE = [0, 1.692, -0.012], HR = [0.0815, 0.0985, 0.1005];
let locks = [], seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
// f: way round the head (0 = over the nose, plus = the person's left), y1: where the tip hangs, w: half width; f0: where it leaves the crown, sw: swept round, up: lift, kick: tip outward (minus: tucked in), wave
const lock = (f, y1, w, { sw = 0, up = 0.008, kick = 0, f0 = f * 0.55, th = 0.34, a0 = 0.16, wave = 0, blunt = 2.1 } = {}) => {
  const n = 14, P = [], E = (ph, el, r) => [HE[0] + Math.sin(ph) * Math.sin(el) * (HR[0] + r), HE[1] + Math.cos(el) * (HR[1] + r), HE[2] + Math.cos(ph) * Math.sin(el) * (HR[2] + r)], y0 = E(f0, a0, 0)[1], eq = HE[1] - 0.004;
  for (let i = 0; i <= n; i++) {
    const t = i / n, ph = mix(f0, f, sm(0, 0.5, t)) + sw * t * t + wave * Math.sin(t * 9 + f * 3) * t * 0.1, y = mix(y0, y1, Math.pow(t, 1.25)), r = up * Math.sin(Math.PI * Math.min(1, t * 1.05 + 0.1)) + 0.004 + 0.007 * sm(0.4, 1, t) * Math.max(0, Math.cos(f)) + kick * t * t * t + wave * 0.004 * Math.sin(t * 11 + f * 5) * t; let p;
    if (y > eq) { const el = Math.acos(clamp((y - HE[1]) / HR[1], -1, 1)); p = E(ph, el, r); p[1] = y + r * Math.cos(el); } else { p = E(ph, Math.PI / 2, r - (eq - y) * 0.13); p[1] = y; }
    P.push({ p, w: w * Math.pow(sm(-0.3, 0.32, t), 0.8) * Math.pow(1 - Math.pow(t, blunt), 0.9) + 0.0005, t });
  }
  for (let i = 0; i <= n; i++) { const a = P[Math.max(0, i - 1)].p, b = P[Math.min(n, i + 1)].p, T = norm(sub(b, a)), o = norm([P[i].p[0] - HE[0], (P[i].p[1] - HE[1]) * 0.6, P[i].p[2] - HE[2]]), N = norm(sub(o, mulv(T, dot(o, T)))); P[i].N = N; P[i].S = cross(T, N); P[i].h = Math.max(0.0022, P[i].w * th * (1 - 0.35 * P[i].t)); }
  let c0 = [0, 0, 0]; for (const q of P) c0 = add(c0, q.p); c0 = mulv(c0, 1 / P.length); let R0 = 0; for (const q of P) R0 = Math.max(R0, len(sub(q.p, c0)) + q.w); locks.push({ P, c0, R0 });
};
const row = (list, o = {}) => list.forEach(([f, y, w, q = {}]) => lock(f, y, w, { ...o, ...q }));
// n blades from way a to way b round the back, ends at y (y2 behind), a little uneven
const ring = (n, a, b, y, y2, w, o = {}) => { for (let i = 0; i < n; i++) { const f = mix(a, b, (i + 0.5) / n), k = 0.5 - 0.5 * Math.cos(f), v = (rnd() - 0.5) * 2; lock(f + v * 0.05, mix(y, y2, k * k) + v * 0.006, w * (1 + (rnd() - 0.5) * 0.25), { ...o, sw: (o.sw || 0) + (i % 2 ? 0.1 : -0.1) + v * 0.05, up: (o.up ?? 0.008) + (i % 2) * 0.003 }); } };
const T = Math.PI * 2, knots = [];
const CUT = {
  // the courier: parted on the left, the front thrown across the brow, clear of the eyes; over the tops of the ears; short at the neck
  courier: { nape: 1.584, line: 1.702, make() {
    ring(8, 1.62, T - 1.62, 1.612, 1.572, 0.04, { up: 0.003, blunt: 3 }); ring(7, 1.3, T - 1.3, 1.65, 1.608, 0.042, { up: 0.012, kick: 0.007, blunt: 2.6 }); ring(6, 1.45, T - 1.45, 1.69, 1.668, 0.038, { up: 0.02, kick: 0.014, blunt: 2.4 });
    row([[1.34, 1.618, 0.023], [-1.36, 1.614, 0.023]], { up: 0.006 });
    row([[-1.16, 1.63, 0.024, { f0: -0.1 }], [-0.84, 1.644, 0.025, { f0: 0.06 }], [-0.52, 1.655, 0.025, { f0: 0.18 }], [-0.2, 1.664, 0.023, { f0: 0.28 }], [0.1, 1.68, 0.017, { f0: 0.36, sw: -0.14 }]], { up: 0.022, sw: -0.2, kick: 0.006 });
    row([[0.7, 1.68, 0.021, { f0: 0.48 }], [0.95, 1.655, 0.024, { f0: 0.58 }], [1.2, 1.63, 0.023, { f0: 0.7 }]], { up: 0.02, sw: 0.18, kick: 0.012 });
    row([[2.7, 1.728, 0.02, { f0: 1.6 }], [3.7, 1.722, 0.02, { f0: 4.4 }]], { up: 0.024, kick: 0.03 }); } }, // two that will not lie down
  // the student: straight, past the jaw, a light fringe
  long: { nape: 1.55, line: 1.7, make() {
    ring(9, 1.45, T - 1.45, 1.515, 1.5, 0.038, { up: 0.012, kick: 0.012, blunt: 4 }); ring(7, 1.6, T - 1.6, 1.6, 1.58, 0.042, { up: 0.017, kick: 0.006 }); row([[1.2, 1.535, 0.021], [-1.22, 1.532, 0.021]], { up: 0.013, kick: 0.01, blunt: 3.4 });
    row([[-0.98, 1.6, 0.02, { f0: 0 }], [-0.68, 1.665, 0.023, { f0: 0.1 }], [-0.4, 1.668, 0.023, { f0: 0.12 }], [-0.12, 1.67, 0.022, { f0: 0.12 }], [0.16, 1.669, 0.022, { f0: 0.16 }], [0.44, 1.668, 0.023, { f0: 0.2 }], [0.7, 1.664, 0.023, { f0: 0.26 }], [0.98, 1.602, 0.02, { f0: 0.34 }]], { up: 0.015, blunt: 3.2 }); } },
  // the keeper: parted in the middle, tucked behind the ears, a low knot
  knot: { nape: 1.592, line: 1.712, make() {
    ring(8, 1.5, T - 1.5, 1.628, 1.618, 0.034, { up: 0.006, kick: -0.004 }); row([[1.05, 1.655, 0.03, { f0: 0.1, sw: 0.5 }], [-1.05, 1.655, 0.03, { f0: -0.02, sw: -0.5 }], [0.72, 1.672, 0.025, { f0: 0.1, sw: 0.42 }], [-0.72, 1.672, 0.025, { f0: -0.02, sw: -0.42 }], [0.4, 1.694, 0.02, { f0: 0.08, sw: 0.4 }], [-0.4, 1.694, 0.02, { f0: 0, sw: -0.4 }]], { up: 0.013 });
    row([[1.14, 1.585, 0.0135, { f0: 0.4 }], [-1.14, 1.58, 0.0135, { f0: -0.3 }]], { up: 0.012 }); knots.push([[0, 1.625, -0.12], [0.036, 0.032, 0.03]]); } },
  // the night guard: cut close
  crop: { nape: 1.594, line: 1.706, make() { ring(9, 1.45, T - 1.45, 1.628, 1.592, 0.03, { up: 0.003 }); ring(6, 1.5, T - 1.5, 1.67, 1.65, 0.036, { up: 0.007 }); row([[-0.9, 1.672, 0.023], [-0.55, 1.684, 0.022], [-0.2, 1.69, 0.021], [0.15, 1.69, 0.021], [0.5, 1.686, 0.022], [0.86, 1.674, 0.023]], { up: 0.008, sw: -0.16, kick: 0.006 }); row([[1.36, 1.622, 0.016], [-1.36, 1.622, 0.016]], { up: 0.004 }); } },
  // the driver: combed back over the ears, neat at the neck
  comb: { nape: 1.588, line: 1.712, make() { ring(9, 1.45, T - 1.45, 1.616, 1.584, 0.032, { up: 0.004 }); row([[1.0, 1.664, 0.03, { sw: 0.5 }], [-1.0, 1.664, 0.03, { sw: -0.5 }], [0.6, 1.69, 0.026, { sw: 0.5 }], [-0.6, 1.69, 0.026, { sw: -0.6 }]], { up: 0.009, f0: 0.3 }); row([[1.36, 1.606, 0.017], [-1.36, 1.606, 0.017]], { up: 0.004 }); } },
  // the writer: too long, waved, pushed behind the ears
  wave: { nape: 1.56, line: 1.708, make() {
    ring(9, 1.55, T - 1.55, 1.555, 1.528, 0.035, { up: 0.009, kick: 0.018, wave: 1 }); ring(7, 1.5, T - 1.5, 1.62, 1.59, 0.04, { up: 0.017, kick: 0.012, wave: 1 });
    row([[-1.12, 1.6, 0.026, { f0: -0.1 }], [-0.86, 1.634, 0.026, { f0: 0 }], [-0.56, 1.664, 0.024, { f0: 0.08 }], [0.52, 1.672, 0.023, { f0: 0.2 }], [0.84, 1.636, 0.026, { f0: 0.24 }], [1.12, 1.602, 0.026, { f0: 0.3 }]], { up: 0.021, wave: 1, kick: 0.008 }); } },
  // Hana: swept up off the face to one side, a full knot high at the back
  swept: { nape: 1.592, line: 1.71, make() {
    ring(9, 1.35, T - 1.35, 1.655, 1.635, 0.034, { up: 0.009, kick: -0.004 }); row([[-1.0, 1.652, 0.028, { sw: -0.3 }], [-0.7, 1.668, 0.027, { sw: -0.34 }], [-0.36, 1.684, 0.024, { sw: -0.36 }], [0.74, 1.682, 0.025, { sw: 0.34 }], [1.02, 1.656, 0.027, { sw: 0.3 }]], { up: 0.021, f0: 0.4 });
    row([[-1.2, 1.592, 0.0125, { f0: -0.3 }]], { up: 0.012 }); knots.push([[0.012, 1.802, -0.066], [0.046, 0.038, 0.042]]); } },
  // the gardener: white, parted in the middle, soft waves drawn back to a round knot
  white: { nape: 1.592, line: 1.714, make() {
    ring(9, 1.35, T - 1.35, 1.642, 1.62, 0.035, { up: 0.008, kick: -0.002 }); for (const s of [-1, 1]) row([[s * 1.08, 1.64, 0.028, { sw: s * 0.34 }], [s * 0.8, 1.656, 0.026, { sw: s * 0.34 }], [s * 0.5, 1.676, 0.023, { sw: s * 0.34 }]], { up: 0.019, f0: 0.02, wave: 0.7 }); knots.push([[0, 1.79, -0.08], [0.043, 0.038, 0.039]]); } },
};
const lockAt = (p, L) => { // distance to a flat blade with a ridge along it, and where along it
  let best = 1, bt = 0; const P = L.P;
  for (let i = 0; i < P.length - 1; i++) {
    const A = P[i], C = P[i + 1], ab = sub(C.p, A.p), k = clamp(dot(sub(p, A.p), ab) / dot(ab, ab)), q = [p[0] - A.p[0] - ab[0] * k, p[1] - A.p[1] - ab[1] * k, p[2] - A.p[2] - ab[2] * k];
    if (dot(q, q) > 0.0064) continue; const u = dot(q, A.S) * (1 - k) + dot(q, C.S) * k, v = dot(q, A.N) * (1 - k) + dot(q, C.N) * k, w = mix(A.w, C.w, k), h = mix(A.h, C.h, k), rest = Math.max(0, dot(q, q) - u * u - v * v), x = u / w, bow = v + x * x * h * 1.5;
    const k0 = Math.hypot(x, bow / h, Math.sqrt(rest) / h), k1 = Math.hypot(x / w, bow / (h * h), Math.sqrt(rest) / (h * h)), d = k1 < 1e-6 ? -h : (k0 * (k0 - 1)) / k1; if (d < best) { best = d; bt = mix(A.t, C.t, k); }
  }
  return [best, bt];
};

let part;
if (name.startsWith('head-')) {
  const f = headOf(TYPE[name.slice(5)]);
  part = { name, region: 0, f, keep: (p) => p[1] > 1.452 && !(p[1] > 1.735 && p[2] < 0.06) && !(p[1] > 1.68 && p[2] < 0.0), lo: [-0.095, 1.44, -0.115], hi: [0.095, 1.79, 0.115], h: 0.0034, tris: name === 'head-courier' ? 5200 : 3800, err: 0.01, eps: 0.004, nor: egg, ao: false, skin: (p) => { const a = sm(1.5, 1.565, p[1] - Math.max(0, 0.02 - p[2]) * 0.2); return [[B.neck, 1 - a], [B.head, a]]; } };
} else {
  const c = CUT[name.slice(5)], hf = headOf(TYPE.grown); c.make();
  const cap = (p) => { let d = ellipsoid(p, HE, HR); d = smax(d, -ellipsoid(p, [0, c.line - 0.088, 0.108], [0.07, 0.088, 0.088]), 0.01); d = smin(d, ellipsoid(p, [0, 1.757, -0.018], [0.058, 0.049, 0.062]), 0.02); return smax(d, (p[2] < 0 ? mix(1.632, c.nape, sm(0, -0.09, p[2])) : 1.632 + p[2] * 0.3) - p[1], 0.014); };
  const f = (p) => { let d = cap(p); for (const L of locks) { const q = len(sub(p, L.c0)) - L.R0; if (q > 0.03) { d = Math.min(d, Math.max(q, 0.02)); continue; } d = smin(d, lockAt(p, L)[0], 0.0008); }
    for (const [k, r] of knots) { const q = sub(p, k), a = Math.atan2(q[1], q[0]), rr = Math.hypot(q[0], q[1]); d = smin(d, ellipsoid(p, k, r) + 0.0016 * Math.pow(1 - Math.abs(Math.sin(a * 1.5 + rr * 90)), 4), 0.006); } return d; };
  const at = (p) => { let b = 0, bd = 1e9; for (const L of locks) { if (len(sub(p, L.c0)) - L.R0 > 0.03) continue; const [d, t] = lockAt(p, L); if (d < bd) { bd = d; b = t; } } return b; };
  const nor = (p, n) => { if (knots.some(([k, r]) => ellipsoid(p, k, r) < 0.004)) return n; const o = norm([(p[0] - HE[0]) / HR[0], p[1] > HE[1] ? (p[1] - HE[1]) / HR[1] : 0, (p[2] - HE[2]) / HR[2]]), k = 0.62; return [mix(n[0], o[0], k), mix(n[1], o[1], k), mix(n[2], o[2], k)]; };
  const occ = (p) => Math.min(f(p), hf(p));
  part = { name, region: 1, f, occ, keep: (p) => hf(p) > -0.01, lo: [-0.15, 1.48, -0.175], hi: [0.15, 1.85, 0.135], h: 0.0029, tris: name === 'hair-courier' ? 6000 : ['hair-crop', 'hair-comb'].includes(name) ? 2200 : 3400, err: 0.012, eps: 0.0022, nor, skin: () => [[B.head, 1]], loose: (p) => { const t = at(p); return clamp(t * t * (0.25 + 0.75 * clamp((1.76 - p[1]) / 0.22)) * (p[2] > 0.05 ? 0.5 : 0.9)); } };
}
const m = packMesh(buildParts([part], part.occ)); writeFileSync(out, JSON.stringify(m)); console.log(`${m.n} verts, ${JSON.stringify(m).length >> 10} KB -> ${out}`);
