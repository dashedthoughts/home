// The courier, sculpted: 1.76 m, seven and a half heads. Lean, a cropped work jacket that has been worn for years, slim trousers with
// knees in them, high shoes, half gloves, a scarf wound twice, a flat parcel on a sling.
//   MESHOPT=<folder with node_modules/meshoptimizer> node courier.mjs [out.json]
import { writeFileSync } from 'node:fs';
import { ellipsoid, cone, box, loft, curve, frame, smin, smax, clamp, sm, mix, sub, len, norm, add, mulv, cross, dot } from './sdf.mjs';
import { buildParts, packMesh } from './pack.mjs';
import { B, BIND, UA, LA, UL, LL } from '../../../../../src/games/ito/render/rig.js';

const R = { skin: 0, hair: 1, jacket: 2, pants: 3, shoe: 4, sole: 5, parcel: 6, string: 7, glove: 8, sleeveL: 9, sleeveR: 10, legL: 11, rib: 12, strap: 13, tag: 15 };
const FR = {}; for (const k in BIND) FR[k] = frame(BIND[k].o, BIND[k].r[0], BIND[k].r[1], BIND[k].r[2]);
const at = (k, x, y, z) => FR[k].fwd([x, y, z]);
const crease = (x, p = 3) => Math.pow(1 - Math.abs(Math.sin(x)), p); // a sharp valley every pi

// ---------- torso ----------
const torso = curve([[0.93, 0.142, 0.108, 0.0], [0.965, 0.146, 0.11, 0.002], [1.0, 0.162, 0.122, 0.004], [1.07, 0.158, 0.12, 0.004], [1.16, 0.158, 0.117, 0.004], [1.25, 0.168, 0.121, 0.002], [1.32, 0.172, 0.122, -0.004], [1.375, 0.158, 0.113, -0.01], [1.42, 0.126, 0.096, -0.016], [1.465, 0.086, 0.08, -0.014], [1.495, 0.075, 0.073, -0.012], [1.52, 0.07, 0.068, -0.008]]);
const torsoF = (p) => {
  const x = p[0], y = p[1], z = p[2], a = Math.atan2(x, z + 0.0001), side = Math.abs(x) / 0.16;
  let d = loft(p, torso, 0.938, 1.51, 2.35, 0.012);
  // gather over the hem, drag lines from the shoulders to the opposite hip, a pinch at the waist
  const back = z < 0 ? 1 : 0;
  d += 0.011 * sm(1.13, 1.02, y) * sm(0.965, 0.985, y) * crease(a * 6.0 + y * 16 + Math.sin(y * 31 + a * 2) * 0.7, 2);
  d += 0.012 * sm(1.0, 1.08, y) * sm(1.4, 1.26, y) * crease(y * 21 + (x > 0 ? x : -x) * 17 * (back ? 1 : -0.8) + Math.sin(a * 3) * 0.5, 4) * (0.35 + 0.65 * clamp(side));
  d += 0.009 * sm(1.42, 1.36, y) * sm(1.24, 1.32, y) * crease(x * 34 + y * 9, 4) * clamp(side * 1.2 - 0.3);
  return d;
};
// ---------- sleeves ----------
const sleeveP = curve([[-0.03, 0.062, 0.066, 0], [0.03, 0.063, 0.066, 0], [0.1, 0.057, 0.059, 0], [0.19, 0.053, 0.055, 0], [UA - 0.02, 0.05, 0.053, -0.003], [UA + 0.03, 0.05, 0.052, -0.002], [UA + 0.1, 0.05, 0.05, 0], [UA + 0.17, 0.049, 0.048, 0], [UA + 0.205, 0.043, 0.042, 0], [UA + 0.225, 0.031, 0.031, 0]]);
const sleeveF = (p, s) => {
  const q = FR[s > 0 ? 'uaL' : 'uaR'].inv(p), t = -q[1], a = Math.atan2(q[0] * s, q[2]);
  let d = loft([q[0], t, q[2]], sleeveP, -0.03, UA + 0.222, 2.1, 0.02);
  const el = Math.exp(-Math.pow((t - UA) / 0.06, 2)), inn = 0.5 + 0.5 * Math.cos(a); // inside of the elbow is the front
  d += 0.012 * el * inn * crease(t * 62 + Math.cos(a) * 1.4, 2) + 0.007 * el * (1 - inn) * crease(t * 40 + a, 3);
  d += 0.0095 * sm(UA + 0.1, UA + 0.18, t) * sm(UA + 0.222, UA + 0.2, t) * crease(t * 78 + Math.sin(a * 2 + 0.6) * 1.2, 2); // stacked over the cuff
  d += 0.01 * sm(0.24, 0.12, t) * sm(-0.02, 0.05, t) * crease(t * 30 + a * 1.7 + 0.8, 4);
  return d;
};
const jacketF = (p) => {
  let d = torsoF(p); const l = sleeveF(p, 1), r = sleeveF(p, -1); d = smin(d, l, 0.055); d = smin(d, r, 0.055);
  // the yoke seam across the shoulders and the zip down the front, pressed in
  const y = 1.352 - Math.abs(p[0]) * 0.12; if (Math.abs(p[0]) < 0.2) d += 0.003 * Math.exp(-Math.pow((p[1] - y) / 0.0045, 2));
  if (p[2] > 0) d += 0.0035 * Math.exp(-Math.pow(p[0] / 0.005, 2));
  return d;
};
const armSide = (p, s) => { const q = FR[s > 0 ? 'uaL' : 'uaR'].inv(p); return q[1] - 0.012 + 0.32 * (q[0] * -s) * 0.4; }; // <0 out along the arm
const ribP = curve([[0.925, 0.139, 0.106, 0.0], [0.945, 0.143, 0.108, 0.001], [0.985, 0.147, 0.111, 0.002]]);
const ribF = (p) => { const a = Math.atan2(p[0], p[2]); return loft(p, ribP, 0.922, 0.982, 2.35, 0.008) + 0.0016 * (0.5 + 0.5 * Math.cos(a * 46)); };
const cuffF = (p, s) => { const q = FR[s > 0 ? 'laL' : 'laR'].inv(p), a = Math.atan2(q[0], q[2]); return smax(Math.hypot(q[0], q[2]) - 0.0335, Math.abs(q[1] + 0.236) - 0.021, 0.008) + 0.0014 * (0.5 + 0.5 * Math.cos(a * 18)); };

// ---------- trousers ----------
const hipP = curve([[0.8, 0.12, 0.1, -0.004], [0.86, 0.145, 0.113, -0.008], [0.92, 0.15, 0.116, -0.008], [0.96, 0.138, 0.105, -0.002], [0.99, 0.13, 0.1, 0]]);
const legP = curve([[-0.02, 0.083, 0.1, -0.004], [0.06, 0.081, 0.095, -0.002], [0.17, 0.071, 0.08, 0.003], [0.3, 0.062, 0.067, 0.005], [UL - 0.02, 0.055, 0.06, 0.004], [UL + 0.05, 0.053, 0.059, -0.004], [UL + 0.13, 0.055, 0.063, -0.012], [UL + 0.24, 0.049, 0.054, -0.009], [UL + 0.33, 0.046, 0.05, -0.004], [UL + 0.375, 0.047, 0.051, -0.002]]);
const legF = (p, s) => {
  const q = FR[s > 0 ? 'ulL' : 'ulR'].inv(p), t = -q[1], a = Math.atan2(q[0] * s, q[2]), back = 0.5 - 0.5 * Math.cos(a);
  let d = loft([q[0], t, q[2]], legP, -0.02, UL + 0.372, 2.15, 0.01);
  const kn = Math.exp(-Math.pow((t - UL) / 0.065, 2));
  d += 0.011 * kn * back * crease(t * 55 + Math.sin(a) * 1.2, 2) + 0.006 * kn * (1 - back) * crease(t * 34 + Math.abs(a) * 1.6, 3);
  d += 0.011 * sm(UL + 0.22, UL + 0.33, t) * crease(t * 74 + Math.sin(a * 2 + s) * 1.1, 2); // the stack above the shoe
  d += 0.01 * sm(0.2, 0.03, t) * (0.4 + 0.6 * (1 - back)) * crease(t * 26 - Math.abs(q[0] * s + 0.08) * 42, 3); // from the fork outward
  d += 0.008 * sm(0.12, 0.2, t) * sm(UL - 0.04, UL - 0.12, t) * crease(t * 17 + a * 1.4, 5);
  d += 0.003 * Math.exp(-Math.pow((q[0] * s - 0.052) / 0.005, 2)) * (q[2] < 0.03 && q[2] > -0.03 ? 1 : 0); // side seam
  // a flat pocket on the thigh
  const pk = box([q[0] * s, t, q[2]], [0.063, 0.245, 0.002], [0.016, 0.072, 0.048], 0.01); d = smin(d, pk, 0.008);
  const fl = box([q[0] * s, t, q[2]], [0.066, 0.187, 0.002], [0.017, 0.019, 0.051], 0.008); d = smin(d, fl, 0.003);
  return d;
};
const pantsF = (p) => smin(smin(loft(p, hipP, 0.82, 0.985, 2.3, 0.02), legF(p, 1), 0.03), legF(p, -1), 0.03);

// ---------- shoes ----------
const footQ = (p, s) => FR[s > 0 ? 'ftL' : 'ftR'].inv(p);
const lastP = curve([[-0.075, 0.018, 0.03], [-0.06, 0.031, 0.04], [-0.02, 0.034, 0.05], [0.04, 0.037, 0.046], [0.1, 0.0455, 0.037], [0.14, 0.044, 0.031], [0.17, 0.034, 0.025], [0.188, 0.018, 0.018]]);
const shoeF = (p, s) => {
  const q = footQ(p, s), z = q[2], w = lastP(clamp(z, -0.075, 0.188)), cx = -s * 0.006 * sm(0.02, 0.14, z), y0 = -0.058;
  const x = Math.abs(q[0] - cx) / w[0], yy = (q[1] - y0) / (w[1] * 1.15), k = Math.pow(Math.pow(x, 2.6) + Math.pow(Math.max(0, yy), 2.2), 1 / 2.3);
  let d = Math.max((k - 1) * Math.min(w[0], w[1]) * 0.9, Math.max(-0.075 - z, z - 0.188), y0 - q[1]);
  const sh = smax(Math.hypot(q[0] * 1.06, q[2] + 0.014 - (q[1] + 0.03) * -0.1) - 0.0445, Math.max(q[1] - 0.052, -0.05 - q[1]), 0.012);
  d = smin(d, sh, 0.03);
  if (z > 0.015) d += 0.0025 * crease((z - 0.03) * 95, 2) * sm(0.02, 0.0, Math.abs(q[0])) * sm(0.115, 0.09, z); // lacing
  d += 0.002 * crease((z - 0.095) * 120, 3) * sm(0.1, 0.112, z) * sm(0.135, 0.122, z); // where the ball bends
  return d;
};
const soleF = (p, s) => {
  const q = footQ(p, s), z = q[2], w = lastP(clamp(z, -0.075, 0.188)), cx = -s * 0.006 * sm(0.02, 0.14, z), rise = 0.012 * sm(0.13, 0.19, z);
  const ex = 0.005, zz = z < 0.05 ? (z + 0.08) : (0.194 - z), side = Math.abs(q[0] - cx) - (w[0] + ex) * (zz < 0.02 ? Math.sqrt(clamp(zz / 0.02)) * 0.35 + 0.65 : 1);
  return smax(smax(side, -zz, 0.012), Math.max(q[1] + 0.05, -0.085 + rise - q[1]), 0.005) + 0.0015 * (Math.abs(q[1] + 0.066 - rise) < 0.002 ? 1 : 0);
};

// ---------- hands: half gloves, bare fingers ----------
const HK = [[-0.024, 0.078, 0.0], [-0.008, 0.084, 0.002], [0.008, 0.08, 0.0], [0.023, 0.068, -0.003]]; // z across the palm (minus = little finger), length
const fingerF = (q, s, from = 0) => {
  let d = 1;
  for (const [z, L, dx] of HK) { const a = [s * (-0.002 + dx), -0.086, z], b = [s * -0.011, -0.086 - L * 0.44, z * 0.98], c = [s * -0.03, -0.086 - L * 0.78, z * 0.94], e = [s * -0.047, -0.086 - L * 0.95, z * 0.9]; if (!from) d = Math.min(d, cone(q, a, b, 0.0088, 0.0082)); d = Math.min(d, smin(cone(q, b, c, 0.0084, 0.0077), cone(q, c, e, 0.0077, 0.0062), 0.004)); }
  return d;
};
const thumbF = (q, s) => smin(cone(q, [s * -0.004, -0.03, 0.026], [s * -0.013, -0.064, 0.045], 0.0135, 0.0105), cone(q, [s * -0.013, -0.064, 0.045], [s * -0.022, -0.094, 0.046], 0.0095, 0.0074), 0.006);
const palmF = (q, s) => smin(smax(box(q, [s * -0.002, -0.047, 0], [0.0125, 0.045, 0.033], 0.012), -(cone(q, [s * -0.03, -0.05, 0], [s * -0.03, -0.07, 0], 0.018, 0.018)), 0.01), cone(q, [0, 0.012, 0], [0, -0.012, 0], 0.024, 0.0225), 0.02);
const hq = (p, s) => FR[s > 0 ? 'haL' : 'haR'].inv(p);
const gloveF = (p, s) => { const q = hq(p, s); let d = smin(palmF(q, s), cone(q, [s * -0.004, -0.03, 0.026], [s * -0.011, -0.056, 0.041], 0.0145, 0.0125), 0.014); for (const [z, , dx] of HK) d = smin(d, cone(q, [s * dx, -0.08, z], [s * -0.004, -0.106, z], 0.0105, 0.0102), 0.004); return smax(d, q[1] - 0.012, 0.004); };
const fingF = (p, s) => { const q = hq(p, s); return Math.min(fingerF(q, s), thumbF(q, s)); };

// ---------- head ----------
const HC = [0, 1.682, -0.008];
// Without HAIR: the courier. HAIR=up|short bakes a head of hair for the grown-ups met on the way into hair-<name>.json, HAIR=head the head they share into head.json,
// HAIR=kid the kid's head and hair as they were first drawn (kid.json itself was cut out of the earlier courier.json, so that not a point of it moved)
const STYLE = process.env.HAIR || 'courier', FINE = !['courier', 'kid'].includes(STYLE), CLEAN = STYLE !== 'kid';
const faceP = curve(FINE ? [[1.545, 0.0085, 0.014, 0.063], [1.553, 0.0185, 0.025, 0.054], [1.568, 0.033, 0.04, 0.041], [1.588, 0.0465, 0.055, 0.028], [1.608, 0.0562, 0.066, 0.019], [1.63, 0.0625, 0.076, 0.012], [1.665, 0.0685, 0.085, 0.003], [1.7, 0.072, 0.09, -0.004], [1.74, 0.066, 0.083, -0.01]] : [[1.545, 0.0085, 0.014, 0.063], [1.553, 0.0185, 0.025, 0.054], [1.568, 0.0315, 0.04, 0.041], [1.588, 0.0445, 0.055, 0.028], [1.608, 0.0545, 0.066, 0.019], [1.63, 0.0615, 0.076, 0.012], [1.665, 0.0685, 0.085, 0.003], [1.7, 0.072, 0.09, -0.004], [1.74, 0.066, 0.083, -0.01]]);
const headF = (p) => {
  let d = loft(p, faceP, 1.546, 1.735, 2.1, 0.016); d = smin(d, ellipsoid(p, HC, [0.0755, 0.083, 0.094]), 0.03);
  const m = [Math.abs(p[0]), p[1], p[2]];
  d = smax(d, -ellipsoid(m, [0.031, 1.648, 0.098], [0.021, 0.0125, 0.0135]), 0.014); // under the brow
  if (FINE) d = smin(d, cone(p, [0, 1.652, 0.083], [0, 1.6215, 0.0965], 0.004, 0.0058), 0.012); else d = smin(d, cone(p, [0, 1.652, 0.083], [0, 1.622, 0.0985], 0.0045, 0.0072), 0.012); // the nose, one clean wedge
  d = smin(d, ellipsoid(p, [0, 1.5925, 0.0845], [0.0135, 0.0055, 0.006]), 0.008);
  if (FINE) d = smin(d, cone(m, [0.045, 1.628, 0.052], [0.056, 1.64, 0.03], 0.01, 0.01), 0.03); else d = smin(d, cone(m, [0.045, 1.628, 0.052], [0.056, 1.64, 0.03], 0.012, 0.012), 0.02); // cheekbone
  if (FINE) { const e = frame([0.0745, 1.643, -0.012], 0.12, -0.35, 0.12).inv(m); d = smin(d, smax(ellipsoid(e, [0, 0, 0], [0.0085, 0.027, 0.016]), -ellipsoid(e, [0.01, 0.003, 0.003], [0.0055, 0.016, 0.009]), 0.004), 0.007); } else { const e = frame([0.0755, 1.64, -0.01], 0.12, -0.35, 0.12).inv(m); d = smin(d, smax(ellipsoid(e, [0, 0, 0], [0.0095, 0.031, 0.0185]), -ellipsoid(e, [0.01, 0.003, 0.003], [0.006, 0.018, 0.01]), 0.004), 0.007); }
  d = smin(d, cone(p, [0, 1.47, -0.022], [0, 1.585, -0.026], 0.043, 0.0325), 0.01);
  const nk = cone([m[0], p[1], p[2]], [0.016, 1.47, 0.022], [0.038, 1.592, -0.038], 0.009, 0.008); d = smin(d, nk, 0.01);
  return d;
};

// ---------- hair: a cap, then flat locks laid from the crown like brush strokes, each cut to a point ----------
const HE = [0, 1.69, -0.012], HR = [0.0825, 0.089, 0.1], locks = [];
// f: which way round the head (0 = over the nose, plus = the courier's left), y1: where the tip hangs, sw: how far it is swept round, up: lift off the head, w: half width, kick: tip outward
const lock = (f, y1, w, { sw = 0, up = 0.006, kick = 0.0, f0 = f * 0.55, th = 0.3, a0 = 0.2 } = {}) => {
  const n = 11, P = [], E = (ph, el, r) => [HE[0] + Math.sin(ph) * Math.sin(el) * (HR[0] + r), HE[1] + Math.cos(el) * (HR[1] + r), HE[2] + Math.cos(ph) * Math.sin(el) * (HR[2] + r)];
  const y0 = E(f0, a0, 0)[1], eq = HE[1] - 0.004;
  for (let i = 0; i <= n; i++) {
    const t = i / n, ph = mix(f0, f, sm(0, 0.42, t)) + sw * t * t, y = mix(y0, y1, Math.pow(t, 1.18)), r = up * Math.sin(Math.PI * Math.min(1, t * 1.15 + 0.12)) + 0.005 + kick * t * t * t; let p;
    if (y > eq) { const el = Math.acos(clamp((y - HE[1]) / (HR[1]), -1, 1)); p = E(ph, el, r); p[1] = y + r * Math.cos(el); } else { const d = (eq - y); p = E(ph, Math.PI / 2, r - d * 0.1); p[1] = y; }
    P.push({ p, w: w * Math.pow(sm(-0.25, 0.3, t), 0.8) * (CLEAN ? Math.pow(1 - Math.pow(t, 2.6), 0.9) + 0.0004 : Math.pow(1 - Math.pow(t, 1.9), 0.95) + 0.0016), t });
  }
  for (let i = 0; i <= n; i++) { const a = P[Math.max(0, i - 1)].p, b = P[Math.min(n, i + 1)].p, T = norm(sub(b, a)), o = norm([(P[i].p[0] - HE[0]), (P[i].p[1] - HE[1]) * 0.6, (P[i].p[2] - HE[2])]), N = norm(sub(o, mulv(T, dot(o, T)))); P[i].N = N; P[i].S = cross(T, N); P[i].h = Math.max(0.0024, P[i].w * th); }
  let c0 = [0, 0, 0]; for (const q of P) c0 = add(c0, q.p); c0 = mulv(c0, 1 / P.length); let R0 = 0; for (const q of P) R0 = Math.max(R0, len(sub(q.p, c0)) + q.w); locks.push({ P, c0, R0, g: locks.length * 1.7 });
};
const each = (rows, o = {}) => rows.forEach(([f, y, w, q = {}]) => lock(f, y, w, { th: 0.2, ...o, ...q }));
if (!CLEAN) {
  // the nape, short and close
  [[2.55, 1.552, 0.03], [3.0, 1.54, 0.031], [3.45, 1.546, 0.031], [3.9, 1.556, 0.028], [2.1, 1.575, 0.026], [4.3, 1.578, 0.025]].forEach(([f, y, w], i) => lock(f, y, w, { sw: (i % 2 ? 0.12 : -0.14), up: 0.004, kick: 0.014 + (i % 3) * 0.006 }));
  [[2.3, 1.615, 0.034], [2.85, 1.6, 0.036], [3.4, 1.606, 0.036], [3.95, 1.618, 0.033]].forEach(([f, y, w], i) => lock(f, y, w, { sw: i % 2 ? -0.24 : 0.2, up: 0.014, kick: 0.024 }));
  // the sides: one pointed lock before each ear, one over it
  lock(1.8, 1.608, 0.026, { up: 0.009, kick: 0.022, sw: 0.16 }); lock(-1.8, 1.612, 0.026, { up: 0.009, kick: 0.024, sw: -0.16 });
  lock(1.34, 1.598, 0.0175, { up: 0.01, kick: 0.003, sw: -0.04 }); lock(-1.36, 1.592, 0.0175, { up: 0.01, kick: 0.003, sw: 0.04 });
  // the fringe: five big pointed locks out of one parting over the left eye, with forehead showing between them
  const part = 0.42;
  lock(-1.02, 1.634, 0.026, { f0: -0.05, up: 0.02, sw: -0.08, kick: 0.012 }); lock(-0.52, 1.64, 0.0245, { f0: 0.16, up: 0.023, sw: -0.16, kick: 0.006 }); lock(-0.02, 1.652, 0.021, { f0: 0.3, up: 0.021, sw: -0.2, kick: 0.004 });
  lock(0.66, 1.668, 0.02, { f0: part, up: 0.022, sw: 0.16, kick: 0.008 }); lock(1.02, 1.63, 0.024, { f0: part + 0.1, up: 0.019, sw: 0.1, kick: 0.012 });
  // over the crown, lifted and pointed: the outline is a row of strokes, never a ball
  lock(-1.3, 1.672, 0.03, { f0: -0.3, up: 0.028, kick: 0.026, sw: -0.3 }); lock(1.35, 1.676, 0.029, { f0: 0.7, up: 0.026, kick: 0.026, sw: 0.28 }); lock(-2.0, 1.658, 0.031, { up: 0.028, kick: 0.034, sw: -0.26 }); lock(2.0, 1.655, 0.031, { up: 0.028, kick: 0.034, sw: 0.28 });
  lock(3.1, 1.682, 0.036, { f0: 2.6, up: 0.032, kick: 0.032, sw: 0.28 }); lock(2.5, 1.71, 0.026, { f0: 1.5, up: 0.036, kick: 0.034, sw: 0.24 }); lock(3.85, 1.7, 0.028, { f0: 3.4, up: 0.034, kick: 0.036, sw: -0.28 });
  // a few strands the wind has got hold of
  lock(2.6, 1.735, 0.0095, { f0: 1.2, up: 0.022, kick: 0.075, sw: 0.3, th: 0.5 }); lock(-2.4, 1.725, 0.009, { f0: -1.0, up: 0.022, kick: 0.07, sw: -0.3, th: 0.5 }); lock(1.8, 1.7, 0.0085, { f0: 0.9, up: 0.02, kick: 0.062, sw: 0.34, th: 0.5 }); lock(-0.28, 1.63, 0.006, { f0: 0.3, up: 0.028, kick: 0.01, sw: -0.2, th: 0.5 });
} else if (STYLE === 'courier') {
  // the nape, short and close
  each([[2.5, 1.572, 0.036], [3.05, 1.56, 0.038], [3.6, 1.566, 0.038], [4.15, 1.576, 0.034], [2.05, 1.596, 0.032]], { up: 0.005, kick: 0.006 });
  each([[2.3, 1.612, 0.044, { sw: 0.16 }], [2.95, 1.602, 0.047, { sw: -0.14 }], [3.55, 1.606, 0.047, { sw: 0.14 }], [4.15, 1.616, 0.044, { sw: -0.16 }]], { up: 0.015, kick: 0.015 });
  // the sides: one pointed lock before each ear, one swept back over it
  each([[1.85, 1.628, 0.036, { kick: 0.012, sw: 0.2 }], [-1.85, 1.628, 0.036, { kick: 0.012, sw: -0.2 }], [1.3, 1.612, 0.024], [-1.32, 1.608, 0.024]], { up: 0.01, kick: 0.002 });
  // the fringe: a side parting over the left eye, broad pointed locks falling across the brow
  each([[-1.04, 1.626, 0.026, { f0: -0.1, sw: -0.08, kick: 0.012 }], [-0.7, 1.64, 0.027, { f0: 0.08, sw: -0.12, kick: 0.006 }], [-0.36, 1.652, 0.026, { f0: 0.22, sw: -0.16, kick: 0.004 }], [-0.02, 1.664, 0.021, { f0: 0.34, sw: -0.18, kick: 0.003 }], [0.6, 1.672, 0.02, { f0: 0.44, sw: 0.16, kick: 0.006 }], [0.98, 1.636, 0.026, { f0: 0.52, sw: 0.1, kick: 0.01 }]], { up: 0.022 });
  // over the crown, lifted and pointed
  each([[-1.35, 1.672, 0.036, { f0: -0.3, sw: -0.3 }], [1.38, 1.676, 0.035, { f0: 0.7, sw: 0.28 }], [-2.0, 1.656, 0.038, { sw: -0.26 }], [2.0, 1.654, 0.038, { sw: 0.28 }], [3.1, 1.676, 0.044, { f0: 2.6, sw: 0.28 }], [2.5, 1.7, 0.034, { f0: 1.5, sw: 0.24 }], [3.85, 1.694, 0.036, { f0: 3.4, sw: -0.28 }]], { up: 0.027, kick: 0.024 });
  each([[2.6, 1.735, 0.0095, { f0: 1.2, kick: 0.05, sw: 0.3 }], [-0.34, 1.64, 0.006, { f0: 0.3, up: 0.028, kick: 0.008, sw: -0.2 }]], { up: 0.022, th: 0.5 });
} else if (STYLE === 'up') { // drawn back and pinned, a soft fringe to one side and a strand before each ear
  each([[1.5, 1.665, 0.036, { sw: 0.75 }], [-1.5, 1.665, 0.036, { sw: -0.75 }], [1.8, 1.64, 0.034, { sw: 0.8 }], [-1.8, 1.64, 0.034, { sw: -0.8 }], [2.5, 1.6, 0.036, { sw: 0.4 }], [-2.5, 1.6, 0.036, { sw: -0.4 }], [3.1, 1.59, 0.036]], { up: 0.007, kick: 0 });
  each([[-0.98, 1.628, 0.025, { f0: 0.0, sw: -0.16, kick: 0.006 }], [-0.64, 1.65, 0.026, { f0: 0.18, sw: -0.22 }], [-0.24, 1.664, 0.025, { f0: 0.32, sw: -0.22 }], [0.1, 1.68, 0.018, { f0: 0.4, sw: -0.2 }], [0.8, 1.65, 0.026, { f0: 0.46, sw: 0.24 }]], { up: 0.02, kick: 0.003 });
  each([[-1.24, 1.602, 0.02, { f0: -0.3 }], [1.24, 1.606, 0.02, { f0: 0.6 }]], { up: 0.013, kick: 0.002, th: 0.26 });
} else { // short: cut close at the neck and sides, lifted off the forehead to one side
  each([[2.2, 1.6, 0.034], [2.7, 1.585, 0.036], [3.2, 1.58, 0.036], [3.7, 1.585, 0.036], [4.15, 1.6, 0.034], [1.75, 1.63, 0.03, { sw: 0.2 }], [-1.75, 1.63, 0.03, { sw: -0.2 }], [1.36, 1.622, 0.017], [-1.36, 1.622, 0.017]], { up: 0.005, kick: 0.004 });
  each([[-1.1, 1.654, 0.026, { f0: 0.05, sw: -0.28 }], [-0.76, 1.668, 0.026, { f0: 0.2, sw: -0.3 }], [-0.38, 1.68, 0.025, { f0: 0.32, sw: -0.3 }], [0.02, 1.692, 0.022, { f0: 0.42, sw: -0.26 }], [0.95, 1.668, 0.026, { f0: 0.5, sw: 0.3 }]], { up: 0.029, kick: 0.012 });
  each([[-1.7, 1.67, 0.04, { sw: -0.4 }], [1.7, 1.67, 0.04, { sw: 0.4 }], [2.6, 1.665, 0.042, { f0: 1.6, sw: 0.2 }], [3.7, 1.665, 0.042, { f0: 3.2, sw: -0.2 }]], { up: 0.02, kick: 0.014 });
}
const lockAt = (p, L) => { // distance to a flat blade, and where along it
  let best = 1, bt = 0; const P = L.P;
  for (let i = 0; i < P.length - 1; i++) {
    const A = P[i], C = P[i + 1], ab = sub(C.p, A.p), k = clamp(dot(sub(p, A.p), ab) / dot(ab, ab)), q = [p[0] - A.p[0] - ab[0] * k, p[1] - A.p[1] - ab[1] * k, p[2] - A.p[2] - ab[2] * k];
    if (dot(q, q) > 0.0049) continue; const N = A.N, S = A.S, M = C.N, U = C.S, u = dot(q, S) * (1 - k) + dot(q, U) * k, v = dot(q, N) * (1 - k) + dot(q, M) * k, w = mix(A.w, C.w, k), h = mix(A.h, C.h, k), rest = Math.max(0, dot(q, q) - u * u - v * v), x = u / w, bow = v + x * x * h * 0.9;
    const k0 = Math.hypot(x, bow / h, Math.sqrt(rest) / h), k1 = Math.hypot(x / w, bow / (h * h), Math.sqrt(rest) / (h * h)); let d = k1 < 1e-6 ? -h : (k0 * (k0 - 1)) / k1;
    d += (CLEAN ? 0.0008 * crease(x * 3.2 + L.g, 4) : 0.0011 * crease(x * 4.2 + L.g, 5)) * sm(0.004, 0.012, w); if (d < best) { best = d; bt = mix(A.t, C.t, k); }
  }
  return [best, bt];
};
const hairAt = (p) => { let best = 0, bd = 1e9; for (const L of locks) { if (len(sub(p, L.c0)) - L.R0 > 0.03) continue; const [d, t] = lockAt(p, L); if (d < bd) { bd = d; best = t; } } return best; };
const capF = (p) => { let d = smax(ellipsoid(p, HE, [HR[0] + 0.0015, HR[1] + 0.0015, HR[2] + 0.001]), CLEAN ? -ellipsoid(p, [0, 1.618, 0.095], [0.074, 0.1, 0.088]) : -box(p, [0, 1.6, 0.1], [0.064, 0.112, 0.078], 0.03), 0.012); d = smax(d, 1.615 - p[1] - (p[2] < 0 ? 0.03 : 0), 0.02); return d; };
const hairF = (p) => { let d = capF(p);
  for (const L of locks) { const q = len(sub(p, L.c0)) - L.R0; if (q > 0.03) { d = Math.min(d, Math.max(q, 0.02)); continue; } d = smin(d, lockAt(p, L)[0], CLEAN ? 0.003 : 0.0022); }
  return d;
};
const hairNor = (p, n) => { const o = norm([(p[0] - HE[0]) / HR[0], p[1] > HE[1] ? (p[1] - HE[1]) / HR[1] : 0, (p[2] - HE[2]) / HR[2]]), k = 0.5; return [mix(n[0], o[0], k), mix(n[1], o[1], k), mix(n[2], o[2], k)]; };

// ---------- the scarf's two turns round the neck ----------
const wrapF = (p) => {
  let d = 1; const n = 22;
  for (const [y0, r0, rz, th, tilt, ph] of [[1.482, 0.083, 0.078, 0.026, 0.2, 0.3], [1.521, 0.071, 0.069, 0.0225, -0.22, 2.0]]) {
    const a = Math.atan2(p[0], p[2] + 0.004), c = [Math.sin(a) * r0, y0 + tilt * 0.07 * Math.cos(a + ph) - 0.016 * Math.cos(a), Math.cos(a) * rz - 0.004], q = sub(p, c), rad = q[0] * Math.sin(a) + q[2] * Math.cos(a), tan = q[0] * Math.cos(a) - q[2] * Math.sin(a);
    const wob = 1 + 0.14 * Math.sin(a * 3 + ph) + 0.08 * Math.sin(a * 7 + ph * 2); let e = Math.hypot(rad / 0.72, q[1], tan * 0.8) - th * wob; e = e * 0.75 + 0.0042 * crease(q[1] * 95 + a * 1.6 + ph, 2); d = smin(d, e, 0.006);
  }
  { const e = Math.hypot(p[0] / 1.04, p[2] + 0.004); d = smin(d, Math.max(Math.abs(e - 0.07) - 0.014, Math.abs(p[1] - 1.5) - 0.03), 0.012); }
  return smin(d, ellipsoid(p, [0.012, 1.492, -0.096], [0.03, 0.026, 0.022]), 0.01); // the knot behind
};

// ---------- the parcel and its sling ----------
const PK = FR.pack, PH = [0.142, 0.172, 0.06];
const parcelF = (p) => { const q = PK.inv(p); return box(q, [0, 0, -0.062], PH, 0.014) + 0.0022 * Math.sin(q[0] * 31) * Math.sin(q[1] * 27) + 0.004 * Math.exp(-Math.pow(q[1] / 0.007, 2)) * 0 ; };
const stringF = (p) => { const q = PK.inv(p), sh = Math.abs(box(q, [0, 0, -0.062], [PH[0] + 0.002, PH[1] + 0.002, PH[2] + 0.002], 0.015)) - 0.0035; let d = Math.min(Math.max(sh, Math.abs(q[1] + 0.02) - 0.0052), Math.max(sh, Math.abs(q[0] - 0.02) - 0.0052)); const k = [0.02, -0.02, -0.128];
  d = smin(d, ellipsoid(q, k, [0.011, 0.01, 0.008]), 0.004); for (const s of [-1, 1]) { const c = [k[0] + s * 0.032, k[1] + 0.016, k[2] - 0.003], v = sub(q, c), u = v[0] * 0.92 + s * v[1] * 0.38, w = v[1] * 0.92 - s * v[0] * 0.38; d = Math.min(d, Math.hypot(Math.hypot(u / 1.0, w * 1.9) - 0.024, v[2]) - 0.0048); d = Math.min(d, cone(q, k, [k[0] + s * 0.03, k[1] - 0.062, k[2] + 0.002], 0.005, 0.0035)); } return d; };
const tagF = (p) => { const q = PK.inv(p); return box([q[0] * 0.98 + q[1] * 0.17, q[1] * 0.98 - q[0] * 0.17, q[2]], [-0.078, 0.095, -0.1235], [0.036, 0.024, 0.0025], 0.002); };
const strapF = (p) => { const n = norm([0.8, 0.6, 0.0]), c = [0.0, 1.235, 0]; const pl = Math.abs(dot(sub(p, c), n)) - 0.018; return smax(Math.abs(torsoF(p) - 0.006) - 0.007, pl, 0.002); };

const occ = (p) => { let d = Math.min(jacketF(p), pantsF(p), headF(p)); if (p[1] > 1.4) d = Math.min(d, hairF(p), wrapF(p)); d = Math.min(d, parcelF(p)); if (p[1] < 0.2) d = Math.min(d, shoeF(p, 1), shoeF(p, -1)); return d; };

// ---------- weights ----------
const O = (k) => BIND[k].o, end = { laL: at('laL', 0, -LA, 0), laR: at('laR', 0, -LA, 0) };
const torsoBones = [[B.hips, [0, 0.9, 0], [0, 1.0, 0], 0.1], [B.spine, [0, 1.06, 0], [0, 1.17, 0], 0.1], [B.chest, [0, 1.25, 0], [0, 1.45, 0], 0.11]];
const SHJ = (p, s) => { const t = (p[0] * s - 0.178) * 0.6594 - (p[1] - 1.405) * 0.7518, u = (0.176 - p[0] * s) * 0.94 + (1.305 - p[1]) * 0.35; return smax(-t, u, 0.05); }; // < 0 out along the arm, past the armhole and the armpit
const near = (p, L, pow) => { const o = L.map(([b, a, c, R]) => { const ab = sub(c, a), t = clamp(dot(sub(p, a), ab) / dot(ab, ab)); return [b, 1 / Math.pow(Math.max(0.004, len(sub(p, add(a, mulv(ab, t)))) - R), pow)]; }); let t = 0; for (const e of o) t += e[1]; return o.map((e) => [e[0], e[1] / t]); };
const jacketW = (p) => { const s = p[0] > 0 ? 1 : -1, q = FR[s > 0 ? 'uaL' : 'uaR'].inv(p), a = sm(0.1, -0.075, SHJ(p, s)), b = sm(UA - 0.045, UA + 0.045, -q[1]); return [...near(p, torsoBones, 3).map((e) => [e[0], e[1] * (1 - a)]), [s > 0 ? B.uaL : B.uaR, a * (1 - b)], [s > 0 ? B.laL : B.laR, a * b]]; };
const armW = (p, s) => { const q = FR[s > 0 ? 'uaL' : 'uaR'].inv(p), t = -q[1], U = s > 0 ? B.uaL : B.uaR, L = s > 0 ? B.laL : B.laR, a = sm(-0.055, 0.075, t + 0.25 * (q[0] * s) * 0.6), b = sm(UA - 0.045, UA + 0.045, t); return [[B.chest, 1 - a], [U, a * (1 - b)], [L, a * b]]; };
const legW = (p, s) => { const q = FR[s > 0 ? 'ulL' : 'ulR'].inv(p), t = -q[1], a = sm(-0.09, 0.075, t) * mix(1, sm(-0.012, 0.045, Math.abs(p[0])), sm(0.68, 0.8, p[1])), b = sm(UL - 0.05, UL + 0.05, t); return [[B.hips, 1 - a], [s > 0 ? B.ulL : B.ulR, a * (1 - b)], [s > 0 ? B.llL : B.llR, a * b]]; };
const footW = (p, s) => { const q = footQ(p, s), a = sm(0.075, 0.12, q[2]), c = sm(0.005, 0.045, q[1]) * 0.6; return [[s > 0 ? B.ftL : B.ftR, (1 - a) * (1 - c)], [s > 0 ? B.toL : B.toR, a], [s > 0 ? B.llL : B.llR, c * (1 - a)]]; };
const handW = (p, s) => { const q = hq(p, s), a = sm(-0.078, -0.1, q[1]) * (q[2] > 0.03 ? 0.35 : 1); return [[s > 0 ? B.haL : B.haR, 1 - a], [s > 0 ? B.fiL : B.fiR, a]]; };
const smoothFace = (p, n) => { const ax = Math.abs(p[0]), nose = sm(0.02, 0.011, ax) * sm(1.6, 1.612, p[1]) * sm(1.662, 1.65, p[1]), k = p[2] > 0 ? (CLEAN ? mix(0.95, 0.45, nose) : mix(0.82, 0.3, nose)) * sm(1.552, 1.572, p[1]) * sm(0.075, 0.056, ax) : 0, r = norm([p[0] * 1.15, (p[1] - 1.65) * 0.42, p[2] + 0.02]); return [mix(n[0], r[0], k), mix(n[1], r[1], k), mix(n[2], r[2], k)]; };

const S2 = [1, -1], bb = (o, r) => [sub(o, r), add(o, r)], parts = [];
const JACKET = { f: (p) => smax(jacketF(p), 0.955 - p[1], 0.003), lo: [-0.62, 0.9, -0.17], hi: [0.62, 1.56, 0.17], h: 0.0078, pick: (p) => (SHJ(p, 1) < 0 ? 'sleeveL' : SHJ(p, -1) < 0 ? 'sleeveR' : 'jacket') };
const PANTS = { f: pantsF, lo: [-0.24, 0.08, -0.15], hi: [0.24, 1.0, 0.15], h: 0.0085, pick: (p) => (p[0] > 0 && p[1] < 0.845 ? 'legL' : 'pants') };
parts.push({ name: 'jacket', region: R.jacket, of: JACKET, nf: jacketF, keep: (p) => jacketF(p) > -0.004 && !(p[1] > 1.485), tris: 2100, err: 0.012, skin: jacketW, loose: (p) => sm(1.1, 0.96, p[1]) * 0.12 });
for (const s of S2) {
  const k = s > 0 ? 'L' : 'R', c = at('ua' + k, 0, -0.26, 0);
  parts.push({ name: 'sleeve' + k, region: R['sleeve' + k], of: JACKET, nf: jacketF, tris: 1100, err: 0.012, skin: jacketW }); void c;
  const w = at('la' + k, 0, -0.236, 0), [a, b] = bb(w, [0.05, 0.05, 0.05]); parts.push({ name: 'cuff' + k, region: R.rib, f: (p) => cuffF(p, s), lo: a, hi: b, h: 0.006, tris: 130, err: 0.02, skin: () => [[B['la' + k], 1]] });
  const h = at('ha' + k, 0, -0.07, 0), [l, u] = bb(h, [0.115, 0.13, 0.075]);
  parts.push({ name: 'glove' + k, region: R.glove, f: (p) => gloveF(p, s), lo: l, hi: u, h: 0.0046, tris: 420, err: 0.02, eps: 0.003, skin: (p) => handW(p, s) });
  parts.push({ name: 'fingers' + k, region: R.skin, f: (p) => Math.max(fingF(p, s), -gloveF(p, s) - 0.002), keep: (p) => gloveF(p, s) > -0.001, lo: l, hi: u, h: 0.0036, tris: 560, err: 0.02, eps: 0.003, skin: (p) => handW(p, s) });
  const f = O('ft' + k), fl = sub(f, [0.075, 0.1, 0.1]), fh = add(f, [0.075, 0.085, 0.21]);
  parts.push({ name: 'shoe' + k, region: R.shoe, f: (p) => shoeF(p, s), keep: (p) => soleF(p, s) > -0.002 && legF(p, s) > -0.008, lo: fl, hi: fh, h: 0.0055, tris: 620, err: 0.02, eps: 0.004, skin: (p) => footW(p, s) });
  parts.push({ name: 'sole' + k, region: R.sole, f: (p) => soleF(p, s), lo: fl, hi: fh, h: 0.0055, tris: 320, err: 0.02, eps: 0.003, skin: (p) => footW(p, s).filter((x) => x[0] !== B.llL && x[0] !== B.llR) });
}
parts.push({ name: 'hem', region: R.rib, f: ribF, lo: [-0.19, 0.9, -0.15], hi: [0.19, 1.0, 0.15], h: 0.007, tris: 420, err: 0.01, skin: () => [[B.hips, 1]], keep: (p) => p[1] < 0.985 });
parts.push({ name: 'pants', region: R.pants, of: PANTS, nf: pantsF, keep: (p) => p[1] < 0.96, tris: 1700, err: 0.012, skin: (p) => legW(p, p[0] > 0 ? 1 : -1) });
parts.push({ name: 'legL', region: R.legL, of: PANTS, nf: pantsF, tris: 1250, err: 0.012, skin: (p) => legW(p, p[0] > 0 ? 1 : -1) });
parts.push({ name: 'head', region: R.skin, f: headF, keep: (p) => p[1] > (FINE ? 1.44 : 1.49) && (CLEAN ? capF : hairF)(p) > -0.006 && (FINE || wrapF(p) > -0.004), lo: [-0.11, FINE ? 1.43 : 1.47, -0.12], hi: [0.11, 1.79, 0.125], h: 0.0046, tris: 1600, err: 0.02, eps: 0.006, nor: smoothFace, skin: (p) => { const a = sm(1.5, 1.57, p[1]); return [[B.neck, 1 - a], [B.head, a]]; } });
parts.push({ name: 'hair', region: R.hair, f: hairF, keep: (p) => headF(p) > -0.012, lo: [-0.18, 1.49, -0.21], hi: [0.18, 1.86, 0.15], h: 0.0036, tris: 3900, err: 0.03, eps: 0.003, nor: hairNor, skin: () => [[B.head, 1]], loose: (p) => { const y = clamp((1.76 - p[1]) / 0.22), t = hairAt(p); return clamp(t * t * (0.25 + 0.75 * y) * (p[2] > 0.05 ? 0.55 : 1)); } });
parts.push({ name: 'scarf', region: R.string, f: wrapF, lo: [-0.13, 1.41, -0.14], hi: [0.13, 1.58, 0.125], h: 0.006, tris: 1000, err: 0.02, eps: 0.004, skin: (p) => { const a = sm(1.47, 1.55, p[1]); return [[B.chest, 1 - a * 0.9], [B.neck, a * 0.9]]; } });
{ const c = PK.fwd([0, 0, -0.062]), [a, b] = bb(c, [0.22, 0.24, 0.13]);
  parts.push({ name: 'parcel', region: R.parcel, f: parcelF, lo: a, hi: b, h: 0.011, tris: 300, err: 0.03, skin: () => [[B.pack, 1]] });
  parts.push({ name: 'string', region: R.string, f: stringF, lo: a, hi: b, h: 0.0052, tris: 700, err: 0.03, eps: 0.003, skin: () => [[B.pack, 1]] });
  parts.push({ name: 'tag', region: R.tag, f: tagF, lo: a, hi: b, h: 0.006, tris: 40, err: 0.05, skin: () => [[B.pack, 1]] }); }
parts.push({ name: 'strap', region: R.strap, f: strapF, lo: [-0.24, 0.98, -0.17], hi: [0.24, 1.48, 0.17], h: 0.0062, tris: 700, err: 0.015, keep: (p) => jacketF(p) > 0.001, skin: jacketW });

const only = STYLE === 'courier' ? process.env.ONLY : STYLE === 'kid' ? 'head,hair' : STYLE === 'head' ? 'head' : 'hair', o = buildParts(only ? parts.filter((p) => only.split(',').some((k) => p.name.startsWith(k))) : parts, occ), m = packMesh(o);
const out = process.argv[2] || new URL('../../../../../src/games/ito/render/' + (!FINE || STYLE === 'head' ? STYLE : `hair-${STYLE}`) + '.json', import.meta.url).pathname;
writeFileSync(out, JSON.stringify(m)); console.log(`${o.I.length / 3} tris, ${m.n} verts, ${JSON.stringify(m).length >> 10} KB -> ${out}`);
