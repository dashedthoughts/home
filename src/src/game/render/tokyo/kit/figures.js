// The bodies behind people.js. Every figure is a handful of curved tubes laid over a small posed skeleton: feet and hands are
// placed first and the joints follow, so weight sits over a foot and an umbrella is really held. Each figure is posed over a
// short loop and written into textures; the graphics card only has to blend two poses. All figures share one mesh layout
// (the same patches in the same order), which is what lets a whole crowd go out in one draw call.
import { lin, clamp, smooth } from './life-lib.js';

export const FRAMES = 12;
// patches per figure and their grids (rows along, columns round) at each level
export const LAYOUT = {
  near: { n: { C: 13, A: 5, B: 6, H: 2 }, g: { H: [13, 17], A: [9, 13], B: [9, 9], C: [5, 7] } },
  mid: { n: { C: 13, A: 5, B: 6, H: 2 }, g: { H: [10, 13], A: [6, 9], B: [6, 7], C: [3, 5] } },
  far: { n: { C: 4, A: 4, B: 5, H: 2 }, g: { H: [4, 7], A: [4, 6], B: [4, 4], C: [2, 5] } },
};
export const COL = { SKIN: 0, HAIR: 1, TOP: 2, BOT: 3, ACC: 4, SHOE: 5, SHIRT: 6, BLACK: 7, METAL: 8, BAG: 9 };
export const KIND = { CLOTH: 0, SKIN: 1, FACE: 2, HAIR: 3, UMB: 4, CLEAR: 5, GLOW: 6, METAL: 7, LEATHER: 8, PUFF: 9, SUIT: 10, PLEAT: 11, TROUSER: 12, SOCK: 13, COAT: 14, HOOD: 15, SHADE: 16, LAMP: 17, TAIL: 18, HAND: 19, DRAPE: 20 };
const { SKIN, HAIR, TOP, BOT, ACC, SHOE, SHIRT, BLACK, METAL, BAG } = COL, K = KIND, TAU = Math.PI * 2;

// ---- small vectors
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.hypot(a[0], a[1], a[2]), mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const unit = (a) => mul(a, 1 / (len(a) || 1)), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** two bones from A reaching for B; the joint goes towards hint */
function reach(A, B, a, b, hint) {
  let d = sub(B, A), L = len(d); const mx = (a + b) * 0.998; if (L > mx) { B = add(A, d, mx / L); d = sub(B, A); L = mx; }
  const u = mul(d, 1 / L), x = (a * a - b * b + L * L) / (2 * L), h = Math.sqrt(Math.max(0, a * a - x * x)), p = unit(add(hint, u, -dot(hint, u)));
  return [add(add(A, u, x), p, h), B];
}

// ---- patches
/** rings: [centre, axisX, axisZ, power]. A smooth skin through them */
const skin = (cls, slot, kind, rings) => ({ cls, slot, kind, rings });
const sheet = (cls, slot, kind, f) => ({ cls, slot, kind, f });
/** a limb through points [x,y,z,rx,rz,power]; ref is where the x radius points at the start */
function tube(cls, slot, kind, pts, ref = [1, 0, 0]) {
  let r = ref; const n = pts.length;
  return skin(cls, slot, kind, pts.map((p, i) => { const t = unit(sub(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)])); r = unit(add(r, t, -dot(r, t))); const w = cross(r, t); return [p, mul(r, p[3]), mul(w, p[4] ?? p[3]), p[5] ?? 1]; }));
}
const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
/** fill P (positions) and Nn (normals) for one patch on an R x S grid starting at vertex k */
export function sample(p, R, S, P, Nn, k) {
  if (p.rings) {
    const Z = p.rings, n = Z.length;
    for (let i = 0; i < R; i++) {
      const u = (i / (R - 1)) * (n - 1), j = Math.min(n - 2, Math.floor(u)), t = u - j, A = Z[Math.max(0, j - 1)], B = Z[j], C = Z[j + 1], D = Z[Math.min(n - 1, j + 2)];
      const q = (m, c) => cr(A[m][c], B[m][c], C[m][c], D[m][c], t), cx = q(0, 0), cy = q(0, 1), cz = q(0, 2), xx = q(1, 0), xy = q(1, 1), xz = q(1, 2), zx = q(2, 0), zy = q(2, 1), zz = q(2, 2), pw = B[3] + (C[3] - B[3]) * t;
      for (let s = 0; s < S; s++) { const a = (s / (S - 1)) * TAU - Math.PI / 2; let c = Math.cos(a), v = Math.sin(a); if (pw !== 1) { c = Math.sign(c) * Math.abs(c) ** pw; v = Math.sign(v) * Math.abs(v) ** pw; } const o = (k + i * S + s) * 3; P[o] = cx + xx * c + zx * v; P[o + 1] = cy + xy * c + zy * v; P[o + 2] = cz + xz * c + zz * v; }
    }
  } else for (let i = 0; i < R; i++) for (let s = 0; s < S; s++) { const q = p.f(i / (R - 1), s / (S - 1)), o = (k + i * S + s) * 3; P[o] = q[0]; P[o + 1] = q[1]; P[o + 2] = q[2]; }
  for (let i = 0; i < R; i++) {
    let mx = 0, my = 0, mz = 0; for (let s = 0; s < S - 1; s++) { const o = (k + i * S + s) * 3; mx += P[o]; my += P[o + 1]; mz += P[o + 2]; } mx /= S - 1; my /= S - 1; mz /= S - 1;
    for (let s = 0; s < S; s++) {
      const o = (k + i * S + s) * 3, a = (k + Math.max(0, i - 1) * S + s) * 3, b = (k + Math.min(R - 1, i + 1) * S + s) * 3, c = (k + i * S + (s ? s - 1 : S - 2)) * 3, d = (k + i * S + (s < S - 1 ? s + 1 : 1)) * 3;
      const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[d] - P[c], vy = P[d + 1] - P[c + 1], vz = P[d + 2] - P[c + 2];
      let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z); if (l < 1e-9) { const e = i > R / 2 ? 1 : -1; x = ux * e; y = uy * e; z = uz * e; l = Math.hypot(x, y, z) || 1; }
      if (x * (P[o] - mx) + y * (P[o + 1] - my) + z * (P[o + 2] - mz) < 0) l = -l; Nn[o] = x / l; Nn[o + 1] = y / l; Nn[o + 2] = z / l;
    }
  }
}

// ---- the head: a real skull, not a ball. angle from the face t (radians), height el (radians)
const EL = [-1.4, -1.0, -0.8, -0.62, -0.46, -0.3, -0.12, 0.08, 0.28, 0.58, 0.9, 1.22, 1.57];
const elev = (u) => { const q = clamp(u, 0, 1) * 12, i = Math.min(11, Math.floor(q)); return EL[i] + (EL[i + 1] - EL[i]) * (q - i); };
function skull(el, t, face = 1) {
  const c = Math.cos(el) ** 0.85, s = Math.sin(el), f = Math.cos(t), fr = Math.max(0, f), bk = Math.max(0, -f), lo = Math.max(0, -s);
  let x = 0.077 * Math.sin(t) * c * (1 - 0.3 * lo * lo - 0.12 * fr * lo), y = (s > 0 ? 0.112 : 0.118) * s, z = (f > 0 ? 0.093 : 0.1) * f * c * (1 - 0.34 * bk * lo) - 0.004 + 0.012 * lo * fr;
  if (face) {
    const g = (a, b, w) => Math.exp(-(((a - b) / w) ** 2));
    z += 0.021 * g(el, -0.3, 0.17) * g(t, 0, 0.17) + 0.009 * g(el, -0.08, 0.16) * g(t, 0, 0.14) - 0.007 * g(el, 0.05, 0.13) * (g(t, 0.38, 0.18) + g(t, -0.38, 0.18)) + 0.005 * g(el, -0.6, 0.1) * g(t, 0, 0.3) + 0.007 * g(el, -1.0, 0.16) * g(t, 0, 0.35);
    x += 0.014 * Math.sign(Math.sin(t)) * g(Math.abs(t), 1.66, 0.2) * g(el, -0.1, 0.22);
  }
  return [x, y, z];
}
const warp = (v) => { const w = v * 2 - 1; return Math.PI * w * (0.55 + 0.45 * w * w); };

/** build one figure at one moment. s = how they are made and dressed, p = how they stand */
export function figure(s, p) {
  const out = [], put = (q) => { out.push(q); return q; }, fem = s.fem ? 1 : 0, tall = 0.93;
  const hip = add([0, tall, 0], p.hip || [0, 0, 0]), lean = p.lean || 0, side = p.side || 0, py = p.pyaw || 0, sy = py + (p.twist || 0);
  const up = unit([Math.sin(side), Math.cos(lean) * Math.cos(side), Math.sin(lean)]), yawed = (a) => [Math.cos(a), 0, -Math.sin(a)];
  const prx = unit(add(yawed(py), [0, 1, 0], p.roll || 0)), srx = unit(add(add(yawed(sy), up, -dot(yawed(sy), up)), up, p.droop || 0)), pfz = cross(prx, [0, 1, 0]), sfz = cross(srx, up);
  const bend = p.bend || 0; // a rounded upper back
  const spine = (h, z = 0) => { const k = clamp(h / 0.5, 0, 1); let q = add(hip, h < 0 ? [0, 1, 0] : up, h); q = add(q, sfz, z + bend * 0.5 * k * k); return q; };
  const sw = s.sh ?? (fem ? 0.148 : 0.168), big = s.big ?? 0, neck = spine(0.5, 0.0);
  // head
  const hd = p.head || [0, 0, 0], hy = sy + (hd[1] || 0), pit = hd[0] + bend * 0.6, til = hd[2] || 0;
  let hf = [Math.sin(hy) * Math.cos(pit), -Math.sin(pit), Math.cos(hy) * Math.cos(pit)], hx = unit(add([Math.cos(hy), 0, -Math.sin(hy)], [0, 1, 0], til)); hf = unit(add(hf, hx, -dot(hf, hx))); const hu = cross(hf, hx), hc = add(add(neck, hu, 0.141), hf, 0.018 + 0.02 * Math.sin(Math.max(0, pit)));
  const H = (q, k = 1) => add(add(add(hc, hx, q[0] * k), hu, q[1] * k), hf, q[2] * k);

  // ---- C patches, the ones that matter from far away first
  const hands = [], arms = [], gone = p.hideHands || [];
  for (const g of [1, -1]) {
    const S0 = add(add(spine(0.412, -0.008), srx, g * sw), up, p.shrug || 0), tgt = p.hands[g > 0 ? 0 : 1], hint = (p.elbows && p.elbows[g > 0 ? 0 : 1]) || [g * 0.22, -0.6, -1], [E0, W] = reach(S0, tgt, 0.275, 0.25, hint);
    arms.push([S0, E0, W, g]);
  }
  // umbrella: held in hand 0 (left) or 1 (right); the canopy sits over the shoulders, not over the hand
  const um = s.umb;
  if (um) {
    const h = arms[p.umbHand ?? 1][2], top = add(add(hc, [0, 1, 0], um.up ?? 0.33), [um.x ?? 0, 0, (um.z ?? 0.05)]), ax = unit(sub(top, h));
    put(tube('C', um.clear ? SHIRT : BLACK, K.METAL, [[...add(h, ax, -0.09), 0.011], [...add(h, ax, -0.05), 0.012], [...add(h, ax, 0.05), 0.006], [...top, 0.006], [...add(top, ax, 0.05), 0.003]]));
    const e1 = unit(cross(ax, [0, 0, 1])), e2 = cross(ax, e1), Rm = um.r ?? 0.5;
    out.canopy = sheet('H', um.clear ? SHIRT : ACC, um.clear ? K.CLEAR : K.UMB, (u, v) => { const a = v * TAU, rib = Math.cos(a * 8) * 0.5 + 0.5, t = u * 1.02, rr = Rm * Math.sin(t) / Math.sin(1.02) * (1 - 0.05 * (1 - rib) * u * u), y = 0.02 - 0.27 * (1 - Math.cos(t)) / (1 - Math.cos(1.02)) + 0.018 * (1 - rib) * u * u * u; return add(add(add(top, ax, y), e1, Math.cos(a) * rr), e2, Math.sin(a) * rr); });
  } else put(null);
  const fa = p.feet, fx = (fa[0][0] + fa[1][0]) / 2, fz = (fa[0][2] + fa[1][2]) / 2;
  put(sheet('C', BLACK, K.SHADE, (u, v) => { const a = v * TAU; return [fx + Math.cos(a) * 0.46 * u, 0.012, fz + 0.03 + Math.sin(a) * 0.42 * u]; }));
  // legs and shoes
  const legs = [], shoes = [], tr = s.leg || 'trouser', wide = s.wide ?? 0;
  for (const g of [1, -1]) {
    const f = fa[g > 0 ? 0 : 1], an = [f[0], f[1], f[2]], yw = f[3] ?? g * 0.16, pt = f[4] || 0, J = add(add(hip, prx, g * 0.088), [0, 1, 0], -0.045), kh = add([Math.sin(yw) + g * (p.open || 0.06), 0, Math.cos(yw)], [0, 1, 0], 0.02), [kn, a2] = reach(J, an, 0.415, 0.405, kh);
    const bare = tr === 'tights' || tr === 'sock' || tr === 'bare', w = wide, back = -0.012;
    const mk = (a, b, t, o = 0) => { const q = mix(a, b, t); return [q[0], q[1], q[2] + o]; };
    legs.push(bare
      ? tube('B', tr === 'tights' ? BLACK : SKIN, tr === 'sock' ? K.SOCK : tr === 'tights' ? K.CLOTH : K.SKIN, [[...J, 0.086, 0.09], [...mk(J, kn, 0.5), 0.07, 0.074], [...kn, 0.05, 0.053], [...mk(kn, a2, 0.3, back), 0.05, 0.054], [...mk(kn, a2, 0.7, back * 0.5), 0.036, 0.038], [...a2, 0.031, 0.035]])
      : tube('B', BOT, K.TROUSER, [[...J, 0.078, 0.088], [...mk(J, kn, 0.4), 0.077 + w * 0.3, 0.083 + w * 0.3], [...kn, 0.061 + w * 0.7, 0.066 + w * 0.7], [...mk(kn, a2, 0.4, back * 0.6), 0.057 + w, 0.062 + w], [...mk(kn, a2, 0.86), 0.051 + w * 1.1, 0.06 + w * 1.1], [...add(a2, [0, -0.028, 0.004]), 0.053 + w * 1.15, 0.066 + w * 1.15]]));
    const fw = [Math.sin(yw) * Math.cos(pt), -Math.sin(pt), Math.cos(yw) * Math.cos(pt)], fu = unit(add([0, 1, 0], fw, -fw[1])), at = (z, y) => add(add(an, fw, z), fu, y - 0.078), hl = s.heel ?? 0, bt = s.boot ? 1 : 0;
    const X = [Math.cos(yw), 0, -Math.sin(yw)], sh = (z, y, rx, ry) => [at(z, y), mul(X, rx), mul(fu, ry), 0.8];
    shoes.push(skin('C', SHOE, K.LEATHER, [sh(-0.066, 0.05 + hl, 0.012, 0.03), sh(-0.05, 0.052 + hl + bt * 0.03, 0.036, 0.05 + bt * 0.04), sh(0.03, 0.043 + hl * 0.7, 0.037, 0.043), sh(0.12, 0.032, 0.046, 0.032), sh(0.185, 0.024, 0.034, 0.023), sh(0.205, 0.022, 0.008, 0.01)]));
  }
  shoes.forEach(put);
  if (s.phone) { // in front of the right hand, or wherever the pose puts it
    const c = p.phone || add(arms[1][2], [0, 0.05, 0.06]), n = unit(sub(hc, c)), a = p.phoneTurn ? [0, 1, 0] : unit(cross([0, 1, 0], n)), b = cross(n, a); out.phone = [...add(c, n, 0.02), 1];
    put(sheet('C', SHIRT, K.GLOW, (u, v) => { const q = [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]][Math.min(4, Math.round(v * 4))]; return add(add(add(c, a, q[0] * 0.036 * Math.min(1, u * 1.6)), b, q[1] * 0.074 * Math.min(1, u * 1.6)), n, u > 0.7 ? -0.004 : 0.006); }));
  } else put(null);
  for (const [S0, E0, W, g] of arms) { // hands: a palm, fingers curling in, a thumb's width
    const i = g > 0 ? 0 : 1; if (gone[i]) { hands.push(null); continue; }
    const d = unit(sub(W, E0)), h = (p.palm && p.palm[i]) || unit(add(d, [0, -0.15, 0.25])), inn = unit(add([-g, 0, 0.35], h, -dot([-g, 0, 0.35], h))), th = cross(h, inn), Pp = (t, o, a, b) => [add(add(W, h, t), inn, o), mul(th, a), mul(inn, b), 0.9]; void S0;
    hands.push(skin('C', s.glove ? BLACK : SKIN, s.glove ? K.CLOTH : K.HAND, [Pp(-0.035, 0, 0.02, 0.019), Pp(0.0, 0, 0.023, 0.018), Pp(0.048, 0.004, 0.037, 0.018), Pp(0.09, 0.024, 0.033, 0.017), Pp(0.108, 0.056, 0.024, 0.012)]));
  }
  hands.forEach(put);
  put(tube('C', s.collar ? TOP : SKIN, s.collar ? K.CLOTH : K.SKIN, s.collar ? [[...add(neck, up, -0.05), 0.085, 0.082], [...add(neck, up, 0.0), 0.074, 0.074], [...add(neck, up, 0.045), 0.068, 0.07], [...add(neck, up, 0.075), 0.07, 0.074]] : [[...add(neck, up, -0.03), 0.058, 0.056], [...add(neck, up, 0.02), 0.05, 0.052], [...add(mix(neck, hc, 0.62), hf, -0.012), 0.049, 0.054]]));
  if (s.strap) for (const g of s.strap === 'pack' ? [1, -1] : [s.strapSide ?? 1]) { const o = 0.02 + big; put(s.strap === 'pack' ? tube('C', BAG, K.LEATHER, [[...add(add(spine(0.18, 0.09 + o), srx, g * 0.12), up, 0), 0.02, 0.008], [...add(spine(0.36, 0.115 + o), srx, g * 0.1), 0.022, 0.008], [...add(spine(0.47, 0.03), srx, g * 0.1), 0.022, 0.012], [...add(spine(0.44, -0.1 - o), srx, g * 0.09), 0.02, 0.01]]) : tube('C', BAG, K.LEATHER, [[...add(spine(0.05, 0.06 + o), srx, g * (sw + 0.07)), 0.009, 0.009], [...add(spine(0.46, 0.035), srx, g * (sw - 0.03)), 0.011, 0.01], [...add(spine(0.05, -0.07 - o), srx, g * (sw + 0.07)), 0.009, 0.009]])); }
  if (s.extraC) for (const q of s.extraC({ hc, H, spine, srx, arms, hip, up, sfz, tube, skin, sheet })) put(q);

  // ---- A patches: torso, lower coat or skirt, hair, bag, one more
  const b = big, R = (h, x, z, o, pw = 0.86) => [spine(h, o), h < 0.05 ? mul(prx, x) : mul(srx, x), h < 0.05 ? mul(pfz, z) : mul(sfz, z), pw], br = (p.breath || 0) * 0.003;
  const legAt = (h) => legs.map((l) => { const P = l.rings, n = P.length - 1; for (let i = 0; i < n; i++) { const a = P[i][0], c = P[i + 1][0]; if (h <= a[1] && h >= c[1]) return mix(a, c, (a[1] - h) / Math.max(1e-4, a[1] - c[1])); } return h > P[0][0][1] ? P[0][0] : P[n][0]; });
  const hem = s.hem ?? -0.17, [ha, hb] = legAt(hip[1] + hem), over = clamp(Math.max(ha[2], hb[2]) - hip[2] + 0.098 - 0.128 - b, 0, 0.13), under = clamp(hip[2] - Math.min(ha[2], hb[2]) + 0.092 - 0.128 - b, 0, 0.13), HEM = R(hem, 0.18 + b, 0.13 + b + (over + under) / 2, (over - under) / 2), wst = s.waist ?? (fem ? 0.122 : 0.15);
  put(skin('A', TOP, s.topKind ?? K.CLOTH, fem
    ? [HEM, R(-0.04, 0.17 + b, 0.124 + b, -0.004), R(0.11, wst + b, 0.098 + b, 0), R(0.27, 0.146 + b, 0.118 + b + br, 0.012), R(0.4, 0.152 + b, 0.096 + b, -0.004), R(0.462, 0.118, 0.074, -0.012), R(0.505, 0.058, 0.055, -0.008, 1)]
    : [HEM, R(-0.03, 0.17 + b, 0.124 + b, 0), R(0.12, wst + b, 0.112 + b, 0), R(0.28, 0.172 + b, 0.124 + b + br, 0.006), R(0.4, 0.176 + b, 0.103 + b, -0.008), R(0.462, 0.136, 0.078, -0.016), R(0.51, 0.064, 0.06, -0.01, 1)]));
  if (s.skirt) { // coat tails and skirts hang from the waist and are pushed about by the knees
    const y0 = hip[1] + (s.skirtTop ?? 0.08), y1 = s.skirt, fl = s.flare ?? 0.05, at = legAt;
    const rows = lin(0, 1, 5).map((t) => { const y = y0 + (y1 - y0) * t, [a, c] = at(Math.min(y, hip[1] - 0.05)), k = smooth(0, 0.45, t), cx = hip[0] + ((a[0] + c[0]) / 2 - hip[0]) * k, cz = hip[2] + ((a[2] + c[2]) / 2 - hip[2]) * k; const base = fem ? 0.125 + 0.055 * smooth(0, 0.35, t) : 0.16 + 0.02 * smooth(0, 0.3, t); return [[cx, y, cz], mul(prx, Math.max(base + b + fl * t, Math.abs(a[0] - c[0]) / 2 + 0.085)), mul(pfz, Math.max((fem ? 0.1 : 0.115) + 0.03 * smooth(0, 0.3, t) + b + fl * 0.8 * t, Math.abs(a[2] - c[2]) / 2 + 0.09)), 0.9]; });
    put(skin('A', s.skirtCol ?? TOP, s.skirtKind ?? K.DRAPE, rows));
  } else put(null);
  if (s.hood) put(sheet('A', TOP, K.CLOTH, (u, v) => { const t = v * TAU - Math.PI, e = 1.5 - u * 2.35, q = skull(e, t, 0), o = Math.abs(t) < 0.85 ? 1 : 0; return H([q[0] * 1.28, q[1] * 1.16 + 0.012, q[2] * 1.22 - 0.018 - (o ? u * 0.075 * (0.85 - Math.abs(t)) : 0)]); }));
  else {
    const hr = { front: 0.62, side: -0.18, back: -0.72, vol: 0.09, long: 0, ...(s.hair || {}) };
    put(sheet('A', hr.hat ? hr.hatCol ?? ACC : HAIR, hr.hat ? K.CLOTH : K.HAIR, (u, v) => {
      const t = v * TAU - Math.PI, a = Math.abs(t), e = a < 1.15 ? hr.front + (hr.side - hr.front) * smooth(0.55, 1.15, a) : hr.side + (hr.back - hr.side) * smooth(1.5, 2.1, a), hang = hr.long * smooth(0.95, 1.35, a), uu = hang ? Math.min(1, u / 0.62) : u, el = 1.57 + (Math.max(e, hang ? -0.25 : -9) - 1.57) * uu, q = skull(el, t, 0), k = 1 + hr.vol * (0.7 + 0.5 * Math.sin(uu * 3));
      let x = q[0] * k, y = q[1] * (1 + hr.vol * 0.7) + 0.006, z = q[2] * k; if (hang && u > 0.62) { const d = (u - 0.62) / 0.38; y -= d * hr.long * (a > 1.3 ? 1 : 0.8); x *= 1 + 0.12 * d - 0.3 * d * d; z = z * (1 - 0.1 * d) - 0.012 * d; }
      return H([x, y, z]);
    }));
  }
  if (s.bag === 'pack') put(skin('A', BAG, K.LEATHER, [[spine(0.02, -0.17 - b), mul(srx, 0.1), mul(sfz, 0.045), 0.6], [spine(0.05, -0.19 - b), mul(srx, 0.135), mul(sfz, 0.08), 0.6], [spine(0.22, -0.2 - b), mul(srx, 0.14), mul(sfz, 0.085), 0.6], [spine(0.4, -0.18 - b), mul(srx, 0.125), mul(sfz, 0.065), 0.65], [spine(0.45, -0.16 - b), mul(srx, 0.07), mul(sfz, 0.03), 0.8]]));
  else if (s.bag) { // hung from a hand or a shoulder
    const g = s.strapSide ?? 1, hung = s.bag === 'tote', c = hung ? add(spine(-0.02, 0), srx, g * (sw + 0.085 + b)) : add(arms[s.bagHand ?? 0][2], [0, -0.26, 0.02]), w = s.bagW ?? (hung ? 0.17 : 0.19), h = s.bagH ?? (hung ? 0.17 : 0.135), z = hung ? sfz : pfz, x = hung ? srx : prx;
    put(skin('A', BAG, K.LEATHER, [[add(c, [0, -h, 0]), mul(x, 0.02), mul(z, w * 0.8), 0.35], [add(c, [0, -h * 0.97, 0]), mul(x, 0.045), mul(z, w), 0.35], [add(c, [0, h * 0.4, 0]), mul(x, 0.045), mul(z, w), 0.35], [add(c, [0, h * 0.97, 0]), mul(x, 0.035), mul(z, w), 0.35], [add(c, [0, h, 0]), mul(x, 0.008), mul(z, w * 0.9), 0.35]]));
  } else put(null);
  if (s.scarf) put(skin('A', ACC, K.CLOTH, [[spine(0.43, 0.02), mul(srx, 0.1), mul(sfz, 0.09), 1], [spine(0.475, 0.012), mul(srx, 0.108), mul(sfz, 0.105), 1], [spine(0.525, 0.012), mul(srx, 0.092), mul(sfz, 0.098), 1], [spine(0.55, 0.006), mul(srx, 0.066), mul(sfz, 0.07), 1]]));
  if (s.extraA) for (const q of s.extraA({ hc, H, spine, srx, sfz, arms, hip, up, skull, tube, skin, sheet })) put(q);

  // ---- B patches: legs, arms, extras
  legs.forEach(put);
  const slv = s.sleeve ?? 0;
  for (const [S0, E0, W, g] of arms) { const o = add(S0, srx, -g * 0.055); put(tube('B', s.armCol ?? TOP, s.topKind === K.PUFF ? K.PUFF : K.CLOTH, [[...add(o, up, 0.02), 0.042 + slv, 0.052 + slv], [...add(S0, srx, g * 0.004), 0.052 + slv, 0.06 + slv], [...mix(S0, E0, 0.5), 0.05 + slv, 0.052 + slv], [...E0, 0.045 + slv, 0.047 + slv], [...mix(E0, W, 0.55), 0.041 + slv, 0.042 + slv], [...mix(E0, W, 0.95), 0.034 + slv, 0.036 + slv]], pfz)); }
  if (s.extraB) for (const q of s.extraB({ hc, H, spine, srx, sfz, arms, hip, up, skull, tube, skin, sheet })) put(q);
  // ---- H patches
  put(sheet('H', SKIN, K.FACE, (u, v) => H(skull(elev(u), warp(v)))));
  if (out.canopy) put(out.canopy);
  const f2 = out.filter((q) => q); f2.phone = out.phone; f2.bones = [[spine(0.0), spine(0.42), 0.125], [spine(0.05), add(hip, [0, 1, 0], -0.12), 0.13], [hc, add(hc, hu, 0.02), 0.095], ...arms.flatMap(([a, e, w]) => [[a, e, 0.046], [e, w, 0.04]]), ...legs.flatMap((l) => { const q = l.rings, n = q.length; return [[q[0][0], q[2][0], 0.075], [q[2][0], q[n - 1][0], 0.055]]; })]; f2.hole = out.map((q) => !!q); f2.order = out; return f2;
}

// ---------------------------------------------------------------- how people stand and walk. f 0..1 round the loop
/** how much of its sky a point on the body has lost to the rest of the body, 1 = none */
export function hidden(bones, x, y, z, nx, ny, nz) {
  let o = 0; for (const [a, b, r] of bones) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], t = clamp(((x - a[0]) * ux + (y - a[1]) * uy + (z - a[2]) * uz) / (ux * ux + uy * uy + uz * uz + 1e-9), 0, 1), dx = a[0] + ux * t - x, dy = a[1] + uy * t - y, dz = a[2] + uz * t - z, d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2) + 1e-6, c = (dx * nx + dy * ny + dz * nz) / d;
    if (c > 0) o += (c * r * r * 1.7) / (d2 + r * r * 0.35);
  }
  return Math.exp(-o * 1.15);
}
const S1 = (f, o = 0) => Math.sin(TAU * (f + o));
const FEET = [[0.082, 0.078, 0.01], [-0.095, 0.078, 0.035]];
const DOWN = [[0.222, 0.735, 0.05], [-0.222, 0.735, 0.05]];
const POCKET = [[0.2, 0.86, 0.085], [-0.2, 0.86, 0.085]];
/** weight on one leg, moving a little to the other */
function idle(f, o = {}) {
  const w = (o.on ?? 0.6) + 0.45 * S1(f), k = (o.amp ?? 1);
  return { hip: [0.03 * w * k, -0.006 - 0.004 * S1(f, 0.2), 0.01], roll: 0.05 * w * k, side: -0.03 * w * k, lean: 0.02 + 0.008 * S1(f, 0.4), droop: -0.03 * w * k, pyaw: 0.04 * S1(f, 0.1), twist: 0.05 * S1(f, 0.35), breath: S1(f * 2), feet: o.feet || FEET, hands: o.hands || DOWN, ...o, head: [(o.head?.[0] ?? 0.06) + 0.03 * S1(f, 0.6), (o.head?.[1] ?? 0) + (o.look ?? 0.25) * S1(f, 0.15) * (0.6 + 0.4 * S1(f * 2)), (o.head?.[2] ?? 0) + 0.03 * w] };
}
export const STRIDE = 1.24; // metres per loop: feet do not slide
function foot(t) { // ankle height, reach and roll through one step
  t = ((t % 1) + 1) % 1; if (t < 0.6) { const k = t / 0.6, off = smooth(0.62, 1, k); return [0.078 + 0.075 * off, 0.35 - 0.744 * k, -0.3 * smooth(0.12, 0, k) + 0.75 * off]; }
  const k = (t - 0.6) / 0.4, e = k * k * (3 - 2 * k); return [0.153 + 0.05 * Math.sin(Math.PI * Math.min(1, k * 1.25)) - 0.055 * smooth(0.5, 1, k), -0.394 + 0.744 * e, 0.75 - 1.05 * smooth(0, 0.75, k)];
}
function walk(f, o = {}) {
  const a = foot(f), b = foot(f + 0.5), c = Math.cos(TAU * f), g = o.w ?? 0.075, sw = o.swing ?? 1, R = (s) => { const q = s * c; return [-0.02 * 1, 0.79 + 0.05 * Math.abs(q) + 0.03 * Math.max(0, q), 0.05 + 0.25 * q * sw]; };
  const L = R(-1), Q = R(1), hands = [[0.225, L[1], L[2]], [-0.225, Q[1], Q[2]]]; if (o.hands) o.hands.forEach((h, i) => { if (h) hands[i] = [h[0], h[1] + 0.012 * Math.cos(2 * TAU * f), h[2] + 0.01 * c]; });
  return { lean: 0.055, breath: 0, ...o, hip: [0.018 * Math.sin(TAU * (f - 0.05)), -0.028 + 0.018 * Math.cos(2 * TAU * (f - 0.3)), 0], pyaw: -0.1 * c, twist: 0.2 * c, roll: 0.03 * Math.sin(TAU * f), head: [(o.head?.[0] ?? 0.05), (o.head?.[1] ?? 0) - 0.1 * c, 0], feet: [[g, a[0], a[1], 0.08, a[2]], [-g, b[0], b[1], -0.08, b[2]]], hands };
}
const HOLD = [-0.13, 1.13, 0.24];

const short = { front: 0.6, side: -0.16, back: -0.62, vol: 0.09 }, bob = { front: 0.24, side: -0.2, back: -0.7, vol: 0.12, long: 0.085 }, long = { front: 0.3, side: -0.2, back: -0.5, vol: 0.11, long: 0.24 }, crop = { front: 0.7, side: -0.05, back: -0.5, vol: 0.05 }, shag = { front: 0.36, side: -0.32, back: -0.85, vol: 0.17 };
const brim = (o, r = 0.155, z = 0) => o.sheet('B', ACC, K.CLOTH, (u, v) => { const a = v * TAU - Math.PI, q = o.skull(0.42, a, 0), k = 1.08 + u * (r / 0.09 - 1); return o.H([q[0] * k, q[1] + 0.012 - 0.035 * u * u, q[2] * k + z * u * Math.max(0, Math.cos(a))]); });
const tail = (o) => o.tube('B', HAIR, K.HAIR, [[...o.H([0, 0.055, -0.1]), 0.012], [...o.H([0, 0.05, -0.135]), 0.03], [...o.H([0, -0.03, -0.155]), 0.034, 0.028], [...o.H([0, -0.13, -0.14]), 0.026], [...o.H([0, -0.2, -0.13]), 0.006]]);
const mask = (o) => o.sheet('B', SHIRT, K.CLOTH, (u, v) => { const t = (v - 0.5) * 2.7, q = o.skull(-0.95 + u * 0.78, t, 1); return o.H([q[0] * 1.05, q[1], q[2] * 1.05 + 0.006 * Math.cos(t)]); });

/** the cast. rate: seconds per loop; walkers are driven by how far they have gone. w dry / wet: how often they turn up */
export const CAST = {
  // ---- standing
  suit: { s: { topKind: K.SUIT, hair: short, bag: 'case', bagHand: 0, bagW: 0.19 }, p: (f) => idle(f, { hands: [[0.25, 0.75, 0.03], DOWN[1]] }), rate: 6.5, dry: 3, wet: 0.6, look: 'suit' },
  suitPhone: { s: { topKind: K.SUIT, hair: crop, phone: 1, bag: 'case', bagHand: 0 }, p: (f) => idle(f, { on: -0.6, hands: [[0.25, 0.75, 0.03], [-0.08, 1.16, 0.27]], phone: [-0.045, 1.24, 0.31], palm: [null, [0.35, 0.8, 0.3]], head: [0.5, -0.06, 0], look: 0.04 }), rate: 7, dry: 1.6, wet: 0.5, look: 'suit' },
  trench: { s: { fem: 1, topKind: K.COAT, skirt: 0.5, skirtTop: 0.13, flare: 0.05, hair: bob, leg: 'tights', heel: 0.03, bag: 'tote', strap: 'tote', strapSide: 1, collar: 1, big: 0.008, sleeve: 0.004 }, p: (f) => idle(f, { hands: [[0.165, 1.17, 0.12], DOWN[1]], elbows: [[0.7, -1, -0.2], null], palm: [[-0.35, 0.7, 0.1], null] }), rate: 7.2, dry: 3, wet: 0.6, look: 'coat' },
  overcoat: { s: { topKind: K.SUIT, skirt: 0.47, skirtTop: 0.1, flare: 0.035, hair: short, big: 0.012, sleeve: 0.006, scarf: 1 }, p: (f) => idle(f, { on: -0.6, hands: POCKET, hideHands: [1, 1], elbows: [[0.8, -0.3, -0.7], [-0.8, -0.3, -0.7]] }), rate: 6.8, dry: 2.4, wet: 0.5, look: 'coat' },
  blackUmb: { s: { topKind: K.SUIT, skirt: 0.5, skirtTop: 0.1, flare: 0.03, hair: short, big: 0.01, umb: { x: -0.05 }, bag: 'case', bagHand: 0 }, p: (f) => idle(f, { hands: [[0.25, 0.75, 0.03], HOLD], elbows: [null, [-0.7, -0.9, -0.3]] }), rate: 6.2, dry: 0.3, wet: 4, look: 'coat', umb: 1 },
  colourUmb: { s: { fem: 1, topKind: K.COAT, skirt: 0.55, skirtTop: 0.13, hair: long, leg: 'tights', boot: 1, umb: { x: -0.03, r: 0.48 }, big: 0.006 }, p: (f) => idle(f, { on: -0.7, hands: [POCKET[0], HOLD], hideHands: [1, 0], elbows: [[0.8, -0.3, -0.7], [-0.7, -0.9, -0.3]] }), rate: 7, dry: 0.3, wet: 4, look: 'coat', umb: 1 },
  clearUmb: { s: { fem: 1, topKind: K.HOOD, hem: -0.2, hair: bob, wide: 0.022, umb: { clear: 1, x: -0.03, r: 0.5 }, big: 0.014, sleeve: 0.01, bag: 'tote', strap: 'tote', strapSide: 1 }, p: (f) => idle(f, { hands: [DOWN[0], HOLD], elbows: [null, [-0.7, -0.9, -0.3]] }), rate: 6.6, dry: 0.3, wet: 6, look: 'casual', umb: 2 },
  clearPhone: { s: { topKind: K.HOOD, hem: -0.18, hair: shag, umb: { clear: 1, x: -0.02, r: 0.52 }, phone: 1, big: 0.014, sleeve: 0.01 }, p: (f) => idle(f, { hands: [[0.09, 1.14, 0.26], [-0.17, 1.14, 0.2]], phone: [0.055, 1.22, 0.31], palm: [[-0.3, 0.8, 0.3], null], elbows: [[0.7, -0.9, -0.3], [-0.7, -0.9, -0.3]], head: [0.48, 0.05, 0], look: 0.05 }), rate: 7.5, dry: 0.2, wet: 4, look: 'casual', umb: 2 },
  student: { s: { topKind: K.SUIT, hair: shag, bag: 'pack', strap: 'pack' }, p: (f) => idle(f, { hands: [[0.12, 1.2, 0.17], [-0.12, 1.2, 0.17]], elbows: [[0.6, -1, -0.1], [-0.6, -1, -0.1]], palm: [[-0.2, 0.9, 0], [0.2, 0.9, 0]] }), rate: 6, dry: 2.2, wet: 0.5, look: 'school' },
  student2: { s: { fem: 1, topKind: K.SUIT, skirt: 0.52, skirtTop: 0.08, skirtCol: BOT, skirtKind: K.PLEAT, flare: 0.075, leg: 'sock', hair: { ...bob, long: 0 }, extraB: (o) => [tail(o)], bag: 'tote', strap: 'tote', strapSide: -1, bagW: 0.19, bagH: 0.12 }, p: (f) => idle(f, { on: -0.6, hands: [DOWN[0], [-0.17, 1.0, 0.13]] }), rate: 5.6, dry: 2, wet: 0.5, look: 'school' },
  phone: { s: { topKind: K.HOOD, hem: -0.19, hair: shag, phone: 1, big: 0.016, sleeve: 0.01, wide: 0.014 }, p: (f) => idle(f, { hands: [[0.05, 1.12, 0.25], [-0.05, 1.12, 0.25]], palm: [[-0.25, 0.8, 0.35], [0.25, 0.8, 0.35]], phone: [0, 1.2, 0.31], elbows: [[0.7, -1, -0.3], [-0.7, -1, -0.3]], head: [0.55, 0, 0], look: 0.03, bend: 0.05 }), rate: 7.4, dry: 3.4, wet: 0.8, look: 'casual' },
  phoneW: { s: { fem: 1, topKind: K.PUFF, hem: -0.12, hair: long, phone: 1, big: 0.026, sleeve: 0.016, skirt: 0.3, skirtTop: 0.02, skirtCol: BOT, flare: 0.07, leg: 'tights', boot: 1 }, p: (f) => idle(f, { on: -0.7, hands: [[0.215, 0.87, 0.11], [-0.07, 1.13, 0.25]], hideHands: [1, 0], elbows: [[0.8, -0.3, -0.7], null], palm: [null, [0.35, 0.8, 0.3]], phone: [-0.035, 1.21, 0.3], head: [0.46, -0.06, 0.05], look: 0.04 }), rate: 6.9, dry: 2.6, wet: 0.7, look: 'casual' },
  puffer: { s: { topKind: K.PUFF, hem: -0.13, big: 0.034, sleeve: 0.022, collar: 1, hair: { ...crop, hat: 1, front: 0.42, side: 0.0, back: -0.35, vol: 0.14 } }, p: (f) => idle(f, { hands: POCKET.map((q) => [q[0] * 1.08, q[1] + 0.03, q[2] + 0.03]), hideHands: [1, 1], elbows: [[0.9, -0.3, -0.6], [-0.9, -0.3, -0.6]], shrug: 0.012 }), rate: 5.8, dry: 2.6, wet: 0.7, look: 'casual' },
  bucket: { s: { topKind: K.CLOTH, hem: -0.24, big: 0.024, sleeve: 0.016, wide: 0.04, hair: { ...crop, hat: 1, front: 0.44, side: 0.38, back: 0.3, vol: 0.13 }, extraB: (o) => [brim(o)], strap: 'cross', bag: 'tote', strapSide: -1, bagW: 0.1, bagH: 0.08 }, p: (f) => idle(f, { hands: [[0.1, 1.16, 0.24], DOWN[1]], palm: [[-0.4, 0.5, 0.5], null], elbows: [[0.6, -1, -0.2], null] }), rate: 6.3, dry: 1.8, wet: 0.5, look: 'casual' },
  elder: { s: { hem: -0.2, big: 0.012, hair: { ...crop, hat: 1, front: 0.46, side: 0.36, back: 0.2, vol: 0.14 }, extraB: (o) => [brim(o, 0.1, 0.045)], extraC: (o) => [o.tube('C', BLACK, K.LEATHER, [[-0.27, 0.8, 0.13, 0.012], [-0.25, 0.835, 0.17, 0.012], [-0.23, 0.79, 0.2, 0.011], [-0.25, 0.4, 0.22, 0.01], [-0.26, 0.01, 0.23, 0.01]])] }, p: (f) => idle(f, { amp: 0.6, hands: [DOWN[0], [-0.25, 0.8, 0.16]], bend: 0.09, lean: 0.07, head: [0.0, 0, 0] }), rate: 8, dry: 1, wet: 0.4, look: 'elder' },
  masked: { s: { fem: 1, topKind: K.CLOTH, skirt: 0.36, skirtTop: 0.13, flare: 0.05, big: 0.018, sleeve: 0.01, hair: { ...long, long: 0.12 }, extraB: (o) => [mask(o)], leg: 'tights', scarf: 1 }, p: (f) => idle(f, { hands: POCKET, hideHands: [1, 1], elbows: [[0.8, -0.3, -0.7], [-0.8, -0.3, -0.7]] }), rate: 7, dry: 2, wet: 0.6, look: 'coat' },
  filming: { s: { topKind: K.HOOD, hem: -0.17, hair: shag, phone: 1, big: 0.01, sleeve: 0.006 }, p: (f) => idle(f, { hands: [[0.09, 1.42, 0.34], [-0.09, 1.42, 0.34]], palm: [[-0.3, 0.8, 0.2], [0.3, 0.8, 0.2]], phone: [0, 1.5, 0.39], elbows: [[0.7, -1, 0], [-0.7, -1, 0]], head: [-0.06, 0, 0], look: 0.03, lean: -0.02 }), rate: 6.4, dry: 1.3, wet: 0.3, look: 'casual' },
  // a couple under one umbrella: two figures placed shoulder to shoulder by the crowd
  pairA: { s: { topKind: K.SUIT, skirt: 0.5, skirtTop: 0.1, flare: 0.03, hair: short, big: 0.01, umb: { x: 0.2, z: 0.03, r: 0.6, up: 0.3 } }, p: (f) => idle(f, { on: 0.5, amp: 0.7, hands: [[0.12, 1.12, 0.24], POCKET[1]], umbHand: 0, hideHands: [0, 1], elbows: [[0.7, -1, -0.2], [-0.8, -0.3, -0.7]], head: [0.1, 0.35, 0.04], look: 0.12 }), rate: 7, dry: 0, wet: 0, look: 'coat', umb: 1 },
  pairB: { s: { fem: 1, topKind: K.CLOTH, skirt: 0.44, skirtTop: 0.13, flare: 0.05, hair: long, leg: 'tights', boot: 1, scarf: 1, big: 0.01 }, p: (f) => idle(f, { on: -0.8, amp: 0.8, side: -0.05, hands: [[0.16, 1.0, 0.17], [-0.24, 1.08, 0.13]], elbows: [[0.6, -0.5, -0.6], [-0.2, -1, -0.5]], head: [0.0, -0.4, -0.12], look: 0.12 }), rate: 7, dry: 0, wet: 0, look: 'coat' },
  // round the cars
  lean: { s: { topKind: K.HOOD, hem: -0.15, hair: crop, big: 0.012, sleeve: 0.008 }, p: (f) => ({ ...idle(f, { amp: 0.3, feet: [[0.13, 0.078, 0.2, 0.2], [-0.06, 0.078, 0.33, -0.1]], hands: [[-0.09, 1.16, 0.13], [0.1, 1.12, 0.17]], elbows: [[0.9, -0.7, 0.35], [-0.9, -0.7, 0.35]], palm: [[-1, 0.1, 0], [1, 0.1, 0]], head: [0.08, 0.1, 0], look: 0.3 }), hip: [0, -0.075, 0.0], lean: -0.13 }), rate: 7, dry: 0, wet: 0, look: 'casual' },
  crouch: { s: { topKind: K.CLOTH, hem: -0.13, hair: shag, big: 0.014, sleeve: 0.01, wide: 0.012 }, p: (f) => ({ ...idle(f, { amp: 0.2, open: 0.5, feet: [[0.15, 0.078, 0.12, 0.35], [-0.14, 0.13, -0.05, -0.3, 0.7]], hands: [[0.17, 0.6, 0.46], [-0.12, 0.62, 0.5]], elbows: [[0.7, -0.6, 0], [-0.7, -0.6, 0]], head: [0.02, 0, 0], look: 0.2 }), hip: [0, -0.56, -0.13], lean: 0.36, bend: 0.12 }), rate: 6, dry: 0, wet: 0, look: 'casual' },
  talk: { s: { topKind: K.PUFF, hem: -0.13, big: 0.022, sleeve: 0.014, hair: short }, p: (f) => idle(f, { hands: [[0.22 + 0.03 * S1(f), 1.05 + 0.06 * S1(f, 0.2), 0.27], POCKET[1]], hideHands: [0, 1], palm: [[0.1, 0.35, 0.9], null], elbows: [[0.6, -1, -0.3], [-0.8, -0.3, -0.7]], look: 0.2 }), rate: 4.2, dry: 0.8, wet: 0.2, look: 'casual' },
  cyclist: { s: { topKind: K.CLOTH, hem: -0.14, hair: { ...crop, hat: 1, front: 0.5, side: 0.2, back: 0.0, vol: 0.12 }, big: 0.012, sleeve: 0.006, bag: 'pack', strap: 'pack' }, p: (f) => ({ ...idle(f, { amp: 0.3, feet: [[0.27, 0.078, -0.02, 0.2], [-0.13, 0.36, 0.05, -0.05]], open: 0.12, hands: [[0.25, 0.99, 0.41], [-0.25, 0.99, 0.41]], palm: [[-0.2, -0.3, 1], [0.2, -0.3, 1]], elbows: [[0.7, -0.7, -0.3], [-0.7, -0.7, -0.3]], look: 0.35 }), hip: [0.015, -0.045, -0.12], lean: 0.2, bend: 0.06 }), rate: 6.4, dry: 0, wet: 0, look: 'casual' },
  bicycle: { bike: 1, rate: 60, dry: 0, wet: 0, look: 'bike' },
  // ---- walking
  wSuit: { s: { topKind: K.SUIT, hair: short, bag: 'case', bagHand: 0 }, p: (f) => walk(f, { hands: [[0.25, 0.76, 0.03], null] }), walk: 1, dry: 3, wet: 0.5, look: 'suit' },
  wCoat: { s: { fem: 1, topKind: K.COAT, skirt: 0.5, skirtTop: 0.13, flare: 0.06, hair: long, leg: 'tights', heel: 0.02, bag: 'tote', strap: 'tote', big: 0.006 }, p: (f) => walk(f, { w: 0.05, hands: [[0.165, 1.17, 0.12], null], elbows: [[0.7, -1, -0.2], null], palm: [[-0.35, 0.7, 0.1], null] }), walk: 1, dry: 3, wet: 0.5, look: 'coat' },
  wCasual: { s: { topKind: K.HOOD, hem: -0.18, hair: shag, bag: 'pack', strap: 'pack', big: 0.012, sleeve: 0.008, wide: 0.012 }, p: (f) => walk(f), walk: 1, dry: 3, wet: 0.5, look: 'casual' },
  wPhone: { s: { fem: 1, topKind: K.PUFF, hem: -0.12, hair: bob, phone: 1, big: 0.022, sleeve: 0.014 }, p: (f) => walk(f, { w: 0.055, hands: [null, [-0.07, 1.12, 0.25]], palm: [null, [0.35, 0.8, 0.3]], phone: [-0.035, 1.2, 0.3], head: [0.42, 0, 0] }), walk: 0.8, dry: 2, wet: 0.4, look: 'casual' },
  wUmb: { s: { topKind: K.SUIT, skirt: 0.5, skirtTop: 0.1, hair: short, big: 0.01, umb: { x: -0.05 } }, p: (f) => walk(f, { hands: [null, HOLD], elbows: [null, [-0.7, -0.9, -0.3]] }), walk: 1, dry: 0.1, wet: 4, look: 'coat', umb: 1 },
  wClear: { s: { fem: 1, topKind: K.CLOTH, skirt: 0.42, skirtTop: 0.13, hair: bob, leg: 'tights', boot: 1, umb: { clear: 1, x: -0.03 }, big: 0.012, sleeve: 0.006, scarf: 1 }, p: (f) => walk(f, { w: 0.055, hands: [null, HOLD], elbows: [null, [-0.7, -0.9, -0.3]] }), walk: 1, dry: 0.1, wet: 5, look: 'coat', umb: 2 },
};

/** a town bicycle in the same patches as a person: low frame, basket, mudguards */
export function bicycle() {
  const o = [], R = 0.325, zf = 0.56, zr = -0.52, W = (z) => sheet('H', BLACK, K.METAL, (u, v) => { const a = v * TAU, c = u * TAU, r = R - 0.016 + 0.016 * Math.cos(c); return [0.014 * Math.sin(c), R + Math.sin(a) * r, z + Math.cos(a) * r]; });
  const t = (cls, col, kind, pts) => o.push(tube(cls, col, kind, pts));
  const crank = [0, 0.29, -0.1], head = [0, 0.78, 0.42];
  t('C', ACC, K.LEATHER, [[0, 0.93, 0.385, 0.018], [...head, 0.02], [0, 0.6, 0.47, 0.018], [0, 0.33, 0.56, 0.014]]);                       // steerer and fork
  o.push(sheet('C', BLACK, K.SHADE, (u, v) => { const a = v * TAU; return [Math.cos(a) * 0.3 * u, 0.012, Math.sin(a) * 1.0 * u]; }));
  t('C', ACC, K.LEATHER, [[0, 0.7, 0.44, 0.022], [0, 0.46, 0.2, 0.022], [0, 0.31, -0.06, 0.022], [...crank, 0.022]]);                       // low main tube
  t('C', ACC, K.LEATHER, [[...crank, 0.018], [0, 0.55, -0.18, 0.017], [0, 0.8, -0.25, 0.014]]);                                             // seat tube
  t('C', ACC, K.LEATHER, [[0, 0.6, -0.2, 0.012], [0, 0.5, -0.34, 0.012], [0, R, zr, 0.012]]); t('C', ACC, K.LEATHER, [[...crank, 0.012], [0, 0.31, -0.3, 0.012], [0, R, zr, 0.012]]);
  t('C', METAL, K.METAL, [[0.27, 0.98, 0.34, 0.016], [0.2, 1.0, 0.4, 0.013], [0, 0.95, 0.42, 0.012], [-0.2, 1.0, 0.4, 0.013], [-0.27, 0.98, 0.34, 0.016]]);
  t('C', METAL, K.METAL, [[0.05, 0.66, zr + 0.17, 0.05, 0.008], [0, 0.67, zr, 0.06, 0.008], [0, 0.67, zr - 0.16, 0.05, 0.008]]);              // rack
  t('C', SHIRT, K.LAMP, [[0, 0.72, 0.5, 0.02], [0, 0.72, 0.52, 0.032], [0, 0.72, 0.555, 0.03], [0, 0.72, 0.558, 0.004]]); t('C', ACC, K.TAIL, [[0, 0.62, zr - 0.18, 0.01], [0, 0.62, zr - 0.2, 0.026], [0, 0.62, zr - 0.22, 0.004]]);
  t('C', METAL, K.METAL, [[0.06, 0.33, zr, 0.008], [0.12, 0.15, zr - 0.06, 0.008], [0.15, 0.015, zr - 0.08, 0.01]]);                         // stand
  o.push(skin('A', METAL, K.PLEAT, [[[0, 0.7, 0.63], [0.12, 0, 0], [0, 0, 0.1], 0.4], [[0, 0.71, 0.63], [0.14, 0, 0], [0, 0, 0.115], 0.4], [[0, 0.82, 0.64], [0.16, 0, 0], [0, 0, 0.13], 0.4], [[0, 0.94, 0.65], [0.18, 0, 0], [0, 0, 0.145], 0.4]])); // basket
  o.push(tube('A', BLACK, K.LEATHER, [[0, 0.84, -0.12, 0.012, 0.01], [0, 0.845, -0.18, 0.045, 0.022], [0, 0.85, -0.29, 0.095, 0.034], [0, 0.85, -0.36, 0.08, 0.03], [0, 0.85, -0.39, 0.01, 0.01]]));
  for (const [z, a0, a1] of [[zf, 0.5, 2.7], [zr, 0.45, 2.9]]) o.push(tube('B', ACC, K.METAL, lin(0, 1, 6).map((k) => { const a = a0 + (a1 - a0) * k; return [0, R + Math.sin(a) * (R + 0.022), z + Math.cos(a) * (R + 0.022), 0.026, 0.004]; })));
  o.push(W(zf), W(zr)); return o;
}
